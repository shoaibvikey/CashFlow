import React, { useCallback, useRef, useState } from 'react';
import { ArrowLeft, CalendarCheck, Check, CircleDollarSign, Info, PiggyBank, Plus, Shield, Trophy } from 'lucide-react';
import { Modal, money } from './components';
import { displayDate, id, localDate } from './data';
import './challenges.css';

const challenges = [
  { key: 'rupee', title: '₹1–₹365 savings challenge', icon: Trophy, goal: '365 numbers · ₹66,795',
    description: 'Save each amount from ₹1 to ₹365 once. Pick any number you can afford, then mark it after saving that amount. The numbers can be completed in any order.' },
  { key: 'noSpend', title: 'No-spend days', icon: CalendarCheck, goal: '7 days',
    description: 'Choose seven days when you avoid optional purchases. Essential bills, food and medicine can still be paid. Mark each day you meet your goal. The days do not need to be consecutive.' },
  { key: 'emergency', title: 'Emergency fund', icon: Shield, goal: 'Your savings target',
    description: 'Set a savings target for unexpected essential costs. Log each contribution after moving money into your emergency fund. Start with an amount you can manage and work toward your target.' },
  { key: 'review', title: 'Weekly budget review', icon: CircleDollarSign, goal: '4 weekly reviews',
    description: 'Once a week, review your spending, compare it with your budget and choose one adjustment for the coming week. Log the date after each review. Complete four different weeks.' },
  { key: 'weekly', title: 'Weekly savings', icon: PiggyBank, goal: '12 weekly deposits',
    description: 'Choose an amount to save each week. After making a deposit, log it for that week. Complete twelve different weeks at your own pace.' }
];
const numbers = Array.from({ length: 365 }, (_, i) => i + 1);
const rupeeTarget = 365 * 366 / 2;
const validAmount = n => Number.isFinite(n) && n >= .01 && n <= 1000000000;
const roundMoney = n => Math.round(n * 100) / 100;

function weekOf(date) {
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return localDate(d);
}
function stateFor(key, preferences) {
  if (key === 'rupee') {
    const raw = preferences.rupeeChallenge || {};
    const marked = [...new Set((Array.isArray(raw.marked) ? raw.marked : [])
      .filter(n => Number.isInteger(n) && n >= 1 && n <= 365))];
    return { enrolled: raw.enrolled === true, marked };
  }
  const raw = preferences.financialChallenges?.[key] || {};
  const dates = [...new Set((Array.isArray(raw.dates) ? raw.dates : [])
    .filter(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))];
  const contributions = (Array.isArray(raw.contributions) ? raw.contributions : [])
    .filter(c => c && typeof c.id === 'string' && validAmount(c.amount));
  return { enrolled: raw.enrolled === true, dates, contributions,
    amount: validAmount(raw.amount) ? raw.amount : key === 'emergency' ? 5000 : 500 };
}
function progressFor(key, state) {
  if (key === 'rupee') return state.marked.length + ' / 365 marked';
  if (key === 'emergency') return money(state.contributions.reduce((sum, c) => sum + c.amount, 0), 'INR', 2) + ' saved';
  return state.dates.length + ' / ' + (key === 'noSpend' ? 7 : key === 'review' ? 4 : 12) + (key === 'noSpend' ? ' days' : ' weeks');
}
function progressValues(key, state) {
  const target = key === 'rupee' ? rupeeTarget : key === 'emergency' ? state.amount : key === 'weekly' ? state.amount * 12 : key === 'noSpend' ? 7 : 4;
  const total = key === 'rupee' ? state.marked.reduce((s, n) => s + n, 0) :
    key === 'emergency' ? state.contributions.reduce((s, c) => s + c.amount, 0) :
    key === 'weekly' ? state.dates.length * state.amount : state.dates.length;
  return { total, target };
}

