import React, { useEffect, useState } from 'react'
import api from '../api'
import { useAuth } from '../contexts/AuthContext'
import ConfirmModal from '../components/ConfirmModal'

export default function MyBookings(){
  const auth = useAuth()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(false)
  const [confirm, setConfirm] = useState({ open:false, type:null, booking:null, total:0, equipment:[] })

  async function load(){
    try{
      const userId = auth?.user?.userId || JSON.parse(localStorage.getItem('tms_user')||'null')?.userId
      if (!userId) return setBookings([])
      const r = await api.getBookings(userId)
      setBookings(r.data || [])
    }catch(e){
      setBookings([])
    }
  }

  useEffect(()=>{ load() },[])

  async function computeAndPay(bookingId){
    // open confirmation modal showing amount
    try{
      const r = await api.getBooking(bookingId)
      const b = r.data
      let total = Number(b.basePrice || 0)
      let equipRows = []
      try{
        const er = await api.getBookingEquipment(bookingId)
        equipRows = er.data || []
        for(const row of equipRows){ total += Number(row.price || 0) }
      }catch(e){ }
      setConfirm({ open:true, type:'pay', booking: b, total, equipment: equipRows })
    }catch(e){ alert(e.response?.data?.message || e.message || 'Failed to compute payment') }
  }

  async function cancelBooking(id){
    // open confirm modal
    const b = bookings.find(x=>x.id===id)
    setConfirm({ open:true, type:'cancel', booking: b, total:0 })
  }

  async function onConfirm(){
    if (!confirm.open) return
    setLoading(true)
    try{
      if (confirm.type === 'pay'){
        await api.pay({ bookingId: confirm.booking.id, amount: confirm.total, method: 'SIM' })
        await load()
        alert('Payment successful')
      } else if (confirm.type === 'cancel'){
        await api.cancelBooking(confirm.booking.id)
        await load()
        alert('Booking cancelled')
      }
    }catch(e){ alert(e.response?.data?.message || e.message || 'Operation failed') }
    finally{ setLoading(false); setConfirm({ open:false, type:null, booking:null, total:0, equipment:[] }) }
  }

  function onCancelConfirm(){ setConfirm({ open:false, type:null, booking:null, total:0, equipment:[] }) }

  return (
    <div>
      <h3>My Bookings</h3>
      <div className="list">
        {bookings.map(b=> (
          <div key={b.id} className="card">
            <div>Booking #{b.id} — Turf {b.turfId}</div>
            <div className="small">{b.startTime} {'->'} {b.endTime}</div>
            <div className="small">Status: {b.status}</div>
            <div style={{marginTop:8}}>
              {b.status === 'PENDING' ? (
                <>
                  <button className="button" onClick={()=>computeAndPay(b.id)} disabled={loading}>Pay Now</button>
                  <button className="button secondary" style={{marginLeft:8}} onClick={()=>cancelBooking(b.id)} disabled={loading}>Cancel</button>
                </>
              ) : (
                <button className="button secondary" onClick={()=>cancelBooking(b.id)} disabled={loading}>Cancel</button>
              )}
            </div>
          </div>
        ))}
      </div>
      <ConfirmModal open={confirm.open} type={confirm.type} booking={confirm.booking} equipment={confirm.equipment} totals={{ base: confirm.booking?.basePrice || 0, total: confirm.total }} onConfirm={onConfirm} onCancel={onCancelConfirm} />
    </div>
  )
}
