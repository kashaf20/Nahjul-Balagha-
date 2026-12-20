import React,{useEffect,useRef} from 'react';
import {Sun,Moon,BookOpen,Contrast,Search,Menu,X,Bookmark,ArrowUpRight} from 'lucide-react';
import Brand from './Brand.jsx';
import {useAccount} from './AccountProvider.jsx';
import {requestStudySignIn} from '../study.js';
export function Appearance({theme,onTheme}){
 return <div className="appearance-switch" role="group" aria-label="Appearance">{[['light',Sun,'Light'],['sepia',BookOpen,'Sepia'],['gray',Contrast,'Gray'],['dark',Moon,'Dark']].map(([value,Icon,label])=><button key={value} aria-label={`${label} theme`} aria-pressed={theme===value} title={`${label} theme`} onClick={()=>onTheme(value)}><Icon size={15}/><span>{label}</span></button>)}</div>;
}
export default function SiteHeader({page,reader,navigate,theme,onTheme,menu,setMenu,onSearch}){
 const toggleRef=useRef(null),panelRef=useRef(null);
 const {user}=useAccount();
 const signIn=()=>{setMenu(false);requestStudySignIn('account')};
 const links=['Home','Sermons','Letters','Sayings','Recitations','Topics','About'];
 useEffect(()=>{
  if(!menu)return;
  const old=document.body.style.overflow;document.body.style.overflow='hidden';
  panelRef.current?.querySelector('button')?.focus();
  const keydown=e=>{
   if(e.key==='Escape'){setMenu(false);toggleRef.current?.focus()}
   if(e.key==='Tab'){
    const items=[...panelRef.current.querySelectorAll('button,a')];const first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  };
  window.addEventListener('keydown',keydown);return()=>{document.body.style.overflow=old;window.removeEventListener('keydown',keydown)};
 },[menu,setMenu]);
 return <><a className="skip-link" href="#main-content">Skip to content</a><header className="site-header"><Brand navigate={navigate} dark={theme==='dark'}/><nav id="main-navigation" aria-label="Main navigation">{links.map(label=><button key={label} className={page===label&&!reader?'active':''} onClick={()=>navigate(label)}>{label}</button>)}<button className="pdf-nav" onClick={()=>navigate('Source book')}><BookOpen size={16}/>Book PDFs</button></nav><div className="header-actions">{!user&&<button className="header-signin" onClick={signIn}>Sign in</button>}<button aria-label="Search library" title="Search (/)" onClick={onSearch}><Search size={20}/></button><button className="profile-link" aria-label="My profile and saved study" title="Saved & history" onClick={()=>navigate('Profile')}><Bookmark size={19}/></button><Appearance theme={theme} onTheme={onTheme}/><button ref={toggleRef} className="mobile-menu" aria-label={menu?'Close navigation':'Open navigation'} aria-expanded={menu} aria-controls="mobile-navigation" onClick={()=>setMenu(!menu)}>{menu?<X size={21}/>:<Menu size={21}/>}</button></div></header>
 {menu&&<div className="navigation-overlay" onClick={()=>setMenu(false)}><aside className="navigation-drawer" id="mobile-navigation" ref={panelRef} role="dialog" aria-modal="true" aria-label="Navigation menu" onClick={e=>e.stopPropagation()}><div className="drawer-brand"><Brand navigate={navigate} dark={theme==='dark'}/><button aria-label="Close menu" onClick={()=>{setMenu(false);toggleRef.current?.focus()}}><X/></button></div><button className="drawer-search" onClick={()=>{setMenu(false);onSearch()}}><Search size={18}/>Search the collection…<kbd>/</kbd></button><nav aria-label="Main navigation">{[...links,'Source book','Profile'].map(label=><button key={label} className={page===label?'active':''} onClick={()=>navigate(label)}>{label==='Profile'?'Saved & history':label==='Source book'?'Book PDFs':label}<ArrowUpRight size={17}/></button>)}</nav>{!user&&<button className="drawer-signin primary" onClick={signIn}>Sign in / create account<ArrowUpRight size={17}/></button>}<div className="drawer-appearance"><p>Appearance</p><Appearance theme={theme} onTheme={onTheme}/></div><p className="drawer-footnote">A little reading. A lasting reflection.</p></aside></div>}</>;
}
