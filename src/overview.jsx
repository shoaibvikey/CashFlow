import React, { useState } from 'react';
import { ArrowUpRight, CalendarDays, ChevronRight, Eye, EyeOff, ReceiptText, Repeat2, Target, PiggyBank, Trophy, WalletCards, Wallet } from 'lucide-react';
import { Empty, ExpenseList, LinkButton, money } from './components';
import { dateOffset, displayDate, localDate, monthLabel } from './data';
import { sum, totals } from './views';
import { spendingLimitForDay } from './budget-calculations';
import { nextBillDate } from './schedules';
import { PaymentReminders } from './monthly-workflow';

function upcomingPayments(data, today) {
  const now = new Date();
  function dueDate(day, year = now.getFullYear(), month = now.getMonth()) {
    const last = new Date(year,month+1,0).getDate();
    return localDate(new Date(year,month,Math.min(day,last)));
  }
  const bills = data.bills.flatMap(b => {
    const date = nextBillDate(b,data.settings,today);
    return date ? [{...b,date}] : [];
  });
  const loans = data.loans.flatMap(l => {
    const [year,month,day] = l.start_date.split('-').map(Number);
    const first = l.start_date > today ? l.start_date : dueDate(day);
    const date = first < today ? dueDate(day,now.getFullYear(),now.getMonth()+1) : first;
    const [dy,dm] = date.split('-').map(Number);
    const elapsed = (dy-year)*12+dm-month;
    return elapsed >= 0 && elapsed < Number(l.installments) ? [{...l,date}] : [];
  });
  return [...bills,...loans].filter(b => !b.date.startsWith(today.slice(0,7))).sort((a,b) => a.date.localeCompare(b.date)).slice(0,3);
}

function Balance({ summary, currency, today, onAction }) {
  const [hidden, setHidden] = useState(false);
  const {available, salary} = summary;
  const used = salary ? Math.max(0,(salary - available) / salary * 100) : 0;
  return <section className="balance" aria-label="Monthly balance">
    <svg className="balance-lines" viewBox="0 0 480 260" preserveAspectRatio="none" aria-hidden="true">
      {Array.from({length: 27}, (_,i) => <path key={i}
        d={`M${60 + i*9} 310 C${372+i*5} ${215-i*3} ${200+i*7} ${65-i*5} 540 ${-12+i*5}`}/>)}
    </svg>
    <div className="balance-top">
      <span><Wallet size={18}/> Available to spend</span>
      <button aria-label={hidden ? 'Show balance' : 'Hide balance'} onClick={() => setHidden(!hidden)}>
        {hidden ? <EyeOff size={19}/> : <Eye size={19}/>}
      </button>
    </div>
    <strong className="balance-amount">{hidden ? '••••••' : money(available, currency)}</strong>
    <div className="balance-month">{monthLabel(today.slice(0,7))}
      {salary > 0 && <button className="income-link desktop-only" onClick={() => onAction('income')}>Edit income <ArrowUpRight size={14}/></button>}</div>
    <div className="balance-foot">
      {salary > 0 ? <>
        <div><span>Monthly budget used</span><b>{Math.round(used)}%</b></div>
        <div className="balance-track"><span style={{ width: Math.min(100, used)+'%' }}/></div>
        <small className="desktop-only">After bills, spending and savings</small>
      </> : <button className="income-link" onClick={() => onAction('income')}>Set monthly income <ArrowUpRight size={16}/></button>}
    </div>
  </section>;
}

