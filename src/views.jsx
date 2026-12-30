import { useSection } from './navigation';
import React, { useCallback, useRef, useState } from 'react';
import { ArrowDownLeft, ChevronLeft, ChevronRight, CircleDollarSign, CreditCard, HandCoins, CalendarDays, Landmark, Layers, Plus, Repeat2, Search, Settings2, Sparkles, Target } from 'lucide-react';
import { displayDate, localDate, monthLabel } from './data';
import { CategoryBadge, Empty, ExpenseDateField, ExpenseList, Modal, PaymentFields, money } from './components';
import { Goals } from './personal';
import { Borrowings } from './borrowings';
import { borrowingsForMonth, spendingLimitForDay } from './budget-calculations';
import { creditStatements, creditUsage, creditSummary, nextStatementMonth, paymentLabel } from './payments';
import { billDueInMonth, billSchedule, frequencies, loanProgress } from './schedules';
import { cashAndUpiUsage, monthlyCashFlow, statementCutoff } from './cashflow';
import { PaymentReminders } from './monthly-workflow';
import { SavingsTracker } from './savings-tracker';

export const sum = rows => rows.reduce((n, r) => n + Number(r.amount || 0), 0);
export function loanStatus(loan, month) {
  return loanProgress(loan,month).status;
}
export function totals(data, month) {
  const expenses = data.expenses.filter(e => e.date.startsWith(month));
  const activeLoans = data.loans.filter(l => loanStatus(l, month) === 'Active');
  const borrowings = borrowingsForMonth(data,month);
  const dueBills = data.bills.filter(b => billDueInMonth(b,data.settings,month));

  const spent = sum(expenses);
  const flow = monthlyCashFlow(data,month);
  const fixed = sum(flow.obligations);
  const salary = flow.income.total;
  const available = flow.available;
  const now = new Date();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const groups = data.categories.map(c => ({ ...c, total: sum(expenses.filter(e => e.category_id === c.id)) }))
    .filter(c => c.total > 0).sort((a, b) => b.total - a.total);
  const today = localDate();
  const safe = month === today.slice(0,7)
    ? Math.max(0, spendingLimitForDay(data,today,flow) - sum(flow.cashExpenses.filter(e => e.date === today)) -
      sum(flow.repayments.filter(r => r.date === today)))
    : Math.max(0, available / daysLeft);
  return { expenses, activeLoans, dueBills, borrowings, fixed, spent, salary, available, safe, groups, flow };
}
function Metric({ icon: Icon, tone, label, value, detail }) {
  return <div className="metric-card"><span className={'metric-icon ' + tone}><Icon size={21}/></span>
    <div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></div>;
}
function QuickEntry({ data, onQuickAdd, onAction, busy }) {
  const [date,setDate] = useState(localDate()), [amounts,setAmounts] = useState({}), [error,setError] = useState('');
  const categories = data.categories.filter(c => !c.archived);
  const [payment,setPayment] = useState({method:'upi',accountId:''});
  async function save(e, category) {
    e.preventDefault();
    const amount = Number(amounts[category.id]);
    if (!Number.isFinite(amount) || amount <= 0) { setError('Enter a positive amount.'); return; }
    if (!date) { setError('Choose an expense date.'); return; }
    try {
      await onQuickAdd({category_id:category.id,amount,date,note:'',payment_method:payment.method,payment_account_id:payment.accountId,loan_id:payment.loanId || ''});
      setPayment(prev => ({...prev,loanId:''}));
      setAmounts(prev => ({...prev,[category.id]:''})); setError('');
    } catch (err) { setError(err.message || 'Could not save expense.'); }
  }
  return <section className="panel quick-entry">
    <div className="panel-heading"><div><h2>Daily entry</h2></div></div>
    <ExpenseDateField value={date} onChange={setDate}/>
    <div className="entry-form quick-payment"><PaymentFields preferences={data.settings.preferences} value={payment} onChange={setPayment} data={data} date={date}/></div>
    {categories.map(c => <form className="quick-row" key={c.id} onSubmit={e => save(e,c)}>
      <CategoryBadge category={c}/><input aria-label={'Amount for ' + c.name} type="number" inputMode="decimal" min="0.01" step="0.01" required disabled={busy} placeholder="0.00"
        value={amounts[c.id] || ''} onChange={e => setAmounts(prev => ({...prev,[c.id]:e.target.value}))}/>
      <button className="secondary" disabled={busy}>Save</button></form>)}
    {!categories.length && <div className="empty"><strong>No categories yet</strong><button className="primary" onClick={() => onAction('categories')}>Add categories</button></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>;
}
export function Expenses({ data, onAction, onQuickAdd, busy, entry }) {
  const [quick,setQuick] = useSection('quick',entry==='quick');
  const [search, setSearch] = useState(''), [month,setMonth] = useState(localDate().slice(0,7)), [category,setCategory] = useState('');
  const list = data.expenses.filter(e => (!month || e.date.startsWith(month)) && (!category || e.category_id === category) &&
    ((e.note || '') + ' ' + (data.categories.find(c => c.id === e.category_id)?.name || '')).toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => b.date.localeCompare(a.date));
  return <>
    <div className="page-heading"><h1>Expenses</h1>
      <div className="inline-actions">
        <button className="secondary desktop-only" onClick={() => onAction('categories')}><Layers size={17}/> Categories</button>
      </div>
    </div>
    <div className="expense-workspace">
      <div className="segmented expense-switch" role="group" aria-label="Expenses view">
        {['History','Daily entry'].map((title,i) => <button className={quick===Boolean(i)?'selected':''} key={title}
          aria-pressed={quick===Boolean(i)} onClick={() => setQuick(Boolean(i))}>{title}</button>)}
      </div>
      <div className={'expense-layout' + (quick ? ' show-quick' : '')}>
        <section className="panel history">
          <div className="panel-heading"><h2>Expense history</h2>
            {(category || search || month!==localDate().slice(0,7)) && <button className="text-button"
              onClick={() => {setCategory(''); setSearch(''); setMonth(localDate().slice(0,7));}}>Reset filters</button>}</div>
          <div className="filters">
            <label><Search aria-hidden="true" size={17}/><input type="search" aria-label="Search expenses" placeholder="Search expenses" value={search} onChange={e => setSearch(e.target.value)}/></label>
            <input aria-label="Filter month" type="month" value={month} onChange={e => setMonth(e.target.value)}/>
            <select aria-label="Filter category" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          </div>
          <div className="list-total" aria-live="polite">{list.length} {list.length===1?'transaction':'transactions'} <strong>{money(sum(list),data.settings.currency,2)}</strong></div>
          {list.length ? <ExpenseList expenses={list} categories={data.categories} currency={data.settings.currency} onEdit={e => onAction('expense',e)}/> :
            <Empty title={data.expenses.length ? 'No matching expenses' : 'No expenses yet'}/>}
        </section>
        <QuickEntry data={data} onQuickAdd={onQuickAdd} onAction={onAction} busy={busy}/>
      </div>
    </div>
  </>;
}
function shiftMonth(month, delta) {
  const [year, m] = month.split('-').map(Number);
  return localDate(new Date(year,m-1+delta,1)).slice(0,7);
}
function ExpenseCalendar({ month, dailyTotals, dailyCashTotals, currency, dailyLimits, onSelect, onShift }) {
  const touch = useRef(null);
  const [year, m] = month.split('-').map(Number);
  const offset = new Date(year, m - 1, 1).getDay();
  const count = dailyTotals.length;
  const today = localDate();
  const max = Math.max(1, ...dailyTotals);
  const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 2 });
  const symbol = new Intl.NumberFormat('en-IN', { style: 'currency', currency })
    .formatToParts(0).find(part => part.type === 'currency')?.value || '';
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
    const day = i - offset + 1;
    if (day < 1 || day > count) return <div className="calendar-blank" key={'blank-' + i} aria-hidden="true"/>;
    const date = month + '-' + String(day).padStart(2, '0');
    const total = dailyTotals[day - 1];
    const over = Number(dailyLimits[day - 1]) >= 0 && dailyCashTotals[day - 1] > Number(dailyLimits[day - 1]);
    const amount = money(total, currency, 2);
    const rounded = total < 1 ? '<' + money(1, currency) : money(total, currency);
    const short = total < 1 ? '1' : total < 1000 ? Math.round(total) : compact.format(total);
    const compactAmount = (total < 1 ? '<' : '') + (symbol.length === 1 ? symbol : '') + short;
    return <button key={date} className={'calendar-day' + (date === today ? ' is-today' : '') + (total > 0 ? ' has-spend' : '')}
      aria-label={displayDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + amount + (over ? ', over spending limit' : '')}
      aria-haspopup="dialog" title={amount + (over ? ' · Over spending limit' : '')}
      style={total > 0 ? {'--spend-intensity': Math.round(9 + total / max * 16) + '%'} : undefined}
      aria-current={date === today ? 'date' : undefined} onClick={() => onSelect(date)}>
      <span className="calendar-number">{day}</span>
      {total > 0 && <span className={'calendar-amount' + (over ? ' over-limit' : '')}>
        <span className="calendar-full">{rounded.length > 8 ? compactAmount : rounded}</span>
        <span className="calendar-compact">{compactAmount}</span>
      </span>}
    </button>;
  });
  return <div className="expense-calendar" role="group" aria-label={monthLabel(month) + ' spending calendar'}
    onTouchStart={e => { touch.current = e.touches.length === 1 ? [e.touches[0].clientX,e.touches[0].clientY] : null; }}
    onTouchCancel={() => { touch.current = null; }}
    onTouchEnd={e => {
      if (!touch.current) return;
      const dx = e.changedTouches[0].clientX-touch.current[0], dy = e.changedTouches[0].clientY-touch.current[1];
      if (Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)*1.5) onShift(dx<0?1:-1);
      touch.current = null;
    }}>
    <div className="calendar-weekdays">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <span key={d}>{d}</span>)}</div>
    <div className="calendar-grid">{cells}</div>
  </div>;
}
function DayBreakdown({ date, expenses, categories, currency, onClose, onAction }) {
  const [showTransactions,setShowTransactions] = useState(false);
  const groups = new Map();
  expenses.forEach(e => groups.set(e.category_id, (groups.get(e.category_id) || 0) + Number(e.amount || 0)));
  const breakdown = [...groups].map(([id, total]) => ({ category: categories.find(c => c.id === id), id, total }))
    .sort((a, b) => b.total - a.total);
  function openExpense(item, day) {
    onClose();
    onAction('expense', item, day);
  }
  return <Modal title={displayDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
    onClose={onClose} wide>
    <div className="daily-total"><small>Total spent</small><strong>{money(sum(expenses), currency, 2)}</strong></div>
    {breakdown.length ? <>
      <h3 className="breakdown-title">By category</h3>
      <div className="breakdown-detail">
        <CategoryWaffle groups={breakdown.map(g => ({...g, name:g.category?.name || 'Uncategorized', color:g.category?.color}))}
          spent={sum(expenses)} currency={currency} expanded/>
      </div>
      <button className="transactions-toggle" aria-expanded={showTransactions} aria-controls="daily-transactions"
        onClick={() => setShowTransactions(v => !v)}>
        <span>Transactions <small>{expenses.length}</small></span>
        <ChevronRight size={18} className={showTransactions ? 'expanded-chevron' : ''}/>
      </button>
      <div id="daily-transactions" className="day-transactions" hidden={!showTransactions}>{showTransactions && [...expenses].sort((a,b) => (b.created_at || '').localeCompare(a.created_at || '')).map(e => {
        const category = categories.find(c => c.id === e.category_id);
        return <button className="day-transaction" key={e.id} onClick={() => openExpense(e)}>
          <span><strong>{e.note || category?.name || 'Expense'}</strong>{(e.note && e.note !== category?.name || e.payment_method) && <small>{[e.note && e.note !== category?.name ? category?.name || 'Uncategorized' : '',paymentLabel(e.payment_method)].filter(Boolean).join(' · ')}</small>}</span>
          <b>{money(e.amount,currency,2)}</b><ChevronRight size={16}/>
        </button>;
      })}</div>
    </> : <Empty title="No expenses on this day"/>}
    <div className="modal-actions"><button className="primary" onClick={() => openExpense(null, date)}><Plus size={16}/> Add expense</button></div>
  </Modal>;
}
function CategoryWaffle({ groups, spent, currency, onOpen, expanded = false, label = 'Category heatmap' }) {
  const shares = groups.map(g => {
    const exact = spent > 0 ? g.total / spent * 100 : 0;
    return {...g, exact, blocks:Math.floor(exact)};
  });
  // Assign remaining squares to the largest fractional shares.
  if (spent > 0 && shares.length) {
    const ranked = [...shares].sort((a,b) => (b.exact-b.blocks) - (a.exact-a.blocks));
    const remaining = 100 - shares.reduce((n,g) => n+g.blocks,0);
    for (let i=0; i<remaining && i<ranked.length; i++) ranked[i].blocks++;
  }
  const squares = shares.flatMap(g => Array.from({length:g.blocks},() => g));
  const grid = <span className="category-waffle" aria-hidden="true">
        {Array.from({length:100},(_,i) => <span key={i} style={squares[i] ? {background:squares[i].color || 'var(--purple)'} : undefined}
          title={squares[i]?.name}/>)}
      </span>;
  return <div className={'waffle-content' + (expanded ? ' waffle-detailed' : '')}>
      {onOpen && spent > 0 ? <button className="waffle-button" onClick={onOpen} aria-haspopup="dialog"
        aria-label={label + ', view all categories'}>{grid}</button> : grid}
      {shares.length > 0 && spent > 0 ? <div className="waffle-legend">{(expanded ? shares : shares.slice(0,4)).map(g =>
        <div key={g.id}><span className="legend-dot" style={{background:g.color || 'var(--purple)'}}/>
          <span className="waffle-name" title={g.name}>{g.name}</span>
          <strong>{money(g.total,currency,2)}</strong>
          <span className="waffle-share">{g.exact < 1 && g.exact > 0 ? '<1' : Math.round(g.exact)}%</span></div>)}</div> :
        <p className="muted-copy">No spending recorded.</p>}
    </div>;
}
function CashFlowReport({ data, month, flow, navigate }) {
  const cash = n => money(n,data.settings.currency,2);
  const next = nextStatementMonth(month + '-01');
  const upcoming = creditStatements(data,statementCutoff(month)).flatMap(({account,statements}) =>
    statements.filter(s => s.month === next && s.remaining > 0).map(s => ({...s,account})));
  return <section className="panel cash-flow-report">
    <div className="cash-report-total"><small>Available to spend</small><strong>{cash(flow.available)}</strong></div>
    <div className="cash-flow-lines">
      <span>Salary <b>{cash(flow.income.total)}</b></span>
      {flow.fixedCashSpent > 0 && <span>Fixed payments · cash & UPI <b>− {cash(flow.fixedCashSpent)}</b></span>}
      {flow.otherCashSpent > 0 && <span>Other cash / UPI spending <b>− {cash(flow.otherCashSpent)}</b></span>}
      {flow.unclassifiedSpent > 0 && <span>Unclassified expenses <b>− {cash(flow.unclassifiedSpent)}</b></span>}
      {flow.repaid > 0 && <span>Credit repayments made <b>− {cash(flow.repaid)}</b></span>}
      {flow.legacyPaid > 0 && <span>Borrowings repaid <b>− {cash(flow.legacyPaid)}</b></span>}
      {flow.reserved > 0 && <span>Unpaid cash commitments <b>− {cash(flow.reserved)}</b></span>}
      {flow.creditDue > 0 && <span>Estimated credit bills due <b>− {cash(flow.creditDue)}</b></span>}
      <span><strong>After bills and spending</strong><b>{cash(flow.afterFixed)}</b></span>
      {flow.savings.saved > 0 && <span>Saved <b>− {cash(flow.savings.saved)}</b></span>}
      {flow.savings.remainingPlan > 0 && <span>Savings left to set aside <b>− {cash(flow.savings.remainingPlan)}</b></span>}
    </div>
    {flow.statements.length > 0 && <div className="credit-details"><h3>Credit bills due</h3>
      {flow.statements.map(s => <p key={s.account.id + s.month}>{s.account.name} · {monthLabel(s.month)}{s.month < month ? ' (overdue)' : ''} <b>{cash(s.remaining)}</b></p>)}
    </div>}
    {upcoming.length > 0 && <div className="credit-details"><h3>Estimated bills · {monthLabel(next)}</h3>
      {upcoming.map(s => <p key={s.account.id}>{s.account.name} <b>{cash(s.remaining)}</b></p>)}
    </div>}
    {(upcoming.length > 0 || flow.statements.length > 0) && <button className="text-button" onClick={() => navigate('Purchasing power')}>Manage credit repayments <ChevronRight size={16}/></button>}
    {(upcoming.length > 0 || flow.statements.length > 0) && <p className="form-hint">Purchases are due next month by estimate. Repayments cover oldest debt first.</p>}
  </section>;
}
function CashReport({ data, month }) {
  const usage = cashAndUpiUsage(data,month), cash = n => money(n,data.settings.currency,2);
  return <section className="panel cash-report" aria-label={'Cash used in ' + monthLabel(month)}>
    <div className="panel-heading"><h2>Cash used</h2></div>
    <div className="cash-report-total"><small>Cash + UPI</small><strong>{cash(usage.total)}</strong></div>
    <div className="cash-flow-lines">
      <span>Cash <b>{cash(usage.cash)}</b></span>
      <span>UPI <b>{cash(usage.upi)}</b></span>
    </div>
  </section>;
}
function CreditReport({ data, month, navigate }) {
  const currency = data.settings.currency;
  const usage = creditUsage(data,month);
  const balances = creditSummary(data);
  const today = localDate();
  const unassigned = data.expenses.filter(e => e.date?.slice(0,7) === month && e.date <= today && !e.payment_account_id &&
    ['credit','later','line'].includes(e.payment_method));
  const cash = n => money(n,currency,2);
  return <section className="panel credit-report">
    <div className="panel-heading"><h2>Credit usage</h2>
      <button className="text-button" onClick={() => navigate('Purchasing power')}>Manage accounts <ChevronRight size={16}/></button></div>
    {['credit','later','line'].map(type => {
      const accounts = usage.filter(a => a.type === type);
      const current = balances.filter(a => a.type === type);
      const loose = sum(unassigned.filter(e => e.payment_method === type));
      const used = accounts.reduce((n,a) => n+a.used,0);
      const limit = current.reduce((n,a) => n+Number(a.limit),0);
      const outstanding = current.reduce((n,a) => n+a.balance,0);
      return <div className="credit-report-group" key={type}>
        <div className="credit-report-heading"><strong>{paymentLabel(type)}</strong><b>{cash(used+loose)}</b></div>
        {current.length > 0 && <small>{cash(outstanding)} of {cash(limit)} used ({limit ? Math.round(outstanding/limit*100) : 0}%) · {cash(current.reduce((n,a) => n+a.available,0))} available now</small>}
        {accounts.map(a => <div className="credit-report-account" key={a.id}>
          <span>{a.name}<small>{cash(a.spending)} expenses · {cash(a.emi)} EMI</small></span><b>{cash(a.used)}</b></div>)}
        {loose > 0 && <small>{cash(loose)} unassigned · assign an account to track its limit</small>}
      </div>;
    })}
    <p className="form-hint">Usage is for the selected month. Available credit reflects recorded balances today.</p>
  </section>;
}
export function Reports({ data, onAction, navigate, saveSettings, busy }) {
  const [month,setMonth] = useSection('reportMonth',localDate().slice(0,7)), [selected,setSelected] = useState('');
  const [section,setSection] = useSection('report','Cash flow');
  const [showBreakdown,setShowBreakdown] = useState(false);
  const closeDay = useCallback(() => setSelected(''), []);
  const t = totals(data,month), currency = data.settings.currency;
  const months = new Set(data.expenses.map(e => e.date.slice(0,7))).size;
  const overallAverage = sum(data.expenses) / Math.max(months,1);
  const todayMonth = localDate().slice(0,7);
  const [y,m] = month.split('-').map(Number);
  const dailyTotals = Array(new Date(y,m,0).getDate()).fill(0);
  t.expenses.forEach(e => { dailyTotals[Number(e.date.slice(-2)) - 1] += Number(e.amount || 0); });
  const highest = Math.max(1, ...dailyTotals);
  const averageDays = month === todayMonth ? new Date().getDate() : dailyTotals.length;
  const selectedRows = t.expenses.filter(e => e.date === selected);
  function changeMonth(delta) {
    setMonth(delta === 0 ? todayMonth : shiftMonth(month, delta));
    setSelected('');
  }
  return <>
    <div className="page-heading reports-heading"><h1>Reports</h1>
      <button className="secondary desktop-only" onClick={() => onAction('settings')}><Settings2 size={17}/> Settings</button></div>
    <div className="report-controls">
      <div className="segmented report-switch" role="group" aria-label="Report type">
        {['Cash flow','Spending','Payments'].map(label => <button key={label} aria-pressed={section===label}
          className={section===label?'selected':''} onClick={() => setSection(label)}>{label}</button>)}
      </div>
          <div className="report-toolbar">
            <h2 aria-live="polite">{monthLabel(month)}</h2>
            <div className="month-nav">
              {month !== todayMonth && <button className="text-button" onClick={() => changeMonth(0)}>Today</button>}
              <button className="icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}><ChevronLeft size={19}/></button>
              <button className="icon-button" aria-label="Next month" onClick={() => changeMonth(1)}><ChevronRight size={19}/></button>
            </div>
          </div>
    </div>
    {section === 'Cash flow' && <div className="report-pair">
      <CashFlowReport data={data} month={month} flow={t.flow} navigate={navigate}/>
      <SavingsTracker key={month} data={data} month={month} saveSettings={saveSettings} busy={busy}/>
    </div>}
    {section === 'Spending' &&     <div className="reports-content">
      <div className="reports-layout">
        <section className="panel report-summary" aria-label={monthLabel(month) + ' summary'}>
          <div className="report-total">
            <div><small>Monthly total</small><strong>{money(t.spent,currency)}</strong></div>
            <div className="report-activity" role="img" aria-label={'Daily spending in ' + monthLabel(month)}>
              {dailyTotals.map((value, index) => <span key={index} className={value ? 'spent' : undefined}
                title={(index + 1) + ' ' + monthLabel(month) + ' · ' + money(value,currency,2)}
                style={{height: value ? Math.max(12, value / highest * 100) + '%' : '3px'}}/>)}
            </div>
          </div>
          <div><small>Daily average</small><strong>{money(t.spent / averageDays,currency)}</strong></div>
          <div><small>Overall monthly average</small><strong>{money(overallAverage,currency)}</strong></div>
        </section>
        <section className="panel report-panel">
          <ExpenseCalendar month={month} dailyTotals={dailyTotals} currency={currency}
            dailyCashTotals={dailyTotals.map((_,i) => {
              const date = month + '-' + String(i+1).padStart(2,'0');
              return sum(t.flow.cashExpenses.filter(e => e.date === date)) + sum(t.flow.repayments.filter(r => r.date === date));
            })}
            dailyLimits={dailyTotals.map((_,i) => t.salary > 0 ? spendingLimitForDay(data,month + '-' + String(i+1).padStart(2,'0'),t.flow) : -1)} onSelect={setSelected} onShift={changeMonth}/>
        </section>
        <section className="panel report-category-breakdown" aria-label="Monthly spending by category">
          <div className="report-category-heading"><h2>Spending breakdown</h2>
            {t.spent > 0 && <button className="text-button" aria-haspopup="dialog" onClick={() => setShowBreakdown(true)}>
              View all <ChevronRight size={15}/>
            </button>}
          </div>
          <CategoryWaffle groups={t.groups} spent={t.spent} currency={currency} onOpen={() => setShowBreakdown(true)}/>
        </section>
      </div>
    </div>}
    {section === 'Payments' && <div className="report-pair payments-pair">
      <CashReport data={data} month={month}/>
      <CreditReport data={data} month={month} navigate={navigate}/>
    </div>}
    {selected && <DayBreakdown date={selected} expenses={selectedRows} categories={data.categories}
      currency={currency} onClose={closeDay} onAction={onAction}/>}
    {showBreakdown && <Modal title="Spending breakdown" subtitle={monthLabel(month)} onClose={() => setShowBreakdown(false)} wide>
      <div className="daily-total"><small>Monthly total</small><strong>{money(t.spent,currency,2)}</strong></div>
      <div className="breakdown-detail"><CategoryWaffle groups={t.groups} spent={t.spent} currency={currency} expanded/></div>
    </Modal>}
  </>;
}
export function FixedBills({ data, onAction, saveSettings, busy, navigate }) {
  const month = localDate().slice(0,7), currency = data.settings.currency, t = totals(data,month);
  const [tab,setTab] = useSection('bills',t.flow.obligations.length || t.flow.statements.length ? 'due' : 'bills'), [selectedLoan,setSelectedLoan] = useState(null);
  const loan = data.loans.find(l => l.id === selectedLoan);
  const progress = loan && loanProgress(loan,month);
  return <>
    <div className="page-heading"><div><h1>Fixed bills</h1></div></div>
    <div className="segmented bills-tabs" role="group" aria-label="Fixed bills view">
      <button className={tab==='due'?'selected':''} aria-pressed={tab==='due'} onClick={() => setTab('due')}><CalendarDays size={18}/>This month</button>
      <button className={tab==='bills'?'selected':''} aria-pressed={tab==='bills'} onClick={() => setTab('bills')}><Repeat2 size={18}/>Recurring</button>
      <button className={tab==='loans'?'selected':''} aria-pressed={tab==='loans'} onClick={() => setTab('loans')}><Landmark size={18}/>Loans</button>
      <button className={tab==='borrowings'?'selected':''} aria-pressed={tab==='borrowings'} onClick={() => setTab('borrowings')}><HandCoins size={18}/>Borrowed</button>
    </div>
    {tab === 'due' ? <>
    <PaymentReminders flow={t.flow} data={data} onIncome={() => onAction('income')}
      onPay={row => onAction('expense',null,localDate(),row)} onCredit={() => navigate('Purchasing power')}/>
    <div className="metrics fixed-metrics"><Metric icon={CreditCard} tone="violet" label="Recurring bills" value={money(sum(t.flow.obligations.filter(row => row.type==='bill')),currency)} detail={t.dueBills.length + ' recurring bills'}/>
      <Metric icon={Landmark} tone="blue" label="Monthly EMIs" value={money(sum(t.activeLoans),currency)} detail={t.activeLoans.length + ' active loans'}/>
      <Metric icon={HandCoins} tone="teal" label="Borrowings due" value={money(sum(t.borrowings),currency)} detail={t.borrowings.length + ' repayments'}/></div>
    </> : tab === 'bills' ? <section className="panel"><div className="panel-heading"><h2>Recurring bills</h2>
      <button className="primary" onClick={() => onAction('bill')}><Plus size={18}/> Add bill</button></div>
      {data.bills.length ? data.bills.map(b => {
        const schedule = billSchedule(b,data.settings);
        return <div className="item-row" key={b.id}><span className="metric-icon violet"><Repeat2 size={18}/></span>
          <div className="item-copy"><strong>{b.name}</strong><small>{frequencies.find(([n]) => n===schedule.frequency)[1]}{b.due_day ? ' · Day ' + b.due_day : ''}{schedule.startMonth ? ' · From ' + monthLabel(schedule.startMonth) : ''}</small></div>
          <b>{money(b.amount,currency,2)}</b><button className="text-button" aria-label={'Edit '+b.name} onClick={() => onAction('bill',b)}>Edit</button></div>;
      }) : <Empty title="No recurring bills">Add rent, subscriptions or other recurring bills.</Empty>}
    </section>
    : tab === 'borrowings' ? <Borrowings data={data} saveSettings={saveSettings} busy={busy}/> : <section className="panel"><div className="panel-heading"><h2>Loans</h2>
      <button className="secondary" onClick={() => onAction('loan')}><Plus size={16}/> Add loan</button></div>
      {data.loans.length ? data.loans.map(l => {
        const p = loanProgress(l,month);
        return <button className="loan-row" key={l.id} onClick={() => setSelectedLoan(l.id)}>
          <span className="metric-icon blue"><Landmark size={18}/></span><span className="item-copy"><strong>{l.name}</strong>
          <small>{p.status} · {p.completed} of {p.total} installments</small></span><b>{money(l.amount,currency,2)}</b><ChevronRight size={18}/></button>;
      }) : <Empty title="No loans added">Track a loan and its monthly EMI here.</Empty>}
    </section>}
    {loan && <Modal title={loan.name} onClose={() => setSelectedLoan(null)}>
      <div className="daily-total"><small>Monthly installment</small><strong>{money(loan.amount,currency,2)}</strong></div>
      <div className="loan-progress"><div><strong>{progress.completed} of {progress.total} installments</strong><span>{progress.status}</span></div>
        <progress value={progress.completed} max={progress.total || 1}/>
        <p>{progress.remaining} remaining</p><small>First installment · {monthLabel(loan.start_date.slice(0,7))}</small>
        <p className="form-hint">Progress counts installments scheduled through this month.</p></div>
      <div className="modal-actions"><button className="secondary" onClick={() => {setSelectedLoan(null);onAction('loan',loan);}}>Edit loan</button></div>
    </Modal>}
  </>;
}
export function Budget({ data, onAction, saveSettings, busy, savingsOnly, navigate }) {
  if (savingsOnly) return <>
    <div className="page-heading"><h1>Savings</h1><button className="secondary" onClick={() => navigate('Budget')}><CircleDollarSign size={17}/> Budget</button></div>
    <div className="report-pair budget-saving">
      <SavingsTracker data={data} month={localDate().slice(0,7)} saveSettings={saveSettings} busy={busy}/>
      <Goals data={data} saveSettings={saveSettings} busy={busy}/>
    </div>
  </>;
  const currency = data.settings.currency, t = totals(data,localDate().slice(0,7));
  const buckets = [['Needs',.5,'#7561df'],['Wants',.3,'#ee9a4e'],['Savings',.2,'#4da6a0']];
  return <>
    <div className="page-heading budget-heading"><h1>Budget</h1>
      <div className="inline-actions"><button className="secondary desktop-only" onClick={() => onAction('settings')}><Settings2 size={17}/> Settings</button>
      <button className="primary" onClick={() => onAction('income')}>Edit income</button></div></div>
    <div className="budget-columns">
    <section className="panel income"><div className="panel-heading"><div><h2>Monthly income</h2></div><CircleDollarSign size={22}/></div>
      <strong className="budget-income">{money(t.salary,currency)}</strong>
      <div className="cash-flow-lines">
        <span>After bills and spending <b>{money(t.flow.afterFixed,currency,2)}</b></span>
        <span>Available to spend <b>{money(t.available,currency,2)}</b></span>
      </div>
      <small className="muted-copy">50/30/20 guideline</small>
      <div className="budget-bar">{buckets.map(([name,ratio,color]) => <span key={name} style={{width:ratio*100+'%',background:color}}/>)}</div>
      <div className="budget-buckets">{buckets.map(([name,ratio,color]) => <div key={name}><span className="legend-dot" style={{background:color}}/><small>{name} · {ratio*100}%</small><strong>{money(t.salary*ratio,currency)}</strong></div>)}</div>
    </section>
    <section className="panel"><div className="panel-heading"><div><h2>Action plan</h2></div><Sparkles size={22}/></div>
      <div className="advice"><ArrowDownLeft size={19}/><p>{t.salary ? 'Remaining savings plan · ' + money(t.flow.savings.remainingPlan,currency) : 'Set your monthly income to calculate your budget.'}</p></div>
      {t.salary > 0 && <div className="advice"><Target size={19}/><p>Safe to spend today · {money(t.safe,currency,2)}</p></div>}
      {t.salary > 0 && <div className="advice"><Target size={19}/><p>{t.fixed > t.salary*.5 ? 'Fixed costs exceed the 50% needs target.' : 'Fixed costs fit the 50% needs target.'}</p></div>}
    </section>
    </div>
    <div className="planning-links">
      <button onClick={() => navigate('Savings')}><Target size={21}/> Savings & goals <ChevronRight size={17}/></button>
      <button onClick={() => navigate('Challenges')}><Sparkles size={21}/> Challenges <ChevronRight size={17}/></button>
    </div>
  </>;
}
