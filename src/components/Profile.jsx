import React, {useEffect, useState} from 'react';
import {UserRound, Bookmark, Highlighter, Pencil, StickyNote, ArrowUpRight, Trash2, Download, Check, BookOpen, Search, Copy, LayoutGrid, ChevronRight} from 'lucide-react';
import {readStored, saveStored, contentId, colors} from '../study.js';
import Breadcrumbs from './Breadcrumbs.jsx';
import AccountPanel,{syncLabel} from './AccountPanel.jsx';
import {useAccount} from './AccountProvider.jsx';
import StudyProgress from './StudyProgress.jsx';

const sections = [
  {id:'all', path:'all', label:'All saved', title:'My saved study', icon:LayoutGrid, description:'Your highlights, saved passages, notes and pencil marks, together.'},
  {id:'highlight', path:'highlights', label:'Highlights', title:'My highlights', icon:Highlighter, description:'Every word and passage you marked, kept exactly as you selected it.'},
  {id:'bookmarks', path:'saved', label:'Saved passages', title:'My saved passages', icon:Bookmark, description:'The sermons, letters and sayings you bookmarked to read again.'},
  {id:'note', path:'notes', label:'Notes', title:'My notes', icon:StickyNote, description:'Your personal reflections alongside the words that inspired them.'},
  {id:'drawing', path:'drawings', label:'Pencil marks', title:'My pencil marks', icon:Pencil, description:'Your drawings, linked to the pages where you made them.'},
];
const readSection = () => sections.find(s=>s.path===window.location.hash.split('/')[2])?.id || 'all';
const normalize = text => String(text||'').replace(/\s+/g,' ').trim().toLocaleLowerCase();

// New selections spanning several paragraphs are one highlight. Old saved items
// without a groupId keep their original IDs and remain individually accessible.
function groupAnnotations(annotations) {
  const groups = new Map();
  for (const a of annotations) {
    const key = a.type==='highlight' && a.groupId ? `${a.contentId}:${a.language}:${a.groupId}` : a.id;
    if (!groups.has(key)) groups.set(key, {...a, parts:[]});
    groups.get(key).parts.push(a);
  }
  return [...groups.values()].map(a=>{
    const parts = a.parts.sort((x,y)=>x.section-y.section || Number(x.paragraph?.split(':').at(-1)||0)-Number(y.paragraph?.split(':').at(-1)||0) || x.start-y.start);
    return {...a, parts, text:parts.map(p=>p.text||'').join('\n\n')};
  });
}
function Context({entry, annotation}) {
  if (!entry || annotation.language!=='en') return null;
  const paragraph = entry.sections[annotation.section]?.text.split(/\n\s*\n/).filter(Boolean)[Number(annotation.paragraph?.split(':').at(-1))];
  if (!paragraph || paragraph.slice(annotation.start,annotation.end)!==annotation.text) return null;
  const before=paragraph.slice(Math.max(0,annotation.start-85),annotation.start);
  const after=paragraph.slice(annotation.end,annotation.end+85);
  if (!before.trim()&&!after.trim()) return null;
  return <details className="highlight-context"><summary>See surrounding text</summary><p>{annotation.start>85?'…':''}{before}<mark style={{backgroundColor:colors[annotation.color]||colors.gold}}>{annotation.text}</mark>{after}{paragraph.length>annotation.end+85?'…':''}</p></details>;
}

