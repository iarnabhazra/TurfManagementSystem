import React from 'react'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Venue from './pages/Venue'
import MyBookings from './pages/MyBookings'
import Admin from './pages/Admin'
import Reports from './pages/Reports'
import OwnerDashboard from './pages/OwnerDashboard'
import OwnerBookings from './pages/OwnerBookings'
import Login from './pages/Login'
import Register from './pages/Register'
import RegisterOwner from './pages/RegisterOwner'
import AdminCreate from './pages/AdminCreate'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import RequireAuth from './components/RequireAuth'
import RequireRole from './components/RequireRole'
import ForbiddenBanner from './components/ForbiddenBanner'

function Header(){
  const auth = useAuth()
  return (
    <header className="header card" style={{padding:'12px 16px',alignItems:'center'}}>
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <h2 style={{margin:0,fontSize:'1.05rem'}}>TMS</h2>
        <div className="small" style={{color:'var(--muted)'}}>Turf Booking</div>
      </div>

      <nav style={{display:'flex',alignItems:'center',gap:12}}>
        {/* Show Home link to unauthenticated users and to authenticated USERS */}
        {(!auth?.isAuthenticated || auth.user?.role === 'USER') && (
          <>
            <Link to="/" className="nav-link">Home</Link>
          </>
        )}
        {auth?.isAuthenticated ? (
          <>
            <Link to="/my-bookings" className="nav-link">My Bookings</Link>
            {auth.user?.role === 'OWNER' && (
              <>
                <Link to="/owner" className="nav-link">Owner</Link>
                <Link to="/owner/bookings" className="nav-link">Bookings</Link>
              </>
            )}
            {auth.user?.role === 'ADMIN' && <Link to="/admin" className="nav-link">Admin</Link>}
            <div style={{display:'flex',alignItems:'center',gap:8,marginLeft:8}}>
              <span className="small" style={{opacity:.9}}>{auth.user?.email}</span>
              <button className="button" onClick={() => auth.logout()}>Logout</button>
            </div>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="nav-link">Register</Link>
            <Link to="/register-owner" className="nav-link">Register as Owner</Link>
          </>
        )}
      </nav>
    </header>
  )
}

export default function App(){
  return (
    <AuthProvider>
      <div className="app">
        <ForbiddenBanner />
        <Header />

        <Routes>
          {/* Role-based root: owners -> /owner, others -> Home (public or authenticated) */}
          <Route path="/" element={<RoleRoot />} />
          <Route path="/home" element={<Home/>} />
          <Route path="/venue/:id" element={<Venue/>} />
          <Route path="/login" element={<Login/>} />
          <Route path="/register" element={<Register/>} />
          <Route path="/register-owner" element={<RegisterOwner/>} />
          <Route path="/my-bookings" element={<RequireAuth><MyBookings/></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth><Admin/></RequireAuth>} />
          <Route path="/reports" element={<RequireAuth><Reports/></RequireAuth>} />
          <Route path="/owner" element={<RequireAuth><OwnerDashboard/></RequireAuth>} />
          <Route path="/owner/bookings" element={<RequireAuth><OwnerBookings/></RequireAuth>} />
          <Route path="/admin/create" element={<RequireAuth><RequireRole role={'ADMIN'}><AdminCreate/></RequireRole></RequireAuth>} />
        </Routes>
      </div>
    </AuthProvider>
  )
}

function RoleRoot(){
  const auth = useAuth()
  // If owner, redirect to owner dashboard. Otherwise show Home.
  if (auth?.isAuthenticated && auth.user?.role === 'OWNER'){
    return <Navigate to="/owner" replace />
  }
  // show Home to unauthenticated or other roles (USER, ADMIN)
  return <Home />
}
