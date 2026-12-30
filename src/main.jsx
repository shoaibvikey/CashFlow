import { useWorkspaceRoute, visit } from './navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Layers, PiggyBank, CalendarDays, BarChart3, ChevronDown, ChevronRight, Ellipsis, LayoutDashboard, ReceiptText, LogOut, Plus, Repeat2, Settings2, ShieldCheck, Trophy, UserRound, Wallet, WalletCards, X } from 'lucide-react';
import { changeData, emptyData, loadData, supabase } from './data';
import { Brand, CategoryManager, ConfirmAction, EntryForm, Modal, StatusPopup } from './components';
import { AuthScreen, MfaChallenge, MfaSettings } from './auth';
import { Budget, Expenses, FixedBills, Reports } from './views';
import { Overview } from './overview';
import { Profile } from './personal';


import { loanCreditAccount, loanFunding, loanInMonth } from './payments';
import { monthlyObligations, incomeForMonth } from './cashflow';
import { IncomeCheckIn } from './monthly-workflow';
import { localDate } from './data';
import { PageSkeleton, SkeletonShell } from './skeleton';
import './install';
import './style.css';
import './workspace.css';
import './overview.css';
import './auth.css';
import './reports.css';
import './challenges.css';
import './motion.css';
import './navigation.css';

const Challenges = React.lazy(() => import('./challenges').then(m => ({default:m.Challenges})));
const PurchasingPower = React.lazy(() => import('./purchasing-power').then(m => ({default:m.PurchasingPower})));

const pages = [
  ['Overview',LayoutDashboard], ['Transactions',ReceiptText], ['Reports',BarChart3],
  ['Fixed bills',Repeat2], ['Budget',Wallet], ['Challenges',Trophy], ['Purchasing power',WalletCards],
];
const groups = [
  ['Daily',pages.slice(0,3)],
  ['Payments',[pages[3],pages[6]]],
  ['Planning',[pages[4],['Savings',PiggyBank],pages[5]]],
];
const morePages = [...groups.slice(1).flatMap(([,items]) => items), ['Profile',UserRound]];
const tableFor = { expense:'expenses', bill:'bills', loan:'loans', settings:'settings' };

function assuranceKey(session) {
  if (!session?.user?.id) return null;
  try {
    const payload = session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
    const {aal} = JSON.parse(atob(payload));
    return session.user.id + ':' + (aal || 'aal1');
  } catch {
    return session.user.id + ':' + session.access_token;
  }
}