export function Challenges({ preferences = {}, saveSettings, busy }) {
  const [selected, setSelected] = useState(null);
  const [catalog, setCatalog] = useState(false);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const closeInfo = useCallback(() => setInfo(null), []);
  const current = challenges.find(c => c.key === selected);
  const joined = challenges.filter(c => stateFor(c.key, preferences).enrolled);
  async function save(key, next) {
    if (saving.current || busy) return false;
    saving.current = true;
    setError('');
    try {
      const updated = key === 'rupee' ? { ...preferences, rupeeChallenge: next } : {
        ...preferences, financialChallenges: { ...preferences.financialChallenges, [key]: next }
      };
      await saveSettings({ preferences: updated });
      return true;
    } catch (err) {
      setError(err.message || 'Could not save challenge progress.');
      return false;
    } finally { saving.current = false; }
  }
  function open(key) { setError(''); setSelected(key); window.scrollTo(0, 0); }
  function showCatalog(value) {
    setError(''); setSelected(null); setCatalog(value); window.scrollTo(0, 0);
  }
  return <>
    <div className="page-heading challenge-heading"><h1>{catalog && !current ? 'Take challenge' : 'Challenges'}</h1>
      {!catalog && !current && <button className="primary" onClick={() => showCatalog(true)}><Plus size={18}/> Take challenge</button>}
    </div>
    {current ? <>
      <button className="challenge-back text-button" onClick={() => open(null)}><ArrowLeft size={16}/>{catalog ? 'Challenge catalog' : 'My challenges'}</button>
      <ChallengeDetail key={current.key} challenge={current} state={stateFor(current.key, preferences)}
        onSave={async next => {
          const saved = await save(current.key, next);
          if (saved && !next.enrolled) showCatalog(false);
          return saved;
        }} onInfo={() => setInfo(current)} busy={busy} error={error}/>
    </> : <>
      {catalog && <button className="challenge-back text-button" onClick={() => showCatalog(false)}><ArrowLeft size={16}/> My challenges</button>}
      {!catalog && !joined.length && <section className="panel challenge-empty">
        <span className="metric-icon violet"><Trophy size={22}/></span>
        <h2>No challenges yet</h2>
        <p>Choose a challenge using the button above.</p>
      </section>}
      <div className="challenge-catalog">
      {(catalog ? challenges : joined).map(c => {
        const state = stateFor(c.key, preferences);
        const Icon = c.icon;
        const { total, target } = state.enrolled ? progressValues(c.key, state) : { total: 0, target: 1 };
        return <section className="panel challenge-option" key={c.key}>
          <div className="challenge-title">
            <span className="metric-icon violet"><Icon size={22}/></span>
            <button className="icon-button challenge-info" aria-label={'About ' + c.title} onClick={() => setInfo(c)}><Info size={19}/></button>
          </div>
          <h2>{c.title}</h2><p>{state.enrolled ? progressFor(c.key, state) : c.goal}</p>
          {state.enrolled && <div className="challenge-progress" role="progressbar" aria-label={c.title + ' progress'}
            aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(total, target)}>
            <span style={{ width: Math.min(100, total / target * 100) + '%' }}/>
          </div>}
          {state.enrolled && ['emergency','weekly','rupee'].includes(c.key) &&
            <small className="challenge-target">{money(total, 'INR', c.key === 'rupee' ? 0 : 2)} of {money(target, 'INR', c.key === 'rupee' ? 0 : 2)}</small>}
          <button className="secondary" onClick={() => open(c.key)}>{state.enrolled ? 'View progress' : 'View challenge'}</button>
        </section>;
      })}
      </div>
    </>}
    {info && <Modal title={info.title} onClose={closeInfo}>
      <p>{info.description}</p>
      <button className="secondary" onClick={closeInfo}>Done</button>
    </Modal>}
  </>;
}

