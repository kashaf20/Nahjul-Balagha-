import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowUp,ArrowUpRight,X} from 'lucide-react';
import source from './data/source.json';
import SourceBook from './SourceBook.jsx';
import Reader from './components/Reader.jsx';
import Brand,{BrandLogo} from './components/Brand.jsx';
import HomePage from './components/HomePage.jsx';
import AboutPage from './components/AboutPage.jsx';
import Profile from './components/Profile.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import GlobalSearch from './components/GlobalSearch.jsx';
import LibraryPage from './components/LibraryPage.jsx';
import Recitations from './components/Recitations.jsx';
import RecitationPlayer from './components/RecitationPlayer.jsx';
import {getRecitation,recitationForDestination} from './recitation.js';
import {RecitationAudioProvider} from './components/RecitationAudio.jsx';
import AccountProvider,{useAccount} from './components/AccountProvider.jsx';
import StudyLoginPrompt from './components/StudyLoginPrompt.jsx';
import {readStored,saveStored,annotationKey,contentId} from './study.js';
import {getTheme,matches} from './experience.js';
import './professional.css';
import './reference.css';
import './recitations.css';
import './account.css';
import './login-prompt.css';
import './reader-guide.css';

const routes={sermons:'Sermons',letters:'Letters',sayings:'Sayings',topics:'Topics',about:'About',search:'Search',bookmarks:'Bookmarks',profile:'Profile',source:'Source book',recitations:'Recitations'};
const routePage=()=>routes[window.location.hash.split('/')[1]]||'Home';
const routeReader=entries=>{const parts=window.location.hash.split('/');return entries.find(entry=>entry.type.toLowerCase()===parts[1]&&String(entry.number)===parts[2])||null};
const routeRecitationDetail=()=>window.location.hash.split('/')[1]==='recitations'?getRecitation(window.location.hash.split('/')[2])?.id||null:null;
const pdfUrl=import.meta.env.BASE_URL+source.pdfUrl;

