import React, { useCallback, useState } from 'react';
import { ConfirmAction, Modal, money } from './components';
import { id, localDate, monthLabel, displayDate } from './data';
import { savingsForMonth } from './cashflow';

export function SavingsTracker({ data, month, saveSettings, busy }) {
  const prefs = data.settings.preferences || {}, currency = data.settings.currency;
  const savings = savingsForMonth(data,month);
  const [mode,setMode] = useState(''), [entry,setEntry] = useState(null), [error,setError] = useState('');
  const close = useCallback(() => {setMode('');setEntry(null);setError('');},[]);
  const cash = n => money(n,currency,2);
  function updatedGoals(previous, next) {
    if (!previous?.goalId && !next?.goalId) return undefined;
    return (data.settings.goals || []).map(goal => ({...goal,saved:Math.max(0,Number(goal.saved || 0) -
      (previous?.goalId === goal.id ? previous.amount : 0) + (next?.goalId === goal.id ? next.amount : 0))}));
  }
  async function persist(changes, goals) {
    try { await saveSettings({preferences:{...prefs,...changes},...(goals ? {goals} : {})}); close(); }
    catch (e) {setError(e.message || 'Could not save savings.');}
  }
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), amount = Number(f.get('amount'));
    if (!Number.isFinite(amount) || amount < 0 || amount >= 1e12 || (mode === 'entry' && amount <= 0)) {
      setError('Enter a valid amount.'); return;
    }
    if (mode === 'plan') {persist({savingsPlans:{...(prefs.savingsPlans || {}),[month]:amount}}); return;}
    const date = String(f.get('date')), name = String(f.get('name') || '').trim();
    if (date.slice(0,7) !== month || date > localDate() || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Choose a date in the selected month, no later than today.'); return;
    }
    const row = {id:entry?.id || id(),amount,date,name,goalId:String(f.get('goalId') || '')};
    const rows = prefs.savingsEntries || [];
    persist({savingsEntries:entry ? rows.map(r => r.id === entry.id ? row : r) : [...rows,row]},updatedGoals(entry,row));
  }
  function open(next, row = null) {setError('');setEntry(row);setMode(next);}
  return <section className="panel savings-report">
    <div className="panel-heading"><h2>Savings</h2><small>{monthLabel(month)}</small></div>
    <div className="cash-flow-lines">
      <span>{savings.customPlan ? 'Planned' : 'Suggested plan'} <b>{cash(savings.planned)}</b></span>
      <span>Saved <b>{cash(savings.saved)}</b></span>
      <span>Still planned <b>{cash(savings.remainingPlan)}</b></span>
    </div>
    {!savings.customPlan && <p className="form-hint">The default suggestion is 20% of salary. Set a plan to change it.</p>}
    <div className="inline-actions">
      <button className="secondary" onClick={() => open('plan')}>Set plan</button>
      <button className="primary" disabled={month > localDate().slice(0,7)} onClick={() => open('entry')}>Record savings</button>
    </div>
    {savings.entries.map(row => <button className="savings-entry" key={row.id} onClick={() => open('entry',row)}>
      <span>{row.name || 'Savings'} · {displayDate(row.date)}</span><b>{cash(row.amount)}</b></button>)}
    {mode && <Modal title={mode === 'plan' ? 'Savings plan' : mode === 'remove' ? 'Remove savings' : entry ? 'Edit savings' : 'Record savings'} onClose={close}>
      {mode === 'remove' ? <ConfirmAction message="Remove this savings entry?" busy={busy}
        onCancel={() => open('entry',entry)} onConfirm={() => persist({savingsEntries:(prefs.savingsEntries || []).filter(r => r.id !== entry.id)},updatedGoals(entry,null))}/> :
      <form className="entry-form" onSubmit={submit}>
        <label>{mode === 'plan' ? 'Monthly target' : 'Amount saved'}<input name="amount" type="number" min={mode === 'plan' ? '0' : '0.01'} max="999999999999" step=".01" required
          defaultValue={mode === 'plan' ? savings.planned : entry?.amount || ''}/></label>
        {mode === 'entry' && <>
          <label>Date<input name="date" type="date" min={month + '-01'} max={month === localDate().slice(0,7) ? localDate() : month + '-' + String(new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate()).padStart(2,'0')}
            required defaultValue={entry?.date || (month === localDate().slice(0,7) ? localDate() : month + '-01')}/></label>
          <label>Note <small className="optional">(optional)</small><input name="name" maxLength={60} defaultValue={entry?.name || ''}/></label>
          {!!data.settings.goals?.length && <label>Goal <small className="optional">(optional)</small>
            <select name="goalId" defaultValue={entry?.goalId || ''}><option value="">No goal</option>
              {data.settings.goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
        </>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          {entry && <button type="button" className="danger-outline" onClick={() => open('remove',entry)}>Remove</button>}
          <button type="button" className="secondary" onClick={close}>Cancel</button><button className="primary" disabled={busy}>Save</button>
        </div>
      </form>}
    </Modal>}
  </section>;
}
