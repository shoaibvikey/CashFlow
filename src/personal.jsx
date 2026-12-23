import React, { useCallback, useState } from 'react';
import { CalendarDays, Check, ChevronRight, Moon, Plus, ShieldCheck, SlidersHorizontal, Sun, Target, Wallet } from 'lucide-react';
import { CategoryBadge, Modal, money } from './components';
import { displayDate, id, localDate } from './data';

const accents = ['#6554d9','#2563b8','#167c72','#a33c75','#a25817'];
const cardOptions = [['bills','Upcoming payments'],['goals','Savings goals'],['weekly','Weekly summary'],['recent','Recent expenses']];

export function Profile({ data, preferences, name, saveSettings, busy, onAction, navigate, demo, signOut }) {
  const [draft,setDraft] = useState(() => ({displayName:preferences.displayName || name, theme:preferences.theme || 'light',
    accent:preferences.accent || accents[0], favoriteCategories:preferences.favoriteCategories || [],
    hiddenCards:preferences.hiddenCards || []}));
  const [message,setMessage] = useState(''), [error,setError] = useState('');
  function toggle(key, value) {
    setDraft(d => ({...d,[key]:d[key].includes(value) ? d[key].filter(v => v !== value) : [...d[key],value]}));
    setMessage('');
  }
  async function save(e) {
    e.preventDefault(); setError(''); setMessage('');
    try { await saveSettings({preferences:{...preferences,...draft,displayName:draft.displayName.trim()}}); setMessage('Preferences saved.'); }
    catch (err) { setError(err.message || 'Could not save preferences.'); }
  }
  return <>
    <div className="page-heading"><div><h1>Profile</h1><p>Make CashFlow feel like yours.</p></div></div>
    <form onSubmit={save} className="personal-form profile-grid">
      <section className="panel profile-card profile-appearance">
      <div className="panel-heading"><div><h2>Appearance</h2><p>Personalize your workspace</p></div><SlidersHorizontal size={21}/></div>
      <label>Display name<input maxLength={50} value={draft.displayName} onChange={e => setDraft({...draft,displayName:e.target.value})} placeholder="Your name"/></label>
      <fieldset><legend>Theme</legend><div className="preference-options">{[['light','Light',Sun],['dark','Dark',Moon]].map(([v,label,Icon]) =>
        <button type="button" key={v} aria-pressed={draft.theme===v} onClick={() => setDraft({...draft,theme:v})}><Icon size={18}/>{label}</button>)}</div></fieldset>
      <fieldset><legend>Accent color</legend><div className="swatches">{accents.map(c => <button type="button" key={c} style={{background:c}}
        aria-label={'Accent ' + c} aria-pressed={draft.accent===c} onClick={() => setDraft({...draft,accent:c})}/>)}</div></fieldset>
      </section>
      <section className="panel profile-card profile-dashboard">
      <div className="panel-heading"><div><h2>Mobile dashboard</h2><p>Choose which cards appear on your phone</p></div></div>
      <fieldset><legend className="sr-only">Dashboard cards</legend>{cardOptions.map(([key,label]) => <label className="toggle-row" key={key}>
        <span>{label}</span><input type="checkbox" checked={!draft.hiddenCards.includes(key)} onChange={() => toggle('hiddenCards',key)}/></label>)}</fieldset>
      </section>
      <section className="panel profile-card profile-favorites">
      <fieldset><legend>Favorite categories</legend><p className="form-hint">Favorites appear first when adding an expense.</p>
        <div className="preference-options">{data.categories.filter(c => !c.archived).map(c => <button type="button" key={c.id}
          aria-pressed={draft.favoriteCategories.includes(c.id)} onClick={() => toggle('favoriteCategories',c.id)}>{c.name}</button>)}</div></fieldset>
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
      <button onClick={signOut}>{demo?'Go to sign in':'Sign out'} <ChevronRight size={18}/></button>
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
  return <section className="panel spaced goals-panel"><div className="panel-heading"><div><h2>Savings goals</h2><p>Track progress toward what matters to you.</p></div>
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

export function MobileOverview({ data, name, preferences, onAction, navigate }) {
  const currency = data.settings.currency, today = localDate(), month = today.slice(0,7);
  const expenses = data.expenses.filter(e => e.date.startsWith(month));
  const spent = expenses.reduce((n,e) => n+Number(e.amount),0);
  const fixed = data.bills.reduce((n,b) => n+Number(b.amount),0) + data.loans.filter(l => {
    const [y,m] = month.split('-').map(Number), [sy,sm] = l.start_date.split('-').map(Number);
    const elapsed = (y-sy)*12+m-sm;
    return elapsed>=0 && elapsed<Number(l.installments);
  }).reduce((n,l) => n+Number(l.amount),0);
  const available = Number(data.settings.salary)*.8-fixed-spent;
  const daily = data.expenses.filter(e => e.date===today).reduce((n,e) => n+Number(e.amount),0);
  const limit = Number(data.settings.daily_limit);
  const hidden = preferences.hiddenCards || [];
  const now = new Date();
  function dueDate(day, year = now.getFullYear(), month = now.getMonth()) {
    const last = new Date(year,month+1,0).getDate();
    return localDate(new Date(year,month,Math.min(day,last)));
  }
  const bills = data.bills.filter(b => b.due_day).map(b => {
    const current = dueDate(b.due_day);
    return {...b,date:current < today ? dueDate(b.due_day,now.getFullYear(),now.getMonth()+1) : current};
  });
  const loans = data.loans.flatMap(l => {
    const [year,month,day] = l.start_date.split('-').map(Number);
    const first = l.start_date > today ? l.start_date : dueDate(day);
    const date = first < today ? dueDate(day,now.getFullYear(),now.getMonth()+1) : first;
    const [dy,dm] = date.split('-').map(Number);
    const elapsed = (dy-year)*12+dm-month;
    return elapsed >= 0 && elapsed < Number(l.installments) ? [{...l,date}] : [];
  });
  const upcoming = [...bills,...loans].sort((a,b) => a.date.localeCompare(b.date)).slice(0,3);
  const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-6);
  const week = data.expenses.filter(e => e.date>=localDate(weekStart) && e.date<=today);
  const weekly = week.reduce((n,e) => n+Number(e.amount),0);
  const recent = [...data.expenses].sort((a,b) => b.date.localeCompare(a.date) || (b.created_at || '').localeCompare(a.created_at || '')).slice(0,5);
  return <div className="mobile-overview">
    <div className="mobile-greeting"><h1>Hi, {name === 'Demo workspace' ? 'there' : name.split(' ')[0]}</h1>
      <p>{displayDate(today,{weekday:'long',day:'numeric',month:'long'})}</p></div>
    <section className="mobile-balance"><small>Available to spend</small><strong>{money(available,currency)}</strong>
      <span>After spending, commitments and 20% savings</span></section>
    <section className="mobile-daily panel"><div><small>Spent today</small><strong>{money(daily,currency,2)}</strong></div>
      <div><small>Daily limit left</small><strong>{limit ? money(limit-daily,currency) : 'Set limit'}</strong></div>
      {!limit && <button className="text-button" onClick={() => onAction('settings')}>Set spending limit</button>}</section>
    {!hidden.includes('bills') && <section className="panel mobile-card"><div className="panel-heading"><h2>Upcoming payments</h2>
      <button className="text-button" onClick={() => navigate('Fixed bills')}>View all</button></div>
      {upcoming.length ? upcoming.map(b => <div className="mobile-list-row" key={b.id}><span><strong>{b.name}</strong>
        <small>{displayDate(b.date)}</small></span><b>{money(b.amount,currency)}</b></div>) :
        <p className="muted-copy">Add a due day to a fixed bill or a loan to see it here.</p>}</section>}
    {!hidden.includes('goals') && <section className="panel mobile-card"><div className="panel-heading"><h2>Savings goals</h2>
      <button className="text-button" onClick={() => navigate('Budget')}>View goals</button></div>
      {(data.settings.goals || []).length ? data.settings.goals.map(g => <div className="mobile-list-row" key={g.id}><span><strong>{g.name}</strong>
        <span className="goal-track"><span style={{width:Math.min(100,g.saved/g.target*100)+'%'}}/></span></span><b>{Math.round(g.saved/g.target*100)}%</b></div>) :
        <p className="muted-copy">Set a savings goal in Budget.</p>}</section>}
    {!hidden.includes('weekly') && <section className="panel mobile-card"><div className="panel-heading"><h2>Last 7 days</h2><button className="text-button" onClick={() => navigate('Reports')}>Reports</button></div>
      <strong className="weekly-value">{money(weekly,currency)}</strong><p className="muted-copy">{week.length} transactions</p></section>}
    {!hidden.includes('recent') && <section className="panel mobile-card"><div className="panel-heading"><h2>Recent expenses</h2>
      <button className="text-button" onClick={() => navigate('Expenses')}>View all</button></div>
      {recent.length ? recent.map(e => <button className="mobile-list-row" key={e.id} onClick={() => onAction('expense',e)}>
        <span><CategoryBadge category={data.categories.find(c => c.id===e.category_id)}/><small>{displayDate(e.date)}</small></span>
        <b>{money(e.amount,currency,2)}</b></button>) : <p className="muted-copy">No expenses yet.</p>}</section>}
  </div>;
}
