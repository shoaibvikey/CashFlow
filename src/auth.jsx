import { useSection } from './navigation';
import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, LayoutDashboard, ShieldCheck, TrendingUp } from 'lucide-react';
import { Brand, Modal, StatusPopup } from './components';
import { supabase } from './data';
import { InstallButton } from './install';

function SavingsIllustration() {
  const trend = 'M4 99 C41 98 55 74 81 78 S135 98 161 70 S208 38 236 49 S285 80 314 49 S363 31 396 9';
  return <div className="savings-art" aria-hidden="true">
    <div className="savings-chart">
      <div className="savings-label"><TrendingUp size={17}/> Savings</div>
      <strong>₹24,800</strong>
      <svg viewBox="0 0 400 120" fill="none">
        <defs><linearGradient id="savings-fill" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#71f1cf" stopOpacity=".36"/><stop offset="1" stopColor="#71f1cf" stopOpacity="0"/>
        </linearGradient></defs>
        <path d="M4 15H396 M4 47H396 M4 79H396 M4 111H396" stroke="#fff" opacity=".17" strokeDasharray="3 5"/>
        <path d={trend + ' V120 H4Z'} fill="url(#savings-fill)"/>
        <path d={trend} stroke="#88f4d5" strokeWidth="3.5" strokeLinecap="round"/>
        <circle cx="396" cy="9" r="12" fill="#88f4d5" opacity=".18"/>
        <circle cx="396" cy="9" r="5" fill="#8af6d6" stroke="white" strokeWidth="2"/>
      </svg>
      <div className="savings-months">{['Jan','Feb','Mar','Apr','May','Jun'].map(m => <span key={m}>{m}</span>)}</div>
    </div>
    <div className="savings-goal">
      <svg viewBox="0 0 44 44" fill="none" strokeWidth="5">
        <circle cx="22" cy="22" r="18" stroke="#eae7fd"/>
        <circle cx="22" cy="22" r="18" pathLength="100" strokeDasharray="62 100" transform="rotate(-90 22 22)" stroke="#6252d5" strokeLinecap="round"/>
      </svg>
      <div><strong>Emergency fund</strong><span>62% saved</span></div>
    </div>
  </div>;
}