function SpendingChart({ expenses, currency, today, hideOnPhone }) {
  const [week, setWeek] = useState(() => window.matchMedia('(max-width: 760px)').matches);
  const [active, setActive] = useState(null);
  const count = week ? 7 : Number(today.slice(-2));
  const byDate = new Map();
  for (const e of expenses) byDate.set(e.date, (byDate.get(e.date) || 0) + Number(e.amount));
  let total = 0;
  const days = Array.from({length:count}, (_,i) => {
    const date = dateOffset(i + 1 - count);
    const amount = byDate.get(date) || 0;
    total += amount;
    return {date, amount, value:week ? amount : total};
  });
  const peak = Math.max(1, ...days.map(d => d.value));
  const points = days.map(({value},i) => [count === 1 ? 50 : (i/(count-1))*100, 98 - value/peak*90]);
  const line = points.map(([x,y],i) => {
    if (!i) return 'M' + x + ' ' + y;
    const [px, py] = points[i-1], mid = (px+x)/2;
    return `C${mid} ${py} ${mid} ${y} ${x} ${y}`;
  }).join(' ');
  const ticks = Array.from({length: Math.min(week ? 7 : 5, count)}, (_,i) =>
    Math.round(i*(count-1)/Math.max(1,Math.min(week ? 7 : 5,count)-1)));
  const cursor = days[active] ? active : count-1;
  return <section className={'panel spending-trend' + (hideOnPhone ? ' desktop-only' : '')}>
    <div className="panel-heading"><h2>Spending</h2>
      <div className="segmented" role="group" aria-label="Spending period">
        {[true,false].map(isWeek => <button key={String(isWeek)} className={week===isWeek?'selected':''}
          aria-pressed={week===isWeek} onClick={() => {setWeek(isWeek);setActive(null);}}>{isWeek ? '7 days' : 'Month'}</button>)}
      </div>
    </div>
    <div className="trend-total"><strong>{money(active === null ? total : days[cursor].value, currency)}</strong>
      <span>{active === null ? (week ? 'Last 7 days' : 'Month to date') :
        (week ? '' : 'Through ') + displayDate(days[cursor].date, {day:'numeric', month:'short'})}</span>
    </div>
    <div className={'trend-plot ' + (week ? 'week-plot' : 'month-plot')}
      onPointerLeave={() => setActive(null)} onBlur={() => setActive(null)}>
      {!week && <>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".25"/><stop offset="1" stopColor="currentColor" stopOpacity=".01"/>
          </linearGradient></defs>
          <path d={line + ' V100 H0 Z'} fill="url(#trend-fill)"/>
          <path d={line} stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" fill="none"/>
        </svg>
        <i className="trend-dot" style={{left:points[cursor][0]+'%',top:points[cursor][1]+'%'}}/>
      </>}
      {days.map((d,i) => <button key={d.date} type="button"
        aria-label={(week ? 'Spent on ' : 'Spent through ') + displayDate(d.date) + ', ' + money(d.value,currency,2)}
        className={cursor===i ? 'point-active' : ''}
        style={week ? {'--height': d.value/peak*100+'%'} : {
          left:Math.max(0,i-.5)*100/Math.max(count-1,1)+'%',
          width:(count===1 ? 100 : (i===0 || i===count-1 ? 50 : 100)/(count-1))+'%'
        }}
        onPointerMove={e => { if (e.pointerType === 'mouse') setActive(i); }} onFocus={() => setActive(i)} onClick={() => setActive(i)}>
        {week && <span/>}
      </button>)}
    </div>
    <div className={'trend-labels' + (week?' week-labels':'')}>{ticks.map(i => <span key={i}>
      {displayDate(days[i].date, week ? {weekday:'short'} : {day:'numeric',month:'short'})}
    </span>)}</div>
  </section>;
}

function Breakdown({groups, spent, currency, navigate}) {
  let position = 0;
  const stops = groups.map(g => {
    const start = position;
    position += g.total / spent * 100;
    const end = Math.max(start, position - (groups.length > 1 ? Math.min(.55,(position-start)*.1) : 0));
    return g.color+' '+start+'% '+end+'%, var(--surface) '+end+'% '+position+'%';
  });
  return <section className="panel category-share desktop-only">
    <div className="panel-heading"><h2>Spending breakdown</h2><LinkButton onClick={() => navigate('Reports')}>Reports</LinkButton></div>
    {spent > 0 ? <>
      <div className="share-ring" style={{background:'conic-gradient('+stops.join(',')+')'}}>
        <div><small>Total spent</small><strong>{money(spent,currency)}</strong></div>
      </div>
      <div className="share-list">{groups.map(g => <div key={g.id}>
        <span className="legend-dot" style={{background:g.color}}/><span>{g.name}</span>
        <b>{money(g.total,currency)}</b><small>{g.total/spent<.01?'<1':Math.round(g.total/spent*100)}%</small>
      </div>)}</div>
    </> : <Empty title="No spending this month"/>}
  </section>;
}

