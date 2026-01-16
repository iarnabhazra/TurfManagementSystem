import React, { useState, useEffect } from 'react'
import api from '../api'

export default function OwnerEquipmentForm({ turfId, equipment, onSaved, onCancel }){
  const [name, setName] = useState('')
  const [qty, setQty] = useState(1)
  const [hourly, setHourly] = useState(0)
  const [flat, setFlat] = useState(0)
  const [errors, setErrors] = useState({})

  useEffect(()=>{
    if (equipment) {
      setName(equipment.name || '')
      setQty(equipment.totalQuantity ?? 1)
      setHourly(equipment.hourlyPrice ?? 0)
      setFlat(equipment.flatPrice ?? 0)
    } else {
      setName('')
      setQty(1)
      setHourly(0)
      setFlat(0)
    }
  },[equipment])

  function submit(e){
    e.preventDefault()
    if (!turfId) return alert('Select a turf first')
    // client-side validation
    const newErrors = {}
    if (!name || String(name).trim() === '') newErrors.name = 'Name is required'
    if (!qty || Number(qty) < 1) newErrors.qty = 'Quantity must be at least 1'
    setErrors(newErrors)
    if (Object.keys(newErrors).length) return

    const payload = { turfId, name, totalQuantity: Number(qty), hourlyPrice: Number(hourly), flatPrice: Number(flat) }

    if (equipment && equipment.id) {
      api.owner.updateEquipment(equipment.id, payload)
        .then(()=>{ if(onSaved) onSaved(); })
        .catch(err=> alert(err.response?.data?.message || 'Update failed'))
    } else {
      api.owner.addEquipment(payload)
        .then(()=>{ if(onSaved) onSaved(); setName(''); setQty(1); setHourly(0); setFlat(0) })
        .catch(err=> alert(err.response?.data?.message || 'Save failed'))
    }
  }

  return (
    <form className="form card" onSubmit={submit} style={{padding:14}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 160px',gap:12,alignItems:'start'}}>
        <div>
          <label>Name</label>
          <input placeholder="Equipment name" value={name} onChange={e=>{ setName(e.target.value); setErrors(s=>({ ...s, name: undefined })) }} />
          {errors.name && <div className="small form-error">{errors.name}</div>}
        </div>

        <div>
          <label>Quantity</label>
          <input placeholder="Quantity" type="number" value={qty} onChange={e=>{ setQty(e.target.value); setErrors(s=>({ ...s, qty: undefined })) }} />
          {errors.qty && <div className="small form-error">{errors.qty}</div>}
        </div>
      </div>

      <div className="field-row" style={{marginTop:8}}>
        <div>
          <label>Hourly price</label>
          <input placeholder="Hourly price" type="number" value={hourly} onChange={e=>setHourly(e.target.value)} />
        </div>
        <div>
          <label>Flat price</label>
          <input placeholder="Flat price" type="number" value={flat} onChange={e=>setFlat(e.target.value)} />
        </div>
      </div>

      <div style={{marginTop:10}}>
        <small className="muted">Set prices in your local currency. Leave blank or 0 for none.</small>
      </div>

      <div className="form-actions" style={{marginTop:12}}>
        <button className="button" type="submit">{equipment ? 'Save' : 'Add'}</button>
        {equipment && <button type="button" className="button secondary" onClick={() => { if(onCancel) onCancel(); }}>Cancel</button>}
      </div>
    </form>
  )
}
