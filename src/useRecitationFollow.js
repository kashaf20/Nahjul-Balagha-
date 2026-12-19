import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';

// A single animation owns scrolling. The reading area excludes the sticky
// header, the audio transport, and the phone's changing visual viewport.
export default function useRecitationFollow({enabled,playing,lineId,verseRefs,mainRef,seekVersion,follow,layoutKey,blocked}){
 const [suspended,setSuspended]=useState(false);
 const latest=useRef(null),animation=useRef(null),resumeTimer=useRef(null),scheduled=useRef(null),previousSeek=useRef(seekVersion),wasPlaying=useRef(false);
 const revealedOnArrival=useRef(false);
 latest.current={enabled,playing,lineId,follow,blocked,suspended};
 const cancelAnimation=useCallback(()=>{
  if(animation.current){cancelAnimationFrame(animation.current.frame);document.documentElement.style.scrollBehavior=animation.current.previousBehavior;animation.current=null}
  if(scheduled.current!==null){cancelAnimationFrame(scheduled.current);scheduled.current=null}
 },[]);
 const clearResume=useCallback(()=>{clearTimeout(resumeTimer.current);resumeTimer.current=null},[]);
 const targetForLine=useCallback(()=>{
  const element=verseRefs.current.get(latest.current?.lineId)?.querySelector('.recitation-verse');if(!element)return null;
  const viewport=window.visualViewport,viewportTop=viewport?.offsetTop||0,viewportBottom=viewportTop+(viewport?.height||window.innerHeight);
  const header=document.querySelector('.site-header'),headerBottom=header&&getComputedStyle(header).display!=='none'?header.getBoundingClientRect().bottom:viewportTop;
  const player=document.querySelector('.recitation-player'),playerTop=player?.getBoundingClientRect().top??viewportBottom;
  const top=Math.max(viewportTop,headerBottom)+16,bottom=Math.min(viewportBottom,playerTop)-20,available=Math.max(120,bottom-top);
  const verse=element.getBoundingClientRect(),arabic=element.querySelector('.recitation-arabic')?.getBoundingClientRect()||verse;
  let anchor=verse.top+verse.height/2;
  if(verse.height>available)anchor=arabic.height<=available?arabic.top+arabic.height/2:arabic.top+available/2;
  const maximum=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
  return {top:Math.min(maximum,Math.max(0,window.scrollY+anchor-(top+available/2))),available};
 },[verseRefs]);
 const moveToLine=useCallback((instant=false)=>{
  cancelAnimation();if(!latest.current?.enabled||latest.current.blocked)return;
  const destination=targetForLine();if(!destination)return;
  const from=window.scrollY,distance=Math.abs(destination.top-from);
  if(distance<3)return;
  const previousBehavior=document.documentElement.style.scrollBehavior;document.documentElement.style.scrollBehavior='auto';
  const jump=instant||window.matchMedia('(prefers-reduced-motion: reduce)').matches||distance>destination.available*2.5;
  if(jump){window.scrollTo({top:destination.top,behavior:'auto'});document.documentElement.style.scrollBehavior=previousBehavior;return}
  const duration=Math.min(420,Math.max(220,distance*.65)),started=performance.now();
  const state={frame:0,previousBehavior};animation.current=state;
  const tick=now=>{
   if(animation.current!==state)return;
   const target=targetForLine();if(!target){cancelAnimation();return}
   const progress=Math.min(1,(now-started)/duration),eased=1-Math.pow(1-progress,3);
   window.scrollTo({top:from+(target.top-from)*eased,behavior:'auto'});
   if(progress<1)state.frame=requestAnimationFrame(tick);
   else{window.scrollTo({top:target.top,behavior:'auto'});document.documentElement.style.scrollBehavior=previousBehavior;animation.current=null}
  };
  state.frame=requestAnimationFrame(tick);
 },[cancelAnimation,targetForLine]);
 const resume=useCallback(()=>{clearResume();setSuspended(false);moveToLine()},[clearResume,moveToLine]);
 const suspend=useCallback(()=>{
  const state=latest.current;if(!state?.enabled||!state.playing||!state.follow||state.blocked)return;
  cancelAnimation();clearResume();setSuspended(true);
  // A gesture pauses following briefly, rather than disabling it for the rest
  // of the recording. Further gestures restart this grace period.
  resumeTimer.current=setTimeout(()=>{resumeTimer.current=null;setSuspended(false)},3500);
 },[cancelAnimation,clearResume]);
 useLayoutEffect(()=>{
  const explicit=previousSeek.current!==seekVersion,restarted=playing&&!wasPlaying.current;
  previousSeek.current=seekVersion;wasPlaying.current=playing;
  if(!enabled||blocked){cancelAnimation();return}
  // Returning from the mini player must reveal the listening position even
  // when paused or Follow is off. Wait until the fetched text is mounted.
  if(lineId&&!revealedOnArrival.current){revealedOnArrival.current=true;moveToLine(true);return}
  if(explicit||restarted){clearResume();if(suspended)setSuspended(false)}
  if(lineId&&(explicit||(playing&&follow&&(!suspended||restarted))))moveToLine();
 },[enabled,playing,lineId,seekVersion,follow,layoutKey,blocked,suspended,moveToLine,cancelAnimation,clearResume]);
 useEffect(()=>{
  if(!enabled)return;
  const main=mainRef.current;let touch=null;
  const onTouchStart=event=>{const point=event.touches[0];touch=point?{x:point.clientX,y:point.clientY}:null};
  const onTouchMove=event=>{const point=event.touches[0];if(touch&&point&&Math.abs(point.clientY-touch.y)>8&&Math.abs(point.clientY-touch.y)>Math.abs(point.clientX-touch.x))suspend()};
  const onKey=event=>{if(['PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(event.key)&&!event.target.closest('input,select,textarea,[contenteditable="true"]'))suspend()};
  main?.addEventListener('wheel',suspend,{passive:true});main?.addEventListener('touchstart',onTouchStart,{passive:true});main?.addEventListener('touchmove',onTouchMove,{passive:true});window.addEventListener('keydown',onKey);
  return()=>{main?.removeEventListener('wheel',suspend);main?.removeEventListener('touchstart',onTouchStart);main?.removeEventListener('touchmove',onTouchMove);window.removeEventListener('keydown',onKey)};
 },[enabled,mainRef,suspend]);
 useEffect(()=>{
  if(!enabled)return;
  const reposition=()=>{
   const state=latest.current;
   if(!state.playing||!state.follow||state.suspended||state.blocked||animation.current||scheduled.current!==null)return;
   scheduled.current=requestAnimationFrame(()=>{scheduled.current=null;moveToLine()});
  };
  const observer=new ResizeObserver(reposition),element=verseRefs.current.get(lineId);
  [element,document.querySelector('.recitation-player'),document.querySelector('.site-header')].filter(Boolean).forEach(node=>observer.observe(node));
  window.addEventListener('resize',reposition);window.visualViewport?.addEventListener('resize',reposition);window.visualViewport?.addEventListener('scroll',reposition);document.fonts?.addEventListener('loadingdone',reposition);
  return()=>{observer.disconnect();window.removeEventListener('resize',reposition);window.visualViewport?.removeEventListener('resize',reposition);window.visualViewport?.removeEventListener('scroll',reposition);document.fonts?.removeEventListener('loadingdone',reposition)};
 },[enabled,lineId,verseRefs,moveToLine]);
 useEffect(()=>()=>{cancelAnimation();clearResume()},[cancelAnimation,clearResume]);
 return {suspended,resume,cancelAnimation};
}