function ChallengeDetail({ challenge, state, onSave, onInfo, busy, error }) {
  const { key, title, icon: Icon } = challenge;
  const [filter, setFilter] = useState('All');
  const [leaving, setLeaving] = useState(false);
  const [amount, setAmount] = useState(String(state.amount || 500));
  const [date, setDate] = useState(localDate());
  const [contribution, setContribution] = useState('');
  const [formError, setFormError] = useState('');
  const close = useCallback(() => setLeaving(false), []);
  const { total, target } = progressValues(key, state);
  const monetary = ['rupee', 'emergency', 'weekly'].includes(key);
  const complete = total >= target;
  async function start(e) {
    e.preventDefault();
    const n = Number(amount);
    if (['emergency', 'weekly'].includes(key) && !validAmount(n)) {
      setFormError('Enter a valid amount greater than zero.'); return;
    }
    setFormError('');
    await onSave({ ...state, enrolled: true, ...(['emergency', 'weekly'].includes(key) ? { amount: roundMoney(n) } : {}) });
  }
  async function toggle(n) {
    const marked = new Set(state.marked);
    if (marked.has(n)) marked.delete(n); else marked.add(n);
    await onSave({ ...state, marked: [...marked].sort((a, b) => a - b) });
  }
  async function log(e) {
    e.preventDefault();
    setFormError('');
    if (!date || date > localDate()) { setFormError('Choose today or an earlier date.'); return; }
    if (key === 'emergency') {
      const n = Number(contribution);
      if (!validAmount(n)) { setFormError('Enter a valid contribution.'); return; }
      if (await onSave({ ...state, contributions: [...state.contributions, { id: id(), amount: roundMoney(n), date }] })) setContribution('');
    } else {
      const entry = key === 'noSpend' ? date : weekOf(date);
      if (state.dates.includes(entry)) { setFormError(key === 'noSpend' ? 'This day is already marked.' : 'This week is already logged.'); return; }
      await onSave({ ...state, dates: [...state.dates, entry].sort() });
    }
  }
  const marked = new Set(state.marked || []);
  const visible = numbers.filter(n => filter === 'All' || (filter === 'Marked' ? marked.has(n) : !marked.has(n)));
  return <section className="panel challenge-card">
    <div className="challenge-title">
      <span className="metric-icon violet"><Icon size={22}/></span><h2>{title}</h2>
      <button className="icon-button challenge-info" aria-label={'About ' + title} onClick={onInfo}><Info size={19}/></button>
    </div>
    {state.enrolled ? <>
      <div className="challenge-stats">
        <div><small>{monetary ? 'Saved' : 'Completed'}</small><strong>{monetary ? money(total, 'INR', key === 'rupee' ? 0 : 2) : total}</strong></div>
        <div><small>Target</small><strong>{monetary ? money(target, 'INR', key === 'rupee' ? 0 : 2) : target}</strong></div>
        {key === 'rupee' && <div><small>Numbers marked</small><strong>{marked.size} / 365</strong></div>}
      </div>
      <div className="challenge-progress" role="progressbar" aria-label="Challenge progress"
        aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(total, target)}>
        <span style={{ width: Math.min(100, total / target * 100) + '%' }}/>
      </div>
      {complete && <p className="challenge-complete"><Check size={17}/> Challenge completed</p>}
      {key === 'rupee' ? <>
        <div className="challenge-tools">
          <h3>Numbers</h3>
          <div className="segmented" aria-label="Filter numbers">
            {['All','Remaining','Marked'].map(f => <button key={f} type="button"
              className={filter === f ? 'selected' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        <div className="challenge-grid">{visible.map(n => <button key={n} type="button" className={marked.has(n) ? 'marked' : ''}
          aria-pressed={marked.has(n)} aria-label={'₹' + n + (marked.has(n) ? ', marked' : ', unmarked')}
          disabled={busy} onClick={() => toggle(n)}>{n}</button>)}</div>
        {!visible.length && <p className="muted-copy">No numbers in this view yet.</p>}
      </> : <>
        {!complete && <form className="entry-form challenge-form" onSubmit={log}>
          <label>{key === 'noSpend' ? 'No-spend date' : key === 'emergency' ? 'Contribution date' : 'Date in the week'}
            <input type="date" required max={localDate()} value={date} onChange={e => setDate(e.target.value)}/></label>
          {key === 'emergency' && <label>Contribution (₹)<input type="number" min=".01" max="1000000000" step=".01" required
            value={contribution} onChange={e => setContribution(e.target.value)}/></label>}
          <button className="primary" disabled={busy}>{key === 'noSpend' ? 'Mark day' : key === 'review' ? 'Log review' : 'Log deposit'}</button>
        </form>}
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className="challenge-log">
          {key === 'emergency' ? state.contributions.map(c => <div key={c.id}>
            <span>{displayDate(c.date)} · {money(c.amount, 'INR', 2)}</span>
            <button className="text-button" disabled={busy} onClick={() => onSave({ ...state, contributions: state.contributions.filter(x => x.id !== c.id) })}>Remove</button>
          </div>) : state.dates.map(d => <div key={d}>
            <span>{key === 'noSpend' ? displayDate(d) : 'Week of ' + displayDate(d)}{key === 'weekly' ? ' · ' + money(state.amount, 'INR', 2) : ''}</span>
            <button className="text-button" disabled={busy} onClick={() => onSave({ ...state, dates: state.dates.filter(x => x !== d) })}>Remove</button>
          </div>)}
        </div>
      </>}
      <div className="challenge-footer"><button className="text-button" disabled={busy}
        onClick={() => setLeaving(true)}>Leave challenge</button></div>
    </> : <form className="entry-form challenge-form" onSubmit={start}>
      {['emergency', 'weekly'].includes(key) && <label>{key === 'emergency' ? 'Savings target (₹)' : 'Weekly amount (₹)'}
        <input type="number" min=".01" max="1000000000" step=".01" required
          readOnly={key === 'weekly' && state.dates.length > 0} value={amount} onChange={e => setAmount(e.target.value)}/></label>}
      <button className="primary" disabled={busy}>{(state.marked?.length || state.dates?.length || state.contributions?.length) ? 'Resume challenge' : 'Start challenge'}</button>
      {formError && <p className="form-error" role="alert">{formError}</p>}
    </form>}
    {error && !leaving && <p className="form-error" role="alert">{error}</p>}
    {leaving && <Modal title="Leave challenge" onClose={close}>
      <p>Your progress will be kept if you choose to resume.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="inline-actions">
        <button className="secondary" onClick={close}>Cancel</button>
        <button className="primary" disabled={busy} onClick={async () => {
          if (await onSave({ ...state, enrolled: false })) close();
        }}>Leave challenge</button>
      </div>
    </Modal>}
  </section>;
}
