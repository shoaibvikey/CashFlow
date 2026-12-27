import React, { useCallback, useState } from 'react';
import { HandCoins, Plus } from 'lucide-react';
import { Empty, Modal, money } from './components';
import { id, localDate, monthLabel } from './data';
import { borrowingsForMonth } from './budget-calculations';

export function Borrowings({ data, saveSettings, busy }) {
  const monthNow = localDate().slice(0,7);
  const [month,setMonth] = useState(monthNow);
  const [editing,setEditing] = useState(null), [confirm,setConfirm] = useState(false), [error,setError] = useState('');
  const preferences = data.settings.preferences || {};
  const all = Array.isArray(preferences.borrowings) ? preferences.borrowings : [];
  const rows = borrowingsForMonth(data,month);
  const close = useCallback(() => { setEditing(null); setConfirm(false); setError(''); },[]);
  async function persist(next) {
    try { await saveSettings({preferences:{...preferences,borrowings:next}}); close(); }
    catch (e) { setError(e.message || 'Could not save borrowing.'); }
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name')).trim(), amount = Number(form.get('amount')), repaymentMonth = String(form.get('month'));
    if (!name || !Number.isFinite(amount) || amount <= 0 || amount >= 1e12 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(repaymentMonth)) {
      setError('Enter a lender, a positive amount and a repayment month.'); return;
    }
    const row = {id:editing.id || id(), name, amount, month:repaymentMonth, paid:form.get('paid') === 'on'};
    setMonth(repaymentMonth);
    persist(editing.id ? all.map(b => b.id === editing.id ? row : b) : [...all,row]);
  }
  return <section className="panel spaced">
    <div className="panel-heading"><h2>Borrowed money</h2>
      <button className="secondary" onClick={() => {setEditing({month});setError('');}}><Plus size={16}/> Add borrowing</button></div>
    <label className="borrowing-month">Repayment month <input type="month" value={month} onChange={e => {if(e.target.value) setMonth(e.target.value);}}/></label>
    {rows.length ? rows.map(b => <div className="item-row" key={b.id}>
      <span className="metric-icon blue"><HandCoins size={18}/></span>
      <div className="item-copy"><strong>{b.name}</strong><small>{b.paid?'Repaid':'Due'} · {monthLabel(b.month)}</small></div>
      <b>{money(b.amount,data.settings.currency,2)}</b>
      <button className="text-button" onClick={() => {setEditing(b);setError('');}} aria-label={'Edit borrowing from ' + b.name}>Edit</button>
    </div>) : <Empty title="No borrowings this month">Record money borrowed from someone and the month you plan to repay it.</Empty>}
    {editing && <Modal title={editing.id?'Edit borrowing':'Add borrowing'} onClose={close}>
      <form className="entry-form" onSubmit={submit}>
        <label>Borrowed from<input name="name" required maxLength={100} defaultValue={editing.name || ''} placeholder="Lender name"/></label>
        <label>Amount to repay<input name="amount" type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" required defaultValue={editing.amount || ''}/></label>
        <label>Repayment month<input name="month" type="month" required defaultValue={editing.month || monthNow}/></label>
        <label className="toggle-row"><span>Repaid</span><input name="paid" type="checkbox" defaultChecked={!!editing.paid}/></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="modal-actions"><button type="button" className="secondary" onClick={close}>Cancel</button>
          <button className="primary" disabled={busy}>Save borrowing</button></div>
      </form>
      {editing.id && (confirm ? <div className="confirm-box"><p>Remove this borrowing?</p>
        <button className="danger" disabled={busy} onClick={() => persist(all.filter(b => b.id !== editing.id))}>Confirm removal</button>
        <button className="secondary" onClick={() => setConfirm(false)}>Cancel</button></div> :
        <button className="delete-link" onClick={() => setConfirm(true)}>Remove borrowing</button>)}
    </Modal>}
  </section>;
}
