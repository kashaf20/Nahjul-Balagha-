import React,{useCallback,useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Bookmark,BookOpen,Check,Cloud,Highlighter,ShieldCheck,X} from 'lucide-react';
import AccountPanel from './AccountPanel.jsx';
import {useAccount} from './AccountProvider.jsx';

const visitKey='nahjul-reading-invitation-seen';
export default function StudyLoginPrompt({reading}){
 const account=useAccount(),[reason,setReason]=useState(null),[form,setForm]=useState(false),[closing,setClosing]=useState(false);
 const dialog=useRef(null),returnFocus=useRef(null),timer=useRef(null),invited=useRef(false);
 const open=useCallback(next=>{
  try{sessionStorage.setItem(visitKey,'yes')}catch{}
  returnFocus.current=document.activeElement;setReason(next);setForm(next==='account');setClosing(false);
 },[]);
 const close=useCallback(()=>{
  if(timer.current)return;
  account.cancelStudyImport();setClosing(true);
  const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:160;
  timer.current=setTimeout(()=>{
   dialog.current?.close();setReason(null);setForm(false);setClosing(false);timer.current=null;
   const target=returnFocus.current;
   if(target?.isConnected&&target!==document.body)target.focus({preventScroll:true});
   else document.querySelector('.reader-toolbar button, .source-controls button:not(:disabled), .recitation-hero button')?.focus({preventScroll:true});
  },delay);
 },[account.cancelStudyImport]);
 useEffect(()=>{
  const request=event=>{if(!account.user)open(event.detail?.reason||'account')};
  window.addEventListener('study:sign-in',request);return()=>window.removeEventListener('study:sign-in',request);
 },[account.user,open]);
 useEffect(()=>{
  if(!reading||!account.ready||account.user||invited.current)return;
  let seen=false;try{seen=sessionStorage.getItem(visitKey)==='yes'}catch{}
  invited.current=true;if(seen)return;
  try{sessionStorage.setItem(visitKey,'yes')}catch{}
  // Do not interrupt a search or a text selection begun while auth was loading.
  if(document.activeElement?.closest('input,textarea,select,[contenteditable="true"]')||!window.getSelection()?.isCollapsed||document.querySelector('dialog[open],[role="dialog"]'))return;
  open('reading');
 },[reading,account.ready,account.user,open]);
 useEffect(()=>{
  if(!reason)return;
  if(!dialog.current.open)dialog.current.showModal();
  const frame=requestAnimationFrame(()=>dialog.current?.querySelector(form?'input':'[data-login-primary]')?.focus({preventScroll:true}));
  return()=>cancelAnimationFrame(frame);
 },[reason,form]);
 useEffect(()=>()=>{clearTimeout(timer.current);dialog.current?.close()},[]);
 if(!reason||account.user)return null;
 const highlight=reason==='highlight';
 const keepFocus=event=>{
  if(event.key!=='Tab')return;
  const controls=[...dialog.current.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')].filter(el=>el.offsetParent!==null);
  const first=controls[0],last=controls.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
 };
 return <dialog ref={dialog} className={`study-login-dialog${form?' login-form-open':''}${closing?' is-closing':''}`} aria-labelledby="study-login-title" aria-describedby="study-login-description" onKeyDown={keepFocus} onCancel={event=>{event.preventDefault();close()}} onClick={event=>{if(event.target===event.currentTarget)close()}}>
  <div className="study-login-content">
   <header className="study-login-top"><span><Cloud size={15}/>YOUR PERSONAL LIBRARY</span><button aria-label="Close login prompt" onClick={close}><X size={19}/></button></header>
   {form?<div className="study-login-form-view">
    <button className="study-login-back" onClick={()=>setForm(false)}><ArrowLeft size={15}/>Back</button>
    <h2 id="study-login-title">Your reading, always with you.</h2>
    <p id="study-login-description">Sign in or create an account to save your place, highlights and listening progress across devices.</p>
    <AccountPanel embedded onBeforeSignIn={account.prepareStudyImport} onSignInError={account.cancelStudyImport}/>
    <p className="study-login-import"><Check size={15}/>Signing in here adds this device’s saved study to your account.</p>
    <button className="study-login-skip" onClick={close}>Continue reading without signing in</button>
   </div>:<>
    <div className="study-login-illustration" aria-hidden="true"><div className="login-book"><BookOpen size={44} strokeWidth={1.3}/><span><Bookmark size={14} fill="currentColor"/></span></div><span className="login-highlight"><Highlighter size={17}/></span><span className="login-cloud"><Cloud size={19}/><Check size={10}/></span></div>
    <div className="study-login-copy"><span className="study-login-kicker">{highlight?'A REFLECTION WORTH KEEPING':'PICK UP WHERE YOU LEFT OFF'}</span>
     <h2 id="study-login-title">{highlight?'Keep this highlight with you.':'Make room for your reflections.'}</h2>
     <p id="study-login-description">{highlight?'Your highlight is saved on this device. Sign in to keep your marked words in your account and find them on any device.':'Sign in to remember where you stopped reading and keep your highlights, saved passages and dua listening progress together.'}</p>
    </div>
    <div className="study-login-benefits"><span><BookOpen size={18}/><span>Resume your reading<small>Return to your last page</small></span></span><span><Highlighter size={18}/><span>Keep your highlights<small>Find the exact words you marked</small></span><Check size={14}/></span></div>
    <div className="study-login-actions"><button className="primary" data-login-primary onClick={()=>setForm(true)}>Sign in / create account<ArrowRight size={17}/></button><button className="study-login-skip" onClick={close}>Continue reading</button></div>
    <p className="study-login-footnote"><ShieldCheck size={14}/>{highlight?'Your highlight stays on this device if you continue as a guest.':'Reading is always open. Signing in is optional.'}</p>
   </>}
  </div>
 </dialog>;
}
