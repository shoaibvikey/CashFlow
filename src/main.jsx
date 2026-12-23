import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart3, CalendarDays, ChevronDown, LayoutDashboard, List, LogOut, Menu, Plus, Repeat2, Settings2, ShieldCheck, UserRound, Wallet, X } from 'lucide-react';
import { changeData, emptyData, loadData, localDate, supabase } from './data';
import { Brand, CategoryManager, EntryForm, Modal } from './components';
import { AuthScreen, MfaChallenge, MfaSettings } from './auth';
import { Budget, Expenses, FixedBills, Overview, Reports } from './views';
import { Profile } from './personal';
import './style.css';

const pages = [
  ['Overview',LayoutDashboard], ['Expenses',List], ['Reports',BarChart3],
  ['Fixed bills',Repeat2], ['Budget',Wallet],
];
const tableFor = { expense:'expenses', bill:'bills', loan:'loans', settings:'settings' };

function App() {
  const [session,setSession] = useState(null), [authReady,setAuthReady] = useState(!supabase);
  const [demo,setDemo] = useState(!supabase), [recovery,setRecovery] = useState(false), [gate,setGate] = useState('loading');
  const [page,setPage] = useState('Overview'), [data,setData] = useState(emptyData);
  const [loaded,setLoaded] = useState(false), [loadError,setLoadError] = useState(''), [reload,setReload] = useState(0);
  const [modal,setModal] = useState(null), [busy,setBusy] = useState(false), [menu,setMenu] = useState(false);
  const [account,setAccount] = useState(false), [toast,setToast] = useState('');
  const user = session?.user;
  const userId = demo ? null : user?.id;
  const preferences = data.settings?.preferences || {};
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = preferences.theme || 'light';
    root.style.setProperty('--accent', preferences.accent || '#6554d9');
    root.style.setProperty('--purple', preferences.accent || '#6554d9');
    root.style.setProperty('--purple-dark', 'color-mix(in srgb, ' + (preferences.accent || '#6554d9') + ', #21164f 25%)');
    root.style.setProperty('--soft', 'color-mix(in srgb, ' + (preferences.accent || '#6554d9') + ' 12%, white)');
  }, [preferences.theme, preferences.accent]);
  useEffect(() => {
    if (!supabase) return;
    const {data: listener} = supabase.auth.onAuthStateChange((event,next) => {
      setSession(next); setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') { setRecovery(true); setDemo(false); }
      if (event === 'SIGNED_IN') setDemo(false);
      if (event === 'SIGNED_OUT') { setRecovery(false); setDemo(false); setModal(null); setAccount(false); }
    });
    return () => listener.subscription.unsubscribe();
  },[]);
  useEffect(() => {
    let active = true;
    if (!supabase || demo || !session) { setGate('ready'); return; }
    setGate('loading');
    supabase.auth.mfa.getAuthenticatorAssuranceLevel().then(({data,error}) => {
      if (active) setGate(error || !data ? 'error' : data.nextLevel === 'aal2' && data.currentLevel !== 'aal2' ? 'challenge' : 'ready');
    }).catch(() => { if (active) setGate('error'); });
    return () => { active = false; };
  },[session?.access_token,demo,reload]);
  useEffect(() => {
    let active = true;
    if ((!demo && !userId) || (!demo && gate !== 'ready') || recovery) { setLoaded(false); return; }
    setLoaded(false); setLoadError('');
    loadData(userId).then(d => { if (active) { setData(d); setLoaded(true); } })
      .catch(e => { if (active) { setLoadError(e.message || 'Could not load your workspace.'); setLoaded(true); } });
    return () => { active = false; };
  },[userId,demo,gate,recovery,reload]);
  useEffect(() => {
    if (!userId || gate !== 'ready') return;
    function refresh() { if (document.visibilityState === 'visible') setReload(n => n+1); }
    document.addEventListener('visibilitychange',refresh);
    return () => document.removeEventListener('visibilitychange',refresh);
  },[userId,gate]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''),3500);
    return () => clearTimeout(t);
  },[toast]);
  const close = useCallback(() => { if (!busy) setModal(null); },[busy]);
  function navigate(next) { setPage(next); setMenu(false); setAccount(false); window.scrollTo(0,0); }
  function action(type,item = null,date = null) { setModal({type,item,date}); setAccount(false); }
  async function mutate(table,method,values,id) {
    setBusy(true);
    try { const next = await changeData(userId,table,method,values,id); setData(next); setToast('Changes saved'); }
    finally { setBusy(false); }
  }
  async function save(values) {
    const {type,item} = modal;
    await mutate(tableFor[type],item?'update':'insert',values,item?.id);
    setModal(null);
  }
  async function remove() {
    const {type,item} = modal;
    try { await mutate(tableFor[type],'delete',{},item.id); setModal(null); }
    catch (e) { setToast(e.message || 'Could not delete.'); }
  }
  async function signOut() {
    if (demo) { setDemo(false); setModal(null); setAccount(false); navigate('Overview'); return; }
    const {error} = await supabase.auth.signOut();
    if (error) setToast(error.message);
    else { setPage('Overview'); setData(emptyData()); }
  }
  if (!authReady) return <main className="center-page">Loading CashFlow…</main>;
  if (recovery) return <AuthScreen recovery onRecovered={() => { setRecovery(false); setToast('Password updated'); }}/>;
  if (!demo && !user) return <AuthScreen onDemo={() => { setDemo(true); setPage('Overview'); }}/>;
  if (!demo && gate === 'challenge') return <MfaChallenge onVerified={() => setReload(n => n+1)} onSignOut={signOut}/>;
  if (!demo && gate === 'error') return <main className="center-page"><section className="panel"><h2>Could not verify your session</h2><button className="primary" onClick={() => setReload(n => n+1)}>Retry</button> <button className="secondary" onClick={signOut}>Sign out</button></section></main>;
  if (!demo && gate === 'loading') return <main className="center-page">Verifying session…</main>;
  const name = preferences.displayName || (demo ? 'Demo workspace' : user?.user_metadata?.display_name || user?.email?.split('@')[0] || 'Account');
  const initials = name.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();
  const props = {data,onAction:action,navigate,name,preferences,busy,demo,signOut,saveSettings: values => mutate('settings','update',values),onQuickAdd: values => mutate('expenses','insert',values)};
  const views = {Overview:Overview, Expenses:Expenses, Reports:Reports, 'Fixed bills':FixedBills, Budget:Budget, Profile:Profile};
  const View = views[page];
  return <div className="app-shell">
    {menu && <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setMenu(false)}/>}
    <aside className={'sidebar' + (menu?' sidebar-open':'')}>
      <div className="sidebar-brand"><Brand/><button className="icon-button drawer-close" aria-label="Close navigation" onClick={() => setMenu(false)}><X size={20}/></button></div>
      <div className="sidebar-scroll">
        <div className="side-label">Workspace</div>
        <nav className="nav-list" aria-label="Workspace">{pages.slice(0,3).map(([label,Icon]) =>
          <button className={'nav-item' + (page===label?' active':'')} key={label} onClick={() => navigate(label)} aria-current={page===label?'page':undefined}><Icon size={19}/>{label}</button>)}</nav>
        <div className="side-label second-label">Manage</div>
        <nav className="nav-list" aria-label="Manage">{pages.slice(3).map(([label,Icon]) =>
          <button className={'nav-item' + (page===label?' active':'')} key={label} onClick={() => navigate(label)} aria-current={page===label?'page':undefined}><Icon size={19}/>{label}</button>)}</nav>
      </div>
      <div className="sidebar-footer"><button className="account-button" onClick={() => setAccount(account==='side'?false:'side')} aria-expanded={account==='side'}>
        <span className="avatar">{initials}</span><span className="account-info"><strong>{name}</strong><small>{demo?'Local preview':'Personal account'}</small></span><ChevronDown size={16}/></button>
        {account==='side' && <AccountMenu demo={demo} action={action} signOut={signOut} navigate={navigate}/>}
      </div>
    </aside>
    <div className="main-area">
      <header className="topbar">

        <div className="breadcrumbs"><span>Workspace</span><span className="crumb-sep">/</span><strong>{page}</strong></div>
        <div className="mobile-brand"><Brand/></div>
        <div className="topbar-right"><span className="top-date"><CalendarDays size={16}/>{new Date().toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span>
          {demo && <span className="demo-badge">Demo</span>}
          <div className="top-account"><button className="avatar" aria-label="Account menu" aria-expanded={account==='top'} onClick={() => setAccount(account==='top'?false:'top')}>{initials}</button>
            {account==='top' && <AccountMenu demo={demo} action={action} signOut={signOut} navigate={navigate}/>}</div>
        </div>
      </header>
      <main className="content">
        {loadError ? <section className="panel"><h2>Could not load your workspace</h2><p className="form-error">{loadError}</p><button className="secondary" onClick={() => {setLoadError('');setReload(n => n+1);}}>Retry</button></section> :
          !loaded ? <div className="loading">Loading your workspace…</div> : <View key={page} {...props}/>}
      </main>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{[
      ['Overview','Home',LayoutDashboard],['Expenses','Expenses',List],['Reports','Reports',BarChart3],
      ['Budget','Budget',Wallet],['Profile','Profile',UserRound]
    ].map(([target,label,Icon]) => <button key={target} className={page===target?'active':''}
      aria-current={page===target?'page':undefined} onClick={() => navigate(target)}><Icon size={21}/><span>{label}</span></button>)}</nav>
    <button className="mobile-add" aria-label="Add expense" onClick={() => action('expense')}><Plus size={25}/></button>
    {modal && modal.type === 'categories' && <Modal title="Manage categories" subtitle="Organize your expense categories." onClose={close}>
      <CategoryManager categories={data.categories} busy={busy} onChange={(method,values,id) => mutate('categories',method,values,id)}/></Modal>}
    {modal && tableFor[modal.type] && <Modal title={modal.item?'Edit ' + modal.type:modal.type==='settings'?'Financial settings':'Add ' + modal.type} onClose={close}>
      {modal.type === 'expense' && !data.categories.some(c => !c.archived) ?
        <div className="empty"><strong>Add a category first</strong><p>Expenses are organized by category.</p><button className="primary" onClick={() => action('categories')}><Plus size={16}/> Manage categories</button></div> :
        <EntryForm type={modal.type} item={modal.item} categories={data.categories} settings={data.settings} date={modal.date} preferences={preferences} expenses={data.expenses} onSave={save} onCancel={close} busy={busy}/>}
      {modal.item && <button className="delete-link" disabled={busy} onClick={() => setModal({...modal,confirm:true})}>Delete {modal.type}</button>}
      {modal.confirm && <div className="confirm-box"><p>Delete this {modal.type}? This cannot be undone.</p><div className="inline-actions">
        <button className="secondary" onClick={() => setModal({...modal,confirm:false})}>Cancel</button><button className="danger" disabled={busy} onClick={remove}>Confirm delete</button></div></div>}
    </Modal>}
    {modal?.type === 'mfa' && <MfaSettings onClose={close}/>}
    {toast && <div className="toast" role="status">{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}><X size={16}/></button></div>}
  </div>;
}
function AccountMenu({demo,action,signOut,navigate}) {
  return <div className="account-menu">
    <button onClick={() => navigate('Profile')}><UserRound size={17}/> Profile & preferences</button>
    <button onClick={() => action('settings')}><Settings2 size={17}/> Financial settings</button>
    {!demo && <button onClick={() => action('mfa')}><ShieldCheck size={17}/> Two-factor security</button>}
    <button onClick={signOut}><LogOut size={17}/>{demo?'Go to sign in':'Sign out'}</button>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
