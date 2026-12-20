import React,{useState,useEffect,useRef} from 'react';
import {BookOpen,Bookmark,Copy,Check,ArrowUpRight,ArrowLeft,ArrowRight,Highlighter,Pencil,Eraser,MousePointer2,StickyNote,Undo2,UserRound,X,Download,CircleHelp} from 'lucide-react';
import Breadcrumbs from './Breadcrumbs.jsx';
import OrnamentalFrame from './OrnamentalFrame.jsx';
import source from '../data/source.json';
import ReaderDock,{readingPreferences} from './ReaderDock.jsx';
import {contentId,colors,makeId,readStored,saveStored,getStudyOwner,requestStudySignIn} from '../study.js';
const langNames={en:'English',ar:'العربية',ur:'اردو'};
function AnnotatedText({text,annotations,onErase,eraser,focusedId}) {
 const marks=annotations.filter(a=>a.type!=='drawing');
 const cuts=[...new Set([0,text.length,...marks.flatMap(a=>[Math.max(0,a.start),Math.min(text.length,a.end)])])].sort((a,b)=>a-b);
 return cuts.slice(0,-1).map((start,i)=>{const end=cuts[i+1],active=marks.filter(a=>a.start<end&&a.end>start);const top=active[active.length-1];return top?<mark key={start} data-annotation-id={top.id} className={[top.type==='note'?'note-mark':'',active.some(a=>a.id===focusedId)?'focused-highlight':''].filter(Boolean).join(' ')} style={{backgroundColor:colors[top.color]||colors.gold}} title={eraser?'Click to erase this mark':top.note||'Saved highlight'} onClick={()=>{if(eraser)onErase(active.map(a=>a.id))}}>{text.slice(start,end)}</mark>:<React.Fragment key={start}>{text.slice(start,end)}</React.Fragment>});
}
export default function Reader({entry,entries,annotations,updateAnnotations,saved,bookmark,navigate,open,onSource,translations,initialAnnotation,theme,onTheme}) {
 const id=contentId(entry),[language,setLanguage]=useState('en'),[size,setSize]=useState(()=>readStored('nahjul-font-size',21)),[section,setSection]=useState(()=>Math.max(0,Number(window.location.hash.split('/')[3]||1)-1)),[tool,setTool]=useState('select'),[color,setColor]=useState('gold'),[notice,setNotice]=useState(''),[copied,setCopied]=useState(false),[noteDraft,setNoteDraft]=useState(null),[note,setNote]=useState(''),[draftStroke,setDraftStroke]=useState(null);
 const [preferences,setPreferences]=useState(readingPreferences),[focus,setFocus]=useState(false);
 const articleRef=useRef(null),strokeRef=useRef(null),noteRef=useRef(null);
 const translated=translations?.[id]?.[language];
 const sections=language==='en'?entry.sections:translated?[{text:translated.text,page:null}]:[];
 const current=Math.min(section,Math.max(0,sections.length-1));
 const sectionText=sections[current]?.text||'';
 const paragraphs=sectionText.split(/\n\s*\n/).filter(Boolean);
 const mine=annotations.filter(a=>a.contentId===id&&a.language===language);
 const local=mine.filter(a=>a.section===current);
 const drawings=local.filter(a=>a.type==='drawing');
 useEffect(()=>{if(language!=='en'||!sections.length)return;saveStored('lastRead',id);saveStored('nahjul-reader-progress-v1',{...readStored('nahjul-reader-progress-v1',{}),[id]:{section:current,updatedAt:new Date().toISOString()}})},[id,current,language]);
 useEffect(()=>{if(initialAnnotation){setLanguage(initialAnnotation.language);setSection(initialAnnotation.section);setNotice('Your saved passage is highlighted below.')}},[initialAnnotation]);
 useEffect(()=>{
  if(!initialAnnotation||initialAnnotation.language!==language||initialAnnotation.section!==current)return;
  const frame=requestAnimationFrame(()=>{
   const target=articleRef.current?.querySelector(`[data-annotation-id="${CSS.escape(initialAnnotation.id)}"], [data-drawing-id="${CSS.escape(initialAnnotation.id)}"]`);
   target?.scrollIntoView({block:'center',behavior:'instant'});
  });
  return()=>cancelAnimationFrame(frame);
 },[initialAnnotation,language,current]);
 useEffect(()=>{
  if(!noteDraft)return;
  noteRef.current?.focus();
  const keydown=e=>{
   if(e.key==='Escape'){setNoteDraft(null);return;}
   if(e.key!=='Tab')return;
   const dialog=noteRef.current?.closest('[role="dialog"]');
   const controls=[...dialog.querySelectorAll('button:not(:disabled),textarea')];
   if(e.shiftKey&&document.activeElement===controls[0]){e.preventDefault();controls.at(-1).focus()}
   if(!e.shiftKey&&document.activeElement===controls.at(-1)){e.preventDefault();controls[0].focus()}
  };
  document.addEventListener('keydown',keydown);return()=>document.removeEventListener('keydown',keydown);
 },[noteDraft]);
 const notify=message=>{setNotice(message)};
 const remove=ids=>{updateAnnotations(prev=>prev.filter(a=>!ids.includes(a.id)));notify('Mark erased from this page and your saved collection.');};
 const save=items=>{updateAnnotations(prev=>[...prev,...items]);notify(items[0]?.type==='note'?'Note saved to Profile → Saved.':'Saved to Profile → Saved.');if(!getStudyOwner()&&items.some(item=>item.type==='highlight'))requestStudySignIn('highlight');};
 const selection=()=>{
  if(!['marker','note'].includes(tool))return;
  const sel=window.getSelection();if(!sel?.rangeCount||sel.isCollapsed)return;
  const range=sel.getRangeAt(0);if(!articleRef.current?.contains(range.commonAncestorContainer))return;
  const parts=[],groupId=makeId();
  articleRef.current.querySelectorAll('[data-paragraph]').forEach(p=>{
   if(!range.intersectsNode(p))return;
   const whole=document.createRange();whole.selectNodeContents(p);const cut=range.cloneRange();
   if(cut.compareBoundaryPoints(Range.START_TO_START,whole)<0)cut.setStart(p,0);
   if(cut.compareBoundaryPoints(Range.END_TO_END,whole)>0)cut.setEnd(p,p.childNodes.length);
   const before=document.createRange();before.selectNodeContents(p);before.setEnd(cut.startContainer,cut.startOffset);
   const text=cut.toString();if(!text.trim())return;
   parts.push({id:makeId(),groupId,contentId:id,entryTitle:entry.title,contentType:entry.type,number:entry.number,language,section:current,paragraph:p.dataset.paragraph,start:before.toString().length,end:before.toString().length+text.length,text,color,createdAt:new Date().toISOString()});
  });
  if(!parts.length)return;
  sel.removeAllRanges();
  if(tool==='note'){setNoteDraft(parts);setNote('')}else save(parts.map(a=>({...a,type:'highlight'})));
 };
 const point=e=>{const r=e.currentTarget.getBoundingClientRect();return [Math.round((e.clientX-r.left)/r.width*1000),Math.round((e.clientY-r.top)/r.height*1000)]};
 const startDraw=e=>{if(tool!=='pencil')return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);const next=[point(e)];strokeRef.current=next;setDraftStroke(next)};
 const moveDraw=e=>{if(!strokeRef.current)return;const next=[...strokeRef.current,point(e)];strokeRef.current=next;setDraftStroke(next)};
 const endDraw=()=>{const points=strokeRef.current;strokeRef.current=null;setDraftStroke(null);if(points?.length>1)save([{id:makeId(),type:'drawing',contentId:id,entryTitle:entry.title,contentType:entry.type,number:entry.number,language,section:current,color,points,createdAt:new Date().toISOString()}])};
 const changeSection=n=>{setSection(n);window.history.replaceState({},'',`#/${entry.type.toLowerCase()}/${entry.number}/${n+1}`);window.scrollTo({top:document.querySelector('.reader-toolbar')?.getBoundingClientRect().top+window.scrollY-20,behavior:'smooth'})};
 const switchLanguage=l=>{setLanguage(l);setSection(0);setNotice('');setDraftStroke(null);strokeRef.current=null};
 const collection=entries.filter(e=>e.type===entry.type),index=collection.findIndex(e=>e.number===entry.number);
 const sourceUrl=import.meta.env.BASE_URL+source.pdfUrl;
 return <main id="main-content" className={"reader container manuscript-reader"+(focus?" reader-focus":"")} style={{"--reading-font":preferences.font,"--reading-line-height":preferences.lineHeight,"--reading-brightness":preferences.brightness/100,maxWidth:preferences.wide?1180:960}}><Breadcrumbs navigate={navigate} items={[{label:entry.type,action:()=>navigate(entry.type)},{label:`${entry.type.slice(0,-1)} ${entry.number}`} ]}/><div className="reader-title"><div><div className="eyebrow">NAHJUL BALAGHA</div><h1>{entry.title}</h1><p className="muted">{entry.type.slice(0,-1)} {entry.number} <span className="title-dot">◆</span> {entry.topic}</p></div><button className={saved.includes(id)?'round-action is-saved':'round-action'} aria-label="Bookmark passage" aria-pressed={saved.includes(id)} onClick={()=>bookmark(entry)}><Bookmark size={21} fill={saved.includes(id)?'currentColor':'none'}/></button></div>
 <div className="reader-toolbar"><div className="language-tabs" role="group" aria-label="Reading language">{Object.entries(langNames).map(([l,name])=><button aria-pressed={language===l} className={language===l?'selected':''} key={l} onClick={()=>switchLanguage(l)}>{name}{l==='en'?null:<span>{l==='ar'?'Arabic':'Urdu'}</span>}</button>)}</div><div className="reader-actions"><button aria-label="Decrease text size" onClick={()=>{const n=Math.max(16,size-2);setSize(n);saveStored('nahjul-font-size',n)}}>A−</button><span className="font-size-label">{size}</span><button aria-label="Increase text size" onClick={()=>{const n=Math.min(36,size+2);setSize(n);saveStored('nahjul-font-size',n)}}>A+</button><span className="divider"/><button aria-label="Copy passage" onClick={async()=>{try{await navigator.clipboard.writeText(sectionText);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{notify('Copy was unavailable. You can select the text to copy it.')}}}>{copied?<Check size={17}/>:<Copy size={17}/>}</button></div></div>
 <div className="reader-context"><span>{language==='en'?'English text · source edition and commentary':language==='ar'?'Original Arabic · النص العربي':'Urdu translation · اردو ترجمہ'}</span><div className="reader-context-actions"><button onClick={()=>requestStudySignIn('tour')}><CircleHelp size={14}/> Reader guide</button><button onClick={()=>navigate('Profile')}><UserRound size={14}/> My saved study</button></div></div>
 <div className="study-layout"><aside className="study-tools" aria-label="Reading and annotation tools"><div className="study-tool-modes">{[["select",MousePointer2,"Select text"],["marker",Highlighter,"Marker"],["pencil",Pencil,"Pencil"],["note",StickyNote,"Add note"],["eraser",Eraser,"Eraser"]].map(([name,Icon,label])=><button key={name} aria-label={label} title={label} aria-pressed={tool===name} className={tool===name?'tool-active':''} onClick={()=>{setTool(name);setNotice(name==='marker'?'Select a word or passage to highlight it.':name==='pencil'?'Draw on the page. Marks save automatically.':name==='note'?'Select text to add a note.':name==='eraser'?'Tap a highlight or pencil stroke to erase it.':'Select and copy text.')}}><Icon size={20}/><span>{name==='select'?'Select':name==='note'?'Note':label}</span></button>)}</div><div className="study-tool-colors"><span className="palette-label">Color</span><div className="palette-swatches">{Object.entries(colors).map(([name,value])=><button className={'color-swatch '+(color===name?'color-active':'')} style={{'--swatch':value}} aria-label={`${name} color`} aria-pressed={color===name} key={name} onClick={()=>setColor(name)}><span/></button>)}</div><button className="undo-tool" aria-label="Undo last mark" title="Undo last mark on this page" disabled={!local.length} onClick={()=>remove([local.at(-1).id])}><Undo2 size={18}/><span>Undo</span></button></div></aside>
 <div className="reader-paper-wrap"><div className="study-status" role="status">{notice||'Choose a tool to highlight, draw or add a note.'}</div>{sections.length?<><article ref={articleRef} className={`passage manuscript-paper tool-${tool}`} lang={language} dir={language==='en'?'ltr':'rtl'} style={{fontSize:language==='en'?size:size+8}} onPointerUp={selection} onKeyUp={e=>{if(e.key==='Shift')selection()}}><OrnamentalFrame/><div className="paper-ornament" aria-hidden="true">─── ❖ ───</div><div className="paper-reference">{entry.type.slice(0,-1)} {entry.number}{sections[current]?.page&&<button onClick={()=>onSource(sections[current].page)}>PDF page {sections[current].page} ↗</button>}</div><div className="annotatable-text">{paragraphs.map((text,i)=>{const paragraph=`${language}:${current}:${i}`;return <p data-paragraph={paragraph} key={paragraph}><AnnotatedText text={text} annotations={local.filter(a=>a.paragraph===paragraph)} eraser={tool==='eraser'} focusedId={initialAnnotation?.id} onErase={remove}/></p>})}</div><svg className={`drawing-layer ${tool==='pencil'?'drawing-active':''}`} viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Pencil drawing area" onPointerDown={startDraw} onPointerMove={moveDraw} onPointerUp={endDraw} onPointerCancel={endDraw}>{drawings.map(a=><polyline data-drawing-id={a.id} key={a.id} points={a.points.map(p=>p.join(',')).join(' ')} fill="none" stroke={a.color==='gold'?'#ac7d20':a.color==='rose'?'#aa645d':a.color==='blue'?'#4e7993':'#3a6b4e'} strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{pointerEvents:tool==='eraser'?'stroke':'none',cursor:tool==='eraser'?'crosshair':undefined}} onClick={()=>{if(tool==='eraser')remove([a.id])}}/>)}{draftStroke&&<polyline points={draftStroke.map(p=>p.join(',')).join(' ')} fill="none" stroke="#a27b35" strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeLinecap="round"/>}</svg><div className="paper-ornament paper-ornament-end" aria-hidden="true">❖</div></article><div className="reader-pagination"><button disabled={current===0} onClick={()=>changeSection(current-1)}><ArrowLeft size={17}/> Previous</button><span>{current+1} / {sections.length}</span><button disabled={current===sections.length-1} onClick={()=>changeSection(current+1)}>Next <ArrowRight size={17}/></button></div></>:<div className="translation-request manuscript-paper" role="status"><BookOpen size={35}/><h2>{language==='ar'?'النص العربي':'اردو ترجمہ'}</h2><p lang={language==='ur'?'ur':'en'} dir={language==='ur'?'rtl':'ltr'}>{language==='ar'?'Arabic reading is coming soon. The verified source will be connected here.':'مستند ماخذ ملنے کے بعد اردو ترجمہ یہاں شامل کیا جائے گا۔'}</p><p>The layout is ready. Continue in English while the source text is being prepared.</p><button className="secondary" onClick={()=>switchLanguage('en')}>Continue in English <ArrowRight size={15}/></button></div>}
 {language!=='en'&&translated&&<p className="translation-credit">{translated.scope} <a target="_blank" rel="noreferrer" href={translated.url}>{translated.source} ↗</a></p>}
 {local.filter(a=>a.type==='note').length>0&&<div className="page-notes"><h3><StickyNote size={17}/> Notes on this page</h3>{local.filter(a=>a.type==='note').map(a=><div key={a.id}><blockquote>{a.text}</blockquote><p>{a.note}</p><button aria-label="Delete note" onClick={()=>remove([a.id])}><X size={15}/></button></div>)}</div>}
 <details className="edition-details"><summary>Source, edition & reading notes</summary><p>{source.title} · {source.edition}. Edited by {source.editor}. {source.publisher}. English text includes the edition’s commentary in source order.</p>{entry.editorialNote&&<p>{entry.editorialNote}</p>}<a href={`${sourceUrl}#page=${entry.pageStart}`} target="_blank" rel="noreferrer">Open original English PDF ↗</a></details>
 <div className="collection-pagination"><button disabled={index===0} onClick={()=>open(collection[index-1])}><ArrowLeft size={16}/> Previous {entry.type.slice(0,-1).toLowerCase()}</button><button disabled={index===collection.length-1} onClick={()=>open(collection[index+1])}>Next {entry.type.slice(0,-1).toLowerCase()} <ArrowRight size={16}/></button></div></div></div>
 {noteDraft&&<div className="modal-backdrop" onClick={()=>setNoteDraft(null)}><section className="note-dialog" role="dialog" aria-modal="true" aria-labelledby="note-title" onClick={e=>e.stopPropagation()}><button className="dialog-close" aria-label="Close note" onClick={()=>setNoteDraft(null)}><X size={20}/></button><div className="eyebrow">PERSONAL NOTE</div><h2 id="note-title">Add your note</h2><blockquote>{noteDraft.map(a=>a.text).join(' ')}</blockquote><label htmlFor="study-note">Your reflection</label><textarea ref={noteRef} id="study-note" value={note} onChange={e=>setNote(e.target.value)} placeholder="What does this passage mean to you?"/><div className="dialog-actions"><button className="secondary" onClick={()=>setNoteDraft(null)}>Cancel</button><button className="primary" disabled={!note.trim()} onClick={()=>{save(noteDraft.map(a=>({...a,type:'note',note:note.trim()})));setNoteDraft(null)}}>Save note <Check size={16}/></button></div></section></div>}
 <ReaderDock entry={entry} sections={sections} current={current} onSection={changeSection} size={size} onSize={n=>{setSize(n);saveStored("nahjul-font-size",n)}} saved={saved.includes(id)} onBookmark={()=>bookmark(entry)} theme={theme} onTheme={onTheme} preferences={preferences} onPreferences={setPreferences} focus={focus} onFocus={setFocus}/>
 </main>;
}
