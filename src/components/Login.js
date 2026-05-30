import { useState } from 'react'
import { supabase } from '../supabase'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.auth.signInWithPassword({ email, password })
    if (err) { setError('Incorrect email or password.'); setLoading(false); return }
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single()
    onLogin({ ...data.user, profile })
    setLoading(false)
  }

  return (
    <div style={pg}>
      <div style={card}>
        <div style={logo}>Cebu missions</div>
        <p style={sub}>Sign in to track your daily missions.</p>
        <form onSubmit={handleLogin} style={form}>
          <div style={field}>
            <label style={lbl}>Email</label>
            <input style={inp} type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="your@email.com" required/>
          </div>
          <div style={field}>
            <label style={lbl}>Password</label>
            <input style={inp} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password" required/>
          </div>
          {error && <p style={err}>{error}</p>}
          <button style={btn} type="submit" disabled={loading}>{loading?'Signing in…':'Sign in'}</button>
        </form>
      </div>
    </div>
  )
}

const pg={minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:'#f8f8f7',padding:'1rem'}
const card={background:'#fff',border:'1px solid #e5e5e3',borderRadius:12,padding:'2rem',width:'100%',maxWidth:380}
const logo={fontSize:22,fontWeight:500,marginBottom:6,color:'#1a1a1a'}
const sub={fontSize:14,color:'#888',marginBottom:'1.5rem'}
const form={display:'flex',flexDirection:'column',gap:16}
const field={display:'flex',flexDirection:'column',gap:6}
const lbl={fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'#999'}
const inp={padding:'10px 12px',border:'1px solid #e0e0de',borderRadius:8,fontSize:14,outline:'none',fontFamily:'inherit'}
const btn={padding:'11px',background:'#534AB7',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:500,cursor:'pointer',fontFamily:'inherit'}
const err={fontSize:13,color:'#c0392b',margin:0}
