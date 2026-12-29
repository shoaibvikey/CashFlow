import React, { useState } from 'react';
import { Check, CalendarDays } from 'lucide-react';
import { Modal, money } from './components';
import { incomeForMonth, monthlyCashFlow, monthlyObligations } from './cashflow';
import { localDate, monthLabel } from './data';

export function IncomeCheckIn({ data, onClose, onSave, busy }) {
  const month = localDate().slice(0,7), income = incomeForMonth(data,month);
  const worksShifts = data.settings.preferences?.worksShifts;
  const [shiftWork,setShiftWork] = useState(typeof worksShifts === 'boolean' ? String(worksShifts) : '');
  const [editingSchedule,setEditingSchedule] = useState(typeof worksShifts !== 'boolean');
  const [salary,setSalary] = useState(typeof worksShifts === 'boolean' && (worksShifts === false || income.confirmed)
    ? String(income.total) : '');
  const [error,setError] = useState('');
  function changeShiftWork(value) {
    setShiftWork(value);
    setSalary(value === 'false' ? String(data.settings.salary || '') : '');
  }
  async function save(e) {
    e.preventDefault();
    const amount = Number(salary);
    if (!shiftWork || salary === '' || !Number.isFinite(amount) || amount < 0 || amount >= 1e12) {
      setError('Choose whether you work shifts and enter a valid salary.'); return;
    }
    try { await onSave(amount,shiftWork === 'true'); onClose(); }
    catch (err) { setError(err.message || 'Could not save income.'); }
  }
  return <Modal title={editingSchedule ? 'Salary settings' : 'Monthly salary'} subtitle={monthLabel(month)} onClose={onClose}>
    <form className="entry-form" onSubmit={save}>
      {editingSchedule && <label>Do you work shifts?<select required value={shiftWork} onChange={e => changeShiftWork(e.target.value)}>
        <option value="">Select an option</option><option value="true">Yes</option><option value="false">No</option>
      </select></label>}
      {shiftWork && <label>{shiftWork === 'true' ? 'Salary received this month' : 'Fixed monthly salary'}
        <input type="number" min="0" max="999999999999" step=".01" required value={salary} onChange={e => setSalary(e.target.value)}/>
      </label>}
      {!editingSchedule && <button type="button" className="text-button" onClick={() => setEditingSchedule(true)}>Change work schedule</button>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Later</button>
        <button className="primary" disabled={busy}>Save income</button></div>
    </form>
  </Modal>;
}
export function PaymentReminders({ data, onPay, onIncome, onCredit }) {
  const month = localDate().slice(0,7), rows = monthlyObligations(data,month);
  const creditDue = monthlyCashFlow(data,month).statements;
  const paid = rows.filter(r => r.paid).length;
  return <section className="panel payment-reminders">
    <div className="panel-heading"><h2>Payments this month</h2><small>{paid} of {rows.length} paid</small></div>
    {(typeof data.settings.preferences?.worksShifts !== 'boolean' || (data.settings.preferences.worksShifts && !incomeForMonth(data,month).confirmed)) && <button className="text-button" onClick={onIncome}>Confirm monthly income</button>}
    {rows.length ? rows.map(row => <div className="reminder-row" key={row.type + row.id}>
      <span className="metric-icon blue">{row.paid ? <Check size={18}/> : <CalendarDays size={18}/>}</span>
      <span className="item-copy"><strong>{row.name}</strong><small>{row.paid ? 'Paid' : 'Pending'} · {row.day ? 'Due day ' + row.day : 'This month'}{row.account ? ' · ' + row.account.name : ''}</small></span>
      <b>{money(row.amount,data.settings.currency,2)}</b>
      {!row.paid && <button className="secondary" onClick={() => onPay(row)}>Log payment</button>}
    </div>) : <p className="muted-copy">No fixed payments scheduled this month.</p>}
    {creditDue.length > 0 && <div className="credit-details"><h3>Estimated credit bills due</h3>
      {creditDue.map(s => <div className="reminder-row" key={s.account.id + s.month}>
        <span className="item-copy"><strong>{s.account.name}</strong><small>{monthLabel(s.month)}</small></span>
        <b>{money(s.remaining,data.settings.currency,2)}</b><button className="secondary" onClick={onCredit}>Manage</button>
      </div>)}
    </div>}
  </section>;
}
