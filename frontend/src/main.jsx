import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import api from './services/api';
import './style.css';

const money = n => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const readStoredUser = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem('gym-user'));
    return parsed && typeof parsed === 'object' && typeof parsed.name === 'string' && localStorage.getItem('gym-token') ? parsed : null;
  } catch {
    return null;
  }
};
const formatError = (e, fallback = 'Request failed') => {
  if (e.response?.data?.message) return e.response.data.message;
  if (!e.response) return 'Could not reach the API server. Check that the backend is running and CORS/VITE_API_URL are configured.';
  return `${fallback} (HTTP ${e.response.status})`;
};

function App() {
  const [user, setUser] = useState(readStoredUser);
  const [plans, setPlans] = useState([]), [rows, setRows] = useState([]), [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' }), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);

  function clearSession(message = '') {
    localStorage.removeItem('gym-token');
    localStorage.removeItem('gym-user');
    setUser(null);
    setRows([]);
    if (message) setError(message);
  }

  async function refresh() {
    try {
      const p = await api.get('/plans');
      if (!Array.isArray(p.data)) throw new Error('Unexpected response from API');
      setPlans(p.data);
      if (user) {
        try {
          const [me, m] = await Promise.all([api.get('/auth/me'), api.get('/memberships')]);
          if (me.data && typeof me.data.name === 'string') {
            localStorage.setItem('gym-user', JSON.stringify(me.data));
          }
          setRows(Array.isArray(m.data) ? m.data : []);
        } catch (authErr) {
          if (authErr.response?.status === 401 || authErr.response?.status === 404) {
            clearSession('Your session expired. Please sign in again.');
            return;
          }
          throw authErr;
        }
      } else {
        setRows([]);
      }
    } catch (e) { setError(formatError(e, 'Could not connect to the API')); }
  }
  useEffect(() => { refresh(); }, [user]);

  async function authenticate(e) {
    e.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try {
      const payload = mode === 'login' ? { email: form.email, password: form.password } : form;
      const { data } = await api.post(`/auth/${mode}`, payload);
      localStorage.setItem('gym-token', data.token);
      localStorage.setItem('gym-user', JSON.stringify(data.user));
      setUser(data.user);
      setForm({ name: '', email: '', password: '' });
      setNotice(mode === 'login' ? 'Welcome back.' : 'Your account is ready.');
    } catch (e) { setError(formatError(e)); } finally { setBusy(false); }
  }
  async function createMembership(planId) {
    if (busy) return;
    setError(''); setNotice(''); setBusy(true);
    try { await api.post('/memberships', { planId }); setNotice('Membership request sent.'); await refresh(); }
    catch (e) { if (e.response?.status === 401) clearSession('Your session expired. Please sign in again.'); else setError(formatError(e)); }
    finally { setBusy(false); }
  }
  async function setStatus(id, status) {
    if (busy) return;
    setError(''); setNotice(''); setBusy(true);
    try { await api.patch(`/memberships/${id}/status`, { status }); setNotice(`Membership marked ${status}.`); await refresh(); }
    catch (e) { if (e.response?.status === 401) clearSession('Your session expired. Please sign in again.'); else setError(formatError(e)); }
    finally { setBusy(false); }
  }
  async function cancel(id) {
    if (busy) return;
    setError(''); setNotice(''); setBusy(true);
    try { await api.delete(`/memberships/${id}`); setNotice('Membership cancelled.'); await refresh(); }
    catch (e) { if (e.response?.status === 401) clearSession('Your session expired. Please sign in again.'); else setError(formatError(e)); }
    finally { setBusy(false); }
  }
  function logout() { clearSession(); setNotice(''); setError(''); }

  return <><header><a className="brand" href="#top"><span className="brand-mark">F.</span> FORM <span className="brand-light">/ FITNESS CLUB</span></a><nav><a href="#plans">Memberships</a><a href="#about">Our approach</a>{user ? <button type="button" className="nav-button" onClick={logout}>Sign out ↗</button> : <a className="nav-cta" href="#account">Join the club ↗</a>}</nav></header>
    <main id="top"><section className="hero"><div className="hero-copy"><div className="eyebrow"><i/> MEMBERSHIPS, MADE SIMPLE</div><h1>Build a body<br/>that <em>feels like</em><br/>your own.</h1><p className="hero-text">Good training meets good people. Pick a membership that fits your life and we’ll take it from there.</p><a className="button dark" href="#plans">Explore memberships <span>↘</span></a><div className="hero-note"><div className="avatar-stack"><b>J</b><b>M</b><b>A</b></div><span>Good energy. Better habits.<br/><strong>Room to grow.</strong></span></div></div><div className="hero-art"><div className="art-sticker">YOUR<br/>PACE<br/><span>✳</span></div><div className="art-caption">MOVE WELL<br/>FEEL MORE</div><div className="art-ring ring-one"/><div className="art-ring ring-two"/><div className="art-orb"><span>F</span></div><div className="art-figure"><div className="figure-head"/><div className="figure-body"/><div className="figure-arm left"/><div className="figure-arm right"/><div className="figure-leg left"/><div className="figure-leg right"/></div><div className="art-footer">STRENGTH <span>✳</span> BALANCE <span>✳</span> YOU</div></div><div className="vertical-note">GOOD THINGS TAKE PRACTICE — 01</div></section>
    <section className="intro" id="about"><div className="section-index">01 / A LITTLE ABOUT US</div><p>A gym should feel like <em>your</em> place. Show up for a lift, find your rhythm, stay for the people who make it all easier.</p><span className="intro-mark">✳</span></section>
    <section className="plans-section" id="plans"><div className="section-top"><div><div className="eyebrow"><i/> FIND YOUR FIT</div><h2>Memberships<br/>for <em>real life.</em></h2></div><p>No pressure, no guesswork.<br/>Pick a plan and we’ll handle the rest.</p></div><div className="plan-grid">{plans.map((p,i)=><article className={`plan-card ${i===1?'featured':''}`} key={p.id}><div className="plan-top"><span>0{i+1} / {p.durationDays} DAYS</span><span>{i===1?'✳ POPULAR':'↗'}</span></div><h3>{p.name}</h3><p className="plan-description">{i===0?'A good place to start.':i===1?'For the habit you’re building.':'For the long game.'}</p><div className="price">{money(p.price)}<small> / {i===0?'month':i===1?'3 months':'year'}</small></div><ul><li>Full gym access</li><li>Friendly, expert support</li><li>All the room to move</li></ul><button type="button" disabled={busy} className={i===1?'button lime':'button outline'} onClick={()=>user?createMembership(p.id):document.getElementById('account').scrollIntoView({behavior:'smooth'})}>{user?'Choose this plan':'Join to get started'} <span>↗</span></button></article>)}</div></section>
    <section className="account" id="account"><div className="account-copy"><div className="eyebrow"><i/> {user?'MEMBER SPACE':'COME ON IN'}</div><h2>{user?<>Hey, {(user.name||'').split(' ')[0]||'there'}<br/><em>good to see you.</em></>:<>Your next chapter<br/><em>starts here.</em></>}</h2><p>{user?'Your memberships, all in one place.': 'Create an account or sign in to request a membership and keep track of your status.'}</p></div><div className="account-panel">{!user?<><div className="tabs"><button type="button" className={mode==='login'?'active':''} onClick={()=>{setMode('login');setError('');}}>Sign in</button><button type="button" className={mode==='register'?'active':''} onClick={()=>{setMode('register');setError('');}}>Create account</button></div><form onSubmit={authenticate}>{mode==='register'&&<label>Your name<input required maxLength={60} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Alex Morgan"/></label>}<label>Email address<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required minLength="8" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters"/></label><button disabled={busy} className="button dark full">{busy?'One moment…':mode==='login'?'Sign in ↗':'Create account ↗'}</button></form>{!user&&<div className="demo-note">Admin credentials are set in <strong>backend/.env</strong>.</div>}</>:<div className="membership-list">{rows.length===0?<div className="empty">No memberships yet.<br/><a href="#plans">Take a look at the plans ↗</a></div>:rows.map(m=><div className="membership-row" key={m.id}><div><strong>{m.planName}</strong><span>{user.role==='admin'?m.memberName+' · ':''}{new Date(m.createdAt).toLocaleDateString()}</span></div><span className={`status ${m.status}`}>{m.status}</span><div className="row-actions">{user.role==='admin'&&m.status==='pending'&&<><button type="button" disabled={busy} onClick={()=>setStatus(m.id,'active')}>Approve</button><button type="button" disabled={busy} onClick={()=>setStatus(m.id,'rejected')}>Decline</button></>}{m.status==='pending'&&<button type="button" disabled={busy} onClick={()=>cancel(m.id)}>Cancel</button>}</div></div>)}</div>}</div></section>
    <section className="closing"><span>GOOD DAYS START SOMEWHERE.</span><a href="#plans">MAKE TODAY YOUR DAY ↗</a></section></main><footer><a className="brand" href="#top"><span className="brand-mark">F.</span> FORM</a><span>SHOW UP AS YOU ARE. LEAVE A LITTLE STRONGER.</span><span>© FORM FITNESS CLUB 2026</span></footer>
    {(error||notice)&&<div className={`toast ${error?'error':''}`} onClick={()=>{setError('');setNotice('')}}>{error||notice}<button type="button" aria-label="Dismiss">×</button></div>}</>;
}

createRoot(document.getElementById('root')).render(<App/>);
