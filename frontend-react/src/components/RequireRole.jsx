import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

export default function RequireRole({ role, children }){
  const auth = useAuth()
  if (!auth?.isAuthenticated) return <Navigate to="/login" replace />
  if (auth.user?.role !== role) return <div className="card"><h3>Forbidden</h3><div className="small">You do not have permission to view this page.</div></div>
  return children
}
