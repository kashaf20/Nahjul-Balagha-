import React from 'react';
import {Bookmark,Clock,ArrowUpRight,BookOpen} from 'lucide-react';
import {contentId} from '../study.js';
import {minutes} from '../experience.js';
export default function PassageCard({entry,open,saved=[],bookmark}){
 const title=/^(Letter|Saying) \d+$/.test(entry.title)?`${entry.type.slice(0,-1)} ${entry.number}: ${entry.topic}`:entry.title.replace(/:$/,'');
 return <article className="passage-card"><button className="passage-card-cover" aria-label={'Read '+entry.title} onClick={()=>open(entry)}><span className="card-cover-top"><span>Nahjul Balagha.</span><span className="card-category">{entry.topic}</span></span><strong>{title}</strong><span className="card-cover-bottom"><span>{minutes(entry)} min read</span><i/><span>{entry.type.slice(0,-1)} {entry.number}</span></span></button><div className="passage-card-body"><div className="card-meta"><span><BookOpen size={13}/>{entry.type.slice(0,-1)} {entry.number}</span><span><Clock size={13}/>{minutes(entry)} min</span></div><button className="result-title" onClick={()=>open(entry)}>{entry.title}</button><p>{entry.desc}</p><div className="card-bottom"><button className="text-link" onClick={()=>open(entry)}>Read passage <ArrowUpRight size={15}/></button>{bookmark&&<button className="bookmark" aria-label="Bookmark passage" aria-pressed={saved.includes(contentId(entry))} onClick={()=>bookmark(entry)}><Bookmark size={17} fill={saved.includes(contentId(entry))?'currentColor':'none'}/></button>}</div></div></article>;
}
