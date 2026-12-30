import { useSection } from './navigation';
import React, { useCallback, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarCheck, Check, CircleDollarSign, Info, PiggyBank, Plus, Search, Shield, Trophy } from 'lucide-react';
import { Modal, money } from './components';
import { displayDate, id, localDate } from './data';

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
const rupees = value => money(value, 'INR', Number.isInteger(value) ? 0 : 2);
function progressValues(key, state) {
  const target = key === 'rupee' ? rupeeTarget : key === 'emergency' ? state.amount : key === 'weekly' ? roundMoney(state.amount * 12) : key === 'noSpend' ? 7 : 4;
  const total = key === 'rupee' ? state.marked.reduce((s, n) => s + n, 0) :
    key === 'emergency' ? roundMoney(state.contributions.reduce((s, c) => s + c.amount, 0)) :
    key === 'weekly' ? roundMoney(state.dates.length * state.amount) : state.dates.length;
  const unit = key === 'noSpend' ? 'days' : key === 'review' ? 'reviews' : '';
  const detail = key === 'rupee' ? state.marked.length + ' of 365 marked' :
    key === 'weekly' ? state.dates.length + ' of 12 deposits' : null;
  return { total, target, unit, detail };
}

function ChallengeProgress({ challenge, state }) {
  const { total, target, unit, detail } = progressValues(challenge.key, state);
  const percent = Math.min(100, total * 100 / target);
  const label = unit ? total + ' of ' + target + ' ' + unit : rupees(total) + ' of ' + rupees(target);
  return <div className="challenge-summary">
    <div className="challenge-value">
      <span><strong>{unit ? total : rupees(total)}</strong> of {unit ? target + ' ' + unit : rupees(target)}</span>
      {total >= target ? <b className="challenge-complete"><Check size={15}/> Complete</b> :
        <b>{percent > 0 && percent < 1 ? '<1' : Math.min(99, Math.round(percent))}%</b>}
    </div>
    <div className="challenge-progress" role="progressbar" aria-label={challenge.title + ' progress'}
      aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(total, target)} aria-valuetext={label}>
      <span style={{ width: percent + '%' }}/>
    </div>
    {detail && <small>{detail}</small>}
  </div>;
}

function ChallengeTitle({ challenge, onInfo }) {
  const Icon = challenge.icon;
  return <div className="challenge-title">
    <span className={'challenge-icon ' + challenge.key}><Icon size={22}/></span>
    <h2>{challenge.title}</h2>
    <button className="icon-button challenge-info" aria-haspopup="dialog"
      aria-label={'About ' + challenge.title} onClick={onInfo}><Info size={19}/></button>
  </div>;
}

function ChallengeIntro({ challenge, state, busy, error, onSave, onClose }) {
  const { key } = challenge;
  const [amount, setAmount] = useState(String(state.amount || 500));
  const [formError, setFormError] = useState('');
  const configure = key === 'emergency' || key === 'weekly';
  const resume = !!(state.marked?.length || state.dates?.length || state.contributions?.length);
  function start(e) {
    e.preventDefault();
    const n = Number(amount);
    if (configure && !validAmount(n)) { setFormError('Enter a valid amount greater than zero.'); return; }
    setFormError('');
    onSave({ ...state, enrolled: true, ...(configure ? { amount: roundMoney(n) } : {}) });
  }
  return <Modal title={challenge.title} onClose={onClose}>
    <div className="challenge-intro">
      <p>{challenge.description}</p>
      {state.enrolled ? <button className="secondary" onClick={onClose}>Done</button> :
        <form className="entry-form" onSubmit={start}>
          {configure && <label>{key === 'emergency' ? 'Savings target (₹)' : 'Weekly amount (₹)'}
            <input type="number" inputMode="decimal" min=".01" max="1000000000" step=".01" required
              readOnly={key === 'weekly' && state.dates.length > 0} value={amount} onChange={e => setAmount(e.target.value)}/></label>}
          {(formError || error) && <p className="form-error" role="alert">{formError || error}</p>}
          <button className="primary" disabled={busy}>{resume ? 'Resume challenge' : 'Start challenge'}<ArrowRight size={16}/></button>
        </form>}
    </div>
  </Modal>;
}

