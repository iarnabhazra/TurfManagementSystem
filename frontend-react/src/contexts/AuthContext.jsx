import React, { createContext, useContext, useState, useEffect } from 'react'
import api from '../api'
import { useNavigate } from 'react-router-dom'

const AuthContext = createContext(null)

export function AuthProvider({ children }){
  // helper: decode a base64 JWT payload
  function decodeJwt(token){
    try{
      const parts = token.split('.')
      if (parts.length < 2) return null
      const payload = parts[1]
      const decoded = atob(payload.replace(/-/g,'+').replace(/_/g,'/'))
      return JSON.parse(decodeURIComponent(escape(decoded)))
    }catch(e){
      return null
    }
  }

  const [token, setToken] = useState(() => localStorage.getItem('tms_token'))
  const [user, setUser] = useState(() => {
    try {
      const storedToken = localStorage.getItem('tms_token')
      if (storedToken){
        const decoded = decodeJwt(storedToken)
        if (decoded) {
          return { userId: decoded.userId || decoded.sub || null, email: decoded.email || null, role: decoded.role || 'USER' }
        }
      }
      return JSON.parse(localStorage.getItem('tms_user') || 'null')
    } catch { return null }
  })
  const navigate = useNavigate()

  useEffect(()=>{
    if (token) localStorage.setItem('tms_token', token)
    else localStorage.removeItem('tms_token')
  },[token])

  useEffect(()=>{
    if (user) localStorage.setItem('tms_user', JSON.stringify(user))
    else localStorage.removeItem('tms_user')
  },[user])

  async function login(payload){
    const res = await api.login(payload)
    // expect { token, userId, email, role }
    const data = res.data
    setToken(data.token)
    // decode role from JWT so UI trusts token claim rather than server payload
    const decoded = decodeJwt(data.token)
    const role = (decoded && decoded.role) ? decoded.role : (data.role || 'USER')
    setUser({ userId: data.userId, email: data.email, role })
    return data
  }

  function decodeJwt(token){
    try{
      const parts = token.split('.')
      if (parts.length < 2) return null
      const payload = parts[1]
      const decoded = atob(payload.replace(/-/g,'+').replace(/_/g,'/'))
      return JSON.parse(decodeURIComponent(escape(decoded)))
    }catch(e){
      return null
    }
  }

  async function register(payload){
    // backend register currently returns a simple message.
    // Do not assume a token is returned; let user login after registering.
    const res = await api.register(payload)
    return res.data
  }

  async function registerOwner(payload){
    const res = await api.registerOwner(payload)
    return res.data
  }

  async function registerAdmin(payload){
    const res = await api.registerAdmin(payload)
    return res.data
  }

  function logout(){
    setToken(null)
    setUser(null)
    navigate('/')
  }

  const value = { user, token, login, logout, register, registerOwner, registerAdmin, isAuthenticated: !!token }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(){ return useContext(AuthContext) }
