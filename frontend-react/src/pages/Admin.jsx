// Clean Admin page with map picker and turf editor
import React, { useEffect, useState } from 'react'
import api from '../api'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import marker2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: marker2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

export default function Admin(){
  const [kpis, setKpis] = useState(null)
  const [turfs, setTurfs] = useState([])
  const [selectedTurfId, setSelectedTurfId] = useState(null)
  const [editing, setEditing] = useState(null)
  const [statusMsg, setStatusMsg] = useState(null)

  useEffect(()=>{ api.getKpis().then(r=>setKpis(r.data)).catch(()=>setKpis({ todayRevenue:0, utilization:0 })) },[])
  useEffect(()=>{ api.listTurfs().then(r=>setTurfs(r.data || [])).catch(()=>setTurfs([])) },[])

  useEffect(()=>{
    if (!selectedTurfId) return
    setStatusMsg(null)
    api.getTurf(selectedTurfId).then(r=>{
      const t = r.data
      setEditing({ id: t.id, name: t.name, city: t.city, lat: t.lat ?? t.latitude ?? '', lng: t.lng ?? t.longitude ?? '', pricePerHour: t.pricePerHour ?? '' })
    }).catch(()=>{ setEditing(null); setStatusMsg('Failed to load turf details') })
  },[selectedTurfId])

  return (
    <div>
      <h3>Admin Dashboard (placeholder)</h3>
      <div style={{display:'flex',gap:12}}>
        <div className="card">Today's revenue<br/><strong>₹{kpis?.todayRevenue ?? 'N/A'}</strong></div>
        <div className="card">Utilization<br/><strong>{kpis?.utilization ?? 'N/A'}%</strong></div>
        <div className="card">Cancellation rate<br/><strong>{kpis?.cancellationRate ?? 'N/A'}%</strong></div>
      </div>

      <div style={{height:20}} />
      <h4>Turf Editor (add coordinates)</h4>
      <div style={{display:'flex', gap:12, alignItems:'flex-start'}}>
        <div style={{minWidth:240}}>
          <div className="small">Select turf:</div>
          <select value={selectedTurfId ?? ''} onChange={e=>setSelectedTurfId(e.target.value || null)} style={{width:'100%'}}>
            <option value="">-- select --</option>
            {turfs.map(t=> <option key={t.id} value={t.id}>{t.name} — {t.city}</option>)}
          </select>
        </div>
        <div style={{flex:1}}>
          {editing ? (
            <div className="form" style={{padding:0}}>
              <div style={{display:'grid', gridTemplateColumns:'140px 1fr', gap:8, alignItems:'center'}}>
                <div className="small">Name</div><div>{editing.name}</div>
                <div className="small">City</div><div>{editing.city}</div>
                <div className="small">Price / hour</div><div><input type="number" step="0.01" value={editing.pricePerHour} onChange={e=>setEditing({...editing, pricePerHour: e.target.value})} style={{width:'100%'}}/></div>
                <div className="small">Latitude</div><div><input value={editing.lat} onChange={e=>setEditing({...editing, lat: e.target.value})} style={{width:'100%'}}/></div>
                <div className="small">Longitude</div><div><input value={editing.lng} onChange={e=>setEditing({...editing, lng: e.target.value})} style={{width:'100%'}}/></div>
                <div />
                <div style={{gridColumn:'1 / -1'}}>
                  <small>Or pick on map:</small>
                  <div style={{height:250, marginTop:8}}>
                    <MapPicker lat={editing.lat} lng={editing.lng} onChange={(lat,lng)=>setEditing({...editing, lat: String(lat), lng: String(lng)})} />
                  </div>
                </div>
              </div>
              <div />
              <div className="form-actions">
                <button onClick={async ()=>{
                  setStatusMsg(null)
                  try{
                    const payload = { name: editing.name, city: editing.city }
                    if (editing.pricePerHour !== '' && editing.pricePerHour != null) payload.pricePerHour = parseFloat(editing.pricePerHour)
                    if (editing.lat !== '') payload.lat = parseFloat(editing.lat)
                    if (editing.lng !== '') payload.lng = parseFloat(editing.lng)
                    await api.admin.updateTurf(editing.id, payload)
                    setStatusMsg('Saved successfully')
                    const r = await api.listTurfs()
                    setTurfs(r.data || [])
                  }catch(err){ setStatusMsg('Save failed: ' + (err?.response?.data?.message || err.message)) }
                }}>Save</button>
                <button className="button secondary" onClick={()=>{ setSelectedTurfId(null); setEditing(null); setStatusMsg(null) }}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="small">Select a turf to edit coordinates.</div>
          )}
          {statusMsg && <div style={{marginTop:8}} className="muted">{statusMsg}</div>}
        </div>
      </div>
    </div>
  )
}

function MapPicker({ lat, lng, onChange }){
  const defaultCenter = [20.5937, 78.9629]
  const pos = (lat !== '' && lng !== '') ? [parseFloat(lat), parseFloat(lng)] : null
  const [map, setMap] = useState(null)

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
    <div style={{position:'relative', height:'100%'}}>
      <MapContainer center={pos || defaultCenter} zoom={pos ? 12 : 5} style={{height:'100%', width:'100%'}} whenCreated={setMap}>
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
        <button className="button secondary" onClick={() => {
          if (!map) return
          if (!navigator.geolocation) return
          navigator.geolocation.getCurrentPosition((p) => {
            const ll = [p.coords.latitude, p.coords.longitude]
            try { map.setView(ll, 13) } catch(e){}
            if (onChange) onChange(ll[0], ll[1])
          }, () => {})
        }}>Center on me</button>
      </div>
    </div>
  )
}
