import React, { useCallback, useRef, useState } from 'react';
import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, CircleDollarSign, CreditCard, Landmark, ListFilter, Plus, Repeat2, Settings2, Sparkles, Target, TrendingUp, Wallet } from 'lucide-react';
import { dateOffset, displayDate, localDate, monthLabel } from './data';
import { CategoryBadge, Empty, ExpenseTable, LinkButton, Modal, money } from './components';
import { Goals, MobileOverview } from './personal';

export const sum = rows => rows.reduce((n, r) => n + Number(r.amount || 0), 0);
export function loanStatus(loan, month) {
  const [y, m] = month.split('-').map(Number);
  const [sy, sm] = loan.start_date.split('-').map(Number);
  const elapsed = (y - sy) * 12 + m - sm;
  return elapsed < 0 ? 'Upcoming' : elapsed >= Number(loan.installments) ? 'Completed' : 'Active';
}
export function totals(data, month) {
  const expenses = data.expenses.filter(e => e.date.startsWith(month));
  const activeLoans = data.loans.filter(l => loanStatus(l, month) === 'Active');
  const fixed = sum(data.bills) + sum(activeLoans);
  const spent = sum(expenses);
  const salary = Number(data.settings.salary);
  const available = salary * .8 - fixed - spent;
  const now = new Date();
  const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
  const groups = data.categories.map(c => ({ ...c, total: sum(expenses.filter(e => e.category_id === c.id)) }))
    .filter(c => c.total > 0).sort((a, b) => b.total - a.total);
  return { expenses, activeLoans, fixed, spent, salary, available, safe: Math.max(0, available / daysLeft), groups };
}
function ChartArt({ expenses, month }) {
  const day = month === localDate().slice(0, 7) ? new Date().getDate() : 30;
  let running = 0;
  const values = Array.from({ length: day }, (_, i) => {
    running += sum(expenses.filter(e => Number(e.date.slice(-2)) === i + 1)); return running;
  });
  const max = Math.max(...values, 1);
  const points = values.map((v, i) => [12 + i * 408 / Math.max(1, values.length - 1), 150 - v / max * 112]);
  const line = points.length > 1 ? points.map(([x,y], i) => i ? 'L' + x + ' ' + y : 'M' + x + ' ' + y).join(' ') : 'M12 150 L420 150';
  return <svg className="hero-chart" viewBox="0 0 440 190" preserveAspectRatio="none" aria-label="Cumulative monthly expenses" role="img">
    <defs><linearGradient id="chart-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b4a4ff" stopOpacity=".42"/><stop offset="1" stopColor="#b4a4ff" stopOpacity="0"/></linearGradient></defs>
    {[32,72,112,152].map(y => <line key={y} x1="0" x2="440" y1={y} y2={y} stroke="#ffffff" strokeOpacity=".12" strokeDasharray="4 5"/>)}
    {[20,100,180,260,340,420].map(x => <line key={x} x1={x} x2={x} y1="18" y2="160" stroke="#ffffff" strokeOpacity=".07"/>)}
    <path d={line + ' L420 170 L12 170 Z'} fill="url(#chart-fill)"/>
    <path d={line} stroke="#c4b8ff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <circle cx={points.at(-1)?.[0] || 420} cy={points.at(-1)?.[1] || 150} r="5" fill="#e9e3ff" stroke="#a99bff" strokeWidth="3"/>
    {Array.from({length:5},(_,i) => String(1 + Math.round((day-1)*i/4)).padStart(2,'0')).map((d,i) => <text key={i} x={12+i*98} y="186" fill="#c6c1e6" fontSize="11" textAnchor={i===4?'end':'start'}>{d}</text>)}
  </svg>;
}
function Metric({ icon: Icon, tone, label, value, detail }) {
  return <div className="metric-card"><span className={'metric-icon ' + tone}><Icon size={21}/></span>
    <div><p>{label}</p><strong>{value}</strong><small>{detail}</small></div></div>;
}
export function Breakdown({ groups, spent, currency }) {
  let position = 0;
  const stops = groups.map(g => {
    const start = position; position += g.total / spent * 100;
    return g.color + ' ' + start + '% ' + position + '%';
  }).join(', ');
  return <section className="panel breakdown"><div className="panel-heading"><div><h2>Spending breakdown</h2><p>By category this month</p></div></div>
    {spent > 0 ? <><div className="donut" style={{ background: 'conic-gradient(' + stops + ')' }}><div><small>Total spent</small><strong>{money(spent,currency)}</strong></div></div>
      <div className="legend">{groups.map(g => <div key={g.id}><span className="legend-dot" style={{ background: g.color }}/><span>{g.name}</span><strong>{Math.round(g.total / spent * 100)}%</strong></div>)}</div></> :
      <Empty title="No spending yet">Your category breakdown will appear here.</Empty>}
  </section>;
}
export function Overview({ data, onAction, navigate, name, preferences }) {
  const month = localDate().slice(0,7), currency = data.settings.currency;
  const t = totals(data, month);
  const used = t.salary > 0 ? Math.min(100, Math.max(0, (t.fixed + t.spent) / (t.salary * .8) * 100)) : 0;
  const recent = [...data.expenses].sort((a,b) => b.date.localeCompare(a.date) || (b.created_at || '').localeCompare(a.created_at || '')).slice(0,5);
  return <>
    <MobileOverview data={data} onAction={onAction} navigate={navigate} name={name} preferences={preferences}/>
    <div className="desktop-overview">
    <div className="page-heading"><div><h1>Overview</h1><p>Your finances at a glance.</p></div>
      <button className="primary" onClick={() => onAction('expense')}><Plus size={19}/> Add expense</button></div>
    <section className="hero">
      <div className="hero-copy"><div className="hero-label"><Wallet size={16}/> Available to spend</div>
        <strong className="hero-value">{money(t.available,currency)}</strong><p>After fixed bills, spending and 20% savings</p>
        <div className="hero-progress"><div><span>Monthly budget used</span><b>{t.salary ? Math.round(used) + '%' : 'Set income'}</b></div>
          <div className="progress-track"><span style={{ width: used + '%' }}/></div></div>
      </div>
      <div className="hero-visual"><div className="chart-caption"><TrendingUp size={15}/> Monthly spending</div><ChartArt expenses={t.expenses} month={month}/></div>
    </section>
    <div className="metrics">
      <Metric icon={ArrowUpRight} tone="violet" label="Spent this month" value={money(t.spent,currency)} detail={monthLabel(month)}/>
      <Metric icon={Repeat2} tone="blue" label="Fixed commitments" value={money(t.fixed,currency)} detail="Bills and active loans"/>
      <Metric icon={Target} tone="teal" label="Safe daily spend" value={money(t.safe,currency)} detail="For the rest of the month"/>
    </div>
    <div className="overview-grid">
      <section className="panel recent"><div className="panel-heading"><div><h2>Recent expenses</h2><p>Your latest transactions</p></div><LinkButton onClick={() => navigate('Expenses')}>View all</LinkButton></div>
        <ExpenseTable expenses={recent} categories={data.categories} currency={currency} onEdit={e => onAction('expense',e)} compact/>
      </section>
      <Breakdown groups={t.groups} spent={t.spent} currency={currency}/>
    </div></div>
  </>;
}
function QuickEntry({ data, onQuickAdd, onAction }) {
  const [date,setDate] = useState(localDate()), [amounts,setAmounts] = useState({}), [error,setError] = useState('');
  const categories = data.categories.filter(c => !c.archived);
  async function save(e, category) {
    e.preventDefault();
    const amount = Number(amounts[category.id]);
    if (!Number.isFinite(amount) || amount <= 0) { setError('Enter a positive amount.'); return; }
    try {
      await onQuickAdd({category_id:category.id,amount,date,note:''});
      setAmounts(prev => ({...prev,[category.id]:''})); setError('');
    } catch (err) { setError(err.message || 'Could not save expense.'); }
  }
  return <section className="panel quick-entry">
    <div className="panel-heading"><div><h2>Daily entry</h2><p>Log an amount for each category</p></div>
      <div className="segmented"><button className={date===localDate()?'selected':''} onClick={() => setDate(localDate())}>Today</button>
        <button className={date===dateOffset(-1)?'selected':''} onClick={() => setDate(dateOffset(-1))}>Yesterday</button></div></div>
    {categories.map(c => <form className="quick-row" key={c.id} onSubmit={e => save(e,c)}>
      <CategoryBadge category={c}/><input aria-label={'Amount for ' + c.name} type="number" min="0.01" step="0.01" required placeholder="0.00"
        value={amounts[c.id] || ''} onChange={e => setAmounts(prev => ({...prev,[c.id]:e.target.value}))}/>
      <button className="secondary">Save</button></form>)}
    {!categories.length && <div className="empty"><strong>No categories yet</strong><button className="primary" onClick={() => onAction('categories')}>Add categories</button></div>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>;
}
export function Expenses({ data, onAction, onQuickAdd }) {
  const [search, setSearch] = useState(''), [month,setMonth] = useState(localDate().slice(0,7)), [category,setCategory] = useState('');
  const list = data.expenses.filter(e => (!month || e.date.startsWith(month)) && (!category || e.category_id === category) &&
    ((e.note || '') + ' ' + (data.categories.find(c => c.id === e.category_id)?.name || '')).toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => b.date.localeCompare(a.date));
  return <>
    <div className="page-heading"><div><h1>Expenses</h1><p>Review and manage your daily spending.</p></div>
      <div className="inline-actions"><button className="secondary" onClick={() => onAction('categories')}><ListFilter size={17}/> Categories</button><button className="primary" onClick={() => onAction('expense')}><Plus size={18}/> Add expense</button></div></div>
    <QuickEntry data={data} onQuickAdd={onQuickAdd} onAction={onAction}/>
    <section className="panel spaced"><div className="panel-heading"><div><h2>Expense history</h2><p>Search and filter transactions</p></div></div><div className="filters">
      <input aria-label="Search expenses" placeholder="Search expenses" value={search} onChange={e => setSearch(e.target.value)}/>
      <input aria-label="Filter month" type="month" value={month} onChange={e => setMonth(e.target.value)}/>
      <select aria-label="Filter category" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
    </div><div className="list-total">{list.length} transactions <strong>{money(sum(list),data.settings.currency,2)}</strong></div>
      <ExpenseTable expenses={list} categories={data.categories} currency={data.settings.currency} onEdit={e => onAction('expense',e)}/>
    </section>
  </>;
}
function shiftMonth(month, delta) {
  const [year, m] = month.split('-').map(Number);
  return localDate(new Date(year,m-1+delta,1)).slice(0,7);
}
function ExpenseCalendar({ month, expenses, currency, dailyLimit, onSelect, onShift }) {
  const touch = useRef(null);
  const [year, m] = month.split('-').map(Number);
  const offset = new Date(year, m - 1, 1).getDay();
  const count = new Date(year, m, 0).getDate();
  const today = localDate();
  const dailyTotals = new Map();
  expenses.forEach(e => dailyTotals.set(e.date, (dailyTotals.get(e.date) || 0) + Number(e.amount || 0)));
  const max = Math.max(1, ...dailyTotals.values());
  const compactMoney = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1,
  });
  const cells = Array.from({ length: Math.ceil((offset + count) / 7) * 7 }, (_, i) => {
    const day = i - offset + 1;
    if (day < 1 || day > count) return <div className="calendar-blank" key={'blank-' + i} aria-hidden="true"/>;
    const date = month + '-' + String(day).padStart(2, '0');
    const total = dailyTotals.get(date) || 0;
    const over = Number(dailyLimit) > 0 && total > Number(dailyLimit);
    return <button key={date} className={'calendar-day' + (date === today ? ' is-today' : '') + (total > 0 ? ' has-spend' : '')}
      aria-label={displayDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + ', ' + money(total, currency, 2)}
      style={total > 0 ? {'--spend-intensity': Math.max(8, Math.round(total / max * 28)) + '%'} : undefined}
      aria-current={date === today ? 'date' : undefined} onClick={() => onSelect(date)}>
      <span className="calendar-number">{day}</span>
      <span className={'calendar-amount' + (over ? ' over-limit' : '')}>
        <span className="calendar-full">{money(total, currency)}</span>
        <span className="calendar-compact">{compactMoney.format(total)}</span>
      </span>
    </button>;
  });
  return <div className="expense-calendar" aria-label="Monthly expense calendar"
    onTouchStart={e => {touch.current = [e.touches[0].clientX,e.touches[0].clientY];}}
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
    subtitle="Daily expense breakdown" onClose={onClose} wide>
    <div className="daily-total"><small>Total spent</small><strong>{money(sum(expenses), currency, 2)}</strong>
      <span>{expenses.length} {expenses.length === 1 ? 'transaction' : 'transactions'}</span></div>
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
          <span><strong>{e.note || category?.name || 'Expense'}</strong><small>{category?.name || 'Uncategorized'}</small></span>
          <b>{money(e.amount,currency,2)}</b><ChevronRight size={16}/>
        </button>;
      })}</div>
    </> : <Empty title="No expenses">No spending was recorded for this day.</Empty>}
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
      {onOpen && spent > 0 ? <button className="waffle-button" onClick={onOpen} aria-expanded={expanded || undefined}
        aria-label={label + (expanded ? ', hide categories' : ', view all categories')}>{grid}
        {shares.length > 4 && <small>{expanded ? 'Show top four' : 'View all categories'}</small>}</button> : grid}
      {shares.length > 0 && spent > 0 ? <div className="waffle-legend">{(expanded ? shares : shares.slice(0,4)).map(g =>
        <div key={g.id}><span className="legend-dot" style={{background:g.color || 'var(--purple)'}}/>
          <span>{g.name}</span><strong>{money(g.total,currency,2)} · {g.exact < 1 && g.exact > 0 ? '<1' : Math.round(g.exact)}%</strong></div>)}</div> :
        <p className="muted-copy">No spending recorded.</p>}
    </div>;
}
export function Reports({ data, onAction }) {
  const [month,setMonth] = useState(localDate().slice(0,7)), [selected,setSelected] = useState('');
  const [showBreakdown,setShowBreakdown] = useState(false);
  const closeDay = useCallback(() => setSelected(''), []);
  const t = totals(data,month), currency = data.settings.currency;
  const months = new Set(data.expenses.map(e => e.date.slice(0,7))).size;
  const overallAverage = sum(data.expenses) / Math.max(months,1);
  const todayMonth = localDate().slice(0,7);
  const [y,m] = month.split('-').map(Number);
  const averageDays = month === todayMonth ? new Date().getDate() : new Date(y,m,0).getDate();
  const selectedRows = data.expenses.filter(e => e.date === selected);
  return <>
    <div className="page-heading"><div><h1>Reports</h1></div>
      <button className="secondary" onClick={() => onAction('settings')}><Settings2 size={17}/> Spending limit</button></div>
    <section className="panel report-panel"><div className="report-toolbar"><div className="month-nav">
      <button className="icon-button" aria-label="Previous month" onClick={() => {setMonth(shiftMonth(month,-1));setSelected('');}}><ChevronLeft size={20}/></button>
      <strong>{monthLabel(month)}</strong><button className="icon-button" aria-label="Next month" onClick={() => {setMonth(shiftMonth(month,1));setSelected('');}}><ChevronRight size={20}/></button></div>
      </div>
      <div className="report-insights">
        <div className="report-summary"><div><small>Monthly total</small><strong>{money(t.spent,currency)}</strong></div>
          <div><small>Daily average</small><strong>{money(t.spent / averageDays,currency)}</strong></div>
          <div><small>Overall monthly average</small><strong>{money(overallAverage,currency)}</strong></div></div>
        <section className="report-category-breakdown" aria-label="Monthly spending by category">
          <h2>Spending breakdown</h2>
          <CategoryWaffle groups={t.groups} spent={t.spent} currency={currency} onOpen={() => setShowBreakdown(true)}/>
        </section>
      </div>
      <ExpenseCalendar month={month} expenses={t.expenses} currency={currency}
        dailyLimit={data.settings.daily_limit} onSelect={setSelected} onShift={delta => {setMonth(shiftMonth(month,delta));setSelected('');}}/>
    </section>
    {selected && <DayBreakdown date={selected} expenses={selectedRows} categories={data.categories}
      currency={currency} onClose={closeDay} onAction={onAction}/>}
    {showBreakdown && <Modal title="Spending breakdown" subtitle={monthLabel(month)} onClose={() => setShowBreakdown(false)} wide>
      <div className="daily-total"><small>Monthly total</small><strong>{money(t.spent,currency,2)}</strong></div>
      <div className="breakdown-detail"><CategoryWaffle groups={t.groups} spent={t.spent} currency={currency} expanded/></div>
    </Modal>}
  </>;
}
export function FixedBills({ data, onAction }) {
  const month = localDate().slice(0,7), currency = data.settings.currency, t = totals(data,month);
  return <>
    <div className="page-heading"><div><h1>Fixed bills</h1><p>Manage recurring bills and loan installments.</p></div>
      <button className="primary" onClick={() => onAction('bill')}><Plus size={18}/> Add bill</button></div>
    <div className="metrics two"><Metric icon={CreditCard} tone="violet" label="Monthly bills" value={money(sum(data.bills),currency)} detail={data.bills.length + ' recurring bills'}/>
      <Metric icon={Landmark} tone="blue" label="Active loan payments" value={money(sum(t.activeLoans),currency)} detail={t.activeLoans.length + ' active loans'}/></div>
    <section className="panel"><div className="panel-heading"><div><h2>Recurring bills</h2><p>Included in your monthly commitments</p></div></div>
      {data.bills.length ? data.bills.map(b => <div className="item-row" key={b.id}><span className="metric-icon violet"><Repeat2 size={18}/></span><div className="item-copy"><strong>{b.name}</strong><small>{b.due_day?'Monthly · Day ' + b.due_day:'Monthly bill'}</small></div><b>{money(b.amount,currency,2)}</b><button className="text-button" onClick={() => onAction('bill',b)}>Edit</button></div>) : <Empty title="No recurring bills">Add rent, subscriptions or other monthly bills.</Empty>}
    </section>
    <section className="panel spaced"><div className="panel-heading"><div><h2>Loans</h2><p>Installments are included while active</p></div><button className="secondary" onClick={() => onAction('loan')}><Plus size={16}/> Add loan</button></div>
      {data.loans.length ? data.loans.map(l => <div className="item-row" key={l.id}><span className="metric-icon blue"><Landmark size={18}/></span><div className="item-copy"><strong>{l.name}</strong><small>{loanStatus(l,month)} · {l.installments} installments · {displayDate(l.start_date)}</small></div><b>{money(l.amount,currency,2)}</b><button className="text-button" onClick={() => onAction('loan',l)}>Edit</button></div>) : <Empty title="No loans added">Track a loan and its monthly EMI here.</Empty>}
    </section>
  </>;
}
export function Budget({ data, onAction, saveSettings, busy }) {
  const currency = data.settings.currency, t = totals(data,localDate().slice(0,7));
  const buckets = [['Needs',.5,'#7561df'],['Wants',.3,'#ee9a4e'],['Savings',.2,'#4da6a0']];
  return <>
    <div className="page-heading"><div><h1>Budget planner</h1><p>Plan your income with the 50/30/20 rule.</p></div>
      <button className="primary" onClick={() => onAction('settings')}><Settings2 size={17}/> Financial settings</button></div>
    <section className="panel"><div className="panel-heading"><div><h2>Monthly income</h2><p>Your budget starts here</p></div><CircleDollarSign size={22}/></div>
      <strong className="budget-income">{money(t.salary,currency)}</strong>
      <div className="budget-bar">{buckets.map(([name,ratio,color]) => <span key={name} style={{width:ratio*100+'%',background:color}}/>)}</div>
      <div className="budget-buckets">{buckets.map(([name,ratio,color]) => <div key={name}><span className="legend-dot" style={{background:color}}/><small>{name} · {ratio*100}%</small><strong>{money(t.salary*ratio,currency)}</strong></div>)}</div>
    </section>
    <section className="panel spaced"><div className="panel-heading"><div><h2>Action plan</h2><p>Based on your current budget</p></div><Sparkles size={22}/></div>
      <div className="advice"><ArrowDownLeft size={19}/><p>{t.salary ? 'Set aside ' + money(t.salary*.2,currency) + ' for savings each month.' : 'Set your monthly income in financial settings to calculate your budget.'}</p></div>
      {t.salary > 0 && <div className="advice"><Target size={19}/><p>{t.fixed > t.salary*.5 ? 'Your fixed commitments exceed the 50% needs target. Review recurring costs.' : 'Your fixed commitments are within the 50% needs target.'}</p></div>}
    </section>
    <Goals data={data} saveSettings={saveSettings} busy={busy}/>
  </>;
}
