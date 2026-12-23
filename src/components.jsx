import React, { useEffect, useRef, useState } from 'react';
import { X, ArrowUpRight, Wallet, Utensils, Car, ShoppingBag, Zap, HeartPulse, Layers, Pencil, Archive, Plus } from 'lucide-react';
import { displayDate, localDate, palette } from './data';

export function Brand() {
  return <div className="brand"><span className="brand-mark">
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M6 24v-7m7 7V12m7 12v-8m4-7 4-4m-6 0h6v6" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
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
    <span>{category?.name || 'Uncategorized'}{category?.archived ? ' (archived)' : ''}</span>
  </span>;
}
export function money(value, currency = 'INR', decimals = 0) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: decimals, minimumFractionDigits: decimals }).format(Number(value) || 0);
}
export function Modal({ title, subtitle, onClose, children, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    function key(e) {
      if (e.key === 'Escape') onClose();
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
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className={'modal' + (wide ? ' modal-wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <div className="modal-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
        <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={20}/></button></div>
      {children}
    </section>
  </div>;
}
export function EntryForm({ type, item, categories, settings, date, preferences = {}, expenses = [], onSave, onCancel, busy }) {
  const [error, setError] = useState('');
  const active = categories.filter(c => !c.archived || c.id === item?.category_id);
  const [category, setCategory] = useState(item?.category_id || active[0]?.id || '');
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
    if ('salary' in values) { values.salary = Number(values.salary); values.daily_limit = Number(values.daily_limit); }
    if ('installments' in values) values.installments = Number(values.installments);
    if ('due_day' in values) values.due_day = values.due_day ? Number(values.due_day) : null;
    if ('name' in values) values.name = values.name.trim();
    if ('note' in values) values.note = values.note.trim();
    if ('name' in values && !values.name) { setError('Enter a name.'); return; }
    setError('');
    try { await onSave(values); } catch (err) { setError(err.message || 'Could not save changes.'); }
  }
  return <form onSubmit={submit} className="entry-form">
    {type === 'expense' && <>
      <label>Amount<input name="amount" type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" required defaultValue={item?.amount || ''} placeholder="0.00"/></label>
      {!!suggested.length && <div className="category-suggestions"><span>Favorites & recent</span><div>{suggested.map(c =>
        <button type="button" key={c.id} aria-pressed={category===c.id} onClick={() => setCategory(c.id)}><CategoryIcon name={c.name} size={16}/>{c.name}</button>)}</div></div>}
      <label>Category<select name="category_id" value={category} onChange={e => setCategory(e.target.value)} required>
        <option value="" disabled>Select a category</option>
        {active.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
      {!active.length && <p className="form-hint">Create a category before adding an expense.</p>}
    </>}
    {(type === 'bill' || type === 'loan') && <label>Name<input name="name" maxLength={100} required defaultValue={item?.name || ''} placeholder={type === 'loan' ? 'e.g. Car loan' : 'e.g. Rent'}/></label>}
    {type !== 'settings' && type !== 'expense' && <label>{type === 'loan' ? 'Monthly EMI' : 'Amount'}
      <input name="amount" type="number" inputMode="decimal" min="0.01" max="999999999999" step="0.01" required defaultValue={item?.amount || ''} placeholder="0.00"/></label>}
    {type === 'expense' && <>
      <label>Date<input type="date" name="date" required defaultValue={item?.date || date || localDate()}/></label>
      <label>Note <span className="optional">optional</span><input name="note" maxLength={240} defaultValue={item?.note || ''} placeholder="What was this for?"/></label>
    </>}
    {type === 'bill' && <label>Monthly due day <span className="optional">optional</span>
      <input name="due_day" type="number" min="1" max="31" step="1" inputMode="numeric" defaultValue={item?.due_day || ''} placeholder="1–31"/></label>}
    {type === 'loan' && <>
      <label>Total installments<input name="installments" type="number" min="1" max="1200" step="1" required defaultValue={item?.installments || ''}/></label>
      <label>Start date<input name="start_date" type="date" required defaultValue={item?.start_date || localDate()}/></label>
    </>}
    {type === 'settings' && <>
      <label>Monthly income<input name="salary" type="number" min="0" step="0.01" required defaultValue={settings.salary}/></label>
      <label>Daily spending limit<input name="daily_limit" type="number" min="0" step="0.01" required defaultValue={settings.daily_limit}/></label>
      <label>Currency<select name="currency" defaultValue={settings.currency}>{['INR','USD','EUR','GBP','AED'].map(c => <option key={c}>{c}</option>)}</select></label>
      <p className="form-hint">Changing currency changes the display unit for all amounts. It does not convert values.</p>
    </>}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-actions"><button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      <button className="primary" disabled={busy || (type === 'expense' && !active.length)}>{busy ? 'Saving…' : item ? 'Save changes' : type === 'settings' ? 'Save settings' : 'Add ' + type}</button></div>
  </form>;
}
export function CategoryManager({ categories, onChange, busy }) {
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState(palette[0]);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await onChange(editing ? 'update' : 'insert', { name: name.trim(), color }, editing?.id);
      setEditing(null); setName(''); setColor(palette[0]); setError('');
    } catch (err) { setError(err.message || 'Could not save category.'); }
  }
  async function archive(c) {
    try { await onChange('update', { archived: !c.archived }, c.id); setError(''); }
    catch (err) { setError(err.message || 'Could not update category.'); }
  }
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
        {!c.archived && <button className="icon-button" aria-label={'Edit ' + c.name} onClick={() => { setEditing(c); setName(c.name); setColor(c.color); }}><Pencil size={16}/></button>}
        <button className="text-button" disabled={busy} onClick={() => archive(c)}>{c.archived ? 'Restore' : 'Archive'}</button>
      </div>
    </div>)}</div>
    <p className="form-hint"><Archive size={14}/> Archived categories remain on past expenses.</p>
  </div>;
}
export function Empty({ title, children }) {
  return <div className="empty"><span className="empty-icon"><Wallet size={22}/></span><strong>{title}</strong>{children && <p>{children}</p>}</div>;
}
export function ExpenseTable({ expenses, categories, currency, onEdit, compact = false }) {
  const byId = Object.fromEntries(categories.map(c => [c.id, c]));
  if (!expenses.length) return <Empty title="No expenses yet">Add an expense to start tracking your spending.</Empty>;
  return <div className="table-wrap"><table className={'expense-table' + (compact ? ' compact' : '')}>
    <thead><tr><th>Expense</th><th>Category</th><th>Date</th><th className="amount-cell">Amount</th><th><span className="sr-only">Actions</span></th></tr></thead>
    <tbody>{expenses.map(e => <tr key={e.id}>
      <td className="expense-name">{e.note || byId[e.category_id]?.name || 'Expense'}</td>
      <td><CategoryBadge category={byId[e.category_id]}/></td>
      <td className="date-cell">{displayDate(e.date, { day: 'numeric', month: 'short' })}</td>
      <td className="amount-cell">{money(e.amount, currency, 2)}</td>
      <td><button className="icon-button row-edit" aria-label={'Edit ' + (e.note || 'expense')} onClick={() => onEdit(e)}><Pencil size={16}/></button></td>
    </tr>)}</tbody>
  </table></div>;
}
export function LinkButton({ children, onClick }) {
  return <button className="link-button" onClick={onClick}>{children}<ArrowUpRight size={15}/></button>;
}
