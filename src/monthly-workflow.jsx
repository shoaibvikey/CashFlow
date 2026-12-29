import React, { useState } from 'react';
import { Check, CalendarDays } from 'lucide-react';
import { Modal, money } from './components';
import { incomeForMonth, monthlyObligations } from './cashflow';
import { localDate, monthLabel } from './data';

export function IncomeCheckIn({ data, onClose, onSave, busy }) {
  const month = localDate().slice(0,7), income = incomeForMonth(data,month);
  const rates = data.settings.preferences?.shiftRates || {};
  const [shift,setShift] = useState(income.shift || ''), [base,setBase] = useState(String(income.base || ''));
  const [allowance,setAllowance] = useState(income.confirmed ? String(income.allowance) : '');
  const [dayRate,setDayRate] = useState(String(rates.day ?? '')), [nightRate,setNightRate] = useState(String(rates.night ?? ''));
  const [error,setError] = useState('');
  function changeShift(value) {
    setShift(value);
    const rate = value === 'night' ? nightRate : dayRate;
    setAllowance(rate === '' ? '' : rate);
  }
  async function save(e) {
    e.preventDefault();
    const nums = [base,allowance,dayRate,nightRate].filter(v => v !== '').map(Number);
    if (!shift || base === '' || allowance === '' || nums.some(n => !Number.isFinite(n) || n < 0 || n >= 1e12)) {
      setError('Enter a shift and valid income amounts.'); return;
    }
    try { await onSave({base:Number(base),allowance:Number(allowance),shift,confirmed:true},
      {day:dayRate === '' ? null : Number(dayRate),night:nightRate === '' ? null : Number(nightRate)}); onClose(); }
    catch (err) { setError(err.message || 'Could not save income.'); }
  }
  return <Modal title="Monthly income" subtitle={monthLabel(month)} onClose={onClose}>
    <form className="entry-form" onSubmit={save}>
      <label>Base salary<input type="number" min="0" max="999999999999" step=".01" required value={base} onChange={e => setBase(e.target.value)}/></label>
      <label>Current shift<select required value={shift} onChange={e => changeShift(e.target.value)}>
        <option value="">Select shift</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="night">Night</option>
      </select></label>
      <label>Allowance received this month<input type="number" min="0" max="999999999999" step=".01" required value={allowance} onChange={e => setAllowance(e.target.value)}/></label>
      <details><summary>Shift allowance defaults</summary><div className="entry-form">
        <label>Morning / afternoon<input type="number" min="0" max="999999999999" step=".01" value={dayRate} onChange={e => setDayRate(e.target.value)}/></label>
        <label>Night<input type="number" min="0" max="999999999999" step=".01" value={nightRate} onChange={e => setNightRate(e.target.value)}/></label>
      </div></details>
      <div className="daily-total"><small>Total income</small><strong>{money(Number(base)+Number(allowance),data.settings.currency,2)}</strong></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Later</button>
        <button className="primary" disabled={busy}>Save income</button></div>
    </form>
  </Modal>;
}
export function PaymentReminders({ data, onPay, onIncome }) {
  const month = localDate().slice(0,7), rows = monthlyObligations(data,month);
  const paid = rows.filter(r => r.paid).length;
  return <section className="panel payment-reminders">
    <div className="panel-heading"><h2>Payments this month</h2><small>{paid} of {rows.length} paid</small></div>
    {!incomeForMonth(data,month).confirmed && <button className="text-button" onClick={onIncome}>Confirm monthly income</button>}
    {rows.length ? rows.map(row => <div className="reminder-row" key={row.type + row.id}>
      <span className="metric-icon blue">{row.paid ? <Check size={18}/> : <CalendarDays size={18}/>}</span>
      <span className="item-copy"><strong>{row.name}</strong><small>{row.paid ? 'Paid' : 'Pending'} · {row.day ? 'Due day ' + row.day : 'This month'}{row.account ? ' · ' + row.account.name : ''}</small></span>
      <b>{money(row.amount,data.settings.currency,2)}</b>
      {!row.paid && <button className="secondary" onClick={() => onPay(row)}>Log payment</button>}
    </div>) : <p className="muted-copy">No fixed payments scheduled this month.</p>}
  </section>;
}
