import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {ashura,activeCueAt,recitationDefaults} from '../recitation.js';
import {readStored,saveStored} from '../study.js';
const AudioContext=createContext(null);
const progressKey='nahjul-ashura-progress-v1',preferencesKey='nahjul-recitation-preferences-v1';
export const useRecitation=()=>useContext(AudioContext);
export function RecitationAudioProvider({children}){
 const [data,setData]=useState(null),[selected,setSelected]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [playing,setPlaying]=useState(false),[time,setTime]=useState(0),[duration,setDuration]=useState(ashura.duration),[buffering,setBuffering]=useState(false);
 const [preferences,setPreferences]=useState(()=>({...recitationDefaults,...readStored(preferencesKey,{})}));
 const [rate,setRateState]=useState(()=>{const value=readStored('nahjul-recitation-rate',1);return [.5,.75,1,1.25,1.5,2].includes(value)?value:1});
 const [volume,setVolumeState]=useState(()=>Math.max(0,Math.min(1,Number(readStored('nahjul-recitation-volume',1))))),[muted,setMuted]=useState(false);
 const [settingsOpen,setSettingsOpen]=useState(false),[focus,setFocus]=useState(false),[seekVersion,setSeekVersion]=useState(0);
 const audioRef=useRef(null),dataRef=useRef(null),promiseRef=useRef(null),preferencesRef=useRef(preferences),loopLine=useRef(0),lastWrite=useRef(0);
 const pendingTime=useRef(Math.max(0,Math.min(ashura.duration-1,Number(readStored(progressKey,{time:0}).time)||0))),restored=useRef(false);
 const persist=useCallback(()=>{const audio=audioRef.current;if(audio&&restored.current)saveStored(progressKey,{time:audio.ended?0:audio.currentTime,updatedAt:new Date().toISOString()})},[]);
 const ensureData=useCallback(()=>{
  setSelected(true);
  if(dataRef.current)return Promise.resolve(dataRef.current);
  if(promiseRef.current)return promiseRef.current;
  setLoading(true);setError('');
  promiseRef.current=fetch(import.meta.env.BASE_URL+ashura.data).then(response=>{if(!response.ok)throw Error('Text unavailable');return response.json()}).then(value=>{
   if(!Array.isArray(value.lines)||!value.lines.length||value.lines.some(line=>!Number.isFinite(line.start)))throw Error('Timing unavailable');
   dataRef.current=value;setData(value);setLoading(false);return value;
  }).catch(()=>{setLoading(false);setError('The recitation text could not be loaded. Please try again.');return null}).finally(()=>{promiseRef.current=null});
  return promiseRef.current;
 },[]);
 const seek=useCallback(value=>{
  const audio=audioRef.current,target=Math.max(0,Math.min(Number(value)||0,Number.isFinite(audio?.duration)?audio.duration:ashura.duration));
  pendingTime.current=target;if(audio?.readyState>=1){audio.currentTime=target;restored.current=true}
  setTime(target);setSeekVersion(version=>version+1);
  const index=activeCueAt(dataRef.current?.lines||[],target);if(index>=0)loopLine.current=index;
  persist();
 },[persist]);
 const play=useCallback(()=>{
  ensureData();setError('');const audio=audioRef.current;if(!audio)return;
  if(audio.ended)seek(0);
  const promise=audio.play();promise?.catch(()=>{setBuffering(false);setError('Audio could not start. Tap Play to try again.')});
 },[ensureData,seek]);
 const pause=useCallback(()=>{audioRef.current?.pause();persist()},[persist]);
 const playLine=useCallback((index,shouldPlay=true)=>{
  const lines=dataRef.current?.lines||[],line=lines[Math.max(0,Math.min(lines.length-1,index))];if(!line)return;
  seek(line.start);if(shouldPlay)play();
 },[seek,play]);
 const updatePreferences=useCallback(changes=>setPreferences(previous=>{const next={...previous,...changes};preferencesRef.current=next;saveStored(preferencesKey,next);if(changes.repeat==='line'){const lines=dataRef.current?.lines||[],now=audioRef.current?.currentTime||0;loopLine.current=now>=lines.at(-1)?.end?lines.length-1:Math.max(0,activeCueAt(lines,now));}return next}),[]);
 const setRate=useCallback(value=>{setRateState(value);saveStored('nahjul-recitation-rate',value)},[]);
 const setVolume=useCallback(value=>{const next=Math.max(0,Math.min(1,value));setVolumeState(next);setMuted(next===0);saveStored('nahjul-recitation-volume',next)},[]);
 useEffect(()=>{if(audioRef.current)audioRef.current.playbackRate=rate},[rate]);
 useEffect(()=>{if(audioRef.current){audioRef.current.volume=volume;audioRef.current.muted=muted}},[volume,muted]);
 useEffect(()=>{if(audioRef.current)audioRef.current.loop=preferences.repeat==='all'},[preferences.repeat]);
 const syncTime=useCallback(()=>{
  const audio=audioRef.current;if(!audio)return;
  const line=dataRef.current?.lines[loopLine.current];
  if(preferencesRef.current.repeat==='line'&&line&&audio.currentTime>=line.end-.025&&!audio.paused){audio.currentTime=line.start}
  setTime(audio.currentTime);
  if(Date.now()-lastWrite.current>3000){lastWrite.current=Date.now();persist()}
 },[persist]);
 useEffect(()=>{
  if(!playing)return;let frame,last=0;
  const tick=now=>{if(now-last>=80){syncTime();last=now}frame=requestAnimationFrame(tick)};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[playing,syncTime]);
 useEffect(()=>{const visibility=()=>{if(document.hidden)persist()};window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',visibility);return()=>{persist();window.removeEventListener('pagehide',persist);document.removeEventListener('visibilitychange',visibility)}},[persist]);
 const onMetadata=()=>{const audio=audioRef.current;if(Number.isFinite(audio.duration))setDuration(audio.duration);if(!restored.current){audio.currentTime=pendingTime.current;setTime(pendingTime.current);restored.current=true}audio.playbackRate=rate;audio.volume=volume;audio.muted=muted};
 const activeIndex=useMemo(()=>activeCueAt(data?.lines||[],time),[data,time]);
 const value=useMemo(()=>({data,selected,loading,error,playing,time,duration,buffering,preferences,rate,volume,muted,activeIndex,settingsOpen,focus,seekVersion,audioRef,ensureData,play,pause,seek,playLine,updatePreferences,setRate,setVolume,setMuted,setSettingsOpen,setFocus}),[data,selected,loading,error,playing,time,duration,buffering,preferences,rate,volume,muted,activeIndex,settingsOpen,focus,seekVersion,ensureData,play,pause,seek,playLine,updatePreferences,setRate,setVolume]);
 return <AudioContext.Provider value={value}>{children}<audio id="recitation-audio" ref={audioRef} src={import.meta.env.BASE_URL+ashura.audio} preload={selected?'metadata':'none'} onLoadedMetadata={onMetadata} onTimeUpdate={syncTime} onPlay={()=>setPlaying(true)} onPlaying={()=>{setPlaying(true);setBuffering(false);setError('')}} onPause={()=>{setPlaying(false);setBuffering(false);persist()}} onWaiting={()=>setBuffering(true)} onCanPlay={()=>setBuffering(false)} onSeeked={syncTime} onEnded={()=>{setPlaying(false);setBuffering(false);persist()}} onError={()=>{if(selected){setPlaying(false);setBuffering(false);setError('The audio is unavailable. Check your connection and try again.')}}}/></AudioContext.Provider>;
}
