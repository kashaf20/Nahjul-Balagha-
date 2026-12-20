import React,{useEffect,useRef,useState} from 'react';
import {Pause,Play} from 'lucide-react';

const poster=import.meta.env.BASE_URL+'images/library-hero-sunlit.webp';
export default function HeroBackground(){
 const videoRef=useRef(null),userPaused=useRef(false);
 // Select one download on entry; resizing must not restart or fetch both files.
 const [options]=useState(()=>({mobile:matchMedia('(max-width:700px)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}));
 const [ready,setReady]=useState(false),[playing,setPlaying]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{
  const video=videoRef.current;
  const visibility=()=>{
   if(document.hidden)video.pause();
   else if(!userPaused.current&&!options.reduced)video.play().catch(()=>{});
  };
  document.addEventListener('visibilitychange',visibility);
  return()=>document.removeEventListener('visibilitychange',visibility);
 },[options.reduced]);
 const toggle=()=>{
  const video=videoRef.current;if(!video)return;
  if(video.paused){userPaused.current=false;video.play().catch(()=>{})}
  else{userPaused.current=true;video.pause()}
 };
 return <>
  <div className="home-intro-background">
   <img src={poster} alt="Emerald and gold books beside a sunlit arch, olive branches and a marble pedestal" fetchPriority="high"/>
   <video ref={videoRef} className={ready&&!failed?'hero-video is-ready':'hero-video'} src={import.meta.env.BASE_URL+'video/'+(options.mobile?'library-hero-mobile-v1.mp4':'library-hero-v1.mp4')} poster={poster} autoPlay={!options.reduced} loop muted playsInline preload={options.reduced?'none':'auto'} disablePictureInPicture aria-hidden="true" tabIndex={-1} onLoadedData={()=>setReady(true)} onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onError={()=>setFailed(true)}/>
  </div>
  {!failed&&<button className="hero-motion-toggle" onClick={toggle} aria-label={playing?'Pause background video':'Play background video'} title={playing?'Pause background video':'Play background video'}>{playing?<Pause size={17}/>:<Play size={17}/>}</button>}
 </>;
}
