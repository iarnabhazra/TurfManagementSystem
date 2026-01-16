import React from 'react'
import { Link } from 'react-router-dom'

export default function VenueCard({ turf }){
  const price = (turf?.pricePerHour !== undefined && turf?.pricePerHour !== null && turf?.pricePerHour !== '')
    ? `₹${Number(turf.pricePerHour).toFixed(2)}/hr`
    : 'Price not set'

  return (
    <div className="card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
      <div>
        <h4>{turf.name}</h4>
        <div className="small">{turf.city} — {turf.sport}</div>
        <div className="small">Starting {price}</div>
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        <Link to={`/venue/${turf.id}`} className="button">Details</Link>
        <Link to={`/venue/${turf.id}`} className="button">Book</Link>
      </div>
    </div>
  )
}