function EmptyChallenges({ onChoose }) {
  return <section className="panel challenge-empty">
    <svg viewBox="0 0 190 128" width="174" aria-hidden="true" fill="none">
      <circle cx="95" cy="62" r="60" fill="var(--soft)"/>
      <ellipse cx="95" cy="110" rx="72" ry="5" fill="#5647bd" opacity=".12"/>
      <path d="M70 33H46c0 25 10 33 30 33m44-33h24c0 25-10 33-30 33" stroke="#9386f5" strokeWidth="7" strokeLinejoin="round"/>
      <path fill="#5845c3" d="M90 68h10v18c0 5 4 7 10 9H80c6-2 10-4 10-9z"/>
      <path fill="#7965e7" d="M65 25h60v16c0 24-13 37-30 37S65 65 65 41z"/>
      <path fill="#5543bf" d="M111 25h14v16c0 24-13 37-30 37 11-10 16-23 16-42z"/>
      <rect x="60" y="21" width="70" height="9" rx="4.5" fill="#9b8cff"/>
      <path fill="#a3f5d8" d="m95 35 4.2 8.5 9.5 1.4-6.9 6.6 1.7 9.3-8.5-4.4-8.5 4.4 1.7-9.3-6.9-6.6 9.5-1.4z"/>
      <rect x="70" y="94" width="50" height="16" rx="4" fill="#35297c"/>
      <rect x="84" y="99" width="22" height="6" rx="2" fill="#c9c2ff"/>
      <path fill="#41c39e" d="M34 56q1 10 10 11-9 1-10 11-1-10-10-11 9-1 10-11zm104-48q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8z"/>
      <path fill="#9481ec" d="M153 72q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10z"/>
    </svg>
    <h2>No challenges yet</h2>
    <button className="text-button" onClick={onChoose}>Explore challenges <ArrowRight size={16}/></button>
  </section>;
}

export function HomeChallenges({ preferences = {}, navigate }) {
  const joined = challenges.filter(c => stateFor(c.key,preferences).enrolled);
  return <section className="panel home-challenges">
    <div className="panel-heading"><h2>Challenges</h2>
      <button className="text-button" onClick={() => navigate('Challenges')}>View all <ArrowRight size={16}/></button></div>
    {joined.length ? joined.map(c => {
      const state = stateFor(c.key,preferences), {total,target,unit} = progressValues(c.key,state);
      const percent = Math.min(100,Math.max(0,total/target*100)), Icon = c.icon;
      return <button className="home-challenge-row" key={c.key} onClick={() => navigate('Challenges','mine/' + c.key)}>
        <span className={'challenge-icon ' + c.key}><Icon size={20}/></span>
        <span className="home-challenge-copy"><strong>{c.title}</strong>
          <span className="challenge-progress" aria-hidden="true"><span style={{width:percent + '%'}}/></span>
          <small>{unit ? total + ' of ' + target + ' ' + unit : rupees(total) + ' of ' + rupees(target)}</small></span>
        <ArrowRight size={17}/>
      </button>;
    }) : <button className="text-button home-challenge-start" onClick={() => navigate('Challenges','catalog')}>
      <Trophy size={18}/> Take a challenge <ArrowRight size={16}/></button>}
  </section>;
}

export function Challenges({ preferences = {}, saveSettings, busy, entry }) {
  const [view, setView] = useSection('challenge',entry || 'mine');
  const [list,selected] = view.split('/');
  const catalog = list === 'catalog';
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const closeInfo = useCallback(() => {
    if (!saving.current) { setInfo(null); setError(''); }
  }, []);
  const joined = challenges.filter(c => stateFor(c.key, preferences).enrolled);
  const current = joined.find(c => c.key === selected);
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
  function open(key) { setError(''); setView(key ? list + '/' + key : list); window.scrollTo(0, 0); }
  function about(challenge) { setError(''); setInfo(challenge); }
  function showCatalog(value) {
    setError(''); setView(value ? 'catalog' : 'mine'); window.scrollTo(0, 0);
  }
  return <>
    <div className="page-heading challenge-heading"><h1>{catalog && !current ? 'Take challenge' : 'Challenges'}</h1>
      {!catalog && !current && <button className="primary" onClick={() => showCatalog(true)}><Plus size={18}/> Take challenge</button>}
      {current && <button className="challenge-back text-button" onClick={() => open(null)}>
        <ArrowLeft size={16}/>{catalog ? 'Challenge catalog' : 'My challenges'}</button>}
      {catalog && !current && <button className="challenge-back text-button" onClick={() => showCatalog(false)}>
        <ArrowLeft size={16}/> My challenges</button>}
    </div>
    {current ? <ChallengeDetail key={current.key} challenge={current} state={stateFor(current.key, preferences)}
        onSave={async next => {
          const saved = await save(current.key, next);
          if (saved && !next.enrolled) showCatalog(false);
          return saved;
        }} onInfo={() => about(current)} busy={busy} error={error}/> :
      !catalog && !joined.length ? <EmptyChallenges onChoose={() => showCatalog(true)}/> :
      <div className="challenge-catalog">
      {(catalog ? challenges : joined).map(c => {
        const state = stateFor(c.key, preferences);
        return <section className="panel challenge-option" key={c.key}>
          <ChallengeTitle challenge={c} onInfo={() => about(c)}/>
          {state.enrolled ? <ChallengeProgress challenge={c} state={state}/> : <p>{c.goal}</p>}
          <button className="challenge-open text-button" onClick={() => state.enrolled ? open(c.key) : about(c)}
            aria-haspopup={state.enrolled ? undefined : 'dialog'}
            aria-label={(state.enrolled ? 'View progress for ' : 'View challenge for ') + c.title}>
            {state.enrolled ? 'View progress' : 'View challenge'}<ArrowRight size={16}/>
          </button>
        </section>;
      })}
      </div>}
    {info && <ChallengeIntro challenge={info} state={stateFor(info.key, preferences)}
      busy={busy} error={error} onClose={closeInfo} onSave={async next => {
        if (await save(info.key, next)) {
          closeInfo();
          setView('mine/' + info.key);
          window.scrollTo(0,0);
        }
      }}/>}
  </>;
}