function App({entries}){
 const [recitationDetail,setRecitationDetail]=useState(routeRecitationDetail);
 const [page,setPage]=useState(routePage),[reader,setReader]=useState(()=>routeReader(entries));
 const [theme,setTheme]=useState(getTheme),[saved,setSaved]=useState(()=>readStored('bookmarks',[]));
 const [query,setQuery]=useState(''),[topic,setTopic]=useState('All'),[listPage,setListPage]=useState(1);
 const [sourcePage,setSourcePage]=useState(Number(window.location.hash.split('/')[2])||1);
 const [menu,setMenu]=useState(false),[searchOpen,setSearchOpen]=useState(false),[help,setHelp]=useState(false),[showTop,setShowTop]=useState(false);
 const [annotations,setAnnotations]=useState(()=>{const value=readStored(annotationKey,[]);return Array.isArray(value)?value:[]});
 const [translations,setTranslations]=useState({}),[initialAnnotation,setInitialAnnotation]=useState(null),[storageError,setStorageError]=useState('');
 useEffect(()=>{const restore=event=>{if(event.detail.keys.includes('bookmarks'))setSaved(readStored('bookmarks',[]));if(event.detail.keys.includes(annotationKey))setAnnotations(readStored(annotationKey,[]))};window.addEventListener('study:restored',restore);return()=>window.removeEventListener('study:restored',restore)},[]);
 useEffect(()=>{fetch(import.meta.env.BASE_URL+'data/translations.json').then(r=>r.ok?r.json():{}).then(setTranslations).catch(()=>{})},[]);
 useEffect(()=>{
  const sync=()=>{setRecitationDetail(routeRecitationDetail());setPage(routePage());setReader(routeReader(entries));setInitialAnnotation(null);if(routePage()==='Source book')setSourcePage(Number(window.location.hash.split('/')[2])||1);setQuery('');setTopic('All');setListPage(1);setMenu(false);window.scrollTo(0,0)};
  window.addEventListener('hashchange',sync);return()=>window.removeEventListener('hashchange',sync);
 },[entries]);
 useEffect(()=>{
  const keyboard=e=>{
   if(e.key==='Escape'){setHelp(false);return}
   if(e.target.closest('input,textarea,select,[contenteditable="true"]')||document.querySelector('[role="dialog"]'))return;
   if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key==='k')){e.preventDefault();setMenu(false);setSearchOpen(true)}
   if(e.key==='?'){e.preventDefault();setHelp(true)}
  };
  const scroll=()=>setShowTop(window.scrollY>600);
  window.addEventListener('keydown',keyboard);window.addEventListener('scroll',scroll,{passive:true});
  return()=>{window.removeEventListener('keydown',keyboard);window.removeEventListener('scroll',scroll)};
 },[]);
 const onTheme=value=>{setTheme(value);document.documentElement.style.backgroundColor={light:'#fff',sepia:'#f7efdf',gray:'#dedee1',dark:'#101012'}[value];try{localStorage.setItem('theme',value)}catch{}};
 const updateAnnotations=updater=>setAnnotations(previous=>{const next=typeof updater==='function'?updater(previous):updater;if(!saveStored(annotationKey,next))setStorageError('Device storage is full or unavailable. Export your saved study before leaving this page.');return next});
 const navigate=destination=>{
  const recitation=recitationForDestination(destination);
  const pdfPage=readStored('nahjul-source-progress',{}).page||1;if(destination==='Source book')setSourcePage(pdfPage);
  window.history.replaceState({},'','#/'+(recitation?'recitations/'+(recitation.slug||recitation.id):destination==='Source book'?'source/'+pdfPage:destination.toLowerCase()));
  setRecitationDetail(recitation?.id||null);setPage(recitation?'Recitations':destination);setReader(null);setInitialAnnotation(null);setQuery('');setTopic('All');setListPage(1);setMenu(false);setSearchOpen(false);window.scrollTo(0,0);
 };
 const open=(entry,annotation=null)=>{
  setInitialAnnotation(annotation);setReader(entry);setSearchOpen(false);setMenu(false);
  saveStored('lastRead',contentId(entry));
  const section=annotation?annotation.section:readStored('nahjul-reader-progress-v1',{})[contentId(entry)]?.section||0;
  window.history.replaceState({},'',`#/${entry.type.toLowerCase()}/${entry.number}${section?'/'+(section+1):''}`);window.scrollTo(0,0);
 };
 const bookmark=entry=>{const id=contentId(entry);const next=saved.includes(id)?saved.filter(key=>key!==id):[...saved,id];setSaved(next);saveStored('bookmarks',next)};
 const results=reader?[]:entries.filter(entry=>(['Search','Topics','Bookmarks','Home'].includes(page)||entry.type===page)&&(page!=='Bookmarks'||saved.includes(contentId(entry)))&&(topic==='All'||entry.topics.includes(topic))&&matches(entry,query));
 const onSource=number=>{setSourcePage(number);setReader(null);setPage('Source book');window.history.replaceState({},'',`#/source/${number}`);window.scrollTo(0,0)};
 return <div className={'app '+theme}>
  <SiteHeader page={page} reader={reader} navigate={navigate} theme={theme} onTheme={onTheme} menu={menu} setMenu={setMenu} onSearch={()=>setSearchOpen(true)}/>
  {reader?<Reader key={contentId(reader)} entry={reader} entries={entries} annotations={annotations} updateAnnotations={updateAnnotations} saved={saved} bookmark={bookmark} navigate={navigate} open={open} translations={translations} initialAnnotation={initialAnnotation} onSource={onSource} theme={theme} onTheme={onTheme}/>
   :page==='Profile'?<Profile entries={entries} annotations={annotations} updateAnnotations={updateAnnotations} saved={saved} bookmark={bookmark} navigate={navigate} open={open}/>
   :page==='Recitations'?<Recitations key={recitationDetail||'index'} detail={recitationDetail} navigate={navigate}/>
   :page==='Source book'?<SourceBook key={sourcePage} initialPage={sourcePage} navigate={navigate}/>
   :page==='Home'?<HomePage entries={entries} saved={saved} annotations={annotations} navigate={navigate} open={open} bookmark={bookmark} onSearch={value=>{navigate('Search');setQuery(value)}} onTopic={value=>{navigate('Topics');setTopic(value)}}/>
   :page==='About'?<AboutPage navigate={navigate}/>
   :<LibraryPage page={page} results={results} query={query} setQuery={setQuery} topic={topic} setTopic={setTopic} listPage={listPage} setListPage={setListPage} navigate={navigate} open={open} saved={saved} bookmark={bookmark}/>}
  {storageError&&<div className="storage-error" role="alert">{storageError}</div>}
  <StudyLoginPrompt reading={Boolean(reader||page==='Source book'||recitationDetail)} readerType={reader?.type}/>
  <footer className="container site-footer"><div className="footer-top"><div className="footer-brand"><Brand navigate={navigate} dark priority={false}/><p>The sermons, letters and sayings of Imam Ali (AS). A timeless collection, open for everyone to explore.</p></div><div className="footer-link-group"><h2>Explore</h2>{['Sermons','Letters','Sayings','Topics'].map(name=><button key={name} onClick={()=>navigate(name)}>{name}</button>)}<button onClick={()=>navigate('Recitations')}>Recitations</button><button onClick={()=>navigate('Source book')}>Book PDF<ArrowUpRight size={12}/></button></div><div className="footer-link-group"><h2>Your library</h2><button onClick={()=>navigate('About')}>About & sources</button><button onClick={()=>navigate('Bookmarks')}>My bookmarks{saved.length>0?` (${saved.length})`:''}</button><button onClick={()=>navigate('Profile')}>My profile & saved study</button><button onClick={()=>setSearchOpen(true)}>Search library</button><button onClick={()=>setHelp(true)}>Keyboard shortcuts<kbd>?</kbd></button></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Nahjul Balagha Digital Library</span><span>Read freely. Reflect deeply. Return often.</span></div><p className="footer-source-note">English text from the supplied edition. Read the original PDF alongside the extracted text for source verification.</p></footer>
  <RecitationPlayer theme={theme} onTheme={onTheme} viewedTrackId={page==="Recitations"&&!reader?recitationDetail:null} onOpen={navigate}/>
  {showTop&&<button className="back-to-top" aria-label="Back to top" onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}><ArrowUp size={20}/></button>}
  {searchOpen&&<GlobalSearch entries={entries} onClose={()=>setSearchOpen(false)} open={open} navigate={navigate}/>}
  {help&&<div className="search-backdrop" onClick={()=>setHelp(false)}><section className="keyboard-help" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" onClick={e=>e.stopPropagation()}><div><h2>Keyboard shortcuts</h2><button aria-label="Close shortcuts" autoFocus onClick={()=>setHelp(false)}><X size={20}/></button></div>{[['Search the collection','/'],['Reader settings','A'],['Contents','C'],['Save this passage','S'],['Bigger / smaller text','+ / −'],['Previous / next page','← / →'],['Close a panel','Esc']].map(([label,keys])=><p key={label}>{label}<kbd>{keys}</kbd></p>)}</section></div>}
 </div>;
}
let cachedEntries=null;
function LibraryRoot(){
 const [entries,setEntries]=useState(cachedEntries),[error,setError]=useState(false);
 useEffect(()=>{if(cachedEntries)return;const controller=new AbortController();fetch(import.meta.env.BASE_URL+'data/library.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Load failed');return r.json()}).then(value=>{cachedEntries=value;setEntries(value)}).catch(e=>{if(e.name!=='AbortError')setError(true)});return()=>controller.abort()},[]);
 if(!entries)return <main className={'app loading-library '+getTheme()} role="status"><BrandLogo dark={getTheme()==='dark'}/><h1 className="sr-only">Nahjul Balagha</h1><p>{error?'The library could not be loaded. Please refresh to retry.':'Opening the collection…'}</p>{error&&<a href={pdfUrl}>Read the original PDF</a>}</main>;
 return <RecitationAudioProvider><App entries={entries}/></RecitationAudioProvider>;
}
function AccountLibrary(){const {scope}=useAccount();return <LibraryRoot key={scope}/>}
createRoot(document.getElementById('root')).render(<AccountProvider><AccountLibrary/></AccountProvider>);