export function Overview({ data, onAction, navigate, name, preferences }) {
  const today = localDate(), currency = data.settings.currency;
  const initials = (name || 'Account').trim().split(/\s+/).filter(Boolean).slice(0,2).map(part => part[0].toUpperCase()).join('') || 'A';
  const t = totals(data,today.slice(0,7));
  const daily = sum(t.flow.cashExpenses.filter(e => e.date === today)) + sum(t.flow.repayments.filter(e => e.date === today));
  const limit = spendingLimitForDay(data,today,t.flow);
  const hasIncome = t.salary > 0;
  const spentToday = money(daily,currency,2);
  const remaining = hasIncome ? money(Math.abs(limit-daily),currency,2) : 'Set income';
  const longAmounts = Math.max(spentToday.length,remaining.length) > 11;
  const recent = [...data.expenses].sort((a,b) => b.date.localeCompare(a.date) || (b.created_at || '').localeCompare(a.created_at || '')).slice(0,5);
  const upcoming = upcomingPayments(data,today);
  const goals = data.settings.goals || [];
  const hidden = preferences.hiddenCards || [];
  return <>
    <div className="page-heading overview-heading">
      <h1 className="desktop-only">Overview</h1>
      <div className="mobile-greeting phone-only"><h1>{name==='Demo workspace' ? 'Overview' : 'Hi, ' + name.split(' ')[0]}</h1>
        <time dateTime={today}>{displayDate(today,{weekday:'long', day:'numeric',month:'long'})}</time></div>
      <div className="overview-actions">
        <time className="desktop-only" dateTime={today}><CalendarDays size={16}/>{displayDate(today,{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</time>
        <button className="avatar home-settings-button" aria-label="Open settings" title="Settings" onClick={() => navigate('Settings')}>{initials}</button>
      </div>
    </div>
    <div className="dashboard">
      <Balance today={today} summary={t} currency={currency} onAction={onAction}/>
      <section className={'panel today-strip phone-only' + (longAmounts ? ' long-amounts' : '')}>
        <div><small>Cash out today</small><strong>{spentToday}</strong></div>
        <button onClick={() => navigate('Budget')}>
          <small>{hasIncome && daily>limit ? 'Over daily limit' : 'Daily limit left'} <ChevronRight size={14}/></small>
          <strong className={hasIncome && daily>limit?'over-limit':''}>{remaining}</strong>
        </button>
      </section>
      <nav className="home-links phone-only" aria-label="Quick links">
        {[[ReceiptText,'Transactions','Transactions'],[WalletCards,'Credit','Purchasing power'],[PiggyBank,'Savings','Savings'],[Target,'Budget','Budget'],[Trophy,'Challenges','Challenges']].map(([Icon,label,target]) =>
          <button key={label} onClick={() => navigate(target)}><span className="home-link-icon"><Icon size={21}/></span><span className="home-link-label">{label}</span></button>)}
      </nav>
      <SpendingChart expenses={data.expenses} currency={currency} today={today} hideOnPhone={hidden.includes('weekly')}/>
      <div className="dashboard-metrics desktop-only">
        {[[ReceiptText,'violet','Spent this month',t.spent,'Transactions'],[Repeat2,'blue','Fixed commitments',t.fixed,'Fixed bills'],[Target,'teal','Safe daily spend',t.safe,'Budget']].map(([Icon,tone,label,value,page]) =>
          <button className="metric-card" key={page} onClick={() => navigate(page)}>
            <span className={'metric-icon '+tone}><Icon size={21}/></span>
            <span><small>{label}</small><strong>{money(value,currency)}</strong></span>
            <ChevronRight size={17}/>
          </button>)}
      </div>
      <PaymentReminders onViewBills={() => navigate('Fixed bills')} flow={t.flow} data={data} compact onIncome={() => onAction('income')}
        onPay={row => onAction('expense',null,today,row)} onCredit={() => navigate('Purchasing power')}/>
      <section className={'panel recent' + (hidden.includes('recent') ? ' desktop-only' : '')}>
        <div className="panel-heading"><h2>Recent expenses</h2><LinkButton onClick={() => navigate('Transactions')}>View all</LinkButton></div>
        <ExpenseList expenses={recent} categories={data.categories} currency={currency} onEdit={e => onAction('expense',e)}/>
      </section>
      <Breakdown groups={t.groups} spent={t.spent} currency={currency} navigate={navigate}/>
      {!hidden.includes('bills') && upcoming.length > 0 && <section className="panel phone-only"><div className="panel-heading"><h2>Upcoming payments</h2>
        <LinkButton onClick={() => navigate('Fixed bills')}>View all</LinkButton></div>
        {upcoming.length ? upcoming.map(b => <button className="payment-preview" key={b.id} onClick={() => onAction(b.start_date?'loan':'bill',b)}>
          <time dateTime={b.date}>{displayDate(b.date,{day:'numeric'})}<small>{displayDate(b.date,{month:'short'})}</small></time>
          <span>{b.name}</span><b>{money(b.amount,currency)}</b></button>) : <p className="muted-copy">No scheduled payments.</p>}</section>}
      {!hidden.includes('goals') && goals.length > 0 && <section className="panel phone-only"><div className="panel-heading"><h2>Savings goals</h2>
        <LinkButton onClick={() => navigate('Savings')}>View goals</LinkButton></div>
        {goals.length ? goals.map(g => <button className="goal-row" key={g.id} onClick={() => navigate('Savings')}>
          <span className="goal-info"><strong>{g.name}</strong>
            <span className="goal-track"><span style={{width:Math.min(100,g.saved/g.target*100)+'%'}}/></span>
          </span><b>{Math.round(g.saved/g.target*100)}%</b></button>) : <p className="muted-copy">Set a savings goal in Savings.</p>}</section>}
    </div>
  </>;
}
