import {useLayoutEffect} from 'react';
import {getRecitation} from './recitation.js';

// Docked settings and lyrics each get their own scrollbar. Preserve the same
// reading position when moving between document and column scrolling.
export default function useRecitationSidebar(mainRef,enabled,trackId){
 useLayoutEffect(()=>{
  if(!enabled)return;
  const breakpoint=window.matchMedia('(min-width:900px)');let release=null;
  const sync=()=>{
   if(!breakpoint.matches){release?.();release=null;return}
   if(release)return;
   const main=mainRef.current;if(!main)return;
   const header=document.querySelector('.site-header');
   const headerBottom=header&&getComputedStyle(header).display!=='none'?header.getBoundingClientRect().bottom:0;
   const previousTop=main.getBoundingClientRect().top,documentTop=previousTop+window.scrollY;
   main.dataset.settingsScroll='true';
   main.scrollTop=Math.max(0,headerBottom-previousTop);
   release=()=>{
    const position=main.scrollTop;delete main.dataset.settingsScroll;
    const route=window.location.hash.split('/');
    if(route[1]==='recitations'&&getRecitation(route[2])?.id===trackId){
     window.scrollTo({top:Math.max(0,documentTop+position-headerBottom),behavior:'instant'});
    }
   };
  };
  sync();breakpoint.addEventListener('change',sync);
  return()=>{breakpoint.removeEventListener('change',sync);release?.()};
 },[enabled,mainRef,trackId]);
}
