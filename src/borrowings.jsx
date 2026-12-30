import React, { useCallback, useEffect, useState } from 'react';
import { HandCoins, Plus } from 'lucide-react';
import { ConfirmAction, Empty, Modal, money } from './components';
import { id, localDate, monthLabel } from './data';
import { validBorrowings } from './budget-calculations';
import { referenceMatches } from './cashflow';

export function Borrowings({ data, saveSettings, busy, addRequest = false, onAddHandled, hideAdd = false }) {
  const currentMonth = localDate().slice(0,7);
  const [editing,setEditing] = useState(null), [confirm,setConfirm] = useState(false), [error,setError] = useState('');
  useEffect(() => {
    if (addRequest) {
      setEditing({borrowedMonth:currentMonth,month:currentMonth}); setError('');
      onAddHandled?.();
    }
  },[addRequest,currentMonth,onAddHandled]);
  const preferences = data.settings.preferences || {};
  const all = Array.isArray(preferences.borrowings) ? preferences.borrowings : [];
  const linked = b => data.expenses.some(e => referenceMatches(e,{type:'borrow',id:b.id,month:b.month}));
  const rows = [...validBorrowings(data)].map(b => ({...b,paid:b.paid || linked(b)})).sort((a,b) => a.month.localeCompare(b.month));
  const groups = [
    ['Due this month', rows.filter(b => b.month === currentMonth && !b.paid)],
    ['Upcoming', rows.filter(b => b.month > currentMonth && !b.paid)],
    ['History', rows.filter(b => b.paid || b.month < currentMonth)],
  ];
  const close = useCallback(() => { setEditing(null); setConfirm(false); setError(''); },[]);
  async function persist(next) {
    try { await saveSettings({preferences:{...preferences,borrowings:next}}); close(); }
    catch (e) { setError(e.message || 'Could not save borrowing.'); }
  }
  function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const name = String(form.get('name')).trim(), amount = Number(form.get('amount'));
    const borrowedMonth = String(form.get('borrowedMonth')), month = String(form.get('month'));
    const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
    if (!name || !Number.isFinite(amount) || amount <= 0 || amount >= 1e12 ||
        !monthPattern.test(borrowedMonth) || !monthPattern.test(month) || month < borrowedMonth) {
      setError('Enter a lender, a positive amount and a repayment month on or after the borrowing month.'); return;
    }
    if (editing.id && linked(editing) && (amount !== Number(editing.amount) || month !== editing.month)) {
      setError('Unlink the recorded payment before changing its amount or month.'); return;
    }
    const row = {id:editing.id || id(), name, amount, borrowedMonth, month, paid:form.get('paid') === 'paid'};
    persist(editing.id ? all.map(b => b.id === editing.id ? row : b) : [...all,row]);
  }
  return <section className="panel spaced">
    <div className="panel-heading"><h2>Borrowed money</h2>
      {!hideAdd && <button className="secondary" onClick={() => {setEditing({borrowedMonth:currentMonth,month:currentMonth});setError('');}}><Plus size={16}/> Add borrowing</button>}</div>
    {rows.length ? groups.filter(([,items]) => items.length).map(([label,items]) => <div key={label}>
      <h3 className="borrowing-group-title">{label}</h3>
      {items.map(b => <div className="item-row" key={b.id}>
        <span className="metric-icon blue"><HandCoins size={18}/></span>
        <div className="item-copy"><strong>{b.name}</strong><small>
          {b.borrowedMonth ? 'Borrowed ' + monthLabel(b.borrowedMonth) + ' · ' : ''}
          {b.paid ? 'Repaid' : b.month < currentMonth ? 'Overdue' : 'Due'} {monthLabel(b.month)}
        </small></div>
        <b>{money(b.amount,data.settings.currency,2)}</b>
        <button className="text-button" onClick={() => {setEditing(all.find(row => row.id === b.id) || b);setError('');}} aria-label={'Edit borrowing from ' + b.name}>Edit</button>
      </div>)}
    </div>) : <Empty title="No borrowings">Add borrowed money and its repayment month.</Empty>}
    {editing && <Modal title={editing.id?'Edit borrowing':'Add borrowing'} onClose={close}>
      {confirm ? <ConfirmAction message="Remove this borrowing?" busy={busy} confirmLabel="Confirm removal"
        onConfirm={() => linked(editing) ? (setConfirm(false),setError('Unlink the recorded payment before removing this borrowing.')) :
          persist(all.filter(b => b.id !== editing.id))} onCancel={() => setConfirm(false)}/> : <>
      <form className="entry-form" onSubmit={submit}>
        <label>Borrowed from<input name="name" required maxLength={100} defaultValue={editing.name || ''} placeholder="Lender name"/></label>
        <label>Amount borrowed<input name="amount" type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" required defaultValue={editing.amount || ''} placeholder="0.00"/></label>
        <label>Borrowing month<input name="borrowedMonth" type="month" required defaultValue={editing.borrowedMonth || editing.month || currentMonth}/></label>
        <label>Repayment month<input name="month" type="month" required defaultValue={editing.month || currentMonth}/></label>
        <label>Repayment status<select name="paid" defaultValue={editing.paid ? 'paid' : 'not-paid'}>
          <option value="not-paid">Not paid</option><option value="paid">Paid</option>
        </select></label>
        {error && <p role="alert" className="form-error">{error}</p>}
        <div className="modal-actions"><button type="button" className="secondary" onClick={close}>Cancel</button>
          <button className="primary" disabled={busy}>Save borrowing</button></div>
      </form>
      {editing.id && <button className="delete-link" onClick={() => setConfirm(true)}>Remove borrowing</button>}
      </>}
    </Modal>}
  </section>;
}
