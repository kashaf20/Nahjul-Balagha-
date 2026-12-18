import React,{useEffect,useRef,useState} from 'react';
import {List,Bookmark,X,Type,Minus,Plus,Check,Focus,Sun,AlignLeft,AlignJustify} from 'lucide-react';
import {Appearance} from './SiteHeader.jsx';
import {readStored,saveStored} from '../study.js';
export const readingPreferences=()=>({...{font:'Manrope',lineHeight:1.95,brightness:100,wide:true},...readStored('nahjul-reading-preferences',{})});
export default function ReaderDock({entry,sections,current,onSection,size,onSize,saved,onBookmark,theme,onTheme,preferences,onPreferences,focus,onFocus}){
 const [panel,setPanel]=useState(null),[progress,setProgress]=useState(0),[customize,setCustomize]=useState(false);
 const panelRef=useRef(null),settingsRef=useRef(null);
 useEffect(()=>{
  const update=()=>{const paper=document.querySelector('.manuscript-paper');if(!paper)return;const rect=paper.getBoundingClientRect();const portion=Math.min(1,Math.max(0,(innerHeight-rect.top)/Math.max(1,rect.height)));setProgress(Math.round((current+portion)/Math.max(1,sections.length)*100))};
  update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)};
 },[current,sections.length,size,preferences]);
 useEffect(()=>{
  const keyboard=e=>{
   if(e.key==='Escape'){setPanel(null);return}
   if(e.target.closest('input,textarea,select,[contenteditable="true"]')||document.querySelector('[aria-modal="true"]')||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.key.toLowerCase()==='a'){e.preventDefault();setPanel(p=>p==='settings'?null:'settings')}
   if(e.key.toLowerCase()==='c'){e.preventDefault();setPanel(p=>p==='contents'?null:'contents')}
   if(e.key.toLowerCase()==='s'){e.preventDefault();onBookmark()}
   if(e.key==='+'||e.key==='='){e.preventDefault();onSize(Math.min(36,size+2))}
   if(e.key==='-'){e.preventDefault();onSize(Math.max(16,size-2))}
   if(e.key==='ArrowRight'&&current<sections.length-1){e.preventDefault();onSection(current+1)}
   if(e.key==='ArrowLeft'&&current>0){e.preventDefault();onSection(current-1)}
  };
  window.addEventListener('keydown',keyboard);return()=>window.removeEventListener('keydown',keyboard);
 },[current,sections.length,onBookmark,onSection,onSize,size]);
 useEffect(()=>{
  if(!panel)return;
  const previous=document.activeElement;panelRef.current?.querySelector('button')?.focus();
  const trap=e=>{if(e.key!=='Tab')return;const elements=[...panelRef.current.querySelectorAll('button,input,select')];if(e.shiftKey&&document.activeElement===elements[0]){e.preventDefault();elements.at(-1).focus()}if(!e.shiftKey&&document.activeElement===elements.at(-1)){e.preventDefault();elements[0].focus()}};
  panelRef.current?.addEventListener('keydown',trap);const element=panelRef.current;
  return()=>{element?.removeEventListener('keydown',trap);previous?.focus()};
 },[panel]);
 const update=changes=>{const next={...preferences,...changes};onPreferences(next);saveStored('nahjul-reading-preferences',next)};
 return <><div className="reader-dock" aria-label="Quick reading controls"><button aria-label="Contents" title="Contents (C)" aria-expanded={panel==='contents'} onClick={()=>setPanel(p=>p==='contents'?null:'contents')}><List size={20}/></button><button aria-label={saved?'Remove saved passage':'Save this passage'} aria-pressed={saved} title="Save this passage (S)" onClick={onBookmark}><Bookmark size={19} fill={saved?'currentColor':'none'}/></button><span aria-label={`${progress}% read`}>{progress}%</span><button className={focus?'dock-active':''} aria-label={focus?'Exit focus mode':'Focus mode'} title="Focus mode" onClick={()=>onFocus(!focus)}><Focus size={18}/></button><button ref={settingsRef} className="dock-settings" aria-label="Reader settings" title="Reader settings (A)" aria-expanded={panel==='settings'} onClick={()=>setPanel(p=>p==='settings'?null:'settings')}>Aa</button></div>
 {panel&&<><div className="reader-panel-backdrop" onClick={()=>setPanel(null)}/><aside className="reader-side-panel" ref={panelRef} role="dialog" aria-modal="true" aria-label={panel==='contents'?'Contents':'Reader settings'}><div className="reader-panel-heading"><h2>{panel==='contents'?'Contents':'Reader Settings'}</h2><button aria-label="Close reader panel" onClick={()=>setPanel(null)}><X size={18}/></button></div>{panel==='contents'?<><p className="contents-description">{entry.type.slice(0,-1)} {entry.number} · {sections.length} {sections.length===1?'page':'pages'}</p><div className="reader-contents">{sections.map((section,index)=><button key={index} aria-current={current===index?'page':undefined} onClick={()=>{onSection(index);setPanel(null)}}><span>{String(index+1).padStart(2,'0')}</span><span><strong>{section.page?`PDF page ${section.page}`:`Page ${index+1}`}</strong><small>{section.text.slice(0,105).replace(/\s+/g,' ')}…</small></span>{current===index&&<Check size={15}/>}</button>)}</div></>:<><div className="reader-setting-theme"><Appearance theme={theme} onTheme={onTheme}/></div><button className="customize-text" aria-expanded={customize} onClick={()=>setCustomize(!customize)}><Type size={26}/><strong>Text</strong><span>Customize your reading</span></button><div className="reader-size-controls"><span>Text size</span><div><button aria-label="Less font size" disabled={size<=16} onClick={()=>onSize(Math.max(16,size-2))}><Minus size={17}/></button><strong>{size}</strong><button aria-label="More font size" disabled={size>=36} onClick={()=>onSize(Math.min(36,size+2))}><Plus size={17}/></button></div></div>{customize&&<div className="text-customization"><label htmlFor="reading-font">Font</label><select id="reading-font" value={preferences.font} onChange={e=>update({font:e.target.value})}><option value="Manrope">Manrope</option><option value="Georgia">Georgia</option><option value="Arial">Arial</option></select><label htmlFor="reading-spacing">Line spacing <span>{Number(preferences.lineHeight).toFixed(2)}</span></label><input id="reading-spacing" type="range" min="1.5" max="2.4" step=".05" value={preferences.lineHeight} onChange={e=>update({lineHeight:Number(e.target.value)})}/></div>}<div className="setting-grid"><button aria-pressed={preferences.wide} onClick={()=>update({wide:!preferences.wide})}>{preferences.wide?<AlignJustify/>:<AlignLeft/>}<strong>{preferences.wide?'Wide page':'Narrow page'}</strong></button><button aria-pressed={focus} onClick={()=>{onFocus(!focus);setPanel(null)}}><Focus/><strong>{focus?'Exit focus':'Focus'}</strong></button></div><label className="brightness-control" htmlFor="reading-brightness"><span><Sun size={18}/>Brightness<strong>{preferences.brightness}%</strong></span><input id="reading-brightness" type="range" min="60" max="100" value={preferences.brightness} onChange={e=>update({brightness:Number(e.target.value)})}/></label><p className="reader-settings-note">Your reading preferences are saved on this device.</p><button className="reset-reader-settings" onClick={()=>{const next={font:'Manrope',lineHeight:1.95,brightness:100,wide:true};onPreferences(next);saveStored('nahjul-reading-preferences',next);onSize(21)}}>Reset reading settings</button></>}</aside></>}
 </>;
}
