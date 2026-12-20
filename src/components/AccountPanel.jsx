import React,{useState} from 'react';
import {Cloud,CloudOff,Check,LogOut,LogIn,Mail,LockKeyhole,ArrowRight,RefreshCw,UserRound,X} from 'lucide-react';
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
export default function AccountPanel({embedded=false,onBeforeSignIn,onSignInError}){
 const account=useAccount(),{user,sync}=account;
 const [expanded,setExpanded]=useState(embedded),[mode,setMode]=useState('signin'),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[name,setName]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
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
   {mode!=='reset'?<div className="account-tabs" role="group" aria-label="Account access"><button aria-pressed={mode==='signin'} onClick={()=>{setMode('signin');setError('');setNotice('')}}>Sign in</button><button aria-pressed={mode==='signup'} onClick={()=>{setMode('signup');setError('');setNotice('')}}>Create account</button></div>:<h3>Reset your password</h3>}
   <form className="account-form" onSubmit={submit}>
    {mode==='signup'&&<label>Your name<span><UserRound size={17}/><input name="name" autoComplete="name" maxLength={50} required value={name} onChange={e=>setName(e.target.value)}/></span></label>}
    <label>Email address<span><Mail size={17}/><input name="email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></span></label>
    {mode!=='reset'&&<label>Password<span><LockKeyhole size={17}/><input name="password" type="password" autoComplete={mode==='signup'?'new-password':'current-password'} minLength={mode==='signup'?8:undefined} maxLength={128} required value={password} onChange={e=>setPassword(e.target.value)}/></span></label>}
    {mode==='signin'&&<button type="button" className="account-forgot" onClick={()=>{setMode('reset');setError('');setNotice('')}}>Forgot password?</button>}
    <button className="primary" disabled={busy||!account.ready}>{busy?'Please wait…':mode==='signup'?'Create my account':mode==='reset'?'Send reset link':embedded?'Sign in & save my study':'Sign in'}<LogIn size={16}/></button>
   </form>
   {mode!=='reset'?<><div className="account-divider"><span>or</span></div><button className="account-google secondary" disabled={busy||!account.ready} onClick={()=>action(async()=>{const sdk=await accountSdk();onBeforeSignIn?.();await sdk.googleSignIn()})}><span aria-hidden="true">G</span>Continue with Google</button></>:<button className="account-forgot" onClick={()=>{setMode('signin');setNotice('');setError('')}}>Back to sign in</button>}
   {(error||account.authError)&&<p className="account-feedback" role="alert">{error||account.authError}</p>}{notice&&<p className="account-feedback success" role="status">{notice}</p>}
   {!account.ready&&<p className="account-feedback" role="status">Preparing secure sign-in…</p>}
  </div>
 </section>;
}
