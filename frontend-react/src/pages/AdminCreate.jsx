import React, { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'
import api, { bootstrapAvailable, adminExists } from '../api'

export default function AdminCreate(){
  const auth = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [bootstrapEnabled, setBootstrapEnabled] = useState(false)
  const [bootstrapResult, setBootstrapResult] = useState(null)
  const [adminExists, setAdminExists] = useState(false)

  useEffect(()=>{
    // probe whether backend bootstrap endpoint exists (dev-only)
    bootstrapAvailable().then(ok => setBootstrapEnabled(ok))
    // check if an admin user already exists (dev-only helpful indicator)
    adminExists().then(ex => setAdminExists(!!ex)).catch(()=>{})
  },[])

  async function submit(e){
    e.preventDefault(); setError(null); setMessage(null)
    const newErrors = {}
    if (!email || !String(email).includes('@')) newErrors.email = 'Valid email required'
    if (!password || password.length < 6) newErrors.password = 'Password must be at least 6 characters'
    setErrors(newErrors)
    if (Object.keys(newErrors).length) return
    try{
      const res = await auth.registerAdmin({ username, email, password })
      setMessage(res.message || 'admin created')
    }catch(err){ setError(err.response?.data?.message || 'Create admin failed') }
  }

  async function handleBootstrap(e){
    e.preventDefault(); setBootstrapResult(null)
    try{
      const res = await api.admin.bootstrapAdmin({ username, email, password })
      setBootstrapResult({ ok: true, message: res.data?.message || 'admin created', userId: res.data?.userId })
    }catch(err){
      setBootstrapResult({ ok: false, message: err.response?.data?.message || err.message })
    }
  }

  if (!auth?.isAuthenticated || auth.user?.role !== 'ADMIN'){
    return <div className="card"><h3>Admin Creation</h3><div className="small">Only admins can create new admins.</div></div>
  }

  return (
    <div className="card">
      <h3>Create Admin User</h3>
      <form className="form" onSubmit={submit}>
        <input placeholder="Username (optional)" value={username} onChange={e=>setUsername(e.target.value)} />
        <div>
          <input placeholder="Email" value={email} onChange={e=>{ setEmail(e.target.value); setErrors(s=>({ ...s, email: undefined })) }} />
          {errors?.email && <div className="small form-error">{errors.email}</div>}
        </div>
        <div>
          <input placeholder="Password" type="password" value={password} onChange={e=>{ setPassword(e.target.value); setErrors(s=>({ ...s, password: undefined })) }} />
          {errors?.password && <div className="small form-error">{errors.password}</div>}
        </div>
        <div className="form-actions">
          <button className="button" type="submit">Create admin</button>
        </div>
        {message && <div className="small" style={{color:'green'}}>{message}</div>}
        {error && <div className="small form-error">{error}</div>}
      </form>

      {bootstrapEnabled && (
        <div style={{marginTop:18}}>
          <h4>Bootstrap Admin (dev only)</h4>
          <div className="small">Backend bootstrap endpoint detected. Use this to create the first admin if none exists.</div>
          {adminExists ? <div className="small" style={{color:'green'}}>An admin user already exists.</div> : <div className="small" style={{color:'orange'}}>No admin user found.</div>}
          <form className="form" onSubmit={handleBootstrap} style={{marginTop:8}}>
            <input placeholder="Bootstrap username" value={username} onChange={e=>setUsername(e.target.value)} />
            <input placeholder="Bootstrap email" value={email} onChange={e=>setEmail(e.target.value)} />
            <input placeholder="Bootstrap password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
            <div className="form-actions">
              <button className="button" type="submit" disabled={adminExists}>Create initial admin</button>
            </div>
          </form>
          {bootstrapResult && (
            <div className="small" style={{color: bootstrapResult.ok ? 'green' : 'red', marginTop:8}}>{bootstrapResult.message}</div>
          )}
        </div>
      )}
    </div>
  )
}
