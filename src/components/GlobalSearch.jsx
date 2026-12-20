import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Search,ArrowUpRight,BookOpen,X} from 'lucide-react';
import {matches} from '../experience.js';
import {recitations} from '../recitation.js';
const recitationResults=recitations.map((track,index)=>({...track,kind:'recitation',type:'Recitations',number:index,topic:track.kind,text:`${track.arabicTitle} ${track.reciter} ${track.id==='dua-ahd'?'Dua Ahad Dua Ahd':''}`,desc:'Ali Fani · Arabic, transliteration & English · with audio'}));
export default function GlobalSearch({entries,onClose,open,navigate,initialQuery=''}){
 const [query,setQuery]=useState(initialQuery),[filter,setFilter]=useState('Everything'),[selected,setSelected]=useState(0);
 const input=useRef(null),dialog=useRef(null),previous=useRef(document.activeElement);
 const results=useMemo(()=>[...((filter==='Everything'||filter==='Recitations')?recitationResults.filter(track=>matches(track,query)):[]),...entries.filter(e=>(filter==='Everything'||e.type===filter)&&matches(e,query))].slice(0,30),[query,filter,entries]);
 const isPdf=filter==='PDFs';
 useEffect(()=>{const old=document.body.style.overflow;document.body.style.overflow='hidden';input.current?.focus();return()=>{document.body.style.overflow=old;previous.current?.focus()}},[]);
 useEffect(()=>{setSelected(0);const list=dialog.current?.querySelector('.global-results');if(list)list.scrollTop=0},[query,filter]);
 const choose=entry=>{onClose();entry?.kind==='recitation'?navigate(entry.destination):entry?open(entry):navigate('Source book')};
 const keydown=e=>{
  if(e.key==='Escape'){e.preventDefault();onClose()}
  if(e.key==='ArrowDown'){e.preventDefault();setSelected(n=>Math.max(0,Math.min(n+1,(isPdf?1:results.length)-1)))}
  if(e.key==='ArrowUp'){e.preventDefault();setSelected(n=>Math.max(0,n-1))}
  if(e.key==='Enter'&&e.target===input.current&&(isPdf||results[selected])){e.preventDefault();choose(isPdf?null:results[selected])}
  if(e.key==='Tab'){
   const items=[...dialog.current.querySelectorAll('button,input')];
   if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}
   if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
  }
 };
 useEffect(()=>{dialog.current?.querySelector('[data-selected="true"]')?.scrollIntoView({block:'nearest'})},[selected]);
 return <div className="search-backdrop" onClick={onClose}><section ref={dialog} className="global-search" role="dialog" aria-modal="true" aria-label="Search the collection" onClick={e=>e.stopPropagation()} onKeyDown={keydown}><div className="global-search-input"><Search size={23}/><label className="sr-only" htmlFor="global-query">Search everything</label><input id="global-query" ref={input} value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search passages, topics, references…" autoComplete="off" aria-controls="global-results"/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={17}/></button>}<button onClick={onClose}>Cancel</button></div><div className="global-search-filters" aria-label="Search categories">{['Everything','Sermons','Letters','Sayings','PDFs','Recitations'].map(name=><button key={name} aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}</button>)}</div><div className="global-results" id="global-results"><p className="search-result-label">{query?'Search results':'Explore the collection'}</p>{isPdf?<button className="global-result" data-selected={selected===0} onClick={()=>choose(null)}><BookOpen/><span><strong>Nahjul Balagha — complete source edition</strong><small>1,024 pages · English · PDF</small></span><ArrowUpRight size={18}/></button>:results.length?results.map((entry,index)=><button key={entry.type+entry.number} className="global-result" data-selected={selected===index} onMouseEnter={()=>setSelected(index)} onClick={()=>choose(entry)}><span className="search-result-number">{entry.kind==='recitation'?'♫':String(entry.number).padStart(2,'0')}</span><span><small>{entry.kind==='recitation'?'Recitation':entry.type.slice(0,-1)+' '+entry.number} · {entry.topic}</small><strong>{entry.title}</strong><small className="result-excerpt">{entry.desc}</small></span><ArrowUpRight size={18}/></button>):<div className="empty"><Search/><h2>No matching passages</h2><p>Try a topic, a shorter phrase, or “Letter 53”.</p></div>}</div><div className="search-shortcuts"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></section></div>;
}
