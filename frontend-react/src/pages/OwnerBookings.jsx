import React, { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../contexts/AuthContext'
import ConfirmModal from '../components/ConfirmModal'

export default function OwnerBookings(){
  const auth = useAuth()
  const [turfList, setTurfList] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ turfId: null, date: '', status: '' })
  const [confirm, setConfirm] = useState({ open:false, booking:null })
  const [expanded, setExpanded] = useState(new Set())

  async function load(){
    try{
      setLoading(true)
      const t = await api.owner.listTurfs()
      const turfs = t.data || []
      setTurfList(turfs)
      // call owner bookings endpoint with filters
      const params = {}
      if (filters.turfId) params.turfId = filters.turfId
      if (filters.date) params.date = filters.date
      if (filters.status) params.status = filters.status
      const r = await api.owner.listBookings(params)
      const ownBookings = r.data || []
      setBookings(ownBookings)
    }catch(e){
      setBookings([])
    }finally{ setLoading(false) }
  }

  useEffect(()=>{ load() },[])

  useEffect(()=>{ load() },[filters])

  async function cancelBooking(id){
    const b = bookings.find(x=>x.id===id)
    setConfirm({ open:true, booking: b })
  }

  function toggleTurf(turfId){
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(turfId)) next.delete(turfId)
      else next.add(turfId)
      return next
    })
  }

  async function onConfirmCancel(){
    if (!confirm.open || !confirm.booking) return
    try{
      await api.cancelBooking(confirm.booking.id)
      setConfirm({ open:false, booking:null })
      await load()
      alert('Booking cancelled')
    }catch(e){ alert(e.response?.data?.message || e.message || 'Cancel failed') }
  }

  function onCancelConfirm(){ setConfirm({ open:false, booking:null }) }

  // prepare grouping
  const turfMap = turfList.reduce((acc, t) => { acc[t.id] = t; return acc }, {})
  const grouped = bookings.reduce((acc, b) => {
    const key = b.turfId || 'unknown'
    if (!acc[key]) acc[key] = []
    acc[key].push(b)
    return acc
  }, {})

  return (
    <div>
      <h3>Bookings for Your Turfs</h3>
      {loading && <div className="small">Loading...</div>}
      <div style={{display:'flex',gap:12,alignItems:'center',marginBottom:10}}>
        <select value={filters.turfId||''} onChange={e=>setFilters(f=>({...f,turfId: e.target.value ? Number(e.target.value) : null}))}>
          <option value="">All turfs</option>
          {turfList.map(t=> <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input type="date" value={filters.date} onChange={e=>setFilters(f=>({...f,date:e.target.value}))} />
        <select value={filters.status||''} onChange={e=>setFilters(f=>({...f,status:e.target.value}))}>
          <option value="">Any status</option>
          <option value="PENDING">PENDING</option>
          <option value="PAID">PAID</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <button className="button secondary" onClick={()=>setFilters({ turfId:null, date:'', status:'' })}>Clear</button>
      </div>

      {Object.keys(grouped).length === 0 && !loading && <div className="small muted">No bookings found for your turfs.</div>}
      {Object.entries(grouped).map(([turfId, list]) => {
        const id = turfId === 'unknown' ? turfId : Number(turfId)
        const t = turfMap[turfId] || { name: `Turf ${turfId}` }
        const isExpanded = expanded.has(id)
        return (
          <div key={turfId} style={{marginBottom:12}} className="collapse-panel">
            <div className="card collapse-header" onClick={()=>toggleTurf(id)} role="button" tabIndex={0}>
              <div>
                <div style={{fontWeight:700}}>{t.name}</div>
                <div className="small muted">{list.length} booking(s)</div>
              </div>
              <div style={{display:'flex',alignItems:'center',gap:12}}>
                <div className="small muted">{list.length} bookings</div>
                <div className={`chevron ${isExpanded ? 'open' : ''}`} aria-hidden>▾</div>
              </div>
            </div>

            {isExpanded && (
              <div style={{marginTop:8}} className="collapse-content">
                {list.map(b => (
                  <div key={b.id} className="card" style={{marginTop:8}}>
                    <div style={{display:'flex',justifyContent:'space-between'}}>
                      <div>
                        <div>Booking #{b.id}</div>
                        <div className="small">{b.startTime} → {b.endTime}</div>
                      </div>
                      <div style={{textAlign:'right'}}>
                        <div className="small">Status: {b.status}</div>
                        <div style={{marginTop:8}}>
                          <button className="button secondary" onClick={()=>cancelBooking(b.id)}>Cancel</button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })}

      <ConfirmModal open={confirm.open} type={'cancel'} booking={confirm.booking} onConfirm={onConfirmCancel} onCancel={onCancelConfirm} />
    </div>
  )
}
