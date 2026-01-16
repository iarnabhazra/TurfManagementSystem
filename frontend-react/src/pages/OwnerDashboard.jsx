import React, { useEffect, useState } from 'react'
import api from '../api'
import OwnerTurfForm from '../components/OwnerTurfForm'
import OwnerEquipmentForm from '../components/OwnerEquipmentForm'

export default function OwnerDashboard(){
  const [turfs, setTurfs] = useState([])
  const [selectedTurf, setSelectedTurf] = useState(null)
  const [equipment, setEquipment] = useState([])
  const [selectedEquipment, setSelectedEquipment] = useState(null)
  const [loading, setLoading] = useState(false)

  function load(){
    setLoading(true)
    api.owner.listTurfs().then(r=>setTurfs(r.data)).catch(()=>setTurfs([])).finally(()=>setLoading(false))
  }

  function loadEquipment(turfId){
    if (!turfId) { setEquipment([]); return }
    api.owner.listEquipment(turfId).then(r=>setEquipment(r.data)).catch(()=>setEquipment([]))
  }

  useEffect(()=>{ load() }, [])

  useEffect(()=>{
    if (selectedTurf) loadEquipment(selectedTurf.id)
    else setEquipment([])
  },[selectedTurf])
  return (
    <div className="page owner-dashboard">
      <h2>Owner dashboard</h2>
      <div className="grid" style={{gridTemplateColumns:'340px 1fr',gap:18}}>
        <aside>
          <div className="card">
            <h3>Your turfs</h3>
            <div>
              {loading && <div className="card">Loading...</div>}
              {!loading && turfs.map(t=> (
                <div key={t.id} className="item-card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:700}}>{t.name}</div>
                    <div className="small muted">{t.city} • {t.sport} • ${t.pricePerHour ?? '—'}/hr</div>
                  </div>
                  <div style={{display:'flex',gap:8}}>
                    <button className="button" onClick={() => { setSelectedTurf(t); setSelectedEquipment(null); }}>Manage</button>
                    <button className="button secondary" onClick={() => { if(confirm('Delete turf?')) api.owner.deleteTurf(t.id).then(()=>{ if(selectedTurf?.id===t.id) { setSelectedTurf(null); setSelectedEquipment(null); } load() }) }}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{marginTop:12}}>
              <button className="button" onClick={()=>setSelectedTurf(null)}>Create new turf</button>
            </div>
          </div>

          <div style={{height:18}} />

          <div className="card">
            <h3>Equipment</h3>
            <div>
              {!selectedTurf && <div className="small muted">Select a turf to view its equipment.</div>}
              {selectedTurf && equipment.map(eq=> (
                <div key={eq.id} className="item-card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div>
                    <div style={{fontWeight:700}}>{eq.name}</div>
                    <div className="small muted">{eq.description}</div>
                  </div>
                  <div style={{display:'flex',gap:8}}>
                    <button className="button" onClick={()=>setSelectedEquipment(eq)}>Edit</button>
                    <button className="button secondary" onClick={()=>{ if(confirm('Delete equipment?')) api.owner.deleteEquipment(eq.id).then(()=>loadEquipment(selectedTurf.id)) }}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{marginTop:12}}>
              <button className="button" onClick={()=>setSelectedEquipment(null)}>Create new equipment</button>
            </div>
          </div>
        </aside>

        <main>
          <div className="card">
            <h3 style={{marginBottom:12}}>{selectedTurf ? 'Edit turf' : 'Create turf'}</h3>
            <OwnerTurfForm turf={selectedTurf} onSaved={() => { setSelectedTurf(null); load(); }} />
          </div>

          <div style={{height:18}} />

          <div className="card">
            <h3 style={{marginBottom:12}}>{selectedEquipment ? 'Edit equipment' : 'Create equipment'}</h3>
            <OwnerEquipmentForm turfId={selectedTurf?.id} equipment={selectedEquipment} onSaved={() => { setSelectedEquipment(null); if(selectedTurf) loadEquipment(selectedTurf.id); }} onCancel={() => setSelectedEquipment(null)} />
          </div>
        </main>
      </div>
    </div>
  )
}

