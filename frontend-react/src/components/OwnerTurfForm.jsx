import React, { useState, useEffect } from 'react'
import api from '../api'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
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

export default function OwnerTurfForm({ turf, onSaved }){
  const [name, setName] = useState(turf?.name || '')
  const [city, setCity] = useState(turf?.city || '')
  const [sport, setSport] = useState(turf?.sport || '')
  const [address, setAddress] = useState(turf?.address || '')
  const [lat, setLat] = useState(turf?.lat ?? turf?.latitude ?? '')
  const [lng, setLng] = useState(turf?.lng ?? turf?.longitude ?? '')
  const [amenities, setAmenities] = useState(turf?.amenities || '')
  const [pricePerHour, setPricePerHour] = useState(turf?.pricePerHour ?? '')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(()=>{
    setName(turf?.name || '')
    setCity(turf?.city || '')
    setSport(turf?.sport || '')
    setAddress(turf?.address || '')
    setLat(turf?.lat ?? turf?.latitude ?? '')
    setLng(turf?.lng ?? turf?.longitude ?? '')
    setAmenities(turf?.amenities || '')
    setPricePerHour(turf?.pricePerHour ?? '')
  },[turf])

  function submit(e){
    e.preventDefault(); setLoading(true)
    // validate all fields
    const newErrors = {}
    if (!name || String(name).trim() === '') newErrors.name = 'Name is required'
    if (!city || String(city).trim() === '') newErrors.city = 'City is required'
    if (!sport || String(sport).trim() === '') newErrors.sport = 'Sport is required'
    if (pricePerHour !== '' && isNaN(Number(pricePerHour))) newErrors.pricePerHour = 'Price must be a number'
    if (lat !== '' && isNaN(Number(lat))) newErrors.lat = 'Latitude must be a number'
    if (lng !== '' && isNaN(Number(lng))) newErrors.lng = 'Longitude must be a number'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) { setLoading(false); return }
    const payload = { name, city, sport, address, amenities }
    if (lat !== '') payload.lat = Number(lat)
    if (lng !== '') payload.lng = Number(lng)
    if (pricePerHour !== '' && pricePerHour != null) payload.pricePerHour = Number(pricePerHour)
    const op = turf ? api.owner.updateTurf(turf.id, payload) : api.owner.createTurf(payload)
    op.then(()=>{ if(onSaved) onSaved() }).catch(err=> alert(err.response?.data?.message || 'Save failed')).finally(()=>setLoading(false))
  }

  function MapPicker({ lat, lng, onChange }){
    const defaultCenter = [20.5937, 78.9629]
    const pos = (lat !== '' && lng !== '') ? [parseFloat(lat), parseFloat(lng)] : null

    function ClickHandler(){
      useMapEvents({
        click(e){
          const { lat, lng } = e.latlng
          if (onChange) onChange(lat, lng)
        }
      })
      return null
    }

    return (
      <div style={{position:'relative', height:250}} className="map-container">
        <MapContainer center={pos || defaultCenter} zoom={pos ? 12 : 5} style={{height:'100%', width:'100%'}}>
          <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickHandler />
          {pos && (
            <Marker position={pos} draggable={true} eventHandlers={{
              dragend: (e) => {
                const p = e.target.getLatLng()
                if (onChange) onChange(p.lat, p.lng)
              }
            }}>
              <Popup>Selected position (drag to adjust)</Popup>
            </Marker>
          )}
        </MapContainer>
        <div style={{position:'absolute', top:8, right:8, zIndex:1000}}>
          <button type="button" className="button secondary" onClick={() => {
            if (!navigator.geolocation) return
            navigator.geolocation.getCurrentPosition((p) => {
              const ll = [p.coords.latitude, p.coords.longitude]
              try { /* find map via DOM and set view if needed */ } catch(e){}
              if (onChange) onChange(ll[0], ll[1])
            }, () => {})
          }}>Center on me</button>
        </div>
      </div>
    )
  }

  return (
    <form className="form card" onSubmit={submit} style={{padding:16}}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 220px',gap:12,alignItems:'start'}}>
        <div>
          <label>Turf name</label>
          <input placeholder="Turf name" value={name} onChange={e=>setName(e.target.value)} />
        </div>

        <div>
          <label>Price / hour</label>
          <input type="number" step="0.01" placeholder="e.g. 25.00" value={pricePerHour} onChange={e=>{ setPricePerHour(e.target.value); setErrors(s=>({ ...s, pricePerHour: undefined })) }} />
          {errors.pricePerHour && <div className="small form-error">{errors.pricePerHour}</div>}
        </div>
      </div>

      <div className="field-row" style={{marginTop:6}}>
        <div>
          <label>City</label>
          <input placeholder="City" value={city} onChange={e=>setCity(e.target.value)} />
        </div>
        <div>
          <label>Sport</label>
          <input placeholder="Sport" value={sport} onChange={e=>setSport(e.target.value)} />
        </div>
      </div>

      <label style={{marginTop:6}}>
        Address
        <input placeholder="Address" value={address} onChange={e=>setAddress(e.target.value)} />
      </label>

      <label>
        Amenities (JSON or comma list)
        <input placeholder="e.g. lights,parking" value={amenities} onChange={e=>setAmenities(e.target.value)} />
        <div className="small muted">Example: <code>"lights,parking"</code> or JSON <code>["lights","parking"]</code></div>
      </label>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12,marginTop:6}}>
        <div>
          <label>Latitude</label>
          <input placeholder="Latitude" value={lat} onChange={e=>setLat(e.target.value)} />
          {errors.lat && <div className="small form-error">{errors.lat}</div>}
        </div>
        <div>
          <label>Longitude</label>
          <input placeholder="Longitude" value={lng} onChange={e=>setLng(e.target.value)} />
          {errors.lng && <div className="small form-error">{errors.lng}</div>}
        </div>
      </div>

      <div style={{marginTop:10}}>
        <small className="muted">Pick coordinates on map (click to set, drag marker to adjust)</small>
        <div style={{height:12}} />
        <MapPicker lat={lat} lng={lng} onChange={(a,b)=>{ setLat(String(a)); setLng(String(b)) }} />
      </div>

      <div className="form-actions" style={{marginTop:12}}>
        <button className="button" type="submit" disabled={loading}>{turf ? 'Update Turf' : 'Create Turf'}</button>
        {turf && <button type="button" className="button secondary" onClick={()=>{
          // reset to original values
          setName(turf.name||''); setCity(turf.city||''); setSport(turf.sport||''); setAddress(turf.address||''); setAmenities(turf.amenities||''); setPricePerHour(turf.pricePerHour ?? ''); setLat(turf.lat??''); setLng(turf.lng??'')
        }}>Reset</button>}
      </div>
    </form>
  )
}
