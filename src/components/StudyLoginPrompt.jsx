import React,{useCallback,useEffect,useRef,useState} from 'react';
import {BookOpen,ShieldCheck,X} from 'lucide-react';
import AccountPanel from './AccountPanel.jsx';
import {useAccount} from './AccountProvider.jsx';
import ReaderGuide,{hasSeenReaderGuide,rememberReaderGuide} from './ReaderGuide.jsx';

const visitKey='nahjul-reading-invitation-seen';
export default function StudyLoginPrompt({reading,readerType}){
 const account=useAccount(),[reason,setReason]=useState(null),[mode,setMode]=useState('signin'),[closing,setClosing]=useState(false);
 const dialog=useRef(null),returnFocus=useRef(null),timer=useRef(null),invited=useRef(false),tourInvited=useRef(false);
 const open=useCallback(next=>{
  try{sessionStorage.setItem(visitKey,'yes')}catch{}
  returnFocus.current=document.activeElement;setReason(next);setMode('signin');setClosing(false);
 },[]);
 const close=useCallback(()=>{
  if(timer.current)return;
  if(reason==='tour'&&!hasSeenReaderGuide())rememberReaderGuide('skipped');
  account.cancelStudyImport();setClosing(true);
  const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:160;
  timer.current=setTimeout(()=>{
   dialog.current?.close();setReason(null);setClosing(false);timer.current=null;
   const target=returnFocus.current;
   if(target?.isConnected&&target!==document.body)target.focus({preventScroll:true});
   else document.querySelector('.reader-toolbar button, .source-controls button:not(:disabled), .recitation-hero button')?.focus({preventScroll:true});
  },delay);
 },[account.cancelStudyImport,reason]);
 useEffect(()=>{
  const request=event=>{const next=event.detail?.reason||'account';if(!account.user||next==='tour')open(next)};
  window.addEventListener('study:sign-in',request);return()=>window.removeEventListener('study:sign-in',request);
 },[account.user,open]);
 useEffect(()=>{
  if(!reading||!account.ready||account.user||reason)return;
  if(readerType==='Letters'&&!hasSeenReaderGuide()&&!tourInvited.current){
   if(document.activeElement?.closest('input,textarea,select,[contenteditable="true"]')||document.querySelector('dialog[open],[role="dialog"]'))return;
   tourInvited.current=true;open('tour');return;
  }
  if(invited.current)return;
  let seen=false;try{seen=sessionStorage.getItem(visitKey)==='yes'}catch{}
  invited.current=true;if(seen)return;
  try{sessionStorage.setItem(visitKey,'yes')}catch{}
  if(document.activeElement?.closest('input,textarea,select,[contenteditable="true"]')||!window.getSelection()?.isCollapsed||document.querySelector('dialog[open],[role="dialog"]'))return;
  open('reading');
 },[reading,readerType,account.ready,account.user,reason,open]);
 useEffect(()=>{
  if(!reason||(account.user&&reason!=='tour')||!dialog.current)return;
  if(!dialog.current.open)dialog.current.showModal();
  // Keep the phone keyboard closed until the reader chooses an input.
  dialog.current.querySelector('h2')?.focus({preventScroll:true});
 },[reason,account.user]);
 useEffect(()=>()=>{clearTimeout(timer.current);dialog.current?.close()},[]);
 if(!reason||(account.user&&reason!=='tour'))return null;
 const touring=reason==='tour';
 const finishTour=(status='complete')=>{rememberReaderGuide(status);if(account.user)close();else{setMode('signin');setReason('account')}};
 const highlight=reason==='highlight',reset=mode==='reset',signup=mode==='signup';
 const title=reset?'Reset your password':signup?'Create your account':highlight?'Keep your highlights':reason==='reading'?'Save your reading progress':'Sign in to your library';
 const description=reset?'Enter your email and we’ll send you a password reset link.':signup?'A place for your saved passages, highlights and reading progress.':highlight?'Your highlight is saved on this device. Sign in to find it on your other devices, too.':'Keep your place in the book, your highlights and your dua listening progress together.';
 const keepFocus=event=>{
  if(event.key!=='Tab')return;
  const controls=[...dialog.current.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')].filter(el=>el.offsetParent!==null);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialog.current.querySelector('h2'))){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
 };
 return <dialog ref={dialog} role="dialog" aria-modal="true" className={`study-login-dialog${touring?' reader-tour-dialog':''}${closing?' is-closing':''}`} aria-labelledby="study-login-title" aria-describedby="study-login-description" onKeyDown={keepFocus} onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}}>
  <div className="study-login-content">
   <header className="study-login-top"><div className="study-login-brand"><span aria-hidden="true"><BookOpen size={22} strokeWidth={1.5}/></span><div><strong>Nahjul Balagha</strong><small>{touring?'YOUR READER, EXPLAINED':'YOUR PERSONAL LIBRARY'}</small></div></div><button aria-label={touring?'Close reader guide':'Close login prompt'} onClick={close}><X size={20}/></button></header>
   {touring?<ReaderGuide signedIn={Boolean(account.user)} onFinish={()=>finishTour()} onSkip={()=>account.user?close():finishTour('skipped')}/>:<><div className="study-login-body">
    <div className="study-login-heading"><h2 id="study-login-title" tabIndex={-1}>{title}</h2><p id="study-login-description">{description}</p></div>
    <AccountPanel embedded onModeChange={setMode} onBeforeSignIn={account.prepareStudyImport} onSignInError={account.cancelStudyImport}/>
    {!reset&&<p className="study-login-import"><ShieldCheck size={15}/><span>Signing in adds this device’s saved study to your account.</span></p>}
   </div>
   <footer className="study-login-footer"><button className="study-login-skip" onClick={close}>Continue reading<span aria-hidden="true">→</span></button><p>Signing in is optional. Your guest study stays on this device.</p></footer></>}
  </div>
 </dialog>;
}
