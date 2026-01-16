import React, { useEffect } from 'react'

export default function ConfirmModal({ open, type, booking, equipment = [], totals = null, onConfirm, onCancel, confirmLabel }){
  useEffect(()=>{
    if (!open) return
    function onKey(e){ if (e.key === 'Escape') onCancel?.() }
    window.addEventListener('keydown', onKey)
    return ()=> window.removeEventListener('keydown', onKey)
  },[open,onCancel])

  if (!open) return null

  const title = type === 'pay' ? 'Confirm Payment' : (type === 'cancel' ? 'Confirm Cancel' : 'Confirm')

  return (
    <div className="modal-root" role="dialog" aria-modal="true">
      <div className="modal-overlay" onClick={onCancel} />
      <div className="modal-content">
        <button className="modal-close" onClick={onCancel} aria-label="Close">×</button>
        <h4 style={{marginTop:0}}>{title}</h4>
        {booking && (
          <div className="small" style={{marginBottom:12}}>
            <div><strong>Booking #{booking.id}</strong></div>
            <div>{booking.startTime} → {booking.endTime}</div>
            <div className="small muted">Turf: {booking.turfId}</div>
          </div>
        )}

        {type === 'pay' && (
          <div style={{marginBottom:12}}>
            <div style={{marginBottom:8,fontWeight:600}}>Items</div>
            <div className="modal-items">
              <div className="modal-item">
                <div className="small muted">Base</div>
                <div className="small">₹{(totals?.base ?? 0).toFixed(2)}</div>
              </div>
              {equipment && equipment.length > 0 && equipment.map((eq, idx) => (
                <div key={idx} className="modal-item">
                  <div className="small">{eq.name} × {eq.quantity}</div>
                  <div className="small">₹{(Number(eq.price) || 0).toFixed(2)}</div>
                </div>
              ))}
            </div>

            <div style={{display:'flex',justifyContent:'space-between',marginTop:12,fontWeight:700,fontSize:16}}>
              <div>Total</div>
              <div>₹{(totals?.total ?? 0).toFixed(2)}</div>
            </div>
          </div>
        )}

        {type === 'cancel' && (
          <div className="small" style={{marginBottom:12}}>Are you sure you want to cancel this booking? This action may trigger refunds per policy.</div>
        )}

        <div style={{display:'flex',justifyContent:'flex-end',gap:8}}>
          <button className="button secondary" onClick={onCancel}>Close</button>
          <button className="button" onClick={onConfirm}>{confirmLabel || (type === 'pay' ? 'Pay Now' : 'Confirm')}</button>
        </div>
      </div>
    </div>
  )
}
