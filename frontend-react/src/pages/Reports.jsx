import React, { useEffect, useState } from 'react'
import api from '../api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, LineChart, Line, Legend } from 'recharts'

export default function Reports(){
  const [start, setStart] = useState(new Date().toISOString().slice(0,10))
  const [end, setEnd] = useState(new Date().toISOString().slice(0,10))
  const [utilData, setUtilData] = useState([])
  const [revData, setRevData] = useState([])
  const [msg, setMsg] = useState(null)
  const [groupBy, setGroupBy] = useState('day')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(14)

  // feature flag (Vite): set VITE_ENABLE_REPORTS=false to hide the page
  const featureEnabled = typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_ENABLE_REPORTS ?? 'true') !== 'false' : true

  async function load(){
    try{
      const u = await api.admin.reportUtilization(start)
      const per = u.data?.perTurf || []
      // format for chart
      setUtilData(per.map(p => ({ name: p.turfName || `Turf ${p.turfId}`, utilization: p.utilizationPct || 0 })))
    }catch(e){ setMsg('Failed to load utilization') }
    try{
      const s = start + 'T00:00:00Z'
      const e = end + 'T23:59:59Z'
      const r = await api.admin.reportRevenue({ start: s, end: e, groupBy })
      const by = r.data?.by || {}
      const chart = Object.keys(by).sort().map(k => ({ date: k, revenue: by[k] }))
      setRevData(chart)
    }catch(e){ setMsg('Failed to load revenue') }
  }

  useEffect(()=>{ load() },[start,end])

  if(!featureEnabled){
    return (
      <div>
        <h3>Reports</h3>
        <div className="small">Reports are disabled (feature flag).</div>
      </div>
    )
  }

  return (
    <div>
      <h3>Reports</h3>
      <div style={{display:'flex',gap:12}}>
        <div className="card" style={{padding:12,width:600}}>
          <h4>Utilization (per turf)</h4>
          <label>Day <input type="date" value={start} onChange={e=>setStart(e.target.value)} /></label>
          <div style={{height:8}} />
          <button className="button" onClick={load}>Refresh</button>
          <button className="button" style={{marginLeft:8}} onClick={()=>exportCsv(utilData, 'utilization.csv')}>Export CSV</button>
          <div style={{height:12}} />
          <div style={{width:'100%',height:300}}>
            <ResponsiveContainer>
              <BarChart data={utilData} margin={{right:30,left:0}}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(v)=>`${v}%`} />
                <Legend />
                <Bar dataKey="utilization" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card" style={{padding:12,width:600}}>
          <h4>Revenue</h4>
          <div style={{display:'flex',gap:8,alignItems:'center'}}>
            <label>Start <input type="date" value={start} onChange={e=>setStart(e.target.value)} /></label>
            <label>End <input type="date" value={end} onChange={e=>setEnd(e.target.value)} /></label>
            <label style={{marginLeft:8}}>Group by
              <select value={groupBy} onChange={e=>{ setGroupBy(e.target.value); setPage(0); }} style={{marginLeft:6}}>
                <option value="day">Day</option>
                <option value="turf">Turf</option>
              </select>
            </label>
            <button className="button" onClick={load}>Refresh</button>
            <button className="button" style={{marginLeft:8}} onClick={()=>exportCsv(revData, 'revenue.csv')}>Export CSV</button>
          </div>
          <div style={{height:8}} />
          <div style={{width:'100%',height:300}}>
            <ResponsiveContainer>
              <LineChart data={pagedRevData(revData, page, pageSize)}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey={groupBy === 'day' ? 'date' : 'name'} />
                <YAxis />
                <Tooltip formatter={(v)=>`$${(v||0).toFixed(2)}`} />
                <Legend />
                <Line type="monotone" dataKey={groupBy === 'day' ? 'revenue' : 'revenue'} stroke="#82ca9d" />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:8,marginTop:8}}>
            <label>Page size:
              <select value={pageSize} onChange={e=>{ setPageSize(Number(e.target.value)); setPage(0); }} style={{marginLeft:6}}>
                <option value={7}>7</option>
                <option value={14}>14</option>
                <option value={30}>30</option>
              </select>
            </label>
            <div style={{flex:1}} />
            <button className="button" disabled={page<=0} onClick={()=>setPage(p=>Math.max(0,p-1))}>Prev</button>
            <button className="button" disabled={(page+1)*pageSize >= revData.length} onClick={()=>setPage(p=>p+1)}>Next</button>
          </div>
        </div>
      </div>
      {msg && <div className="small">{msg}</div>}
    </div>
  )
}

function exportCsv(arr, filename = 'export.csv'){
  if(!arr || !arr.length) return
  // determine headers from keys of first object
  const keys = Object.keys(arr[0])
  const lines = [keys.join(',')]
  for(const r of arr){
    const vals = keys.map(k => {
      const v = r[k]
      if(v === null || v === undefined) return ''
      // escape quotes
      const text = typeof v === 'object' ? JSON.stringify(v) : String(v)
      return `"${text.replace(/"/g,'""')}"`
    })
    lines.push(vals.join(','))
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function pagedRevData(arr, page, pageSize){
  if(!arr) return []
  const start = page * pageSize
  return arr.slice(start, start + pageSize)
}
