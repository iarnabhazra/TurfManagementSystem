import React, { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useNavigate, useLocation, Link } from 'react-router-dom'

export default function Login(){
  const auth = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [errors, setErrors] = useState({})
  const from = location.state?.from?.pathname || '/'

  async function submit(e){
    e.preventDefault()
    setError(null)
    // inline validation
    const newErrors = {}
    if (!email || !String(email).includes('@')) newErrors.email = 'Valid email required'
    if (!password) newErrors.password = 'Password required'
    setErrors(newErrors)
    if (Object.keys(newErrors).length) return
    try{
      await auth.login({ email, password })
      navigate(from, { replace: true })
    }catch(err){
      setError(err.response?.data?.message || 'Login failed')
    }
  }

  return (
    <div className="card">
      <h3>Login</h3>
      <form className="form" onSubmit={submit}>
        <div>
          <input placeholder="Email" value={email} onChange={e=>{ setEmail(e.target.value); setErrors(s=>({ ...s, email: undefined })) }} />
          {errors.email && <div className="small form-error">{errors.email}</div>}
        </div>
        <div>
          <input placeholder="Password" type="password" value={password} onChange={e=>{ setPassword(e.target.value); setErrors(s=>({ ...s, password: undefined })) }} />
          {errors.password && <div className="small form-error">{errors.password}</div>}
        </div>
        <div className="form-actions">
          <button className="button" type="submit">Login</button>
        </div>
        {error && <div className="small form-error">{error}</div>}
      </form>
      <div style={{marginTop:8}}>
        <span className="small">No account? </span><Link to="/register">Register</Link>
      </div>
    </div>
  )
}
