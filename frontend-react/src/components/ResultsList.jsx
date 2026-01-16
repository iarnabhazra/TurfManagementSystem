import React from 'react'
import VenueCard from './VenueCard'

export default function ResultsList({ turfs, loading }){
  if (loading) return <div className="card">Loading...</div>
  if (!turfs || turfs.length===0) return <div className="card">No results</div>
  return (
    <div className="list">
      {turfs.map(t=> <VenueCard key={t.id} turf={t} />)}
    </div>
  )
}
