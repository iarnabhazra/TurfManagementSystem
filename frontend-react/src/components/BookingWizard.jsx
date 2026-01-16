import React, { useState, useEffect } from 'react'
import api from '../api'
import { useAuth } from '../contexts/AuthContext'

export default function BookingWizard({ turf, equipments=[] }){
  const auth = useAuth()
  if (!auth?.isAuthenticated) {
    return (
      <div className="card">
        <h4>Login required to book</h4>
        <p className="small">Please <a href="/login">login</a> to create a reservation.</p>
      </div>
    )
  }
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [gridDate, setGridDate] = useState(() => {
    const d = new Date()
    // use local date (account for timezone offset)
    return new Date(d.getTime() - (d.getTimezoneOffset()*60000)).toISOString().slice(0,10)
  })
  const [rangeStartHour, setRangeStartHour] = useState(null)
  const [rangeEndHour, setRangeEndHour] = useState(null)
  // selectedEquip: map equipmentId -> quantity
  const [selectedEquip, setSelectedEquip] = useState({})
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [createdBooking, setCreatedBooking] = useState(null)
  const [polling, setPolling] = useState(null)
  const [nowTick, setNowTick] = useState(Date.now())
  const [reservedHours, setReservedHours] = useState(new Set())

  function toggle(eqId){
    setSelectedEquip(s => {
      const copy = { ...s }
      if (copy[eqId]) delete copy[eqId]
      else copy[eqId] = 1
      return copy
    })
  }

  function setQty(eqId, qty){
    setSelectedEquip(s => ({ ...s, [eqId]: Math.max(0, Number(qty) || 0) }))
  }

  function validate(){
    if (!start || !end) { setMessage('Pick start and end'); return false }
    if (new Date(start) >= new Date(end)) { setMessage('start must be before end'); return false }
    // prevent past start times
    const now = new Date()
    if (new Date(start) < now) { setMessage('Start time cannot be in the past'); return false }
    return true
  }

  function hourIndexToLocalDateTime(dateStr, hour){
    // dateStr: yyyy-mm-dd, hour: 0-23 -> returns local datetime-local string
    const dt = new Date(dateStr + 'T00:00:00')
    dt.setHours(hour)
    dt.setMinutes(0)
    dt.setSeconds(0)
    const iso = dt.toISOString()
    // convert ISO to local datetime-local expected value (remove seconds and Z)
    const local = new Date(dt.getTime() - (dt.getTimezoneOffset()*60000)).toISOString().slice(0,16)
    return local
  }

  function onGridHourClick(hour){
    // disallow clicking hours that start before the current moment
    const now = new Date()
    try{
      const parts = gridDate.split('-').map(Number)
      const hourStart = new Date(parts[0], parts[1]-1, parts[2], hour, 0, 0)
      if (hourStart < now) return
    }catch(e){ /* if parsing fails, fall back to previous simple check */
      const todayLocal = new Date(now.getTime() - (now.getTimezoneOffset()*60000)).toISOString().slice(0,10)
      if (gridDate === todayLocal && hour < now.getHours()) return
    }
    // if hour already reserved, ignore click
    if (reservedHours.has(hour)) return
    if (rangeStartHour === null){
      setRangeStartHour(hour)
      setRangeEndHour(null)
      // provisional start = that hour
      setStart(hourIndexToLocalDateTime(gridDate, hour))
      setEnd('')
    } else {
      // set end to clicked hour + 1
      let s = rangeStartHour
      let e = hour + 1
      if (e <= s) { // swap to ensure end after start
        const tmp = s; s = hour; e = tmp + 1
      }
      setRangeStartHour(s)
      setRangeEndHour(e)
      setStart(hourIndexToLocalDateTime(gridDate, s))
      setEnd(hourIndexToLocalDateTime(gridDate, e))
    }
  }

  function computeHours(){
    try{
      const ms = new Date(end) - new Date(start)
      const hours = Math.max(1, ms / (1000*60*60))
      return hours
    }catch(e){ return 1 }
  }

  function computeTotals(){
    const hours = computeHours()
    const base = (turf.pricePerHour || 0) * hours
    let equipTotal = 0
    for(const eq of equipments){
      const q = selectedEquip[eq.id]
      if (!q) continue
      const hourly = eq.hourlyPrice ?? eq.pricePerUse ?? 0
      equipTotal += hourly * hours * q
    }
    return { hours, base, equipTotal, total: base + equipTotal }
  }

  async function createReservation(){
    if (!validate()) return
    const totals = computeTotals()
    setLoading(true)
    const booking = {
      turfId: turf.id,
      // server infers user from JWT; do not send username/subject which may be non-numeric
      // userId intentionally omitted so backend uses authenticated principal
      startTime: start,
      endTime: end,
      basePrice: totals.base
    }
    const equipment = Object.entries(selectedEquip).filter(([,q])=>q>0).map(([id,q])=>({ equipmentId: Number(id), quantity: Number(q) }))
    try{
      const res = await api.createBooking({ booking, equipment })
      const created = res.data
      setCreatedBooking(created)
      setMessage('Reservation created (id=' + created.id + '). Please pay before expiry to confirm.')
      // start polling booking status
      startPolling(created.id)
    }catch(err){
      setMessage(err.response?.data?.message || 'Booking creation failed')
    }finally{ setLoading(false); setConfirmOpen(false) }
  }

  function startPolling(bookingId){
    // clear previous
    if (polling) clearInterval(polling)
    const id = setInterval(async ()=>{
      try{
        const r = await api.getBooking(bookingId)
        const b = r.data
        setCreatedBooking(b)
        if (b.status && b.status !== 'PENDING'){
          clearInterval(id)
          setPolling(null)
          setMessage('Booking status: ' + b.status)
        }
      }catch(e){
        // ignore
      }
    }, 10_000)
    setPolling(id)
  }

  // cleanup polling on unmount
  useEffect(()=>{
    return ()=>{ if (polling) clearInterval(polling) }
  },[polling])

  // fetch bookings and compute reserved hours for the currently selected turf and date
  useEffect(()=>{
    let mounted = true
    async function fetchBookings(){
      try{
        const r = await api.getBookings()
        const all = r.data || []
        const reserved = new Set()
        for(const b of all){
          try{
            if (!b || !b.turfId) continue
            if (Number(b.turfId) !== Number(turf.id)) continue
            if (!b.startTime || !b.endTime) continue
            // consider only confirmed or pending reservations
            if (b.status && !(b.status === 'PAID' || b.status === 'PENDING')) continue

            const startDt = new Date(b.startTime)
            const endDt = new Date(b.endTime)
            // if booking doesn't overlap the gridDate, skip
            const gridDayStart = new Date(gridDate + 'T00:00:00')
            const gridDayEnd = new Date(gridDate + 'T23:59:59')
            if (endDt < gridDayStart || startDt > gridDayEnd) continue

            // compute local hour ranges (0-23) that overlap
            // clamp to 0..23
            const sHour = Math.max(0, startDt.getHours())
            const eHour = Math.min(24, endDt.getHours() + (endDt.getMinutes() > 0 || endDt.getSeconds()>0 ? 1 : 0))
            for(let h=sHour; h<eHour; h++) reserved.add(h)
          }catch(e){/* ignore per-row parse errors */}
        }
        if (mounted) setReservedHours(reserved)
      }catch(e){
        // ignore network errors
        if (mounted) setReservedHours(new Set())
      }
    }
    fetchBookings()
    return ()=>{ mounted = false }
  },[gridDate, turf && turf.id])

  // update nowTick every second while there is a created booking (for live countdown)
  useEffect(()=>{
    let t = null
    if (createdBooking) {
      t = setInterval(()=> setNowTick(Date.now()), 1000)
    }
    return ()=>{ if (t) clearInterval(t) }
  },[createdBooking])

  async function payNow(){
    if (!createdBooking) return
    const totals = computeTotals()
    setLoading(true)
    try{
      await api.pay({ bookingId: createdBooking.id, amount: totals.total, method: 'SIM' })
      // refresh booking
      const r = await api.getBooking(createdBooking.id)
      setCreatedBooking(r.data)
      setMessage('Payment successful')
      if (polling) { clearInterval(polling); setPolling(null) }
    }catch(pe){
      setMessage('Payment failed: ' + (pe.response?.data?.message || pe.message))
    }finally{ setLoading(false) }
  }

  const totals = computeTotals()

  return (
    <div>
      <h4>Book {turf.name}</h4>
      <div style={{display:'flex',gap:8,alignItems:'center',marginBottom:8}}>
        <label style={{display:'flex',flexDirection:'column'}}>
          Date
          <input type="date" value={gridDate} min={new Date(Date.now() - (new Date().getTimezoneOffset()*60000)).toISOString().slice(0,10)} onChange={e=>{ setGridDate(e.target.value); setRangeStartHour(null); setRangeEndHour(null); setStart(''); setEnd('') }} />
        </label>
        <div className="small">Click an hour to pick start, click another hour to pick end</div>
      </div>

      {/* hourly time grid */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(6,1fr)',gap:6}}>
        {Array.from({length:24}).map((_,i)=>{
          const now = new Date()
          let isPastHour = false
          try{
            const parts = gridDate.split('-').map(Number)
            const hourStart = new Date(parts[0], parts[1]-1, parts[2], i, 0, 0)
            isPastHour = hourStart < now
          }catch(e){
            const todayLocal = new Date(now.getTime() - (now.getTimezoneOffset()*60000)).toISOString().slice(0,10)
            isPastHour = (gridDate === todayLocal && i < now.getHours())
          }
          const isSelected = rangeStartHour !== null && ((rangeEndHour!==null && i>=rangeStartHour && i<rangeEndHour) || (rangeEndHour===null && i===rangeStartHour))
          const isReserved = reservedHours && reservedHours.has(i)
          const isUnavailable = isPastHour || isReserved
          const title = isReserved ? 'Booked' : (isPastHour ? 'Past' : undefined)
          return (
            <button
              key={i}
              onClick={()=>onGridHourClick(i)}
              disabled={isUnavailable}
              title={title}
              className={isSelected ? 'button' : (isUnavailable ? 'button secondary unavailable' : 'button secondary')}
              aria-pressed={isSelected}
              style={{padding:8, background: isSelected ? '#cfe8ff' : undefined, border:'1px solid #ddd'}}
            >
              {String(i).padStart(2,'0')}:00
            </button>
          )
        })}
      </div>
      <div style={{display:'flex',gap:8}}>
        <div>
          <label>Start</label><br/>
          <input type="datetime-local" value={start} min={(() => { const dt=new Date(); return new Date(dt.getTime() - (dt.getTimezoneOffset()*60000)).toISOString().slice(0,16) })()} onChange={e=>setStart(e.target.value)} />
        </div>
        <div>
          <label>End</label><br/>
          <input type="datetime-local" value={end} min={start || (() => { const dt=new Date(); return new Date(dt.getTime() - (dt.getTimezoneOffset()*60000)).toISOString().slice(0,16) })()} onChange={e=>setEnd(e.target.value)} />
        </div>
      </div>

      <div style={{marginTop:8}}>
      <h5>Equipment (select and set quantity)</h5>
        {equipments.map(eq=> (
          <div key={eq.id} style={{display:'flex',alignItems:'center',gap:8}}>
            <label style={{flex:1}}>
              <input type="checkbox" checked={!!selectedEquip[eq.id]} onChange={()=>toggle(eq.id)} /> {eq.name} (₹{eq.hourlyPrice ?? eq.pricePerUse ?? 0}/hr)
            </label>
            {selectedEquip[eq.id] ? (
              <input style={{width:80}} type="number" min={1} value={selectedEquip[eq.id]} onChange={e=>setQty(eq.id, e.target.value)} />
            ) : null}
          </div>
        ))}
      </div>

      <div style={{marginTop:12}}>
        <div className="small">Hours: {totals.hours.toFixed(2)}</div>
        <div className="small">Base: ₹{totals.base.toFixed(2)}</div>
        <div className="small">Equipment: ₹{totals.equipTotal.toFixed(2)}</div>
        <div style={{height:8}} />
        <button className="button" onClick={() => { if (validate()) setConfirmOpen(true) }} disabled={loading}>Review & Confirm</button>
      </div>

      {confirmOpen && (
        <div className="card" style={{marginTop:12}}>
          <h5>Confirm Reservation</h5>
          <div className="small">Start: {start}</div>
          <div className="small">End: {end}</div>
          <div className="small">Duration: {totals.hours.toFixed(2)} hrs</div>
          <div className="small">Base price: ₹{totals.base.toFixed(2)}</div>
          <div className="small">Equipment total: ₹{totals.equipTotal.toFixed(2)}</div>
          <div style={{height:8}} /><strong>Total: ₹{totals.total.toFixed(2)}</strong>
          <div className="small" style={{marginTop:8}}>Payment deadline: within 15 minutes</div>
            <div style={{height:8}}>
            <button className="button" onClick={createReservation} disabled={loading}>Create Reservation</button>
            <button className="button secondary" style={{marginLeft:8}} onClick={()=>setConfirmOpen(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* pending reservation UI */}
      {createdBooking && (
        <div className="card" style={{marginTop:12}}>
          <h5>Reservation #{createdBooking.id} — {createdBooking.status}</h5>
          <div className="small">Start: {createdBooking.startTime}</div>
          <div className="small">End: {createdBooking.endTime}</div>
          <div className="small">Created: {createdBooking.createdAt}</div>
          {createdBooking.expireAt && (
            <div className="small">Expires in: {(() => {
              const expire = new Date(createdBooking.expireAt).getTime()
              const diff = Math.max(0, expire - nowTick)
              const mins = Math.floor(diff/60000)
              const secs = Math.floor((diff%60000)/1000)
              return `${mins}m ${secs}s`
            })()}</div>
          )}
            <div style={{height:8}}>
            {createdBooking.status === 'PENDING' && (
              <>
                <button className="button" onClick={payNow} disabled={loading}>Pay Now</button>
                <button className="button secondary" style={{marginLeft:8}} onClick={() => { if (polling) { clearInterval(polling); setPolling(null) } setCreatedBooking(null); }}>Dismiss</button>
              </>
            )}
          </div>
        </div>
      )}

      {message && <div className="small" style={{marginTop:8}}>{message}</div>}
    </div>
  )
}
