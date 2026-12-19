import React,{useEffect,useRef,useState} from 'react';
import {X,ChevronLeft,ArrowDownToLine,Focus,Sun,Download,Check} from 'lucide-react';
import {useRecitation} from './RecitationAudio.jsx';
import {Appearance} from './SiteHeader.jsx';
import {recitationDefaults} from '../recitation.js';
export default function RecitationSettings({theme,onTheme,onOpenTrack}){
 const {track,preferences:p,updatePreferences:update,setSettingsOpen,setFocus,focus}=useRecitation();
 const [textPanel,setTextPanel]=useState(false),panel=useRef(null);
 useEffect(()=>{
  const previous=document.activeElement,old=document.body.style.overflow;document.body.style.overflow='hidden';panel.current?.querySelector('button')?.focus();
  const keydown=e=>{
   if(e.key==='Escape')setSettingsOpen(false);
   if(e.key==='Tab'){
    const elements=[...panel.current.querySelectorAll('button,input,select,a[href]')].filter(e=>!e.disabled),first=elements[0],last=elements.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  };document.addEventListener('keydown',keydown);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',keydown);previous?.focus()};
 },[setSettingsOpen]);
 const toggle=key=>update({[key]:!p[key]});
 return <><div className="recitation-settings-backdrop" onClick={()=>setSettingsOpen(false)}/><aside ref={panel} className="recitation-settings" role="dialog" aria-modal="true" aria-labelledby="recitation-settings-title"><div className="recitation-settings-heading"><h2 id="recitation-settings-title">{textPanel?'Arabic & translation':'Reading Settings'}</h2><button aria-label="Close recitation settings" onClick={()=>setSettingsOpen(false)}><X size={19}/></button></div>{textPanel?<><div className="recitation-font-choices" role="group" aria-label="Arabic font">{[['Amiri Quran','Amiri Quran'],['Amiri','Amiri'],['serif','System Naskh']].map(([value,label])=><button key={value} aria-pressed={p.font===value} onClick={()=>update({font:value})}><span style={{fontFamily:`"${value}",serif`}} lang="ar">بِسْمِ</span><small>{label}</small>{p.font===value&&<Check size={13}/>}</button>)}</div><label className="recitation-setting-range" htmlFor="recitation-spacing">Arabic spacing<strong>{p.spacing.toFixed(1)}</strong><input id="recitation-spacing" type="range" min="1.7" max="2.8" step=".1" value={p.spacing} onChange={e=>update({spacing:Number(e.target.value)})}/></label><label className="recitation-setting-range" htmlFor="translation-size">Translation size<strong>{p.translationSize}px</strong><input id="translation-size" type="range" min="13" max="24" value={p.translationSize} onChange={e=>update({translationSize:Number(e.target.value)})}/></label><div className="recitation-setting-switches">{[['transliteration','Transliteration','Arabic sounds in English letters'],['translation','Translation','The meaning in English'],['lineNumbers','Line numbers','A reference beside every line'],['warm','Warm night tint','A softer reading background']].map(([key,label,description])=><label key={key}><span><strong>{label}</strong><small>{description}</small></span><input type="checkbox" checked={p[key]} onChange={()=>toggle(key)}/></label>)}</div><button className="recitation-settings-back" onClick={()=>setTextPanel(false)}><ChevronLeft size={17}/>Back</button></>:<><div className="recitation-settings-grid">
 <div className="recitation-setting-themes"><Appearance theme={theme} onTheme={onTheme}/></div>
 <button className="recitation-setting-circle setting-follow" aria-pressed={p.follow} onClick={()=>toggle('follow')}><span><ArrowDownToLine size={23}/></span><small>Follow</small></button>
 <button className="recitation-font-tile" onClick={()=>setTextPanel(true)}><span lang="ar">ع</span><strong>Arabic</strong><small>Font & size</small></button>
 <button className="recitation-setting-circle setting-translit" aria-label="Translit." aria-pressed={p.transliteration} onClick={()=>toggle('transliteration')}><span>Aa</span><small>Translit.</small></button>
 <button className="recitation-setting-circle setting-translation" aria-label="Translation" aria-pressed={p.translation} onClick={()=>toggle('translation')}><span>En</span><small>Translation</small></button>
 <label className="recitation-vertical-setting setting-size"><span className="recitation-vertical-pill"><input type="range" min="24" max="56" value={p.arabicSize} aria-label="Arabic size" aria-valuetext={`${p.arabicSize} pixels`} onChange={e=>update({arabicSize:Number(e.target.value)})} style={{'--setting-fill':`${(p.arabicSize-24)/32*100}%`}}/><span lang="ar">ع</span><output>{p.arabicSize}px</output></span><small>Arabic Size</small></label>
 <label className="recitation-vertical-setting setting-brightness"><span className="recitation-vertical-pill"><input type="range" min="60" max="100" value={p.brightness} aria-label="Brightness" aria-valuetext={`${p.brightness} percent`} onChange={e=>update({brightness:Number(e.target.value)})} style={{'--setting-fill':`${(p.brightness-60)/40*100}%`}}/><Sun size={23}/><output>{p.brightness}%</output></span><small>Brightness</small></label>
 <a className="recitation-setting-circle setting-offline" href={import.meta.env.BASE_URL+track.audio} download={`${track.shortTitle}-Ali-Fani.mp3`} title="Download the recording for offline listening"><span><Download size={23}/></span><small>Offline</small></a>
 <button className="recitation-setting-circle setting-focus" aria-pressed={focus} onClick={()=>{onOpenTrack();setFocus(!focus);setSettingsOpen(false)}}><span><Focus size={23}/></span><small>{focus?'Exit focus':'Focus'}</small></button>
 </div><p className="recitation-setting-footnote">Your preferences and listening position stay on this device.</p><button className="recitation-reset" onClick={()=>update(recitationDefaults)}>Reset to default</button></>}</aside></>;
}
