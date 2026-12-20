import React,{useEffect,useState} from 'react';
import {Cloud,CloudOff,Check,LogOut,LogIn,Mail,LockKeyhole,ArrowRight,RefreshCw,UserRound,X,Eye,EyeOff,LoaderCircle} from 'lucide-react';
import {accountSdk,useAccount} from './AccountProvider.jsx';
import {notifyStudyRestored,saveStored} from '../study.js';
const messages={
 'auth/invalid-credential':'The email or password is incorrect.', 'auth/wrong-password':'The email or password is incorrect.', 'auth/user-not-found':'The email or password is incorrect.',
 'auth/email-already-in-use':'An account already uses this email. Sign in instead.', 'auth/invalid-email':'Enter a valid email address.', 'auth/weak-password':'Choose a stronger password with at least 8 characters.',
 'auth/too-many-requests':'Too many attempts. Please wait a little before trying again.', 'auth/network-request-failed':'Check your connection and try again.',
 'auth/popup-closed-by-user':'The sign-in window was closed. You can try again.', 'auth/popup-blocked':'Allow the sign-in popup, or use email and password.',
 'auth/operation-not-allowed':'This sign-in method is still being configured. Please try again later.', 'auth/unauthorized-domain':'Sign-in on this website is still being configured. Please try again later.',
};
export const syncLabel=sync=>({loading:'Opening your cloud library…',syncing:'Syncing your changes…',pending:'Saved here · sync queued',synced:'Your library is up to date',offline:'Offline · changes saved here',error:'Saved here · sync needs attention',guest:'Saved on this device'}[sync.status]||'Saved on this device');
function GoogleIcon(){return <svg className="google-signin-icon" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.97-3.38.97-2.6 0-4.81-1.76-5.6-4.12H3.06v2.59A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.93a6 6 0 0 1 0-3.86V7.48H3.06a10 10 0 0 0 0 9.04l3.34-2.59Z"/><path fill="#EA4335" d="M12 5.95c1.47 0 2.79.5 3.82 1.5l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.94 5.48l3.34 2.59C7.19 7.71 9.4 5.95 12 5.95Z"/></svg>}
export default function AccountPanel({embedded=false,onModeChange,onBeforeSignIn,onSignInError}){
 const account=useAccount(),{user,sync}=account;
 const [expanded,setExpanded]=useState(embedded),[mode,setMode]=useState('signin'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [showPassword,setShowPassword]=useState(false);
 useEffect(()=>{onModeChange?.(mode)},[mode,onModeChange]);
 const changeMode=next=>{if(busy)return;setMode(next);setShowPassword(false);setError('');setNotice('')};
 const action=async callback=>{setBusy(true);setError('');setNotice('');try{await callback()}catch(error){onSignInError?.();setError(messages[error.code]||'We could not complete that request. Please try again.')}finally{setBusy(false)}};
 const submit=e=>{e.preventDefault();action(async()=>{
  const sdk=await accountSdk();
  if(mode==='reset'){await sdk.resetPassword(email.trim());setNotice('If an account uses this email, a password reset link is on its way.');return}
  onBeforeSignIn?.();
  if(mode==='signup'){
   await sdk.signUp(name,email.trim(),password);
   saveStored('nahjul-profile-name',name.trim().slice(0,50)||'Reader');notifyStudyRestored(['nahjul-profile-name']);
  }else await sdk.signIn(email.trim(),password);
  setPassword('');
 })};
 const googleButton=<button className="account-google secondary" disabled={busy||!account.ready} onClick={()=>action(async()=>{const sdk=await accountSdk();onBeforeSignIn?.();await sdk.googleSignIn()})}><GoogleIcon/>Continue with Google</button>;
 if(user)return <section className="account-panel account-connected" aria-label="Your account">
  <div className="account-identity"><span className="account-icon"><UserRound size={23}/></span><div><span className="eyebrow">YOUR ACCOUNT</span><strong>{user.email||user.displayName||'Signed in'}</strong><p>Your highlights, saved reading and listening progress, together.</p></div></div>
  <div className={`account-sync-status sync-${sync.status}`} role="status">{sync.status==='synced'?<Check size={17}/>:['offline','error'].includes(sync.status)?<CloudOff size={17}/>:<Cloud size={17}/>}<span>{syncLabel(sync)}</span></div>
  {sync.message&&<p className="account-feedback" role="alert">{sync.message}</p>}
  <div className="account-connected-actions"><button className="secondary" disabled={busy||['syncing','loading'].includes(sync.status)} onClick={()=>action(account.retry)}><RefreshCw size={15}/>Sync now</button><button className="account-signout" disabled={busy} onClick={()=>action(account.signOut)}><LogOut size={15}/>Sign out</button></div>
  {account.guestAvailable&&<div className="account-import"><div><strong>Bring your saved study with you</strong><p>This browser has guest highlights or reading history. Add them to your account without replacing your cloud library.</p></div><button className="primary" disabled={busy} onClick={()=>action(account.importGuest)}>Import this device’s study<ArrowRight size={15}/></button></div>}
  {error&&<p className="account-feedback" role="alert">{error}</p>}
 </section>;
 if(!expanded)return <section className="account-panel account-invite" aria-label="Sign in to your library"><span className="account-icon"><Cloud size={25}/></span><div><h2>Your library, on every device.</h2><p>Keep your highlights, saved passages and dua progress together.</p></div><button className="primary" onClick={()=>setExpanded(true)}>Sign in / create account<ArrowRight size={16}/></button></section>;
 return <section className="account-panel account-signin" aria-label="Sign in to your library">
  {!embedded&&<button className="account-close" aria-label="Close sign-in" onClick={()=>setExpanded(false)}><X size={18}/></button>}
  <div className="account-intro"><span className="account-icon"><Cloud size={24}/></span><span className="eyebrow">A LIBRARY THAT TRAVELS WITH YOU</span><h2>Pick up where you left off.</h2><p>Sign in to keep your exact highlights, saved passages and dua progress across your devices.</p><ul><li><Check size={15}/>Your words, kept together</li><li><Check size={15}/>Resume reading and listening</li><li><Check size={15}/>Keep saving while offline</li></ul><span className="account-guest-note">You can continue reading without an account.</span></div>
  <div className="account-form-wrap">
   {mode!=='reset'?<div className="account-tabs" role="group" aria-label="Account access"><button disabled={busy} aria-pressed={mode==='signin'} onClick={()=>changeMode('signin')}>Sign in</button><button disabled={busy} aria-pressed={mode==='signup'} onClick={()=>changeMode('signup')}>Create account</button></div>:!embedded&&<h3>Reset your password</h3>}
   {embedded&&mode!=='reset'&&<>{googleButton}<div className="account-divider"><span>or continue with email</span></div></>}
   <form className="account-form" aria-busy={busy} onSubmit={submit}>
    {mode==='signup'&&<label>Your name<span><UserRound size={17}/><input disabled={busy} name="name" autoComplete="name" placeholder="Your full name" maxLength={50} required value={name} onChange={e=>setName(e.target.value)}/></span></label>}
    <label>Email address<span><Mail size={17}/><input disabled={busy} name="email" type="email" autoComplete="username" placeholder="you@example.com" required value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
    {mode!=='reset'&&<label>Password<span><LockKeyhole size={17}/><input disabled={busy} name="password" type={showPassword?'text':'password'} autoComplete={mode==='signup'?'new-password':'current-password'} placeholder={mode==='signup'?'At least 8 characters':'Enter your password'} minLength={mode==='signup'?8:undefined} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/><button className="account-password-toggle" type="button" aria-label={showPassword?'Hide password':'Show password'} aria-pressed={showPassword} disabled={busy} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>}
    {mode==='signin'&&<button type="button" className="account-forgot" disabled={busy} onClick={()=>changeMode('reset')}>Forgot password?</button>}
    {(error||account.authError)&&<p className="account-feedback account-error" role="alert">{error||account.authError}</p>}{notice&&<p className="account-feedback success" role="status">{notice}</p>}
    <button className="primary" disabled={busy||!account.ready}>{busy?<><LoaderCircle className="account-loading" size={16}/>Please wait…</>:<>{mode==='signup'?'Create my account':mode==='reset'?'Send reset link':embedded?'Sign in & save my study':'Sign in'}<LogIn size={16}/></>}</button>
   </form>
   {mode==='reset'?<button className="account-back-signin" disabled={busy} onClick={()=>changeMode('signin')}>Back to sign in</button>:!embedded&&<><div className="account-divider"><span>or</span></div>{googleButton}</>}
   {!account.ready&&<p className="account-feedback" role="status">Preparing secure sign-in…</p>}
  </div>
 </section>;
}
