import React, { useState, useEffect } from 'react'
import api from '../api'
import SearchBar from '../components/SearchBar'
import ResultsList from '../components/ResultsList'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import marker2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

// fix default marker icons when using Vite + leaflet by providing correct URLs
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: marker2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

export default function Home(){
  const [turfs, setTurfs] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({ city:'', sport:'', date: null })

  useEffect(()=>{ load() }, [])

  function load(params){
    setLoading(true)
    api.listTurfs(params).then(r=>setTurfs(r.data)).catch(()=>setTurfs([])).finally(()=>setLoading(false))
  }

  function onSearch(newFilters){ setFilters(newFilters); load(newFilters) }

  const defaultCenter = [20.5937, 78.9629] // India center fallback
  // find first turf with lat & lng if present
  const markerPositions = turfs
    .filter(t => t && (t.lat || t.latitude || t.lng || t.longitude))
    .map(t => ({
      id: t.id,
      name: t.name,
      lat: t.lat || t.latitude,
      lng: t.lng || t.longitude,
      city: t.city
    }))
  const [geocodeCenter, setGeocodeCenter] = React.useState(null)

  // when there are no turf markers but a city filter is set, try geocoding the city
  useEffect(()=>{
    let active = true
    async function geocodeCity(){
      setGeocodeCenter(null)
      if (markerPositions.length > 0) return
      if (!filters?.city) return
      const q = encodeURIComponent(filters.city)
      try{
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${q}`)
        const data = await res.json()
        if (!active) return
        if (data && data.length > 0){
          const first = data[0]
          setGeocodeCenter({ lat: parseFloat(first.lat), lng: parseFloat(first.lon), display_name: first.display_name })
        }
      }catch(e){
        // ignore errors - keep geocodeCenter null
      }
    }
    geocodeCity()
    return ()=>{ active = false }
  },[filters?.city, markerPositions.length])

  return (
    <div>
      <SearchBar onSearch={onSearch} />
      <div className="grid">
        <div className="card">
          <h3>Search Results</h3>
          <ResultsList turfs={turfs} loading={loading} />
        </div>
        <div>
          <div className="card" style={{height:300, padding:0}}>
            {markerPositions.length > 0 ? (
              <MapContainer center={[markerPositions[0].lat, markerPositions[0].lng]} zoom={12} style={{height:'100%', width:'100%'}}>
                <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {markerPositions.map(m => (
                  <Marker key={m.id} position={[m.lat, m.lng]}>
                    <Popup>
                      <strong>{m.name}</strong><br />{m.city}
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            ) : geocodeCenter ? (
              <MapContainer center={[geocodeCenter.lat, geocodeCenter.lng]} zoom={10} style={{height:'100%', width:'100%'}}>
                <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <Marker position={[geocodeCenter.lat, geocodeCenter.lng]}>
                  <Popup>
                    <strong>{filters.city}</strong><br />{geocodeCenter.display_name}
                  </Popup>
                </Marker>
              </MapContainer>
            ) : (
              <div style={{padding:12}}>
                <div className="small">No turf coordinates available to render map.</div>
                <div className="small">If your turf records contain `lat`/`lng` or `latitude`/`longitude` fields the map will show markers automatically.</div>
                <div style={{height:12}} />
                <div className="small">Fallback center: India</div>
              </div>
            )}
          </div>
          <div style={{height:12}} />
          <div className="card small">Filters summary: {JSON.stringify(filters)}</div>
        </div>
      </div>
    </div>
  )
}
