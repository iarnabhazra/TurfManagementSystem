import React, { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api'
import BookingWizard from '../components/BookingWizard'

export default function Venue(){
  const { id } = useParams()
  const [turf, setTurf] = useState(null)
  const [equipment, setEquipment] = useState([])

  useEffect(()=>{
    api.getTurf(id).then(r=>setTurf(r.data)).catch(()=>setTurf(null))
    api.getEquipmentByTurf(id).then(r=>setEquipment(r.data)).catch(()=>setEquipment([]))
  },[id])

  if (!turf) return <div className="card">Loading venue...</div>

  return (
    <div className="grid">
      <div className="card">
        <h3>{turf.name}</h3>
        <p className="small">{turf.city} — {turf.address}</p>
        <p>Price: { (turf?.pricePerHour !== undefined && turf?.pricePerHour !== null && turf?.pricePerHour !== '') ? `₹${Number(turf.pricePerHour).toFixed(2)}/hour` : 'Price not set' }</p>
        <p className="small">{turf.sport}</p>
        <div style={{height:12}} />
        <BookingWizard turf={turf} equipments={equipment} />
      </div>
      <aside>
        <div className="card">Gallery placeholder</div>
        <div style={{height:12}} />
        <div className="card">Amenities & policies</div>
      </aside>
    </div>
  )
}
