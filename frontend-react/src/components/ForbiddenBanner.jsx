import React, { useEffect, useState } from 'react'

export default function ForbiddenBanner(){
  const [msg, setMsg] = useState(null)
  useEffect(()=>{
    function onForbidden(e){ setMsg(e.detail?.message || 'You are not authorized to access this resource.') }
    window.addEventListener('tms:forbidden', onForbidden)
    const id = setTimeout(()=>setMsg(null), 10000)
    return ()=>{ window.removeEventListener('tms:forbidden', onForbidden); clearTimeout(id) }
  },[])
  if (!msg) return null
  return (
    <div style={{background:'#ffe6e6',color:'#900',padding:8,textAlign:'center'}}>{msg}</div>
  )
}
