import React,{useEffect,useState} from 'react';
import {Search,BookOpen,ArrowUpRight,ArrowLeft,ArrowRight,X} from 'lucide-react';
import source from './data/source.json';
import Breadcrumbs from './components/Breadcrumbs.jsx';
import OrnamentalFrame from './components/OrnamentalFrame.jsx';
import {saveStored} from './study.js';
const normalize=s=>s.normalize('NFKD').toLowerCase().replace(/\s+/g,' ');
const chapters=[['Title & contents',1],['Introduction & commentary',26],['Sermons',324],['Letters',733],['Sayings',853],['References',960]];
export default function SourceBook({initialPage=1,navigate}){
 const [pages,setPages]=useState(null),[error,setError]=useState(''),[page,setPage]=useState(Math.max(1,Math.min(1024,initialPage))),[query,setQuery]=useState(''),[resultPage,setResultPage]=useState(1);
 useEffect(()=>{const controller=new AbortController();fetch(import.meta.env.BASE_URL+'data/pages.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Unable to load source pages.');return r.json()}).then(setPages).catch(e=>{if(e.name!=='AbortError')setError(e.message)});return()=>controller.abort()},[]);
 useEffect(()=>{if(pages)saveStored('nahjul-source-progress',{page,updatedAt:new Date().toISOString()})},[page,Boolean(pages)]);
 const go=n=>{const next=Math.max(1,Math.min(1024,n));setPage(next);setQuery('');window.history.replaceState({},'',`#/source/${next}`);window.scrollTo(0,0)};
 const results=pages&&query.trim()?pages.filter(p=>normalize(p.text).includes(normalize(query.trim()))):[];
 const pdfUrl=import.meta.env.BASE_URL+source.pdfUrl;
 return <main id="main-content" className="container source-book">
  <Breadcrumbs navigate={navigate} items={[{label:'Source book'}]}/>
  <div className="eyebrow">THE COMPLETE SUPPLIED EDITION</div><h1>The source book.</h1>
  <p className="muted">All 1,024 pages, including introductory essays, commentary, collections, references, and back matter.</p>
  <div className="source-note"><BookOpen size={22}/><div><strong>{source.title} · {source.edition}</strong><p>Edited by {source.editor} · {source.publisher}<br/>Commentary credit on title page: {source.commentaryCredit}.<br/>Machine-extracted English text. Unusual symbols and footnote placement may differ from the original. Use the PDF to verify a passage.</p><a className="text-link" href={pdfUrl} target="_blank" rel="noreferrer">Open original PDF <ArrowUpRight size={16}/></a></div></div>
  <nav className="source-jumps" aria-label="Book sections">{chapters.map(([label,n],index)=><button className="secondary" aria-current={page>=n&&page<(chapters[index+1]?.[1]||1025)?'page':undefined} key={n} onClick={()=>go(n)}>{label}</button>)}</nav>
  <section className="source-reader-tools" aria-label="Book search and navigation">
   <div className="source-search-heading"><div><Search size={18}/><h2>Find in the book</h2></div><span>{query.trim()?`${results.length} matching pages`:'1,024 pages · English'}</span></div>
   <div className="search-field source-search"><Search size={19}/><input aria-label="Search all source pages" value={query} onChange={e=>{setQuery(e.target.value);setResultPage(1)}} placeholder="Search a word, passage or reference…"/>{query&&<button aria-label="Clear book search" onClick={()=>setQuery('')}><X size={17}/></button>}</div>
   {pages&&!query.trim()&&<div className="source-controls">
    <button className="secondary" disabled={page===1} onClick={()=>go(page-1)}><ArrowLeft size={16}/><span>Previous</span></button>
    <div className="source-page-picker"><label>Page <select aria-label="PDF page number" value={page} onChange={e=>go(Number(e.target.value))}>{pages.map(p=><option key={p.number} value={p.number}>{p.number}</option>)}</select><span>of {pages.length.toLocaleString()}</span></label><progress aria-label="Book reading progress" max={pages.length} value={page}/></div>
    <button className="secondary" disabled={page===pages.length} onClick={()=>go(page+1)}><span>Next</span><ArrowRight size={16}/></button>
   </div>}
  </section>
  {error?<p role="alert">{error} <a href={pdfUrl}>Open the original PDF</a></p>:!pages?<p className="muted" role="status">Loading source pages…</p>:query.trim()?<>
   <p className="results-label" role="status">{results.length} matching pages</p>
   <div className="source-results">{results.slice((resultPage-1)*20,resultPage*20).map(p=>{const index=normalize(p.text).indexOf(normalize(query.trim())),compact=p.text.replace(/\s+/g,' ');return <button key={p.number} onClick={()=>go(p.number)}><strong>PDF page {p.number} <ArrowUpRight size={15}/></strong><p>…{compact.slice(Math.max(0,index-75),Math.max(0,index-75)+240)}…</p></button>})}</div>
   {!results.length&&<p className="muted">No matching pages. Try a shorter phrase.</p>}
   {results.length>20&&<div className="pagination"><button className="secondary" disabled={resultPage===1} onClick={()=>setResultPage(resultPage-1)}>← Previous results</button><span>{resultPage} / {Math.ceil(results.length/20)}</span><button className="secondary" disabled={resultPage>=Math.ceil(results.length/20)} onClick={()=>setResultPage(resultPage+1)}>Next results →</button></div>}
  </>:<>
   <a className="text-link source-original" href={`${pdfUrl}#page=${page}`} target="_blank" rel="noreferrer">View this page in original PDF <ArrowUpRight size={16}/></a>
   <article className="source-page"><OrnamentalFrame/><div className="eyebrow">PDF PAGE {page}</div><pre>{pages[page-1]?.text.trim()||'No extractable text on this page. Open the original PDF to view it.'}</pre></article>
  </>}
 </main>;
}
