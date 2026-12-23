import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { Brand, Modal } from './components';
import { supabase } from './data';

export function AuthScreen({ recovery = false, onRecovered, onDemo }) {
  const [mode,setMode] = useState('signin'), [email,setEmail] = useState(''), [password,setPassword] = useState('');
  const [name,setName] = useState(''), [visible,setVisible] = useState(false), [busy,setBusy] = useState(false);
  const [error,setError] = useState(''), [notice,setNotice] = useState('');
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
  function switchMode(next) { setMode(next); setError(''); setNotice(''); setPassword(''); }
  return <main className="auth-page">
    <section className="auth-story"><Brand/><div className="auth-story-content">
      <div className="eyebrow"><span/> PERSONAL FINANCE</div>
      <h1>Clarity for every expense.</h1><p>Track expenses, plan your budget and understand where your money goes.</p>
      <div className="auth-preview"><div className="auth-preview-header"><strong>FinTrack workspace</strong><ShieldCheck size={19}/></div>
        {['Track daily expenses','Review spending reports','Plan bills and savings'].map(t => <div className="auth-preview-row" key={t}><span><Check size={15}/></span>{t}</div>)}
      </div>
    </div><small>Personal finance workspace</small></section>
    <section className="auth-form-area"><div className="auth-form">
      <div className="auth-lock"><LockKeyhole size={22}/></div>
      <h2>{recovery ? 'Set a new password' : mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset password' : 'Welcome back'}</h2>
      <p>{recovery ? 'Choose a password to finish recovery.' : mode === 'signup' ? 'Create an account to sync your finances across devices.' : mode === 'reset' ? 'Enter your email to receive a reset link.' : 'Sign in to your FinTrack workspace.'}</p>
      <form className="entry-form" onSubmit={submit}>
        {!recovery && mode === 'signup' && <label>Display name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} autoComplete="name"/></label>}
        {!recovery && <label>Email address<input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label>}
        {(recovery || mode !== 'reset') && <label>Password<span className="password-field"><input type={visible?'text':'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete={recovery || mode==='signup'?'new-password':'current-password'}/>
          <button type="button" aria-label={visible?'Hide password':'Show password'} onClick={() => setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></span></label>}
        {!recovery && mode === 'signin' && <button type="button" className="text-button forgot" onClick={() => switchMode('reset')}>Forgot password?</button>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="form-notice" role="status">{notice}</p>}
        <button className="primary auth-submit" disabled={busy}>{busy?'Please wait…':recovery?'Update password':mode==='signup'?'Create account':mode==='reset'?'Send reset link':'Sign in'} <ArrowRight size={17}/></button>
      </form>
      {!recovery && mode !== 'reset' && (import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true' || import.meta.env.VITE_GITHUB_AUTH_ENABLED === 'true') &&
        <div className="provider-buttons">
          {import.meta.env.VITE_GOOGLE_AUTH_ENABLED === 'true' && <button className="secondary" disabled={busy} onClick={() => providerSignIn('google')}>Continue with Google</button>}
          {import.meta.env.VITE_GITHUB_AUTH_ENABLED === 'true' && <button className="secondary" disabled={busy} onClick={() => providerSignIn('github')}>Continue with GitHub</button>}
        </div>}
      {!recovery && <div className="auth-switch">{mode==='signin'?'New to FinTrack? ': 'Already have an account? '}<button className="text-button" onClick={() => switchMode(mode==='signin'?'signup':'signin')}>{mode==='signin'?'Create account':'Sign in'}</button></div>}
      {!recovery && onDemo && <button className="demo-link" onClick={onDemo}>Explore the demo workspace</button>}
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
  return <main className="center-page"><section className="panel auth-form"><ShieldCheck/><h2>Verify your sign-in</h2><p>Enter the code from your authenticator app.</p>
    <form className="entry-form" onSubmit={verify}><label>Authentication code<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value.replace(/\D/g,''))}/></label>
      {error && <p className="form-error">{error}</p>}<button className="primary" disabled={!factor || busy}>Verify</button></form>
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
    const {data,error} = await supabase.auth.mfa.enroll({factorType:'totp',issuer:'FinTrack'});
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
    {error && <p className="form-error" role="alert">{error}</p>}
  </Modal>;
}
