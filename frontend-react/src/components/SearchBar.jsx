import React, { useState } from 'react'

export default function SearchBar({ onSearch }){
  const [city, setCity] = useState('')
  const [sport, setSport] = useState('')
  const [date, setDate] = useState('')

  function submit(e){ e.preventDefault(); onSearch({ city, sport, date }) }

  return (
    <form className="card" onSubmit={submit} style={{display:'flex',gap:8,alignItems:'center'}}>
      <input placeholder="City" value={city} onChange={e=>setCity(e.target.value)} />
      <input placeholder="Sport" value={sport} onChange={e=>setSport(e.target.value)} />
      <input type="date" value={date} onChange={e=>setDate(e.target.value)} />
      <button className="button" type="submit">Search</button>
    </form>
  )
}
