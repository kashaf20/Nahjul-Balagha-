import React,{createContext,useCallback,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {flushSync} from 'react-dom';
import {ashura,getRecitation,progressKeyFor,activeCueAt,repeatCueAt,recitationDefaults} from '../recitation.js';
import {readStored,saveStored,getStudyOwner,flushStudy} from '../study.js';
const AudioContext=createContext(null);
const preferencesKey='nahjul-recitation-preferences-v1';
export const useRecitation=()=>useContext(AudioContext);
export function RecitationAudioProvider({children}){
 const ownerRef=useRef(getStudyOwner());
 const interacted=useRef(false);
 const [data,setData]=useState(null),[selected,setSelected]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [track,setTrack]=useState(ashura);
 const [activeOpening,setActiveOpening]=useState(false),openingRef=useRef(false);
 const [playing,setPlaying]=useState(false),[time,setTime]=useState(0),[duration,setDuration]=useState(ashura.duration),[buffering,setBuffering]=useState(false),[activeIndex,setActiveIndex]=useState(-1);
 const [preferences,setPreferences]=useState(()=>({...recitationDefaults,...readStored(preferencesKey,{})}));
 const [rate,setRateState]=useState(()=>{const value=readStored('nahjul-recitation-rate',1);return [.5,.75,1,1.25,1.5,2].includes(value)?value:1});
 const [volume,setVolumeState]=useState(()=>Math.max(0,Math.min(1,Number(readStored('nahjul-recitation-volume',1))))),[muted,setMuted]=useState(false);
 const [settingsOpen,setSettingsOpen]=useState(false),[focus,setFocus]=useState(false),[seekVersion,setSeekVersion]=useState(0);
 const audioRef=useRef(null),dataRef=useRef(null),cache=useRef(new Map()),promises=useRef(new Map()),trackRef=useRef(null),preferencesRef=useRef(preferences),loopLine=useRef(0),lastWrite=useRef(0);
 const activeRef=useRef(-1),displayTime=useRef(0);
 const pendingTime=useRef(0),restored=useRef(false);
 const persist=useCallback(()=>{if(getStudyOwner()!==ownerRef.current)return;const audio=audioRef.current;if(audio&&restored.current&&trackRef.current){const updatedAt=new Date().toISOString();saveStored(progressKeyFor(trackRef.current.id),{time:audio.ended?0:audio.currentTime,updatedAt});if(!audio.paused||audio.currentTime>0)saveStored('nahjul-last-recitation',{id:trackRef.current.id,updatedAt})}},[]);
 const updateActive=useCallback(position=>{
  const next=activeCueAt(dataRef.current?.lines||[],position),opening=dataRef.current?.opening;
  const inOpening=Boolean(opening&&position>=opening.start&&position<opening.end);
  if(next!==activeRef.current||inOpening!==openingRef.current){activeRef.current=next;openingRef.current=inOpening;flushSync(()=>{setActiveIndex(next);setActiveOpening(inOpening)})}
 },[]);
 const loadData=useCallback((id=ashura.id)=>{
  const target=getRecitation(id);if(!target)return Promise.resolve(null);
  if(cache.current.has(id))return Promise.resolve(cache.current.get(id));
  if(promises.current.has(id))return promises.current.get(id);
  const promise=fetch(import.meta.env.BASE_URL+target.data,{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('Text unavailable');return response.json()}).then(value=>{
   if(!Array.isArray(value.lines)||!value.lines.length||value.lines.some(line=>!Number.isFinite(line.start)))throw Error('Timing unavailable');
   cache.current.set(id,value);return value;
  }).catch(()=>null).finally(()=>promises.current.delete(id));
  promises.current.set(id,promise);return promise;
 },[]);
 const activate=useCallback((id=ashura.id)=>{
  const target=getRecitation(id);if(!target)return;
  setSelected(true);
  if(trackRef.current?.id===id)return;
  const audio=audioRef.current;audio.pause();persist();restored.current=false;trackRef.current=target;setTrack(target);
  interacted.current=false;
  dataRef.current=cache.current.get(id)||null;setData(dataRef.current);setLoading(!dataRef.current);setError('');setPlaying(false);setBuffering(false);setFocus(false);loopLine.current=0;
  pendingTime.current=Math.max(0,Math.min(target.duration-1,Number(readStored(progressKeyFor(id),{time:0}).time)||0));
  displayTime.current=pendingTime.current;setTime(pendingTime.current);setDuration(target.duration);updateActive(pendingTime.current);setSeekVersion(v=>v+1);
  audio.src=import.meta.env.BASE_URL+target.audio;audio.preload='metadata';audio.load();
  loadData(id).then(value=>{if(trackRef.current?.id!==id)return;dataRef.current=value;setData(value);loopLine.current=repeatCueAt(value,restored.current?audio.currentTime:pendingTime.current);setLoading(false);if(!value)setError('The recitation text could not be loaded. Please try again.');updateActive(restored.current?audio.currentTime:pendingTime.current)});
 },[loadData,persist,updateActive]);
 const ensureData=useCallback((id=ashura.id)=>{
  if(!trackRef.current)activate(id);
  return loadData(id).then(value=>{if(trackRef.current?.id===id&&value&&dataRef.current!==value){dataRef.current=value;setData(value);setLoading(false);setError('');updateActive(restored.current?audioRef.current.currentTime:pendingTime.current)}return value});
 },[activate,loadData,updateActive]);
 const seek=useCallback(value=>{
  interacted.current=true;
  const audio=audioRef.current,target=Math.max(0,Math.min(Number(value)||0,Number.isFinite(audio?.duration)?audio.duration:trackRef.current?.duration||ashura.duration));
  pendingTime.current=target;if(audio?.readyState>=1){audio.currentTime=target;restored.current=true}
  displayTime.current=target;setTime(target);updateActive(target);setSeekVersion(version=>version+1);
  loopLine.current=repeatCueAt(dataRef.current,target);
  persist();
 },[persist,updateActive]);
 const play=useCallback((id)=>{
  const requested=typeof id==='string'?id:trackRef.current?.id||ashura.id;activate(requested);setError('');const audio=audioRef.current;if(!audio)return;
  interacted.current=true;
  if(audio.ended)seek(0);
  const promise=audio.play();promise?.catch(error=>{if(error.name==='AbortError'||trackRef.current?.id!==requested)return;setBuffering(false);setError('Audio could not start. Tap Play to try again.')});
 },[activate,seek]);
 const pause=useCallback(()=>{audioRef.current?.pause();persist();flushStudy()},[persist]);
 const playLine=useCallback((index,shouldPlay=true,id=trackRef.current?.id||ashura.id)=>{
  activate(id);const lines=dataRef.current?.lines||[],line=index===-1&&dataRef.current?.opening?dataRef.current.opening:lines[Math.max(0,Math.min(lines.length-1,index))];if(!line||line.spoken===false)return;
  seek(line.start);if(shouldPlay)play();
 },[activate,seek,play]);
 const dismiss=useCallback(()=>{audioRef.current?.pause();persist();setSelected(false);setSettingsOpen(false);setFocus(false)},[persist]);
 const updatePreferences=useCallback(changes=>setPreferences(previous=>{const next={...previous,...changes};preferencesRef.current=next;saveStored(preferencesKey,next);if(changes.repeat==='line'){loopLine.current=repeatCueAt(dataRef.current,audioRef.current?.currentTime||0);}return next}),[]);
 const setRate=useCallback(value=>{setRateState(value);saveStored('nahjul-recitation-rate',value)},[]);
 const setVolume=useCallback(value=>{const next=Math.max(0,Math.min(1,value));setVolumeState(next);setMuted(next===0);saveStored('nahjul-recitation-volume',next)},[]);
 useEffect(()=>{if(audioRef.current)audioRef.current.playbackRate=rate},[rate]);
 useEffect(()=>{if(audioRef.current){audioRef.current.volume=volume;audioRef.current.muted=muted}},[volume,muted]);
 useEffect(()=>{if(audioRef.current)audioRef.current.loop=preferences.repeat==='all'},[preferences.repeat]);
 const syncTime=useCallback((force=false)=>{
  const audio=audioRef.current;if(!audio)return;
  const line=loopLine.current===-1?dataRef.current?.opening:dataRef.current?.lines[loopLine.current];
  if(preferencesRef.current.repeat==='line'&&line&&audio.currentTime>=line.end-.025&&!audio.paused){audio.currentTime=line.start}
  const position=audio.currentTime;
  // Cue changes are checked every animation frame. Only the elapsed-time label
  // is throttled; it must not delay a lyric boundary at higher playback rates.
  updateActive(position);
  if(force||audio.paused||Math.abs(position-displayTime.current)>=.10){displayTime.current=position;setTime(position)}
  if(Date.now()-lastWrite.current>3000){lastWrite.current=Date.now();persist()}
 },[persist,updateActive]);
 useEffect(()=>{
  if(!playing)return;let frame;
  const tick=()=>{syncTime();frame=requestAnimationFrame(tick)};
  frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame);
 },[playing,syncTime]);
 useEffect(()=>{const visibility=()=>{if(document.hidden)persist();else syncTime(true)};window.addEventListener('pagehide',persist);document.addEventListener('visibilitychange',visibility);return()=>{persist();window.removeEventListener('pagehide',persist);document.removeEventListener('visibilitychange',visibility)}},[persist,syncTime]);
 useEffect(()=>{const before=()=>{audioRef.current?.pause();persist()};window.addEventListener('study:before-account-change',before);return()=>window.removeEventListener('study:before-account-change',before)},[persist]);
 useEffect(()=>{
  const restore=event=>{
   const keys=event.detail.keys;
   if(keys.includes(preferencesKey)){const next={...recitationDefaults,...readStored(preferencesKey,{})};preferencesRef.current=next;setPreferences(next)}
   if(keys.includes('nahjul-recitation-rate'))setRateState(readStored('nahjul-recitation-rate',1));
   if(keys.includes('nahjul-recitation-volume'))setVolumeState(readStored('nahjul-recitation-volume',1));
   const audio=audioRef.current,target=trackRef.current;
   if(target&&keys.includes(progressKeyFor(target.id))&&audio.paused&&!interacted.current){
    const position=Math.max(0,Math.min(target.duration-1,Number(readStored(progressKeyFor(target.id),{time:0}).time)||0));
    pendingTime.current=position;displayTime.current=position;setTime(position);updateActive(position);setSeekVersion(v=>v+1);
    if(audio.readyState>=1){audio.currentTime=position;restored.current=true}
   }
  };
  window.addEventListener('study:restored',restore);return()=>window.removeEventListener('study:restored',restore);
 },[updateActive]);
 const onMetadata=()=>{const audio=audioRef.current;if(Number.isFinite(audio.duration))setDuration(audio.duration);if(!restored.current){audio.currentTime=pendingTime.current;displayTime.current=pendingTime.current;setTime(pendingTime.current);updateActive(pendingTime.current);loopLine.current=repeatCueAt(dataRef.current,pendingTime.current);restored.current=true}audio.playbackRate=rate;audio.volume=volume;audio.muted=muted};
 const value=useMemo(()=>({activeOpening,track,data,selected,loading,error,playing,time,duration,buffering,preferences,rate,volume,muted,activeIndex,settingsOpen,focus,seekVersion,audioRef,ensureData,loadData,play,pause,seek,playLine,dismiss,updatePreferences,setRate,setVolume,setMuted,setSettingsOpen,setFocus}),[activeOpening,track,data,selected,loading,error,playing,time,duration,buffering,preferences,rate,volume,muted,activeIndex,settingsOpen,focus,seekVersion,ensureData,loadData,play,pause,seek,playLine,dismiss,updatePreferences,setRate,setVolume]);
 return <AudioContext.Provider value={value}>{children}<audio id="recitation-audio" ref={audioRef} preload={selected?'metadata':'none'} onLoadedMetadata={onMetadata} onTimeUpdate={syncTime} onPlay={()=>setPlaying(true)} onPlaying={()=>{setPlaying(true);setBuffering(false);setError('')}} onPause={()=>{setPlaying(false);setBuffering(false);persist()}} onWaiting={()=>setBuffering(true)} onCanPlay={()=>setBuffering(false)} onSeeking={syncTime} onSeeked={syncTime} onRateChange={syncTime} onEnded={()=>{setPlaying(false);setBuffering(false);persist()}} onError={()=>{if(selected){setPlaying(false);setBuffering(false);setError('The audio is unavailable. Check your connection and try again.')}}}/></AudioContext.Provider>;
}
