import React from 'react';
import {ArrowUpRight,BookOpen,Headphones} from 'lucide-react';
import {readStored} from '../study.js';
import {recitations,progressKeyFor,formatAudioTime} from '../recitation.js';
import {useAccount} from './AccountProvider.jsx';
export default function StudyProgress({entries,open,navigate}){
 useAccount();
 const last=readStored('lastRead',null),reading=entries.find(e=>e.type+e.number===last),progress=readStored('nahjul-reader-progress-v1',{});
 const tracks=recitations.map(track=>({track,progress:readStored(progressKeyFor(track.id),null)})).filter(row=>row.progress?.time>0).sort((a,b)=>Date.parse(b.progress.updatedAt||0)-Date.parse(a.progress.updatedAt||0));
 const source=readStored('nahjul-source-progress',null);
 if(!reading&&!tracks.length&&!source)return null;
 return <section className="profile-resume" aria-labelledby="resume-heading"><div><span className="eyebrow">WHERE YOU LEFT OFF</span><h2 id="resume-heading">Continue your reading.</h2></div><div className="profile-resume-grid">
  {reading&&<button onClick={()=>open(reading)}><span className="resume-icon"><BookOpen size={21}/></span><span><strong>{reading.type.slice(0,-1)} {reading.number}</strong><small>Page {(progress[last]?.section||0)+1} of {reading.sections.length}</small></span><ArrowUpRight size={18}/></button>}
  {source&&<button onClick={()=>navigate('Source book')}><span className="resume-icon"><BookOpen size={21}/></span><span><strong>The source book</strong><small>PDF page {source.page} of 1,024</small></span><ArrowUpRight size={18}/></button>}
  {tracks.map(({track,progress})=><button key={track.id} onClick={()=>navigate(track.destination)}><span className="resume-icon"><Headphones size={21}/></span><span><strong>{track.shortTitle}</strong><small>{formatAudioTime(progress.time)} / {formatAudioTime(track.duration)}</small></span><ArrowUpRight size={18}/></button>)}
 </div></section>;
}
