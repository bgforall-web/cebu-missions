import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import Login from './components/Login'
import StudentView from './components/StudentView'
import AdminView from './components/AdminView'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', session.user.id).single()
        setUser({ ...session.user, profile })
      }
      setLoading(false)
    })
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    setUser(null)
  }

  if (loading) return <div style={center}>Loading…</div>
  if (!user) return <Login onLogin={setUser} />
  if (user.profile?.role === 'admin') return <AdminView user={user} onLogout={handleLogout} />
  return <StudentView user={user} onLogout={handleLogout} />
}

const center = { display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'#999', fontFamily:'system-ui,sans-serif' }
