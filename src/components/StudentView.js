import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../supabase'
import { DAY_SHORT, CATEGORIES } from '../data'

const P = '#534AB7'

function pct(done, total) { return total ? Math.round((done / total) * 100) : 0 }
function initials(name) { return (name||'').split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2) }

export default function StudentView({ user, onLogout }) {
  const [missions, setMissions] = useState([])
  const [progress, setProgress] = useState({})
  const [dayIdx, setDayIdx] = useState(0)
  const [customText, setCustomText] = useState('')
  const [newPass, setNewPass] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [pwError, setPwError] = useState('')
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    const { data: ms } = await supabase.from('missions').select('*').order('category').order('created_at')
    const { data: pr } = await supabase.from('progress').select('*').eq('user_id', user.id)
    setMissions(ms || [])
    const map = {}
    ;(pr || []).forEach(r => {
      if (!map[r.day_index]) map[r.day_index] = {}
      map[r.day_index][r.mission_id] = r.done
    })
    setProgress(map)
    setLoading(false)
  }, [user.id])

  useEffect(() => { loadData() }, [loadData])

  async function toggle(missionId) {
    const cur = progress[dayIdx]?.[missionId] || false
    setProgress(p => ({ ...p, [dayIdx]: { ...(p[dayIdx]||{}), [missionId]: !cur } }))
    const { data: existing } = await supabase.from('progress').select('id').eq('user_id', user.id).eq('mission_id', missionId).eq('day_index', dayIdx).single()
    if (existing) {
      await supabase.from('progress').update({ done: !cur }).eq('id', existing.id)
    } else {
      await supabase.from('progress').insert({ user_id: user.id, mission_id: missionId, day_index: dayIdx, done: !cur })
    }
  }

  async function addCustom() {
    if (!customText.trim()) return
    await supabase.from('missions').insert({ category: 'Custom', text: customText.trim(), added_by: user.id })
    setCustomText('')
    loadData()
  }

  async function changePassword() {
    setPwError('')
    if (newPass.length < 6) { setPwError('Password must be at least 6 characters.'); return }
    const { error } = await supabase.auth.updateUser({ password: newPass })
    if (error) { setPwError(error.message); return }
    setShowPw(false)
    setNewPass('')
  }

  const dayProg = progress[dayIdx] || {}
  const done = missions.filter(m => dayProg[m.id]).length
  const total = missions.length

  const dayStats = DAY_SHORT.map((_, i) => {
    const dp = progress[i] || {}
    return pct(missions.filter(m => dp[m.id]).length, total)
  })
  const overallPct = total ? Math.round(dayStats.reduce((a,b)=>a+b,0)/5) : 0

  if (loading) return <div style={centerStyle}>Loading…</div>

  return (
    <div style={wrap}>
      <div style={nav}>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          <div style={avatar}>{initials(user.profile?.name||user.email)}</div>
          <div>
            <div style={navName}>{user.profile?.name || user.email}</div>
            <div style={navSub}>{overallPct}% overall</div>
          </div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button style={btnSm} onClick={()=>setShowPw(!showPw)}>Password</button>
          <button style={btnSm} onClick={onLogout}>Sign out</button>
        </div>
      </div>

      {showPw && (
        <div style={pwBox}>
          <input style={inp} type="password" placeholder="New password" value={newPass} onChange={e=>setNewPass(e.target.value)}/>
          {pwError && <p style={errTxt}>{pwError}</p>}
          <div style={{display:'flex',gap:8,marginTop:8}}>
            <button style={{...btnSm,flex:1}} onClick={()=>{setShowPw(false);setNewPass('')}}>Cancel</button>
            <button style={{...btnPrimary,flex:1,padding:'8px'}} onClick={changePassword}>Save password</button>
          </div>
        </div>
      )}

      <div style={statGrid}>
        {DAY_SHORT.map((d,i)=>(
          <div key={d} style={{...statCell, border: i===dayIdx?`2px solid ${P}`:'1px solid #e5e5e3'}}>
            <div style={statDay}>{d}</div>
            <div style={statPct}>{dayStats[i]}%</div>
          </div>
        ))}
      </div>

      <div style={tabRow}>
        {DAY_SHORT.map((d,i)=>(
          <button key={d} style={{...tab, background:i===dayIdx?P:'transparent', color:i===dayIdx?'#fff':'#666', borderColor:i===dayIdx?P:'#e0e0de'}} onClick={()=>setDayIdx(i)}>{d}</button>
        ))}
      </div>

      <div style={progWrap}>
        <div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}>
          <span style={muted}>{done} of {total} missions</span>
          <span style={{...pill, background: done===total?'#EAF3DE':'#f0f0ee', color: done===total?'#27500A':'#666'}}>{pct(done,total)}%</span>
        </div>
        <div style={progTrack}><div style={{...progFill,width:`${pct(done,total)}%`}}/></div>
      </div>

      {CATEGORIES.concat(missions.some(m=>m.category==='Custom')?['Custom']:[]).map(cat => {
        const catMissions = missions.filter(m=>m.category===cat)
        if (!catMissions.length) return null
        return (
          <div key={cat} style={{marginBottom:'1.25rem'}}>
            <div style={catHeader}>{cat}</div>
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              {catMissions.map(m => {
                const isDone = !!dayProg[m.id]
                return (
                  <div key={m.id} style={{...mRow, background:isDone?'#EEEDFE':'#fff', borderColor:isDone?'#AFA9EC':'#e5e5e3'}} onClick={()=>toggle(m.id)}>
                    <div style={{...cbx, background:isDone?P:'transparent', borderColor:isDone?P:'#ccc'}}>
                      {isDone && <span style={{color:'#fff',fontSize:11}}>✓</span>}
                    </div>
                    <span style={{...mLabel,color:isDone?'#3C3489':'#555'}}>{m.text}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}

      <div style={addBox}>
        <div style={addTitle}>Add your own mission</div>
        <div style={{display:'flex',gap:8}}>
          <input style={{...inp,flex:1}} value={customText} onChange={e=>setCustomText(e.target.value)} placeholder="Write your own mission…" onKeyDown={e=>e.key==='Enter'&&addCustom()}/>
          <button style={btnPrimary} onClick={addCustom}>Add</button>
        </div>
      </div>
    </div>
  )
}

const wrap={maxWidth:640,margin:'0 auto',padding:'1rem'}
const nav={display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:'1.25rem',paddingBottom:'1rem',borderBottom:'1px solid #e5e5e3'}
const navName={fontSize:15,fontWeight:500,color:'#1a1a1a'}
const navSub={fontSize:12,color:'#999'}
const avatar={width:36,height:36,borderRadius:'50%',background:'#EEEDFE',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,fontWeight:500,color:'#3C3489'}
const statGrid={display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:6,marginBottom:'1rem'}
const statCell={background:'#fafaf9',borderRadius:8,padding:'8px',textAlign:'center',border:'1px solid #e5e5e3'}
const statDay={fontSize:10,color:'#aaa',marginBottom:2}
const statPct={fontSize:14,fontWeight:500,color:'#1a1a1a'}
const tabRow={display:'flex',gap:6,marginBottom:'1rem',flexWrap:'wrap'}
const tab={padding:'6px 14px',border:'1px solid #e0e0de',borderRadius:8,fontSize:13,cursor:'pointer',fontFamily:'inherit',fontWeight:500}
const progWrap={marginBottom:'1.25rem'}
const progTrack={height:6,background:'#f0f0ee',borderRadius:3,overflow:'hidden'}
const progFill={height:'100%',background:'#534AB7',borderRadius:3,transition:'width 0.3s'}
const catHeader={fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'#aaa',paddingBottom:6,borderBottom:'1px solid #e5e5e3',marginBottom:6}
const mRow={display:'flex',alignItems:'flex-start',gap:10,padding:'10px 12px',border:'1px solid #e5e5e3',borderRadius:8,cursor:'pointer',userSelect:'none'}
const cbx={width:18,height:18,borderRadius:4,border:'1.5px solid #ccc',flexShrink:0,marginTop:1,display:'flex',alignItems:'center',justifyContent:'center'}
const mLabel={fontSize:13,lineHeight:1.5,flex:1}
const muted={fontSize:13,color:'#999'}
const pill={fontSize:12,fontWeight:500,padding:'2px 10px',borderRadius:20}
const addBox={background:'#fafaf9',border:'1px solid #e5e5e3',borderRadius:10,padding:'1rem',marginTop:'1rem'}
const addTitle={fontSize:14,fontWeight:500,color:'#1a1a1a',marginBottom:10}
const inp={padding:'9px 12px',border:'1px solid #e0e0de',borderRadius:8,fontSize:14,outline:'none',fontFamily:'inherit',width:'100%',boxSizing:'border-box'}
const btnSm={padding:'7px 14px',border:'1px solid #e0e0de',borderRadius:8,background:'transparent',fontSize:13,cursor:'pointer',fontFamily:'inherit',color:'#555'}
const btnPrimary={padding:'9px 16px',background:'#534AB7',color:'#fff',border:'none',borderRadius:8,fontSize:13,fontWeight:500,cursor:'pointer',fontFamily:'inherit'}
const pwBox={background:'#fafaf9',border:'1px solid #e5e5e3',borderRadius:10,padding:'1rem',marginBottom:'1rem'}
const errTxt={fontSize:12,color:'#c0392b',marginTop:4}
const centerStyle={display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'#999'}