function App() {
  const [session,setSession] = useState(null), [authReady,setAuthReady] = useState(!supabase);
  const [demo,setDemo] = useState(!supabase), [recovery,setRecovery] = useState(false), [gate,setGate] = useState('loading');
  const [data,setData] = useState(emptyData);
  const [loaded,setLoaded] = useState(false), [loadError,setLoadError] = useState(''), [reload,setReload] = useState(0);
  const [authCheck,setAuthCheck] = useState(0);
  const [currentMonth,setCurrentMonth] = useState(() => localDate().slice(0,7));
  const verifiedKey = useRef(null), loadedOwner = useRef(null), dataRevision = useRef(0);
  const prompted = useRef(new Set());
  const [modal,setModal] = useState(null), [busy,setBusy] = useState(false);
  const [account,setAccount] = useState(false), [notice,setNotice] = useState(null);
  const notify = useCallback((message,kind='success') => setNotice(message ? {message,kind} : null), []);
  const user = session?.user;
  const userId = demo ? null : user?.id;
  const sessionKey = assuranceKey(session);
  const owner = demo ? 'demo' : userId;
  const {page,entry = ''} = useWorkspaceRoute(owner);
  const preferences = data.settings?.preferences || {};
  useEffect(() => {
    const refreshMonth = () => setCurrentMonth(localDate().slice(0,7));
    const timer = setInterval(refreshMonth,60000);
    document.addEventListener('visibilitychange',refreshMonth);
    return () => {clearInterval(timer);document.removeEventListener('visibilitychange',refreshMonth);};
  },[]);
  useEffect(() => {
    if (!loaded || !owner || loadedOwner.current !== owner || loadError || recovery) return;
    const month = currentMonth, key = owner + ':' + month;
    const configured = typeof data.settings.preferences?.worksShifts === 'boolean';
    if ((configured && incomeForMonth(data,month).confirmed) || prompted.current.has(key)) return;
    prompted.current.add(key);
    try {
      if (sessionStorage.getItem('cashflow-salary-prompt:' + key)) return;
      sessionStorage.setItem('cashflow-salary-prompt:' + key,'1');
    } catch { /* The in-memory reminder still works. */ }
    setModal(current => current || {type:'income'});
  },[loaded,owner,data,loadError,recovery,currentMonth]);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = preferences.theme === 'dark' ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', preferences.theme === 'dark' ? '#242335' : '#ffffff'
    );
    root.style.setProperty('--purple', preferences.accent || '#6554d9');
  }, [preferences.theme, preferences.accent]);
  useEffect(() => {
    if (!supabase) return;
    const {data: listener} = supabase.auth.onAuthStateChange((event,next) => {
      setSession(next); setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') { setRecovery(true); setDemo(false); }
      if (event === 'SIGNED_IN') setDemo(false);
      if (event === 'SIGNED_OUT') {
        verifiedKey.current = null; loadedOwner.current = null; dataRevision.current++;
        setLoaded(false); setData(emptyData()); setLoadError('');
        setRecovery(false); setDemo(false); setModal(null); setAccount(false);
      }
    });
    return () => listener.subscription.unsubscribe();
  },[]);
  useEffect(() => {
    let active = true;
    if (!supabase || demo || !session) { verifiedKey.current = null; setGate('ready'); return; }
    if (verifiedKey.current !== sessionKey) setGate('loading');
    supabase.auth.mfa.getAuthenticatorAssuranceLevel().then(({data,error}) => {
      if (!active) return;
      const next = error || !data ? 'error' : data.nextLevel === 'aal2' && data.currentLevel !== 'aal2' ? 'challenge' : 'ready';
      verifiedKey.current = next === 'ready' ? sessionKey : null;
      setGate(next);
    }).catch(() => { if (active) { verifiedKey.current = null; setGate('error'); } });
    return () => { active = false; };
  },[session?.access_token,sessionKey,demo,authCheck]);
  useEffect(() => {
    let active = true;
    if (!owner || (!demo && (gate !== 'ready' || verifiedKey.current !== sessionKey)) || recovery) {
      loadedOwner.current = null; setLoaded(false); return;
    }
    const hasWorkspace = loadedOwner.current === owner;
    const revision = dataRevision.current;
    if (!hasWorkspace) { setLoaded(false); setLoadError(''); }
    loadData(userId).then(d => {
      if (!active || revision !== dataRevision.current) return;
      loadedOwner.current = owner; setData(d); setLoadError(''); setLoaded(true);
    }).catch(e => {
      if (!active || revision !== dataRevision.current) return;
      if (hasWorkspace) notify('Could not refresh. Your current view is still available.','error');
      else { setLoadError(e.message || 'Could not load your workspace.'); setLoaded(true); }
    });
    return () => { active = false; };
  },[userId,owner,demo,gate,sessionKey,recovery,reload]);
  useEffect(() => {
    if (!userId || gate !== 'ready') return;
    function refresh() { if (document.visibilityState === 'visible') setReload(n => n+1); }
    document.addEventListener('visibilitychange',refresh);
    return () => document.removeEventListener('visibilitychange',refresh);
  },[userId,gate]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null),notice.kind === 'error' ? 6500 : 3000);
    return () => clearTimeout(t);
  },[notice]);
  const close = useCallback(() => { if (!busy) setModal(null); },[busy]);
  function navigate(next,section = '') { visit(next,section); notify(''); setAccount(false); setModal(null); window.scrollTo(0,0); }
  function action(type,item = null,date = null,preset = null) { notify(''); setModal({type,item,date,preset}); setAccount(false); }
  async function mutate(table,method,values,id, silent = false) {
    if (table === 'expenses' && method !== 'delete') {
      const linkedLoan = values.loan_id || (values.ref_type === 'loan' ? values.ref_id : '');
      if (linkedLoan && values.payment_account_id && loanFunding(data,linkedLoan)?.accountId === values.payment_account_id)
        throw new Error('Pay this installment from cash, UPI or another credit account. The loan source already holds the principal.');
    }
    if (table === 'expenses' && method !== 'delete' && values.ref_type) {
      const obligation = monthlyObligations(data,values.ref_month).find(o => o.type === values.ref_type && o.id === values.ref_id);
      if (!obligation || (obligation.type !== 'bill' && Number(values.amount) !== obligation.amount) ||
          (obligation.paid && (!obligation.expense || obligation.expense.id !== id)))
        throw new Error('This payment is already recorded or its amount has changed.');
    }
    if (table === 'expenses' && method !== 'delete' && values.loan_id) {
      const loan = data.loans.find(l => l.id === values.loan_id);
      const account = (preferences.creditAccounts || []).find(a => a.id === values.payment_account_id && a.type === values.payment_method);
      if (!loan || !account || loanCreditAccount(data,loan.id) !== account.id ||
          !loanInMonth(loan,values.date?.slice(0,7)) || Number(values.amount) !== Number(loan.amount) ||
          data.expenses.some(e => e.id !== id && ((e.loan_id === loan.id && e.date.slice(0,7) === values.date.slice(0,7)) ||
            (e.ref_type === 'loan' && e.ref_id === loan.id && e.ref_month === values.date.slice(0,7)))))
        throw new Error('Choose an available EMI for this month and enter its exact amount.');
    }
    if (['loans','bills'].includes(table) && method === 'delete' && data.expenses.some(e =>
      (table === 'loans' && e.loan_id === id) || (e.ref_type === (table === 'loans' ? 'loan' : 'bill') && e.ref_id === id)))
      throw new Error('Unlink the recorded payments before deleting this item.');
    setBusy(true); dataRevision.current++;
    try {
      const next = await changeData(userId,table,method,values,id);
      dataRevision.current++; setData(next);
      if (!silent) notify(method === 'delete' ? 'Deleted successfully' : 'Changes saved');
      return next;
    }
    catch (error) { notify(error.message || 'Could not complete the action.','error'); if (table === 'categories' && method === 'delete') setReload(n => n+1); throw error; }
    finally { setBusy(false); }
  }
  async function save(values) {
    const {type,item} = modal;
    if (type === 'bill') {
      const {frequency,startMonth,billCreditAccountId,...billValues} = values;
      const previousIds = new Set(data.bills.map(b => b.id));
      const next = await mutate('bills',item?'update':'insert',billValues,item?.id,true);
      const savedBill = item || next.bills.find(b => !previousIds.has(b.id));
      if (!savedBill) throw new Error('Bill saved, but its schedule could not be identified. Refresh before editing it.');
      // Keep the saved record open if saving the schedule fails, so retrying cannot create a duplicate.
      setModal({type,item:savedBill});
      const prefs = next.settings.preferences || {};
      await mutate('settings','update',{preferences:{...prefs,
        billSchedules:{...(prefs.billSchedules || {}),[savedBill.id]:{frequency,startMonth}},
        billCreditAccounts:{...(prefs.billCreditAccounts || {}),[savedBill.id]:billCreditAccountId || ''}}});
    } else if (type === 'loan') {
      const {loanCreditAccountId,loanFundingAccountId,loanPrincipal,...loanValues} = values;
      const principal = Number(loanPrincipal);
      if (loanFundingAccountId && (!(preferences.creditAccounts || []).some(a => a.id === loanFundingAccountId) ||
          !Number.isFinite(principal) || principal <= 0 || principal > 999999999999))
        throw new Error('Select a valid credit source and enter the amount borrowed.');
      if (!loanFundingAccountId && loanPrincipal) throw new Error('Select the credit source for the borrowed amount.');
      if (loanFundingAccountId && loanFundingAccountId === loanCreditAccountId)
        throw new Error('Choose a different EMI payment account or use cash / UPI.');
      const previousIds = new Set(data.loans.map(l => l.id));
      if (item) {
        const linked = data.expenses.filter(e => e.loan_id === item.id || (e.ref_type === 'loan' && e.ref_id === item.id));
        const funding = loanFunding(data,item.id);
        if (loanFundingAccountId && linked.some(e => e.payment_account_id === loanFundingAccountId))
          throw new Error('A recorded EMI uses this source. Choose a different source or correct the payment first.');
        if (linked.length && funding && (funding.accountId !== loanFundingAccountId || Number(funding.principal) !== principal))
          throw new Error('The loan source and principal cannot change after payments are recorded.');
        if (linked.length && funding && Number(loanValues.installments) !== Number(item.installments))
          throw new Error('The installment count cannot change after payments are recorded for a funded loan.');
        if (linked.length && (Number(loanValues.amount) !== Number(item.amount) ||
            loanValues.start_date !== item.start_date || loanCreditAccountId !== loanCreditAccount(data,item.id) ||
            linked.some(e => !loanInMonth(loanValues,e.ref_month || e.date.slice(0,7)))))
          throw new Error('Unlink recorded EMI expenses before changing their schedule or account.');
      }
      const next = await mutate('loans',item?'update':'insert',loanValues,item?.id,true);
      const savedLoan = item || next.loans.find(l => !previousIds.has(l.id));
      if (!savedLoan) throw new Error('Loan saved. Refresh before editing its account.');
      setModal({type,item:savedLoan});
      const prefs = next.settings.preferences || {};
      await mutate('settings','update',{preferences:{...prefs,
        loanCreditAccounts:{...(prefs.loanCreditAccounts || {}),[savedLoan.id]:loanCreditAccountId || ''},
        loanFunding:{...(prefs.loanFunding || {}),[savedLoan.id]:loanFundingAccountId ? {accountId:loanFundingAccountId,principal} : null}}});
    } else if (type === 'settings' && preferences.worksShifts === false && 'salary' in values) {
      const month = localDate().slice(0,7);
      await mutate('settings','update',{...values,preferences:{...preferences,
        monthlyIncome:{...(preferences.monthlyIncome || {}),[month]:{base:values.salary,allowance:0,confirmed:true}}}});
    } else {
      await mutate(tableFor[type],item?'update':'insert',values,item?.id);
    }
    setModal(null);
  }
  async function remove() {
    const {type,item} = modal;
    try { await mutate(tableFor[type],'delete',{},item.id); setModal(null); }
    catch (e) { notify(e.message || 'Could not delete.','error'); }
  }
  async function signOut() {
    if (demo) { setDemo(false); setModal(null); setAccount(false); navigate('Overview'); return; }
    const {error} = await supabase.auth.signOut();
    if (error) notify(error.message,'error');
    else { setData(emptyData()); }
  }
  if (!authReady) return <SkeletonShell page={page}/>;
  if (recovery) return <AuthScreen recovery onRecovered={() => { setRecovery(false); notify('Password updated'); }}/>;
  if (!demo && !user) return <AuthScreen onDemo={() => { setDemo(true); }}/>;
  if (!demo && gate === 'challenge') return <MfaChallenge onVerified={() => setAuthCheck(n => n+1)} onSignOut={signOut}/>;
  if (!demo && gate === 'error') return <main className="center-page"><section className="panel"><h2>Could not verify your session</h2><button className="primary" onClick={() => setAuthCheck(n => n+1)}>Retry</button> <button className="secondary" onClick={signOut}>Sign out</button></section></main>;
  if (!demo && (gate === 'loading' || verifiedKey.current !== sessionKey)) return <SkeletonShell page={page}/>;
  const name = preferences.displayName || (demo ? 'Demo workspace' : user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Account');
  const initials = name.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();
  const props = {entry,data,onAction:action,navigate,name,initials,preferences,busy,demo,signOut,saveSettings: values => mutate('settings','update',values),onQuickAdd: values => mutate('expenses','insert',values)};
  const views = {Overview:Overview, Transactions:Expenses, Reports:Reports, 'Fixed bills':FixedBills, Budget:Budget, Savings:Budget, Challenges:Challenges, 'Purchasing power':PurchasingPower, Profile:Profile};
  const View = views[page];
  return <div className="app-shell">
    <aside className="sidebar">
      <button className="sidebar-brand" aria-label="CashFlow home" onClick={() => navigate('Overview')}><Brand/></button>
      <div className="sidebar-scroll">
        <button className="primary sidebar-add" onClick={() => action('expense')}><Plus size={18}/> Add expense</button>
        <nav className="nav-list" aria-label="Workspace">{groups.map(([group,items]) => <div className="nav-group" key={group}>
          <h2>{group}</h2>{items.map(([label,Icon]) =>
          <button className={'nav-item' + (page===label?' active':'')} key={label} onClick={() => navigate(label)} aria-current={page===label?'page':undefined}><Icon size={20}/>{label}</button>)}</div>)}</nav>
      </div>
      <button className="nav-item sidebar-settings" onClick={() => action('settings')}><Settings2 size={20}/>Financial settings</button>
      <div className="sidebar-footer" onKeyDown={e => { if (e.key === 'Escape') {setAccount(false); e.currentTarget.querySelector('button').focus();} }}
        onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setAccount(false); }}>
        <button className="account-button" onClick={() => setAccount(account==='side'?false:'side')} aria-expanded={account==='side'}>
        <span className="avatar">{initials}</span><span className="account-info"><strong>{name}</strong><small>{demo?'Local preview':'Personal account'}</small></span><ChevronDown size={16}/></button>
        {account==='side' && <AccountMenu demo={demo} action={action} signOut={signOut} navigate={navigate}/>}
      </div>
    </aside>
    <div className="main-area">
      <main className="content">
        {loadError ? <section className="panel"><h2>Could not load your workspace</h2><p className="form-error">{loadError}</p><button className="secondary" onClick={() => {setLoadError('');setReload(n => n+1);}}>Retry</button></section> :
          !loaded || loadedOwner.current !== owner ? <PageSkeleton page={page}/> :
            <div className="page-enter" key={page + entry}><React.Suspense fallback={<PageSkeleton page={page}/>}><View {...props} savingsOnly={page==='Savings'}/></React.Suspense></div>}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {pages.slice(0,3).map(([target,Icon],index) => <React.Fragment key={target}>
        {index===2 && <button className="mobile-add" aria-label="Add expense" onClick={() => action('expense')}><Plus size={26}/></button>}
        <button className={page===target?'active':''}
          aria-current={page===target?'page':undefined} onClick={() => navigate(target)}><Icon size={22}/><span>{target==='Overview'?'Home':target}</span></button>
      </React.Fragment>)}
      <button aria-haspopup="dialog" aria-expanded={modal?.type==='more'} className={morePages.some(([p])=>p===page)?'active':''} onClick={() => action('more')}>
        <Ellipsis size={23}/><span>More</span></button>
    </nav>
    {modal?.type === 'more' && <Modal title="More" onClose={close}>
      <nav className="more-links" aria-label="More pages">
        {groups.slice(1).map(([group,items]) => <div key={group}>
          <h3>{group}</h3><div className="menu-grid">{items.map(([label,Icon]) =>
            <button key={label} aria-current={page===label?'page':undefined} onClick={() => navigate(label)}>
              <Icon size={21}/>{label==='Purchasing power'?'Credit':label}</button>)}</div>
        </div>)}
        <h3>Setup</h3>
        {[[UserRound,'Profile',() => navigate('Profile')],[CalendarDays,'Income',() => action('income')],
          [Layers,'Categories',() => action('categories')],[Settings2,'Financial settings',() => action('settings')]].map(([Icon,label,open]) =>
          <button key={label} onClick={open}><Icon size={19}/>{label}<ChevronRight size={16}/></button>)}
      </nav>
    </Modal>}
    {modal && modal.type === 'categories' && <Modal title="Manage categories" onClose={close}>
      <CategoryManager categories={data.categories} expenses={data.expenses} busy={busy} onChange={(method,values,id) => mutate('categories',method,values,id)}/></Modal>}
    {modal && tableFor[modal.type] && <Modal title={modal.item?'Edit ' + modal.type:modal.type==='settings'?'Financial settings':'Add ' + modal.type} onClose={close}>
      {modal.confirm ? <ConfirmAction message={'Delete this ' + modal.type + '?'} busy={busy}
        onConfirm={remove} onCancel={() => setModal({...modal,confirm:false})}/> : <>
      {modal.type === 'expense' && !data.categories.some(c => !c.archived) ?
        <div className="empty"><strong>Add a category first</strong><p>Expenses are organized by category.</p><button className="primary" onClick={() => action('categories')}><Plus size={16}/> Manage categories</button></div> :
        <EntryForm type={modal.type} item={modal.item} preset={modal.preset} categories={data.categories} settings={data.settings} date={modal.date} preferences={preferences} expenses={data.expenses} data={data} onSave={save} onCancel={close} onDelete={modal.item ? () => setModal({...modal,confirm:true}) : undefined} busy={busy}/>}
      </>}
    </Modal>}
    {modal?.type === 'income' && <IncomeCheckIn data={data} onClose={close} busy={busy} onSave={async (salary,worksShifts) => {
      const month = localDate().slice(0,7);
      const {shiftRates, ...savedPreferences} = preferences;
      await mutate('settings','update',{...(worksShifts ? {} : {salary}),preferences:{...savedPreferences,worksShifts,
        monthlyIncome:{...(preferences.monthlyIncome || {}),[month]:{base:salary,allowance:0,confirmed:true}}}});
    }}/>}
    {modal?.type === 'mfa' && <MfaSettings onClose={close}/>}
    <StatusPopup notice={notice} onClose={() => setNotice(null)}/>
  </div>;
}
function AccountMenu({demo,action,signOut,navigate}) {
  return <div className="account-menu">
    <button onClick={() => navigate('Profile')}><UserRound size={17}/> Profile & preferences</button>
    {!demo && <button onClick={() => action('mfa')}><ShieldCheck size={17}/> Two-factor security</button>}
    <button onClick={signOut}><LogOut size={17}/>{demo?'Go to sign in':'Sign out'}</button>
  </div>;
}
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const registerWorker = () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {
      // Installation may be unavailable in private browsing or restricted environments.
    });
  };
  if (document.readyState === 'complete') registerWorker();
  else window.addEventListener('load', registerWorker, { once: true });
}
createRoot(document.getElementById('root')).render(<App/>);
