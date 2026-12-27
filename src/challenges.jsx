import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, Trophy } from 'lucide-react';
import { Modal, money } from './components';
import './challenges.css';

const numbers = Array.from({ length: 365 }, (_, i) => i + 1);
const target = 365 * 366 / 2;

export function Challenges({ preferences, saveSettings, busy }) {
  const saved = preferences.rupeeChallenge || {};
  const marked = useMemo(() => new Set(
    (Array.isArray(saved.marked) ? saved.marked : [])
      .filter(n => Number.isInteger(n) && n >= 1 && n <= 365)
  ), [saved.marked]);
  const [filter, setFilter] = useState('All');
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const close = useCallback(() => setLeaving(false), []);
  const enrolled = saved.enrolled === true;
  const total = [...marked].reduce((sum, n) => sum + n, 0);
  const visible = numbers.filter(n => filter === 'All' || (filter === 'Marked' ? marked.has(n) : !marked.has(n)));

  async function persist(next) {
    if (saving.current || busy) return;
    saving.current = true;
    setError('');
    try {
      await saveSettings({ preferences: { ...preferences, rupeeChallenge: next } });
      setLeaving(false);
    } catch (err) {
      setError(err.message || 'Could not save challenge progress.');
    } finally {
      saving.current = false;
    }
  }
  function join() {
    setFilter('All');
    persist({ enrolled: true, marked: [...marked].sort((a, b) => a - b) });
  }
  function toggle(n) {
    const next = new Set(marked);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    persist({ enrolled: true, marked: [...next].sort((a, b) => a - b) });
  }

  return <>
    <div className="page-heading"><h1>Challenges</h1></div>
    <section className="panel challenge-card">
      <div className="challenge-title">
        <span className="metric-icon violet"><Trophy size={22}/></span>
        <div><h2>₹1–₹365 savings challenge</h2><p>Save each number once, in any order.</p></div>
      </div>
      {enrolled ? <>
        <div className="challenge-stats">
          <div><small>Saved</small><strong>{money(total,'INR')}</strong></div>
          <div><small>Target</small><strong>{money(target,'INR')}</strong></div>
          <div><small>Numbers marked</small><strong>{marked.size} / 365</strong></div>
        </div>
        <div className="challenge-progress" role="progressbar" aria-label="Savings progress"
          aria-valuemin={0} aria-valuemax={target} aria-valuenow={total}>
          <span style={{ width: (total / target * 100) + '%' }}/>
        </div>
        {marked.size === 365 && <p className="challenge-complete"><Check size={17}/> Challenge completed</p>}
        <div className="challenge-tools">
          <h3>Numbers</h3>
          <div className="segmented" aria-label="Filter numbers">
            {['All','Remaining','Marked'].map(f => <button key={f} type="button"
              className={filter === f ? 'selected' : ''} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f}</button>)}
          </div>
        </div>
        <div className="challenge-grid">
          {visible.map(n => <button key={n} type="button" className={marked.has(n) ? 'marked' : ''}
            aria-pressed={marked.has(n)} aria-label={`₹${n}, ${marked.has(n) ? 'marked' : 'unmarked'}`}
            disabled={busy} onClick={() => toggle(n)}>{n}</button>)}
        </div>
        {!visible.length && <p className="muted-copy">No numbers in this view yet.</p>}
        <div className="challenge-footer"><button className="text-button" disabled={busy}
          onClick={() => { setError(''); setLeaving(true); }}>Leave challenge</button></div>
      </> : <>
        <div className="challenge-stats">
          <div><small>Target</small><strong>{money(target,'INR')}</strong></div>
          <div><small>Numbers</small><strong>365</strong></div>
        </div>
        <button className="primary" disabled={busy} onClick={join}>{marked.size ? 'Resume challenge' : 'Start challenge'}</button>
      </>}
      {error && !leaving && <p className="form-error" role="alert">{error}</p>}
    </section>
    {leaving && <Modal title="Leave challenge" onClose={close}>
      <p>Your marked numbers will be kept if you choose to resume.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="inline-actions">
        <button className="secondary" onClick={close}>Cancel</button>
        <button className="primary" disabled={busy}
          onClick={() => persist({ enrolled: false, marked: [...marked].sort((a, b) => a - b) })}>Leave challenge</button>
      </div>
    </Modal>}
  </>;
}