function ChallengeDetail({ challenge, state, onSave, onInfo, busy, error }) {
  const { key } = challenge;
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [date, setDate] = useState(localDate());
  const [contribution, setContribution] = useState('');
  const [formError, setFormError] = useState('');
  const close = useCallback(() => setLeaving(false), []);
  const { total, target } = progressValues(key, state);
  const complete = total >= target;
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
  const visible = key === 'rupee' && numbers.filter(n => String(n).startsWith(search) &&
    (filter === 'All' || (filter === 'Marked' ? marked.has(n) : !marked.has(n))));
  return <section className="panel challenge-card">
    <ChallengeTitle challenge={challenge} onInfo={onInfo}/>
    <ChallengeProgress challenge={challenge} state={state}/>
      {key === 'rupee' ? <>
        <div className="challenge-tools">
          <label className="challenge-search">
            <Search size={17} aria-hidden="true"/>
            <input type="search" inputMode="numeric" value={search} placeholder="Find amount" aria-label="Find amount" maxLength={3}
              onChange={e => setSearch(e.target.value.replace(/\D/g, ''))}/>
          </label>
          <div className="segmented" role="group" aria-label="Filter numbers">
            {['All','Remaining','Marked'].map(f => <button key={f} type="button"
              className={filter === f ? 'selected' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        <div className="challenge-grid">{visible.map(n => <button key={n} type="button" className={marked.has(n) ? 'marked' : ''}
          aria-pressed={marked.has(n)} aria-label={'₹' + n + (marked.has(n) ? ', marked' : ', unmarked')}
          disabled={busy} onClick={() => toggle(n)}>{n}</button>)}</div>
        {!visible.length && <p className="muted-copy">No matching amounts</p>}
      </> : <>
        {!complete && <form className="entry-form challenge-form" onSubmit={log}>
          <label>{key === 'noSpend' ? 'No-spend date' : key === 'emergency' ? 'Contribution date' : 'Date in the week'}
            <input type="date" required max={localDate()} value={date} onChange={e => { setDate(e.target.value); setFormError(''); }}/></label>
          {key === 'emergency' && <label>Contribution (₹)<input type="number" inputMode="decimal" min=".01" max="1000000000" step=".01" required
            value={contribution} onChange={e => setContribution(e.target.value)}/></label>}
          <button className="primary" disabled={busy}>{key === 'noSpend' ? 'Mark day' : key === 'review' ? 'Log review' :
            key === 'weekly' ? 'Log ' + rupees(state.amount) : 'Log deposit'}</button>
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
    {error && !leaving && <p className="form-error" role="alert">{error}</p>}
    {leaving && <Modal title="Leave challenge" onClose={close}>
      <p>Your progress will be kept if you choose to resume.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="inline-actions challenge-confirm">
        <button className="secondary" onClick={close}>Cancel</button>
        <button className="primary" disabled={busy} onClick={async () => {
          if (await onSave({ ...state, enrolled: false })) close();
        }}>Leave challenge</button>
      </div>
    </Modal>}
  </section>;
}
