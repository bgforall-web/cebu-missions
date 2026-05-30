import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { DAY_SHORT, CATEGORIES, DEFAULT_MISSIONS } from '../data'

const P = '#534AB7'
function pct(done, total) { return total ? Math.round((done / total) * 100) : 0 }
function initials(name) { return (name||'').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2) }

export default function AdminView({ user, onLogout }) {
  const [tab, setTab] = useState('students')
  const [students, setStudents] = useState([])
  const [missions, setMissions] = useState([])
  const [allProgress, setAllProgress] = useState([])
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPass, setNewPass] = useState('')
  const [newMissionText, setNewMissionText] = useState('')
  const [newMissionCat, setNewMissionCat] = useState('Communication')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    const { data: profs } = await supabase.from('profiles').select('*').eq('role', 'student')
    const { data: ms } = await supabase.from('missions').select('*').order('category').order('created_at')
    const { data: pr } = await supabase.from('progress').select('*')
    setStudents(profs || [])
    setMissions(ms || [])
    setAllProgress(pr || [])
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  async function createStudent() {
    setError(''); setSuccess('')
    if (!newName.trim() || !newEmail.trim() || !newPass.trim()) { setError('All fields are required.'); return }
    const res = await fetch('/api/create-student', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName.trim(), email: newEmail.trim(), password: newPass.trim() })
    })
    const json = await res.json()
    if (!res.ok) { setError(json.error || 'Failed to create student.'); return }
    setSuccess(`Account created for ${newName}.`)
    setNewName(''); setNewEmail(''); setNewPass('')
    loadData()
  }

  async function deleteMission(id) {
    await supabase.from('missions').delete().eq('id', id)
    loadData()
  }

  async function addMission() {
    if (!newMissionText.trim()) return
    await supabase.from('missions').insert({ category: newMissionCat, text: newMissionText.trim() })
    setNewMissionText('')
    loadData()
  }

  async function resetToDefaults() {
    await supabase.from('missions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    await supabase.from('missions').insert(DEFAULT_MISSIONS)
    loadData()
  }

  function getStudentStats(studentId) {
    const pr = allProgress.filter(p => p.user_id === studentId)
    return DAY_SHORT.map((_, i) => {
      const dayDone = pr.filter(p => p.day_index === i && p.done).length
      return pct(dayDone, missions.length)
    })
  }

  if (loading) return <div style={centerStyle}>Loading…</div>

  return (
    <div style={wrap}>
      <div style={navBar}>
        <div style={navTitle}>Teacher dashboard</div>
        <button style={btnSm} onClick={onLogout}>Sign out</button>
      </div>

      <div style={tabRow}>
        {['students','missions'].map(t => (
          <button key={t} style={{...tabBtn, background:tab===t?P:'transparent', color:tab===t?'#fff':'#666', borderColor:tab===t?P:'#e0e0de'}} onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'students' && (
        <div>
          <div style={sectionTitle}>All students</div>
          {students.length === 0 && <p style={muted}>No students yet. Add one below.</p>}
          {students.map(s => {
            const stats = getStudentStats(s.id)
            const overall = Math.round(stats.reduce((a,b)=>a+b,0)/5)
            return (
              <div key={s.id} style={studentCard}>
                <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
                  <div style={avatar}>{initials(s.name)}</div>
                  <div style={{flex:1}}>
                    <div style={sName}>{s.name}</div>
                    <div style={sEmail}>{s.email}</div>
                  </div>
                  <span style={{...pill,background:'#EEEDFE',color:'#3C3489'}}>{overall}% overall</span>
                </div>
                <div style={statGrid}>
                  {DAY_SHORT.map((d,i)=>(
                    <div key={d} style={statCell}>
                      <div style={statDay}>{d}</div>
                      <div style={{fontSize:14,fontWeight:500,color:'#1a1a1a'}}>{stats[i]}%</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}

          <div style={{...sectionTitle,marginTop:'1.5rem'}}>Add student</div>
          <div style={formCard}>
            <div style={fieldRow}>
              <div style={field}>
                <label style={lbl}>Name</label>
                <input style={inp} value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Student name"/>
              </div>
              <div style={field}>
                <label style={lbl}>Email</label>
                <input style={inp} type="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)} placeholder="student@email.com"/>
              </div>
              <div style={field}>
                <label style={lbl}>Password</label>
                <input style={inp} type="text" value={newPass} onChange={e=>setNewPass(e.target.value)} placeholder="Initial password"/>
              </div>
            </div>
            {error && <p style={errTxt}>{error}</p>}
            {success && <p style={successTxt}>{success}</p>}
            <button style={btnPrimary} onClick={createStudent}>Create account</button>
          </div>
        </div>
      )}

      {tab === 'missions' && (
        <div>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'0.75rem'}}>
            <div style={sectionTitle}>All missions</div>
            <button style={{...btnSm,fontSize:12}} onClick={resetToDefaults}>Reset to defaults</button>
          </div>
          {CATEGORIES.concat(missions.some(m=>!CATEGORIES.includes(m.category))?['Custom']:[]).map(cat => {
            const catMs = missions.filter(m=>m.category===cat)
            if (!catMs.length) return null
            return (
              <div key={cat} style={{marginBottom:'1rem'}}>
                <div style={catHeader}>{cat}</div>
                <div style={{display:'flex',flexDirection:'column',gap:6}}>
                  {catMs.map(m=>(
                    <div key={m.id} style={mRow}>
                      <span style={mLabel}>{m.text}</span>
                      <button style={delBtn} onClick={()=>deleteMission(m.id)}>Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}

          <div style={{...sectionTitle,marginTop:'1.5rem'}}>Add mission</div>
          <div style={formCard}>
            <div style={fieldRow}>
              <div style={field}>
                <label style={lbl}>Category</label>
                <select style={inp} value={newMissionCat} onChange={e=>setNewMissionCat(e.target.value)}>
                  {CATEGORIES.map(c=><option key={c}>{c}</option>)}
                  <option>Custom</option>
                </select>
              </div>
              <div style={{...field,flex:2}}>
                <label style={lbl}>Mission</label>
                <input style={inp} value={newMissionText} onChange={e=>setNewMissionText(e.target.value)} placeholder="Describe the mission"/>
              </div>
            </div>
            <button style={btnPrimary} onClick={addMission}>Add mission</button>
          </div>
        </div>
      )}
    </div>
  )
}

const wrap={maxWidth:680,margin:'0 auto',padding:'1rem'}
const navBar={display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'1.25rem',paddingBottom:'1rem',borderBottom:'1px solid #e5e5e3'}
const navTitle={fontSize:16,fontWeight:500,color:'#1a1a1a'}
const tabRow={display:'flex',gap:6,marginBottom:'1.5rem'}
const tabBtn={padding:'7px 16px',border:'1px solid #e0e0de',borderRadius:8,fontSize:13,cursor:'pointer',fontFamily:'inherit',fontWeight:500}
const sectionTitle={fontSize:15,fontWeight:500,color:'#1a1a1a',marginBottom:'0.75rem'}
const studentCard={background:'#fff',border:'1px solid #e5e5e3',borderRadius:10,padding:'1rem',marginBottom:10}
const avatar={width:36,height:36,borderRadius:'50%',background:'#EEEDFE',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:500,color:'#3C3489',flexShrink:0}
const sName={fontSize:14,fontWeight:500,color:'#1a1a1a'}
const sEmail={fontSize:12,color:'#aaa'}
const statGrid={display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6}
const statCell={background:'#fafaf9',borderRadius:8,padding:'8px',textAlign:'center',border:'1px solid #e5e5e3'}
const statDay={fontSize:10,color:'#aaa',marginBottom:2}
const pill={fontSize:12,fontWeight:500,padding:'3px 10px',borderRadius:20}
const formCard={background:'#fafaf9',border:'1px solid #e5e5e3',borderRadius:10,padding:'1rem',display:'flex',flexDirection:'column',gap:12}
const fieldRow={display:'flex',gap:12,flexWrap:'wrap'}
const field={display:'flex',flexDirection:'column',gap:6,flex:1,minWidth:140}
const lbl={fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'#999'}
const inp={padding:'9px 12px',border:'1px solid #e0e0de',borderRadius:8,fontSize:14,outline:'none',fontFamily:'inherit',width:'100%',boxSizing:'border-box'}
const btnSm={padding:'7px 14px',border:'1px solid #e0e0de',borderRadius:8,background:'transparent',fontSize:13,cursor:'pointer',fontFamily:'inherit',color:'#555'}
const btnPrimary={padding:'9px 18px',background:'#534AB7',color:'#fff',border:'none',borderRadius:8,fontSize:13,fontWeight:500,cursor:'pointer',fontFamily:'inherit',alignSelf:'flex-start'}
const delBtn={padding:'4px 10px',border:'1px solid #e0e0de',borderRadius:6,background:'transparent',fontSize:12,cursor:'pointer',fontFamily:'inherit',color:'#c0392b',flexShrink:0}
const catHeader={fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'#aaa',paddingBottom:6,borderBottom:'1px solid #e5e5e3',marginBottom:6}
const mRow={display:'flex',alignItems:'center',gap:10,padding:'9px 12px',border:'1px solid #e5e5e3',borderRadius:8,background:'#fff'}
const mLabel={fontSize:13,color:'#555',flex:1,lineHeight:1.4}
const muted={fontSize:13,color:'#999',marginBottom:'1rem'}
const errTxt={fontSize:13,color:'#c0392b',margin:0}
const successTxt={fontSize:13,color:'#27500A',margin:0}
const centerStyle={display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'#999'}