export function AuthScreen({ recovery = false, onRecovered, onDemo }) {
  const [mode,setMode] = useSection('authMode','signin'), [email,setEmail] = useState(''), [password,setPassword] = useState('');
  const [name,setName] = useState(''), [visible,setVisible] = useState(false), [busy,setBusy] = useState(false);
  const [error,setError] = useState(''), [notice,setNotice] = useState('');
  useEffect(() => { setPassword(''); setVisible(false); setNotice(''); setError(''); },[mode]);
  const redirect = window.location.origin + window.location.pathname;
  async function providerSignIn(provider) {
    setBusy(true); setError('');
    try {
      const {error} = await supabase.auth.signInWithOAuth({provider,options:{redirectTo:redirect}});
      if (error) throw error;
    } catch (err) { setError(err.message || 'Could not open provider sign-in.'); setBusy(false); }
  }
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      let result;
      if (recovery) result = await supabase.auth.updateUser({ password });
      else if (mode === 'reset') result = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirect });
      else if (mode === 'signup') result = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirect, data: { display_name: name.trim() } } });
      else result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (recovery) onRecovered();
      else if (mode === 'reset') setNotice('If an account exists, a password reset email has been sent.');
      else if (mode === 'signup' && !result.data.session) setNotice('Check your email to confirm your account.');
      setPassword('');
    } catch (err) { setError(err.message || 'Something went wrong. Please try again.'); }
    finally { setBusy(false); }
  }
  function switchMode(next) { setMode(next); setError(''); setNotice(''); setPassword(''); setVisible(false); }
  const creatingPassword = recovery || mode === 'signup';
  return <main className="auth-page">
    <div className="auth-story">
      <Brand/>
      <div className="auth-story-content">
        <p className="auth-headline">Clarity for <span>every expense.</span></p>
        <SavingsIllustration/>
      </div>
    </div>
    <section className="auth-form-area"><div className="auth-form">
      <h1>{recovery ? 'Set a new password' : mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset password' : 'Welcome back'}</h1>
      <form className="entry-form" onSubmit={submit}>
        {!recovery && mode === 'signup' && <label>Display name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name"/></label>}
        {!recovery && <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" autoCapitalize="none" placeholder="you@example.com"/></label>}
        {(recovery || mode !== 'reset') && <div className="auth-password">
          <div className="auth-password-heading">
            <label htmlFor="account-password">Password</label>
            {!recovery && mode === 'signin' && <button type="button" className="text-button" onClick={() => switchMode('reset')}>Forgot password?</button>}
          </div>
          <div className="password-field">
            <input id="account-password" type={visible?'text':'password'} required minLength={creatingPassword ? 12 : undefined}
              value={password} onChange={e => setPassword(e.target.value)} autoComplete={creatingPassword ? 'new-password' : 'current-password'}
              aria-describedby={creatingPassword ? 'account-password-hint' : undefined}/>
            <button type="button" aria-label={visible?'Hide password':'Show password'} onClick={() => setVisible(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
          </div>
          {creatingPassword && <small id="account-password-hint" className="form-hint">Use at least 12 characters.</small>}
        </div>}
        {error && <StatusPopup notice={{message:error,kind:"error"}} onClose={() => setError('')}/>}
        {notice && <StatusPopup notice={{message:notice,kind:"success"}} onClose={() => setNotice('')}/>}
        <button className="primary auth-submit" disabled={busy}>{busy?'Please wait…':recovery?'Update password':mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'} <ArrowRight size={17}/></button>
      </form>
      {!recovery && mode !== 'reset' && (import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true' || import.meta.env.VITE_GITHUB_AUTH_ENABLED === 'true') &&
        <div className="provider-buttons">
          {import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true' && <button className="secondary" disabled={busy} onClick={() => providerSignIn('google')}>Continue with Google</button>}
          {import.meta.env.VITE_GITHUB_AUTH_ENABLED === 'true' && <button className="secondary" disabled={busy} onClick={() => providerSignIn('github')}>Continue with GitHub</button>}
        </div>}
      {!recovery && <div className="auth-switch">{mode==='signin'?'New to CashFlow? ': mode==='signup'?'Already have an account? ':''}
        <button className="text-button" onClick={() => switchMode(mode==='signin'?'signup':'signin')}>{mode==='signin'?'Create account':mode==='reset'?'Back to sign in':'Sign in'}</button></div>}
      {!recovery && <div className="auth-extras">
        {onDemo && <button className="demo-link" onClick={onDemo}><LayoutDashboard size={17}/> Explore demo</button>}
        <InstallButton variant="auth"/>
      </div>}
    </div></section>
  </main>;
}
export function MfaChallenge({ onVerified, onSignOut }) {
  const [factor,setFactor] = useState(''), [code,setCode] = useState(''), [error,setError] = useState(''), [busy,setBusy] = useState(false);
  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({data,error}) => {
      const f = data?.totp?.find(x => x.status === 'verified');
      if (error || !f) setError('Could not load your authenticator.'); else setFactor(f.id);
    });
  },[]);
  async function verify(e) {
    e.preventDefault(); setBusy(true); setError('');
    const {error} = await supabase.auth.mfa.challengeAndVerify({factorId:factor,code});
    if (error) setError(error.message); else onVerified();
    setBusy(false);
  }
  return <main className="center-page"><section className="panel auth-form auth-verify"><ShieldCheck/><h1>Verify your sign-in</h1><p>Enter the code from your authenticator app.</p>
    <form className="entry-form" onSubmit={verify}><label>Authentication code<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g,''))}/></label>
      {error && <StatusPopup notice={{message:error,kind:"error"}} onClose={() => setError('')}/>}<button className="primary" disabled={!factor || busy}>Verify</button></form>
    <button className="text-button" onClick={onSignOut}>Sign out</button></section></main>;
}
export function MfaSettings({ onClose }) {
  const [factors,setFactors] = useState([]), [enroll,setEnroll] = useState(null), [code,setCode] = useState('');
  const [error,setError] = useState(''), [busy,setBusy] = useState(false), [remove,setRemove] = useState('');
  async function load() {
    const {data,error} = await supabase.auth.mfa.listFactors();
    if (error) throw error;
    setFactors(data.totp.filter(f => f.status === 'verified'));
  }
  useEffect(() => { load().catch(e => setError(e.message)); },[]);
  async function start() {
    setBusy(true); setError('');
    const {data,error} = await supabase.auth.mfa.enroll({factorType:'totp',issuer:'CashFlow'});
    if (error) setError(error.message); else setEnroll(data);
    setBusy(false);
  }
  async function verify(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const {error} = await supabase.auth.mfa.challengeAndVerify({factorId:enroll.id,code});
      if (error) throw error;
      setEnroll(null); setCode(''); await load();
    } catch (e) { setError(e.message); }
    setBusy(false);
  }
  async function unenroll(id, cancel = false) {
    setBusy(true); setError('');
    const {error} = await supabase.auth.mfa.unenroll({factorId:id});
    if (error) setError(error.message);
    else { setEnroll(null); setRemove(''); if (cancel) onClose(); else await load().catch(e => setError(e.message)); }
    setBusy(false);
  }
  return <Modal title="Two-factor authentication" onClose={() => { if (!busy) { if (enroll) unenroll(enroll.id,true); else onClose(); } }}>
    {enroll ? <form className="entry-form" onSubmit={verify}><p>Scan this QR code with your authenticator app.</p>
      <img className="qr-code" src={enroll.totp.qr_code} alt="Authenticator setup QR code"/>
      <details><summary>Show setup key</summary><code>{enroll.totp.secret}</code></details>
      <label>Authentication code<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g,''))}/></label>
      <button className="primary" disabled={busy}>Verify and enable</button>
      <button type="button" className="secondary" disabled={busy} onClick={() => unenroll(enroll.id)}>Cancel setup</button>
    </form> : <><p>Add an authenticator app to protect your account.</p>
      {factors.map(f => <div className="managed-row" key={f.id}><span>{f.friendly_name || 'Authenticator'}</span>
        <button className="text-button" onClick={() => setRemove(remove===f.id?'':f.id)}>Remove</button>
        {remove===f.id && <button className="danger" disabled={busy} onClick={() => unenroll(f.id)}>Confirm removal</button>}</div>)}
      <button className="primary spaced" disabled={busy} onClick={start}>Add authenticator</button></>}
    {error && <StatusPopup notice={{message:error,kind:"error"}} onClose={() => setError('')}/>}
  </Modal>;
}
