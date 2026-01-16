import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function RegisterOwner(){
  const auth = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState(null)
  const [errors, setErrors] = useState({})

  async function submit(e){
    e.preventDefault(); setError(null)
    const newErrors = {}
    if (!email || !String(email).includes('@')) newErrors.email = 'Valid email required'
    if (!password || password.length < 6) newErrors.password = 'Password must be at least 6 characters'
    if (!name || name.trim() === '') newErrors.name = 'Owner/business name required'
    setErrors(newErrors)
    if (Object.keys(newErrors).length) return
    try{
      await auth.registerOwner({ username, email, password, name, phone })
      navigate('/login')
    }catch(err){ setError(err.response?.data?.message || 'Registration failed') }
  }

  return (
    <div className="card">
      <h3>Register as Owner</h3>
      <form className="form" onSubmit={submit}>
        <input placeholder="Username (optional)" value={username} onChange={e=>setUsername(e.target.value)} />
        <div>
          <input placeholder="Email" value={email} onChange={e=>{ setEmail(e.target.value); setErrors(s=>({ ...s, email: undefined })) }} />
          {errors.email && <div className="small form-error">{errors.email}</div>}
        </div>
        <div>
          <input placeholder="Password" type="password" value={password} onChange={e=>{ setPassword(e.target.value); setErrors(s=>({ ...s, password: undefined })) }} />
          {errors.password && <div className="small form-error">{errors.password}</div>}
        </div>
        <div>
          <input placeholder="Business / Owner name" value={name} onChange={e=>{ setName(e.target.value); setErrors(s=>({ ...s, name: undefined })) }} />
          {errors.name && <div className="small form-error">{errors.name}</div>}
        </div>
        <input placeholder="Phone" value={phone} onChange={e=>setPhone(e.target.value)} />
        <div className="form-actions">
          <button className="button" type="submit">Create owner account</button>
        </div>
        {error && <div className="small form-error">{error}</div>}
      </form>
    </div>
  )
}