export default function Profile({entries, annotations, updateAnnotations, saved, bookmark, navigate, open}) {
  const account=useAccount();
  const [tab,setTab]=useState(readSection), [name,setName]=useState(()=>readStored('nahjul-profile-name',account.user?.displayName||'Reader')), [editing,setEditing]=useState(false), [query,setQuery]=useState(''), [color,setColor]=useState('all'), [sort,setSort]=useState('newest'), [copied,setCopied]=useState(null), [copyError,setCopyError]=useState('');
  useEffect(()=>{const restore=e=>{if(e.detail.keys.includes('nahjul-profile-name'))setName(readStored('nahjul-profile-name',account.user?.displayName||'Reader'))};window.addEventListener('study:restored',restore);return()=>window.removeEventListener('study:restored',restore)},[account.user]);
  useEffect(()=>{const sync=()=>setTab(readSection());window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync)},[]);
  const bookmarks=entries.filter(e=>saved.includes(contentId(e)));
  const grouped=groupAnnotations(annotations);
  const counts={highlight:grouped.filter(a=>a.type==='highlight').length,note:grouped.filter(a=>a.type==='note').length,drawing:grouped.filter(a=>a.type==='drawing').length,bookmarks:bookmarks.length,all:grouped.length+bookmarks.length};
  const active=sections.find(s=>s.id===tab)||sections[0];
  const showSection=id=>{setTab(id);setQuery('');setColor('all');window.history.replaceState({},'',`#/profile/${sections.find(s=>s.id===id).path}`)};
  const search=normalize(query);
  const items=grouped.filter(a=>(tab==='all'||a.type===tab)&&(tab!=='highlight'||color==='all'||a.color===color)&&normalize(`${a.text} ${a.note||''} ${a.entryTitle} ${a.contentType} ${a.number}`).includes(search)).sort((a,b)=>(sort==='oldest'?1:-1)*(new Date(a.createdAt)-new Date(b.createdAt)));
  const filteredBookmarks=(tab==='all'||tab==='bookmarks')?bookmarks.filter(e=>normalize(`${e.title} ${e.type} ${e.number} ${e.desc}`).includes(search)):[];
  const visibleItems=tab==='bookmarks'?[]:items;
  const visibleCount=visibleItems.length+filteredBookmarks.length;
  const deleteItem=a=>{const ids=new Set(a.parts.map(p=>p.id));updateAnnotations(prev=>prev.filter(item=>!ids.has(item.id)))};
  const exportNotes=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),name,bookmarks:saved,annotations},null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download='nahjul-balagha-saved-study.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
  const copy=async a=>{try{await navigator.clipboard.writeText(a.text);setCopied(a.id);setCopyError('');setTimeout(()=>setCopied(null),2000)}catch{setCopyError('Copy is unavailable. Select the marked words to copy them.')}};

  return <main id="main-content" className="container profile-page">
    <Breadcrumbs navigate={navigate} items={[{label:'My profile',action:tab!=='all'?()=>showSection('all'):undefined},...(tab!=='all'?[{label:active.label}]:[])]}/>
    <AccountPanel/>
    <div className="profile-banner">
      <div className="profile-avatar"><UserRound size={36}/></div>
      <div><div className="eyebrow">YOUR LIBRARY</div>
        {editing?<form onSubmit={e=>{e.preventDefault();const next=name.trim()||'Reader';setName(next);saveStored('nahjul-profile-name',next);setEditing(false)}}><input aria-label="Profile name" autoFocus maxLength={50} value={name} onChange={e=>setName(e.target.value)}/><button aria-label="Save profile name"><Check size={20}/></button></form>:<h1>{name}’s library <button aria-label="Edit profile name" onClick={()=>setEditing(true)}><Pencil size={17}/></button></h1>}
        <p>Your reading, highlights and personal notes.</p>
      </div>
      <button className="secondary" onClick={exportNotes}><Download size={16}/> Export saved study</button>
    </div>

    <StudyProgress entries={entries} open={open} navigate={navigate}/>
    <div className="profile-section-cards" aria-label="Your saved collections">
      {[sections[1],sections[2],sections[3],sections[4]].map(s=><button className={tab===s.id?'collection-shortcut shortcut-active':'collection-shortcut'} aria-label={`Open ${s.label.toLowerCase()} section`} aria-pressed={tab===s.id} onClick={()=>showSection(s.id)} key={s.id}>
        <span className="shortcut-icon"><s.icon size={22}/></span><strong>{counts[s.id]}</strong><span className="shortcut-label">{s.label}</span><span className="shortcut-caption">{s.id==='highlight'?'View your marked words':s.id==='bookmarks'?'Return to saved reading':s.id==='note'?'Read your reflections':'Revisit your drawings'} <ChevronRight size={13}/></span>
      </button>)}
    </div>

    <div className="profile-workspace">
      <aside className="profile-sidebar"><div className="eyebrow">MY COLLECTIONS</div><nav className="profile-section-nav" aria-label="Saved study sections">{sections.map(s=><button key={s.id} aria-label={s.label} aria-current={tab===s.id?'page':undefined} aria-pressed={tab===s.id} onClick={()=>showSection(s.id)}><s.icon size={17}/><span>{s.label}</span><b>{counts[s.id]}</b></button>)}</nav><p><Check size={14}/> {account.user?syncLabel(account.sync):'Stored on this device'}</p></aside>
      <section className="profile-collection" data-profile-section={active.path} aria-labelledby="saved-section-title">
        <div className="collection-section-heading"><div><div className="eyebrow">{tab==='highlight'?'YOUR HIGHLIGHTS':'SAVED STUDY'}</div><h2 id="saved-section-title">{active.title}</h2><p>{active.description}</p></div><span className="collection-total">{counts[tab]}</span></div>
        <div className="collection-search-row"><label className="collection-search"><Search size={17}/><input aria-label="Search saved study" placeholder={tab==='highlight'?'Search highlights…':'Search saved items…'} value={query} onChange={e=>setQuery(e.target.value)}/></label>{tab!=='bookmarks'&&<select aria-label="Sort saved items" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select>}</div>
        {tab==='highlight'&&<div className="highlight-color-filters" aria-label="Filter highlights by color"><span>Color</span><button aria-pressed={color==='all'} onClick={()=>setColor('all')}>All colors</button>{Object.entries(colors).map(([key,value])=><button key={key} aria-label={`${key} highlights`} aria-pressed={color===key} onClick={()=>setColor(key)}><i style={{background:value}}/>{key}</button>)}</div>}
        <div className="saved-results-status" role="status">{visibleCount} {tab==='highlight'?(visibleCount===1?'highlight':'highlights'):tab==='bookmarks'?(visibleCount===1?'saved passage':'saved passages'):(visibleCount===1?'saved item':'saved items')}{search&&` matching “${query}”`}{copyError&&<span>{copyError}</span>}</div>
        <div className={`saved-grid ${tab==='highlight'?'highlight-list':''}`}>
          {filteredBookmarks.map(e=><article className="saved-card bookmark-card" key={contentId(e)}><div className="saved-card-heading"><span><Bookmark size={15}/> SAVED PASSAGE</span><button aria-label={`Remove bookmark ${e.number}`} onClick={()=>bookmark(e)}><Trash2 size={16}/></button></div><h3>{e.title}</h3><p>{e.desc}</p><button className="text-link" onClick={()=>open(e)}>{e.type.slice(0,-1)} {e.number} <ArrowUpRight size={17}/></button></article>)}
          {visibleItems.map(a=>{const entry=entries.find(e=>contentId(e)===a.contentId);const isHighlight=a.type==='highlight';return <article className={`saved-card ${isHighlight?'highlight-card':''}`} style={{'--highlight-color':colors[a.color]||colors.gold}} data-saved-id={a.id} key={a.id}>
            <div className="saved-card-heading"><span>{a.type==='drawing'?<Pencil size={15}/>:a.type==='note'?<StickyNote size={15}/>:<Highlighter size={15}/>} {a.type==='drawing'?'PENCIL MARK':a.type==='note'?'NOTE':'HIGHLIGHT'} · {a.language.toUpperCase()}</span><div className="saved-card-actions">{a.type!=='drawing'&&<button aria-label="Copy marked words" onClick={()=>copy(a)}>{copied===a.id?<Check size={16}/>:<Copy size={16}/>}</button>}<button aria-label="Delete saved annotation" onClick={()=>deleteItem(a)}><Trash2 size={16}/></button></div></div>
            {isHighlight&&<div className="highlight-location"><BookOpen size={15}/><strong>{a.contentType.slice(0,-1)} {a.number}</strong><span>Page {a.section+1}</span></div>}
            {a.type==='drawing'?<svg className="saved-drawing" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Saved pencil drawing"><polyline points={a.points.map(p=>p.join(',')).join(' ')} fill="none" stroke="#8b7439" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg>:<blockquote className="exact-marked-words" lang={a.language} dir={a.language==='en'?'ltr':'rtl'}>{a.parts.map(p=><p key={p.id}><mark style={{backgroundColor:colors[p.color]||colors.gold}}>{p.text}</mark></p>)}</blockquote>}
            {isHighlight&&a.parts.map(part=><Context key={part.id} entry={entry} annotation={part}/>)}
            {a.note&&<p className="saved-note-text">{a.note}</p>}
            <div className="saved-card-footer"><button className="text-link" disabled={!entry} onClick={()=>open(entry,a.parts[0])}>{isHighlight?'Read in context':`${a.contentType.slice(0,-1)} ${a.number} · Page ${a.section+1}`} <ArrowUpRight size={16}/></button><time dateTime={a.createdAt}>{new Date(a.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</time></div>
          </article>})}
        </div>
        {!visibleCount&&<div className="empty collection-empty"><active.icon size={34}/><h3>{search||color!=='all'?'No matching saved words':tab==='highlight'?'No highlights yet':tab==='bookmarks'?'No saved passages yet':'Nothing saved here yet'}</h3><p>{search||color!=='all'?'Try another search or select all colors.':tab==='highlight'?'Choose Marker in the reader, then select any word or passage. Your exact selection will appear in this section.':'Bookmark a passage or add a highlight, note or pencil mark while reading.'}</p><button className="primary" onClick={()=>navigate('Sayings')}>Continue reading <ArrowUpRight size={16}/></button></div>}
      </section>
    </div>
    <p className="profile-privacy">{account.user?syncLabel(account.sync)+'. Your signed-in library syncs across your devices; offline changes stay saved here until you reconnect.':'Your guest library is saved in this browser. Sign in above to sync across devices, or export saved study to keep a backup.'}</p>
  </main>;
}
