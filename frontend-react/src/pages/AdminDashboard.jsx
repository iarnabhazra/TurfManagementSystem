import React, { useState } from 'react'
import api from '../api'

export default function AdminDashboard(){
  const [date, setDate] = useState(new Date().toISOString().slice(0,10))
  const [bookings, setBookings] = useState([])
  const [bookingId, setBookingId] = useState('')
  const [amount, setAmount] = useState('')
  const [message, setMessage] = useState(null)

  async function fetchForDate(){
    try{
      const r = await api.admin.getBookingsForDate(date)
      setBookings(r.data)
    }catch(e){ setMessage('Failed to fetch bookings') }
  }

  async function recordPayment(){
    try{
      const payload = { bookingId: Number(bookingId), amount: Number(amount), method: 'MANUAL' }
      const r = await api.admin.recordManualPayment(payload)
      setMessage('Recorded payment id=' + r.data.id)
      setBookingId('')
      setAmount('')
    }catch(e){ setMessage('Failed to record payment') }
  }

  return (
    <div>
      <h3>Admin Dashboard</h3>
      <div style={{display:'flex',gap:12}}>
        <div className="card" style={{padding:12}}>
          <h4>Master Calendar</h4>
          <label>Date <input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
          <div style={{height:8}} />
          <button className="button" onClick={fetchForDate}>Load Bookings</button>
          <div style={{height:12}} />
          <div style={{maxHeight:200,overflow:'auto'}}>
            {bookings.map(b=> (
              <div key={b.id} style={{borderBottom:'1px solid #eee',padding:8}}>
                <div>Booking #{b.id} turf:{b.turfId} user:{b.userId}</div>
                <div className="small">{b.startTime} - {b.endTime} status:{b.status}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{padding:12,minWidth:300}}>
          <h4>Manual Payment</h4>
          <label>Booking ID <input value={bookingId} onChange={e=>setBookingId(e.target.value)} /></label>
          <label>Amount <input value={amount} onChange={e=>setAmount(e.target.value)} /></label>
          <div style={{height:8}} />
          <button className="button" onClick={recordPayment}>Record Payment</button>
          <div style={{height:8}} />
          {message && <div className="small">{message}</div>}
        </div>
      </div>
    </div>
  )
}
