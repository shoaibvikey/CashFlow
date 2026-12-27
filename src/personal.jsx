import React, { useCallback, useState } from 'react';
import { CalendarDays, Check, ChevronRight, LogOut, Moon, Plus, ShieldCheck, SlidersHorizontal, Sun, Target, Wallet } from 'lucide-react';
import { Modal, money } from './components';
import { id } from './data';
import { InstallButton } from './install';

const accents = ['#6554d9','#2563b8','#167c72','#a33c75','#a25817'];
const cardOptions = [['bills','Upcoming payments'],['goals','Savings goals'],['weekly','Spending chart'],['recent','Recent expenses']];

export function Profile({ data, preferences, name, saveSettings, busy, onAction, navigate, demo, signOut }) {
  const [draft,updateDraft] = useState(() => ({displayName:preferences.displayName || name, theme:preferences.theme || 'light',
    accent:preferences.accent || accents[0], favoriteCategories:preferences.favoriteCategories || [],
    hiddenCards:preferences.hiddenCards || []}));
  const [message,setMessage] = useState(''), [error,setError] = useState('');
  function setDraft(next) {
    updateDraft(next); setMessage('');
  }
  function toggle(key, value) {
    setDraft(d => ({...d,[key]:d[key].includes(value) ? d[key].filter(v => v !== value) : [...d[key],value]}));
  }
  async function save(e) {
    e.preventDefault(); setError(''); setMessage('');
    try { await saveSettings({preferences:{...preferences,...draft,displayName:draft.displayName.trim()}}); setMessage('Preferences saved.'); }
    catch (err) { setError(err.message || 'Could not save preferences.'); }
  }
  return <>
    <div className="page-heading"><div><h1>Profile</h1></div></div>
    <form onSubmit={save} className="personal-form profile-grid">
      <section className="panel profile-card profile-appearance">
      <div className="panel-heading"><div><h2>Appearance</h2></div><SlidersHorizontal size={21}/></div>
      <label>Display name<input maxLength={50} value={draft.displayName} onChange={e => setDraft({...draft,displayName:e.target.value})} placeholder="Your name"/></label>
      <fieldset><legend>Theme</legend><div className="preference-options">{[['light','Light',Sun],['dark','Dark',Moon]].map(([v,label,Icon]) =>
        <button type="button" key={v} aria-pressed={draft.theme===v} onClick={() => setDraft({...draft,theme:v})}><Icon size={18}/>{label}</button>)}</div></fieldset>
      <fieldset><legend>Accent color</legend><div className="swatches">{accents.map(c => <button type="button" key={c} style={{background:c}}
        aria-label={'Accent ' + c} aria-pressed={draft.accent===c} onClick={() => setDraft({...draft,accent:c})}/>)}</div></fieldset>
      </section>
      <section className="panel profile-card profile-dashboard">
      <div className="panel-heading"><div><h2>Mobile dashboard</h2></div></div>
      <fieldset><legend className="sr-only">Dashboard cards</legend>{cardOptions.map(([key,label]) => <label className="toggle-row" key={key}>
        <span>{label}</span><input type="checkbox" checked={!draft.hiddenCards.includes(key)} onChange={() => toggle('hiddenCards',key)}/></label>)}</fieldset>
      </section>
      <section className="panel profile-card profile-favorites">
      <fieldset><legend>Favorite categories</legend>
        {!data.categories.some(c => !c.archived) && <button type="button" className="text-button" onClick={() => onAction('categories')}>Add categories</button>}
        <div className="preference-options">{data.categories.filter(c => !c.archived).map(c => <button type="button" key={c.id}
          aria-pressed={draft.favoriteCategories.includes(c.id)} onClick={() => toggle('favoriteCategories',c.id)}><span className="legend-dot" style={{background:c.color}}/>{c.name}</button>)}</div></fieldset>
      </section>
      <div className="profile-save">
      {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-notice" role="status">{message}</p>}
      <button className="primary" disabled={busy}><Check size={17}/> Save preferences</button>
      </div>
    </form>
    <section className="panel spaced profile-links"><h2>Workspace settings</h2>
      <button onClick={() => navigate('Fixed bills')}><CalendarDays size={19}/> Fixed bills & loans <ChevronRight size={18}/></button>
      <button onClick={() => onAction('settings')}><Wallet size={19}/> Financial settings <ChevronRight size={18}/></button>
      <button onClick={() => onAction('categories')}><SlidersHorizontal size={19}/> Manage categories <ChevronRight size={18}/></button>
      {!demo && <button onClick={() => onAction('mfa')}><ShieldCheck size={19}/> Two-factor security <ChevronRight size={18}/></button>}
      <InstallButton/>
      <button onClick={signOut}><LogOut size={19}/>{demo?'Go to sign in':'Sign out'} <ChevronRight size={18}/></button>
    </section>
  </>;
}

export function Goals({ data, saveSettings, busy }) {
  const goals = data.settings.goals || [], currency = data.settings.currency;
  const [editing,setEditing] = useState(null), [error,setError] = useState(''), [confirm,setConfirm] = useState(false);
  const close = useCallback(() => { setEditing(null); setError(''); setConfirm(false); }, []);
  async function persist(next) {
    try { await saveSettings({goals:next}); close(); }
    catch (err) { setError(err.message || 'Could not save goal.'); }
  }
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const goal = {id:editing.id || id(),name:String(f.get('name')).trim(),target:Number(f.get('target')),saved:Number(f.get('saved'))};
    if (!goal.name || !Number.isFinite(goal.target) || goal.target <= 0 || !Number.isFinite(goal.saved) || goal.saved < 0) {
      setError('Enter a name, a positive target and a valid saved amount.'); return;
    }
    persist(editing.id ? goals.map(g => g.id===editing.id ? goal : g) : [...goals,goal]);
  }
  return <section className="panel spaced goals-panel"><div className="panel-heading"><div><h2>Savings goals</h2></div>
    <button className="secondary" onClick={() => setEditing({})}><Plus size={16}/> Goal</button></div>
    {goals.length ? goals.map(g => <button className="goal-row" key={g.id} onClick={() => setEditing(g)}>
      <span className="metric-icon violet"><Target size={20}/></span><span className="goal-info"><strong>{g.name}</strong>
        <span className="goal-track"><span style={{width:Math.min(100,g.saved/g.target*100)+'%'}}/></span>
        <small>{money(g.saved,currency)} of {money(g.target,currency)}</small></span><ChevronRight size={17}/></button>) :
      <p className="muted-copy">Add a goal to start tracking your savings.</p>}
    {editing && <Modal title={editing.id?'Edit savings goal':'New savings goal'} onClose={close}>
      <form className="entry-form" onSubmit={submit}>
        <label>Goal name<input name="name" required maxLength={60} defaultValue={editing.name || ''} placeholder="Emergency fund"/></label>
        <label>Target amount<input name="target" type="number" inputMode="decimal" min="0.01" step="0.01" required defaultValue={editing.target || ''}/></label>
        <label>Amount saved<input name="saved" type="number" inputMode="decimal" min="0" step="0.01" required defaultValue={editing.saved ?? 0}/></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>Save goal</button>
      </form>
      {editing.id && (confirm ? <div className="confirm-box"><p>Remove this goal?</p><button className="danger" disabled={busy}
        onClick={() => persist(goals.filter(g => g.id !== editing.id))}>Confirm removal</button></div> :
        <button className="delete-link" onClick={() => setConfirm(true)}>Remove goal</button>)}
    </Modal>}
  </section>;
}
