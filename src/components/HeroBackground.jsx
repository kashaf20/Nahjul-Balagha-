import React,{useEffect,useRef,useState} from 'react';

const poster=import.meta.env.BASE_URL+'images/library-hero-sunlit.webp';
export default function HeroBackground(){
 const videoRef=useRef(null);
 // Select one download on entry; resizing must not restart or fetch both files.
 const [options]=useState(()=>({mobile:matchMedia('(max-width:700px)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches}));
 const [ready,setReady]=useState(false),[failed,setFailed]=useState(false);
 useEffect(()=>{
  const video=videoRef.current;
  const visibility=()=>{
   if(document.hidden)video.pause();
   else if(!options.reduced)video.play().catch(()=>{});
  };
  document.addEventListener('visibilitychange',visibility);
  return()=>document.removeEventListener('visibilitychange',visibility);
 },[options.reduced]);
 return <div className="home-intro-background">
   <img src={poster} alt="Emerald and gold books beside a sunlit arch, olive branches and a marble pedestal" fetchPriority="high"/>
   <video ref={videoRef} className={ready&&!failed?'hero-video is-ready':'hero-video'} src={import.meta.env.BASE_URL+'video/'+(options.mobile?'library-hero-mobile-v1.mp4':'library-hero-v1.mp4')} poster={poster} autoPlay={!options.reduced} loop muted playsInline preload={options.reduced?'none':'auto'} disablePictureInPicture aria-hidden="true" tabIndex={-1} onLoadedData={()=>setReady(true)} onError={()=>setFailed(true)}/>
  </div>;
}
