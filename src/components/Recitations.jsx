import React,{memo,useEffect,useRef,useState} from 'react';
import {Play,Pause,ArrowRight,Headphones,Clock,BookOpen,Search,ArrowDownToLine,ArrowUpRight,ChevronLeft,Focus} from 'lucide-react';
import {ashura,formatAudioTime} from '../recitation.js';
import {useRecitation} from './RecitationAudio.jsx';
import Breadcrumbs from './Breadcrumbs.jsx';

export function RecitationCard({navigate}){
 return <button className="recitation-card" onClick={()=>navigate('Ziyarat Ashura')}><span className="recitation-card-art" lang="ar">زيارة<br/>عاشوراء</span><span className="recitation-card-copy"><strong>{ashura.title}</strong><small>Ziyarat · with audio · {ashura.reciter}</small></span><span className="recitation-card-play"><Play size={16} fill="currentColor"/></span></button>;
}
export function HomeRecitations({navigate}){
 return <section className="home-section home-recitations"><div className="home-section-heading"><div><span className="section-kicker">✦ RECITATIONS</span><h2>Listen and reflect</h2><p>Read along with Arabic, transliteration and English translation.</p></div><button className="text-link" onClick={()=>navigate('Recitations')}>All recitations<ArrowRight size={16}/></button></div><div className="recitation-card-grid"><RecitationCard navigate={navigate}/></div></section>;
}
const Verse=memo(function Verse({line,active,preferences,onPlay,register}){
 return <li ref={element=>register(line.id,element)} id={`ashura-line-${line.id}`} className={'recitation-line-item'+(active?' is-active':'')} data-line={line.id} aria-current={active?'step':undefined}>{line.instruction&&<aside className="recitation-instruction"><BookOpen size={17}/><p>{line.instruction.replace(/^Note\s*/,'').replaceAll('**','').trim()}</p></aside>}<div className="recitation-verse"><button className={'recitation-line-number'+(!preferences.lineNumbers?' numbers-hidden':'')} aria-label={`Play from line ${line.id}`} title={`Play from ${formatAudioTime(line.start)}`} onClick={()=>onPlay(line.id-1)}>{active?<span className="recitation-equalizer" aria-hidden="true"><i/><i/><i/></span>:line.id}</button><div className="recitation-verse-body" onClick={()=>onPlay(line.id-1)}><p className="recitation-arabic" lang="ar" dir="rtl">{line.arabic}</p>{preferences.transliteration&&<p className="recitation-transliteration" lang="en">{line.transliteration}</p>}{preferences.translation&&<p className="recitation-translation" lang="en">{line.translation}</p>}</div><span className="recitation-line-time" aria-hidden="true">{formatAudioTime(line.start)}</span></div></li>;
});
export default function Recitations({detail,navigate}){
 const audio=useRecitation(),{data,loading,error,ensureData,preferences,activeIndex,playing,play,pause,playLine,seekVersion,focus,setFocus}=audio;
 const [filter,setFilter]=useState(''),[followPaused,setFollowPaused]=useState(false);
 const verseRefs=useRef(new Map()),mainRef=useRef(null),lastSeek=useRef(0);
 useEffect(()=>{if(detail)ensureData()},[detail,ensureData]);
 const scrollToLine=(index,behavior='smooth')=>{const line=data?.lines[index];if(!line)return;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;verseRefs.current.get(line.id)?.scrollIntoView({block:'center',behavior:reduced?'instant':behavior})};
 useEffect(()=>{
  const explicit=lastSeek.current!==seekVersion;lastSeek.current=seekVersion;
  if(detail&&activeIndex>=0&&(explicit||(playing&&preferences.follow&&!followPaused)))scrollToLine(activeIndex);
 },[activeIndex,playing,preferences.follow,preferences.translation,preferences.transliteration,preferences.arabicSize,followPaused,seekVersion,detail,data]);
 useEffect(()=>{if(detail&&focus&&data)scrollToLine(Math.max(0,activeIndex),'instant')},[detail,focus]);
 useEffect(()=>{
  if(!detail)return;
  const manual=()=>{if(playing&&preferences.follow)setFollowPaused(true)};
  const main=mainRef.current;main?.addEventListener('wheel',manual,{passive:true});main?.addEventListener('touchmove',manual,{passive:true});
  return()=>{main?.removeEventListener('wheel',manual);main?.removeEventListener('touchmove',manual)};
 },[detail,playing,preferences.follow]);
 useEffect(()=>{
  if(!detail)return;
  const keydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest('button,a,input,select,textarea,[contenteditable="true"]')||document.querySelector('[aria-modal="true"]'))return;
   if(e.code==='Space'){e.preventDefault();playing?pause():play()}
   if(e.key==='ArrowRight'){e.preventDefault();audio.seek(audio.time+5)}
   if(e.key==='ArrowLeft'){e.preventDefault();audio.seek(audio.time-5)}
  };window.addEventListener('keydown',keydown);return()=>window.removeEventListener('keydown',keydown);
 },[detail,playing,play,pause,audio.seek,audio.time]);
 const register=useRef((id,element)=>{if(element)verseRefs.current.set(id,element);else verseRefs.current.delete(id)}).current;
 const selectLine=useRef(null);selectLine.current=index=>{setFollowPaused(false);playLine(index,true)};
 const onPlay=useRef(index=>selectLine.current(index)).current;
 if(!detail)return <main id="main-content" className="container recitations-index"><div className="page-introduction"><Breadcrumbs navigate={navigate} items={[{label:'Recitations'}]}/><h1>Recitations</h1><p>A quiet moment to listen, read along, and reflect.</p></div><section><span className="section-kicker">✦ LISTEN & REFLECT</span><h2>Words to return to.</h2><div className="recitations-index-filter"><Search size={18}/><label className="sr-only" htmlFor="find-recitation">Search recitations</label><input id="find-recitation" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search recitations…"/></div>{`${ashura.title} ${ashura.reciter} ${ashura.arabicTitle}`.toLowerCase().includes(filter.toLowerCase())?<div className="recitation-card-grid"><RecitationCard navigate={navigate}/></div>:<div className="empty"><Search/><h2>No matching recitations</h2><p>Try “Ashura” or “Ali Fani”.</p></div>}</section></main>;
 return <main id="main-content" ref={mainRef} className={'recitation-page'+(focus?' recitation-focus':'')+(preferences.warm?' recitation-warm':'')} style={{'--recitation-font':`"${preferences.font}"`,'--recitation-arabic-size':`${preferences.arabicSize}px`,'--recitation-translation-size':`${preferences.translationSize}px`,'--recitation-spacing':preferences.spacing,'--recitation-brightness':preferences.brightness/100}}><header className="recitation-hero container"><Breadcrumbs navigate={navigate} items={[{label:'Recitations',action:()=>navigate('Recitations')}]}/><span className="recitation-kind">ZIYARAT · WITH AUDIO</span><p className="recitation-arabic-title" lang="ar" dir="rtl">{ashura.arabicTitle}</p><h1>{ashura.title}</h1><p className="recitation-subtitle">A salutation to Imam al-Husayn (AS)</p><div className="recitation-metadata"><span><Headphones size={15}/>{ashura.reciter}</span><i>·</i><span><Clock size={15}/>{formatAudioTime(audio.duration)} min</span><i>·</i><span><BookOpen size={15}/>{data?.lines.length||136} lines</span><i>·</i><span>Arabic · English</span></div><div className="recitation-hero-actions"><button className="primary" disabled={loading&&!data} onClick={()=>{setFollowPaused(false);playing?pause():play()}}>{playing?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}{playing?'Pause recitation':audio.time>2?'Continue recitation':'Play recitation'}</button><div className="recitation-text-toggles" role="group" aria-label="Show text options"><button aria-pressed={preferences.transliteration} onClick={()=>audio.updatePreferences({transliteration:!preferences.transliteration})}>Transliteration</button><button aria-pressed={preferences.translation} onClick={()=>audio.updatePreferences({translation:!preferences.translation})}>Translation</button></div></div><p className="recitation-introduction">Follow the recitation, one line at a time. Tap a line to listen from there, or turn on Follow to keep the words in view.</p></header>{loading&&!data?<div className="recitation-loading" role="status">Preparing your reading…</div>:!data?<div className="recitation-loading" role="alert"><p>{error||'The reading could not be loaded.'}</p><button className="secondary" onClick={ensureData}>Try again</button></div>:<ol className="recitation-lines" aria-label="Ziyarat Ashura, line by line">{data.lines.map((line,index)=><Verse key={line.id} line={line} active={index===activeIndex} preferences={preferences} onPlay={onPlay} register={register}/>)}</ol>}<div className="recitation-end"><span>❖</span><p>End of Ziyarat Ashura</p><button className="text-link" onClick={()=>{audio.seek(0);window.scrollTo({top:0,behavior:'smooth'})}}><ChevronLeft size={15}/>Return to the beginning</button></div>{followPaused&&preferences.follow&&playing&&<button className="recitation-resume-follow" onClick={()=>{setFollowPaused(false);scrollToLine(activeIndex)}}><ArrowDownToLine size={16}/>Return to current line</button>}{focus&&<button className="recitation-exit-focus" onClick={()=>setFocus(false)}><Focus size={17}/>Exit focus</button>}<p className="recitation-text-credit">Arabic, transliteration and English translation from your supplied text. Recording: {ashura.reciter}.</p></main>;
}
