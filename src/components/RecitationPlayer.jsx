import React,{memo,useEffect,useRef,useState} from 'react';
import {Play,Pause,ChevronLeft,ChevronRight,Repeat,Repeat1,Volume2,VolumeX,Settings2,LoaderCircle,Headphones,ChevronUp,ChevronDown,X,ArrowDownToLine} from 'lucide-react';
import {useRecitation} from './RecitationAudio.jsx';
import {formatAudioTime} from '../recitation.js';
import RecitationSettings from './RecitationSettings.jsx';

const RecitationWaveform=memo(function RecitationWaveform({samples}){
 return <svg className="recitation-waveform" viewBox="0 0 600 12" preserveAspectRatio="none" aria-hidden="true">{samples.map((height,index)=><path key={index} d={`M${index*600/samples.length},6v${Math.max(1,height*5)}M${index*600/samples.length},6v-${Math.max(1,height*5)}`}/>)}</svg>;
});

export default function RecitationPlayer({theme,onTheme,onOpen,viewedTrackId}){
 const audio=useRecitation(),[popover,setPopover]=useState(null),player=useRef(null);
 const [expanded,setExpanded]=useState(false);
 const {activeOpening,track,selected,data,playing,time,duration,activeIndex,preferences,play,pause,seek,playLine,setSettingsOpen,settingsOpen,buffering,error}=audio;
 useEffect(()=>{
  if(!popover)return;
  const close=e=>{if(!player.current?.contains(e.target))setPopover(null)};
  const key=e=>{if(e.key==='Escape')setPopover(null)};
  document.addEventListener('pointerdown',close);document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key)};
 },[popover]);
 const detail=viewedTrackId===track.id;
 useEffect(()=>{setExpanded(false);setPopover(null);if(!detail)setSettingsOpen(false)},[detail,track.id,setSettingsOpen]);
 if(!selected)return null;
 const openTrack=()=>onOpen(track.destination);
 const playIcon=buffering&&playing?<LoaderCircle className="recitation-spinner" size={20}/>:playing?<Pause size={20} fill="currentColor"/>:<Play size={20} fill="currentColor"/>;
 if(!detail&&!expanded)return <section className="recitation-player recitation-mini" aria-label="Recitation audio player">
  <span className="recitation-mini-art" lang="ar">{track.arabicTitle}</span>
  <button className="recitation-player-track" onClick={openTrack}><strong>{track.shortTitle}</strong><small>{track.reciter} · {formatAudioTime(time)} / {formatAudioTime(duration)}</small></button>
  <button className="recitation-mini-toggle" aria-label={playing?'Pause recitation':'Play recitation'} onClick={playing?pause:()=>play()}>{playIcon}</button>
  <button aria-label="Expand audio controls" onClick={()=>setExpanded(true)}><ChevronUp size={20}/></button>
  <button aria-label="Close audio player" onClick={audio.dismiss}><X size={18}/></button>
  <div className="recitation-mini-progress" style={{width:`${Math.min(100,time/Math.max(1,duration)*100)}%`}}/>
  {error&&<span className="sr-only" role="alert">{error}</span>}
 </section>;
 const progress=Math.min(100,time/Math.max(1,duration)*100);
 const closing=Boolean(data&&time>=data.lines.at(-1).end),navigationIndex=closing?data.lines.length:activeIndex;
 const move=direction=>{let index=navigationIndex+direction;while(data?.lines[index]?.spoken===false)index+=direction;playLine(Math.max(data?.opening?-1:0,Math.min((data?.lines.length||1)-1,index)),playing)};
 const repeat=()=>{const modes=['off','line','all'];audio.updatePreferences({repeat:modes[(modes.indexOf(preferences.repeat)+1)%modes.length]})};
 const status=activeOpening?'Opening Bismillah':activeIndex>=0?`Line ${activeIndex+1} of ${data?.lines.length||track.lineCount}`:closing?'Closing audio':time>1?'Introduction':'Ready to listen';
 const TrackLabel=detail?'div':'button';
 return <>
  <section className="recitation-player" ref={player} aria-label="Recitation audio player">
   <div className="recitation-player-info recitation-now-playing">
    <span className={'recitation-now-playing-icon'+(playing?' is-playing':'')} aria-hidden="true"><Headphones size={17}/></span>
    <TrackLabel className={'recitation-now-playing-copy'+(!detail?' recitation-player-track':'')} onClick={detail?undefined:openTrack}>
     <strong>{track.shortTitle}</strong><small>{status} · {track.reciter}</small>
    </TrackLabel>
    <span className="recitation-player-clock"><time>{formatAudioTime(time)}</time><span> / {formatAudioTime(duration)}</span></span>
    <button className="recitation-follow-toggle" aria-label="Auto-scroll lyrics" title="Follow the current line" aria-pressed={preferences.follow} onClick={()=>audio.updatePreferences({follow:!preferences.follow})}><ArrowDownToLine size={16}/><span>Follow</span></button>
    {!detail&&<button className="recitation-collapse" aria-label="Collapse audio controls" onClick={()=>setExpanded(false)}><ChevronDown size={18}/></button>}
   </div>
   <div className="recitation-seek" style={{'--audio-progress':`${progress}%`}}>
    {data?.waveform&&<RecitationWaveform samples={data.waveform}/>}
    <input type="range" min="0" max={duration} step=".01" value={Math.min(time,duration)} aria-label="Seek recitation audio" aria-valuetext={`${formatAudioTime(time)} of ${formatAudioTime(duration)}`} onChange={e=>seek(Number(e.target.value))}/>
   </div>
   <div className="recitation-player-controls">
    <div className="recitation-player-aux recitation-player-aux-start">
     <div className="recitation-control-popover">
      <button className="recitation-speed" aria-label={`Playback speed ${audio.rate} times`} aria-expanded={popover==='speed'} onClick={()=>setPopover(popover==='speed'?null:'speed')}>{audio.rate}×</button>
      {popover==='speed'&&<div className="recitation-speed-menu" role="group" aria-label="Playback speed">{[.5,.75,1,1.25,1.5,2].map(rate=><button key={rate} aria-pressed={audio.rate===rate} onClick={()=>{audio.setRate(rate);setPopover(null)}}>{rate}×</button>)}</div>}
     </div>
     <button className="recitation-repeat" aria-label={`Repeat: ${preferences.repeat==='line'?'current line':preferences.repeat==='all'?'whole recitation':'off'}`} aria-pressed={preferences.repeat!=='off'} onClick={repeat}>{preferences.repeat==='line'?<Repeat1 size={20}/>:<Repeat size={20}/>}</button>
    </div>
    <div className="recitation-transport">
     <button aria-label="Previous recitation line" disabled={!data||navigationIndex<0||(navigationIndex===0&&!data.opening)} onClick={()=>move(-1)}><ChevronLeft size={24}/></button>
     <button className="recitation-play-toggle" aria-label={playing?'Pause recitation':'Play recitation'} onClick={playing?pause:()=>play()}>{playIcon}</button>
     <button aria-label="Next recitation line" disabled={!data||navigationIndex>=data.lines.length-1} onClick={()=>move(1)}><ChevronRight size={24}/></button>
    </div>
    <div className="recitation-player-aux recitation-player-aux-end">
     <div className="recitation-control-popover">
      <button aria-label={audio.muted?'Unmute recitation':'Recitation volume'} aria-expanded={popover==='volume'} onClick={()=>setPopover(popover==='volume'?null:'volume')}>{audio.muted||!audio.volume?<VolumeX size={20}/>:<Volume2 size={20}/>}</button>
      {popover==='volume'&&<div className="recitation-volume-menu"><button aria-label={audio.muted?'Unmute audio':'Mute audio'} onClick={()=>audio.setMuted(!audio.muted)}>{audio.muted?<VolumeX size={17}/>:<Volume2 size={17}/>}</button><input type="range" min="0" max="1" step=".05" aria-label="Recitation volume level" value={audio.volume} onChange={e=>audio.setVolume(Number(e.target.value))}/></div>}
     </div>
     <button className="recitation-open-settings" aria-label="Recitation settings" aria-expanded={settingsOpen} onClick={()=>{setPopover(null);setSettingsOpen(true)}}><Settings2 size={18}/><span>Settings</span></button>
    </div>
   </div>
   {error&&<p className="recitation-player-error" role="alert">{error}</p>}
  </section>
  {settingsOpen&&<RecitationSettings theme={theme} onTheme={onTheme} onOpenTrack={openTrack}/>}
 </>;
}
