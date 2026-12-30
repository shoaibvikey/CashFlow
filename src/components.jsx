import { useDialogBack } from './navigation';
import { createPortal } from 'react-dom';
import React, { useEffect, useRef, useState } from 'react';
import { X, ArrowUpRight, ChevronRight, Wallet, Utensils, Car, ShoppingBag, Zap, HeartPulse, Layers, Pencil, Trash2, Plus, CalendarDays, CircleCheck, AlertCircle } from 'lucide-react';
import { dateOffset, displayDate, localDate, palette } from './data';
import { billSchedule, frequencies } from './schedules';
import { isCreditMethod, paymentLabel, paymentMethods, loanCreditAccount, loanInMonth } from './payments';
import { monthlyObligations } from './cashflow';

export function Brand() {
  return <div className="brand"><span className="brand-mark">
    <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="39" height="39"/>
  </span><span>CashFlow<span className="brand-dot">.</span></span></div>;
}
export function CategoryIcon({ name = '', size = 19 }) {
  const n = name.toLowerCase();
  const Icon = /food|dining|groc|eat|coffee/.test(n) ? Utensils : /transport|fuel|cab|travel/.test(n) ? Car :
    /shop|cloth/.test(n) ? ShoppingBag : /util|electric|internet/.test(n) ? Zap :
    /health|pharm|medic/.test(n) ? HeartPulse : Layers;
  return <Icon size={size} strokeWidth={1.8}/>;
}
export function CategoryBadge({ category }) {
  const color = category?.color || '#7561df';
  return <span className="category-badge" style={{ '--category-color': color }}>
    <span className="category-icon"><CategoryIcon name={category?.name}/></span>
    <span>{category?.name || 'Uncategorized'}</span>
  </span>;
}
export function OptionalMark() {
  return <><span className="optional-mark" aria-hidden="true">*</span><span className="sr-only"> (optional)</span></>;
}
export function money(value, currency = 'INR', decimals = 0) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(Number(value) || 0);
}
export function Modal({ title, subtitle, onClose, children, wide = false }) {
  const ref = useRef(null);
  function dismiss() {
    const cancel = ref.current?.querySelector('.confirm-action [data-cancel]');
    if (cancel) cancel.click();
    else onClose();
  }
  useDialogBack(dismiss);
  useEffect(() => {
    const previous = document.activeElement;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    function key(e) {
      if (e.key === 'Escape') dismiss();
      if (e.key === 'Tab') {
        const els = [...(ref.current?.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]') || [])];
        if (!els.length) return;
        if (e.shiftKey && (document.activeElement === els[0] || document.activeElement === ref.current)) { e.preventDefault(); els.at(-1).focus(); }
        else if (!e.shiftKey && document.activeElement === els.at(-1)) { e.preventDefault(); els[0].focus(); }
      }
    }
    document.addEventListener('keydown', key);
    return () => { document.body.style.overflow = original; document.removeEventListener('keydown', key); previous?.focus(); };
  }, [onClose]);
  return createPortal(<div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className={'modal' + (wide ? ' modal-wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20}/></button></div>
      {children}
    </section>
  </div>, document.body);
}
export function StatusPopup({ notice, onClose }) {
  if (!notice) return null;
  const Icon = notice.kind === 'error' ? AlertCircle : CircleCheck;
  return createPortal(<div className="status-popup-wrap">
    <div className={'status-popup ' + notice.kind} role={notice.kind === 'error' ? 'alert' : 'status'}>
      <Icon size={23}/><span>{notice.message}</span>
      <button className="icon-button" aria-label="Dismiss notification" onClick={onClose}><X size={18}/></button>
    </div>
  </div>, document.body);
}
export function ConfirmAction({ message, onConfirm, onCancel, busy, confirmLabel = 'Confirm delete' }) {
  const ref = useRef(null);
  useEffect(() => {
    const modal = ref.current?.closest('.modal');
    if (modal) modal.scrollTop = 0;
    ref.current?.focus();
  },[]);
  return <div className="confirm-action" ref={ref} tabIndex={-1}>
    <h3>{message}</h3><p>This cannot be undone.</p>
    <div className="modal-actions"><button type="button" className="secondary" data-cancel onClick={onCancel}>Cancel</button>
      <button type="button" className="danger" disabled={busy} onClick={onConfirm}>{confirmLabel}</button></div>
  </div>;
}
export function ExpenseDateField({ value, onChange }) {
  const today = localDate(), yesterday = dateOffset(-1);
  const [pickerActive,setPickerActive] = useState(() => value !== today && value !== yesterday);
  return <fieldset className="expense-date-field">
    <legend>Date</legend>
    <div className="expense-date-options">
      {[['Yesterday',yesterday],['Today',today]].map(([label,dateValue]) =>
        <button key={dateValue} type="button" aria-pressed={!pickerActive && value === dateValue}
          onClick={() => {setPickerActive(false);onChange(dateValue);}}>{label}</button>)}
      <div className={'expense-date-picker' + (pickerActive ? ' selected' : '')}>
        <span aria-hidden="true"><CalendarDays size={16}/>{pickerActive && value
          ? displayDate(value,{day:'numeric',month:'short',...(value.slice(0,4) !== today.slice(0,4) ? {year:'numeric'} : {})}) : 'Pick date'}</span>
        <input type="date" name="date" aria-label="Pick date" required value={value}
          onChange={e => {setPickerActive(true);onChange(e.target.value);}}
          onClick={e => { setPickerActive(true); try { e.currentTarget.showPicker?.(); } catch { /* Native date control remains available. */ } }}/>
      </div>
    </div>
  </fieldset>;
}
export function PaymentFields({ preferences = {}, value, onChange, data, date, expenseId, hideLoanLink = false }) {
  const accounts = (preferences.creditAccounts || []).filter(a => a.type === value.method);
  const loans = data && value.accountId ? data.loans.filter(l =>
    loanCreditAccount(data,l.id) === value.accountId && loanInMonth(l,date?.slice(0,7)) &&
    !data.expenses.some(e => e.id !== expenseId && ((e.loan_id === l.id && e.date.slice(0,7) === date.slice(0,7)) ||
      (e.ref_type === 'loan' && e.ref_id === l.id && e.ref_month === date.slice(0,7))))) : [];
  return <div className="payment-fields">
    <label>Paid with<select name="payment_method" value={value.method} required
      onChange={e => {
        const method = e.target.value;
        const matches = (preferences.creditAccounts || []).filter(a => a.type === method);
        onChange({method,accountId:matches.length === 1 ? matches[0].id : '',loanId:''});
      }}>
      <option value="" disabled>Select payment method</option>
      {paymentMethods.map(([key,label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    {isCreditMethod(value.method) && <label><span>Credit account <OptionalMark/></span>
      <select name="payment_account_id" required={accounts.length > 0} value={value.accountId || ''} onChange={e => onChange({...value,accountId:e.target.value,loanId:''})}>
        <option value="">{accounts.length ? 'Select account' : 'Unassigned'}</option>
        {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      {!accounts.length && <small className="form-hint">Add an account in Purchasing power to track its balance.</small>}
    </label>}
    {!hideLoanLink && isCreditMethod(value.method) && value.accountId && !!loans.length && <label><span>Link EMI <OptionalMark/></span>
      <select name="loan_id" value={loans.some(l => l.id === value.loanId) ? value.loanId : ''} onChange={e => onChange({...value,loanId:e.target.value})}>
        <option value="">Regular expense</option>
        {loans.map(l => <option key={l.id} value={l.id}>{l.name} · {l.amount}</option>)}
      </select><small className="form-hint">Link this payment to the scheduled installment.</small>
    </label>}
    {!isCreditMethod(value.method) && <input type="hidden" name="payment_account_id" value=""/>}
  </div>;
}
export function EntryForm({ type, item, preset, categories, settings, date, preferences = {}, expenses = [], data, onSave, onCancel, onDelete, busy }) {
  const [error, setError] = useState('');
  const active = categories.filter(c => !c.archived || c.id === item?.category_id);
  const [category, setCategory] = useState(item?.category_id || active[0]?.id || '');
  const [payment,setPayment] = useState({method:item ? item.payment_method || '' : preset?.account?.type || 'upi',
    accountId:item?.payment_account_id || preset?.account?.id || '',loanId:item?.loan_id || ''});
  const [reference,setReference] = useState(item?.ref_type ? {type:item.ref_type,id:item.ref_id,month:item.ref_month} : preset || null);
  const [expenseDate,setExpenseDate] = useState(item?.date || date || localDate());
  const [expenseAmount,setExpenseAmount] = useState(String(item?.amount || preset?.amount || ''));
  const [billAmountMode,setBillAmountMode] = useState(() => {
    const billId = item?.ref_type === 'bill' ? item.ref_id : preset?.type === 'bill' ? preset.id : '';
    const usual = data?.bills.find(b => b.id === billId)?.amount;
    return item && billId && Number(item.amount) !== Number(usual) ? 'actual' : 'usual';
  });
  const bill = reference?.type === 'bill' ? data?.bills.find(b => b.id === reference.id) : null;
  const [expenseNote,setExpenseNote] = useState(item?.note || preset?.name || '');
  const [unlinked,setUnlinked] = useState(false);
  const obligations = type === 'expense' && data && /^\d{4}-\d{2}/.test(expenseDate)
    ? monthlyObligations(data,expenseDate.slice(0,7)).filter(o => !o.paid || (item && o.expense?.id === item.id)) : [];
  const matches = !reference && !unlinked && expenseNote.trim() ? obligations.filter(o =>
    o.name?.trim().toLowerCase() === expenseNote.trim().toLowerCase() && Number(o.amount) === Number(expenseAmount)) : [];
  const suggestedReference = matches.length === 1 ? matches[0] : null;
  const recentIds = [...new Set([...expenses].sort((a,b) => b.date.localeCompare(a.date) || (b.created_at || '').localeCompare(a.created_at || '')).map(e => e.category_id))];
  const suggested = [...active].sort((a,b) => {
    const rank = c => {
      const favorite = (preferences.favoriteCategories || []).indexOf(c.id);
      const recent = recentIds.indexOf(c.id);
      return favorite >= 0 ? favorite : recent >= 0 ? 100 + recent : 1000;
    };
    return rank(a) - rank(b);
  }).slice(0,4);
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if ('amount' in values) values.amount = Number(values.amount);
    if ('salary' in values) values.salary = Number(values.salary);
    if (type === 'loan' && values.start_date) values.start_date += '-01';
    if ('installments' in values) values.installments = Number(values.installments);
    if ('frequency' in values) values.frequency = Number(values.frequency);
    if ('due_day' in values) values.due_day = values.due_day ? Number(values.due_day) : null;
    if ('name' in values) values.name = values.name.trim();
    if ('note' in values) values.note = values.note.trim();
    if (type === 'expense') {
      values.loan_id = payment.loanId && data?.loans.some(l => l.id === payment.loanId &&
        loanCreditAccount(data,l.id) === payment.accountId && loanInMonth(l,expenseDate.slice(0,7))) ? payment.loanId : '';
      const loan = data?.loans.find(l => l.id === values.loan_id);
      if (loan && Number(values.amount) !== Number(loan.amount)) {setError('Enter the monthly EMI amount to link this installment.'); return;}
      const linked = reference || (!payment.loanId && suggestedReference);
      if (linked) {
        values.ref_type = linked.type; values.ref_id = linked.id; values.ref_month = linked.month;
      }
    }
    if ('name' in values && !values.name) { setError('Enter a name.'); return; }
    setError('');
    try { await onSave(values); } catch (err) { setError(err.message || 'Could not save changes.'); }
  }
  return <form onSubmit={submit} className="entry-form">
    {type === 'expense' && <>
      {bill && <fieldset className="bill-payment-amount">
        <legend>Amount for this bill</legend>
        <div className="segmented" role="group" aria-label="Bill payment amount">
          <button type="button" aria-pressed={billAmountMode === 'usual'} className={billAmountMode === 'usual' ? 'selected' : ''}
            onClick={() => {setBillAmountMode('usual');setExpenseAmount(String(bill.amount));}}>
            Usual · {money(bill.amount,settings.currency,2)}
          </button>
          <button type="button" aria-pressed={billAmountMode === 'actual'} className={billAmountMode === 'actual' ? 'selected' : ''}
            onClick={() => {setBillAmountMode('actual');if (billAmountMode !== 'actual') setExpenseAmount('');}}>
            Different amount
          </button>
        </div>
        <small className="form-hint">This payment only changes the amount recorded for this month.</small>
      </fieldset>}
      <label className="amount-entry">Amount ({settings.currency})<input name="amount" type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" required readOnly={!!bill && billAmountMode === 'usual'} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} placeholder="0.00"/></label>
      {!!suggested.length && <div className="category-suggestions"><span className="sr-only">Favorites & recent</span><div>{suggested.map(c =>
        <button type="button" key={c.id} aria-pressed={category===c.id} onClick={() => setCategory(c.id)}><CategoryIcon name={c.name} size={16}/>{c.name}</button>)}</div></div>}
      <label>Category<select name="category_id" value={category} onChange={e => setCategory(e.target.value)} required>
        <option value="" disabled>Select a category</option>
        {active.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
      {!active.length && <p className="form-hint">Create a category before adding an expense.</p>}
    </>}
    {(type === 'bill' || type === 'loan') && <label>Name<input name="name" maxLength={100} required list={type==='bill'?'bill-suggestions':undefined} defaultValue={item?.name || ''} placeholder={type === 'loan' ? 'e.g. Car loan' : 'e.g. Rent'}/></label>}
    {type !== 'settings' && type !== 'expense' && <label>{type === 'loan' ? 'Monthly EMI' : 'Amount'}
      <input name="amount" type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" required defaultValue={item?.amount || ''} placeholder="0.00"/></label>}
    {type === 'expense' && <>
      <ExpenseDateField value={expenseDate} onChange={setExpenseDate}/>
      <PaymentFields preferences={preferences} value={payment} onChange={setPayment} data={data} date={expenseDate} expenseId={item?.id} hideLoanLink={!!reference}/>
      <label><span>Note <OptionalMark/></span><input name="note" maxLength={100} value={expenseNote} onChange={e => setExpenseNote(e.target.value)} placeholder="Add a note"/></label>
      {(obligations.length > 0 || reference) && <details className="expense-link" open={!!reference}>
        <summary><CalendarDays size={16}/>{reference ? 'Linked payment' : 'Link a fixed payment'}<ChevronRight size={16}/></summary>
        <label><span className="sr-only">Fixed payment</span>
        <select value={reference ? reference.type + ':' + reference.id + ':' + reference.month : ''}
          onChange={e => {
            const row = obligations.find(o => o.type + ':' + o.id + ':' + o.month === e.target.value);
            setReference(row || null);
            setUnlinked(!row);
            setBillAmountMode('usual');
            if (row) {
              setExpenseAmount(String(row.type === 'bill' ? data?.bills.find(b => b.id === row.id)?.amount ?? row.amount : row.amount));
              if (row.account) setPayment({method:row.account.type,accountId:row.account.id,loanId:''});
              else setPayment({method:'upi',accountId:'',loanId:''});
            }
          }}>
          <option value="">Regular expense</option>
          {reference && !obligations.some(o => o.type === reference.type && o.id === reference.id && o.month === reference.month) &&
            <option value={reference.type + ':' + reference.id + ':' + reference.month}>Linked payment · {reference.month}</option>}
          {obligations.map(o => <option key={o.type + o.id} value={o.type + ':' + o.id + ':' + o.month}>{o.name} · {money(o.amount,settings.currency,2)}</option>)}
        </select></label></details>}
      {suggestedReference && !payment.loanId && <p className="form-hint">This will also mark {suggestedReference.name} as paid.
        <button type="button" className="text-button" onClick={() => setUnlinked(true)}>Keep as regular expense</button></p>}
    </>}
    {type === 'bill' && <datalist id="bill-suggestions">{['YouTube Premium','Netflix','Rent','Internet','Electricity'].map(name => <option key={name} value={name}/>)}</datalist>}
    {type === 'bill' && <>
      <label>Repeats<select name="frequency" defaultValue={billSchedule(item || {},settings).frequency}>
        {frequencies.map(([n,label]) => <option key={n} value={n}>{label}</option>)}
      </select></label>
      <label>First billing month<input type="month" name="startMonth" required
        defaultValue={billSchedule(item || {},settings).startMonth || localDate().slice(0,7)}/></label>
      <label><span>Due day <OptionalMark/></span>
      <input name="due_day" type="number" min="1" max="31" step="1" inputMode="numeric" defaultValue={item?.due_day || ''} placeholder="1–31"/></label>
      <label><span>Expected credit account <OptionalMark/></span>
        <select name="billCreditAccountId" defaultValue={preferences.billCreditAccounts?.[item?.id] || ''}>
          <option value="">Cash / UPI</option>
          {(preferences.creditAccounts || []).map(a => <option key={a.id} value={a.id}>{a.name} · {paymentLabel(a.type)}</option>)}
        </select></label></>}
    {type === 'loan' && <>
      <label>Loan source<select name="loanFundingAccountId" defaultValue={preferences.loanFunding?.[item?.id]?.accountId || ''}>
        <option value="">Other source</option>
        {(preferences.creditAccounts || []).map(a => <option key={a.id} value={a.id}>{a.name} · {paymentLabel(a.type)}</option>)}
      </select></label>
      <label><span>Amount borrowed from credit <OptionalMark/></span>
        <input name="loanPrincipal" type="number" min="0.01" max="999999999999" step="0.01" inputMode="decimal"
          defaultValue={preferences.loanFunding?.[item?.id]?.principal || ''} placeholder="Original loan amount"/>
      </label>
      <p className="form-hint">The borrowed amount reduces available credit immediately. Recorded installments release an equal share of principal.</p>
      <label>Total installments<input name="installments" type="number" min="1" max="1200" step="1" required defaultValue={item?.installments || ''}/></label>
      <label>First installment month<input name="start_date" type="month" required defaultValue={item?.start_date?.slice(0,7) || localDate().slice(0,7)}/></label>
      <label><span>Pay EMI from credit <OptionalMark/></span>
        <select name="loanCreditAccountId" defaultValue={item ? preferences.loanCreditAccounts?.[item.id] || '' : ''}>
          <option value="">Other loan</option>
          {(preferences.creditAccounts || []).map(a => <option key={a.id} value={a.id}>{a.name} · {paymentLabel(a.type)}</option>)}
        </select>
      </label>
      <p className="form-hint">The account is suggested when you log each installment. Credit usage changes when the payment is logged.</p>
    </>}
    {type === 'settings' && <>
      {preferences.worksShifts !== true && <label>Fixed monthly salary<input name="salary" type="number" min="0" max="999999999999" step="0.01" required defaultValue={settings.salary}/></label>}
      <p className="form-hint">The daily spending limit is calculated from income, savings, commitments and spending.</p>
      <label>Currency<select name="currency" defaultValue={settings.currency}>{['INR','USD','EUR','GBP','AED'].map(c => <option key={c}>{c}</option>)}</select></label>
      <p className="form-hint">Changing currency changes the display unit for all amounts. It does not convert values.</p>
    </>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className={'modal-actions' + (onDelete ? ' edit-actions' : '')}>
      {onDelete && <button type="button" className="danger-outline" disabled={busy} onClick={onDelete} aria-label={'Delete '+type}><Trash2 className="phone-only" size={18}/><span className="desktop-only">Delete {type}</span></button>}
      <button type="button" className="secondary" data-cancel onClick={onCancel}>Cancel</button>
      <button className="primary" disabled={busy || (type === 'expense' && !active.length)}>{busy ? 'Saving…' : item ? 'Save changes' : type === 'settings' ? 'Save settings' : 'Add ' + type}</button></div>
  </form>;
}
export function CategoryManager({ categories, expenses, onChange, busy }) {
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(palette[0]);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await onChange(editing ? 'update' : 'insert', { name: name.trim(), color, ...(editing?.archived ? {archived:false} : {}) }, editing?.id);
      setEditing(null); setName(''); setColor(palette[0]); setError('');
    } catch (err) { setError(err.message || 'Could not save category.'); }
  }
  const [deleting, setDeleting] = useState(null);
  const [replacement, setReplacement] = useState('');
  const affected = deleting ? expenses.filter(e => e.category_id === deleting.id).length : 0;
  async function removeCategory(e) {
    e.preventDefault();
    if (affected && !replacement) return;
    try {
      await onChange('delete', { replacement }, deleting.id);
      if (editing?.id === deleting.id) { setEditing(null); setName(''); setColor(palette[0]); }
      setDeleting(null); setReplacement(''); setError('');
    } catch (err) { setError(err.message || 'Could not delete category.'); }
  }
  const confirmRef = useRef(null);
  useEffect(() => {
    if (deleting) {
      const modal = confirmRef.current?.closest('.modal');
      if (modal) modal.scrollTop = 0;
      confirmRef.current?.focus();
    }
  },[deleting]);
  if (deleting) return <form className="confirm-action entry-form" ref={confirmRef} tabIndex={-1} onSubmit={removeCategory}>
    <h3>Delete {deleting.name}?</h3><p>This cannot be undone.</p>
    {affected > 0 && <label>{affected} {affected === 1 ? 'expense uses' : 'expenses use'} this category. Move them to
      <select required value={replacement} onChange={e => setReplacement(e.target.value)}>
        <option value="">Select another category</option>
        {categories.filter(c => c.id !== deleting.id && !c.archived).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </label>}
    {affected > 0 && !categories.some(c => c.id !== deleting.id && !c.archived) && <p className="form-hint">Add another category first to keep these expenses.</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="secondary" data-cancel onClick={() => {setDeleting(null);setError('');}}>Cancel</button>
      <button className="danger" disabled={busy || (affected > 0 && !replacement)}>Confirm delete</button></div>
  </form>;
  return <div className="category-manager">
    <form className="entry-form" onSubmit={submit}>
      <label>{editing ? 'Edit category' : 'New category'}<input value={name} onChange={e => setName(e.target.value)} maxLength={60} required placeholder="e.g. Groceries"/></label>
      <div className="swatches" aria-label="Category color">{palette.map(c => <button type="button" key={c} aria-label={'Color ' + c} aria-pressed={color === c} style={{ background: c }} onClick={() => setColor(c)}/>)}</div>
      <div className="inline-actions">{editing && <button type="button" className="secondary" onClick={() => { setEditing(null); setName(''); setColor(palette[0]); }}>Cancel</button>}
        <button className="primary" disabled={busy}><Plus size={16}/>{editing ? 'Save category' : 'Add category'}</button></div>
    </form>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="managed-list">{categories.map(c => <div className="managed-row" key={c.id}>
      <CategoryBadge category={c}/>
      <div className="inline-actions">
        <button className="icon-button" aria-label={'Edit ' + c.name} onClick={() => { setEditing(c); setName(c.name); setColor(c.color); setDeleting(null); }}><Pencil size={16}/></button>
        <button className="category-delete" disabled={busy} aria-label={'Delete ' + c.name} onClick={() => {setDeleting(c);setReplacement('');setError('');}}><Trash2 size={18}/> Delete</button>
      </div>
    </div>)}</div>

  </div>;
}
export function Empty({ title, children }) {
  return <div className="empty"><span className="empty-icon"><Wallet size={22}/></span><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}
export function ExpenseList({ expenses, categories, currency, onEdit }) {
  const byId = new Map(categories.map(c => [c.id, c]));
  if (!expenses.length) return <Empty title="No expenses yet"/>;
  return <div className="transactions">
    {expenses.map(e => {
      const category = byId.get(e.category_id);
      const label = (category?.name || 'Uncategorized');
      const date = displayDate(e.date, { day:'numeric', month:'short', ...(e.date.slice(0,4) !== localDate().slice(0,4) && { year:'numeric' }) });
      const amount = money(e.amount,currency,2);
      return <button className="transaction" key={e.id} onClick={() => onEdit(e)}
        aria-label={'Edit ' + (e.note ? e.note + ', ' : '') + label + ', ' + date + ', ' + amount}>
        <span className="category-icon" style={{'--category-color':category?.color || 'var(--purple)'}}>
          <CategoryIcon name={category?.name} size={19}/>
        </span>
        <span className="transaction-name">
          <strong>{e.note || label}</strong>
          <small>{e.note && e.note !== label && <span>{label}</span>}<time dateTime={e.date}>{date}</time>{e.payment_method && <span>{paymentLabel(e.payment_method)}</span>}</small>
        </span>
        <b>{amount}</b><ChevronRight size={16}/>
      </button>;
    })}
  </div>;
}
export function LinkButton({ children, onClick }) {
  return <button className="link-button" onClick={onClick}>{children}<ArrowUpRight size={15}/></button>;
}
