import {equal,isStudyKey,mergeStudyValue,validStudyValue} from '../shared/study-schema.js';
import {notifyStudyRestored,readStored,restoreStudyValue,saveStored} from './study.js';

export class AccountSync{
 constructor(uid,getToken,onStatus){
  this.uid=uid;this.getToken=getToken;this.onStatus=onStatus;this.metaKey=`nahjul-sync-meta:${uid}`;
  let stored;try{stored=JSON.parse(localStorage.getItem(this.metaKey))}catch{}
  this.known=stored?.known||{};this.pending=stored?.pending||{};this.disposed=false;this.busy=null;this.needsRead=true;this.timer=null;this.nextAt=0;this.controller=new AbortController();
  this.changed=event=>{
   const {owner,key,value,previous}=event.detail;if(owner!==uid||!isStudyKey(key)||equal(value,previous))return;
   if(!validStudyValue(key,value)){this.report('error','This item cannot sync yet. It remains saved here; export a backup.');return}
   const pending=this.pending[key];this.pending[key]={value,base:pending?pending.base:this.known[key]?.value??previous,version:pending?pending.version:this.known[key]?.version||0,sequence:(pending?.sequence||0)+1};
   this.persist();this.report('pending');this.schedule(key.includes('progress')||key==='nahjul-last-recitation'?12000:1000);
  };
  this.online=()=>{this.needsRead=true;this.flush()};
  this.visibility=()=>{if(!document.hidden)this.needsRead=true;this.flush()};this.forceFlush=()=>this.flush();
  window.addEventListener('study:changed',this.changed);window.addEventListener('online',this.online);window.addEventListener('study:flush',this.forceFlush);window.addEventListener('pagehide',this.forceFlush);document.addEventListener('visibilitychange',this.visibility);
  this.interval=setInterval(()=>{if(!document.hidden){this.needsRead=true;this.flush()}},30000);
  this.flush();
 }
 report(status,message=''){if(!this.disposed)this.onStatus({status,message,pending:Object.keys(this.pending).length,lastSynced:this.lastSynced||null})}
 persist(){try{localStorage.setItem(this.metaKey,JSON.stringify({known:this.known,pending:this.pending}))}catch{this.report('error','Device storage is full. Export your saved study to keep a backup.')}}
 schedule(delay){if(this.disposed)return;const at=Date.now()+delay;if(this.timer&&this.nextAt<=at)return;clearTimeout(this.timer);this.nextAt=at;this.timer=setTimeout(()=>{this.timer=null;this.flush()},delay)}
 async request(method,body){
  const send=async force=>{
   const token=await this.getToken(force);if(this.disposed)throw new DOMException('Cancelled','AbortError');
   const text=body?JSON.stringify(body):undefined;
   return fetch('/api/study',{method,headers:{Authorization:`Bearer ${token}`,...(body?{'Content-Type':'application/json'}:{})},body:text,signal:this.controller.signal,keepalive:!!text&&new TextEncoder().encode(text).length<60000});
  };
  let response=await send(false);if(response.status===401)response=await send(true);
  let data;try{data=await response.json()}catch{throw Error('Cloud sync is unavailable. Your changes remain saved here.')}
  if(!response.ok)throw Error(data.error||'Cloud sync is unavailable. Your changes remain saved here.');return data;
 }
 applyRemote(records){
  const restored=[];
  for(const record of records){
   if(!isStudyKey(record.key)||!validStudyValue(record.key,record.value)||!Number.isSafeInteger(record.version))continue;
   const key=record.key,pending=this.pending[key];let value=record.value;
   if(pending){
    value=mergeStudyValue(key,pending.base,pending.value,record.value);
    if(equal(value,record.value))delete this.pending[key];
    else this.pending[key]={...pending,value,base:record.value,version:record.version};
   }
   this.known[key]=record;
   if(!equal(readStored(key,null),value)){restoreStudyValue(key,value);restored.push(key)}
  }
  this.persist();if(restored.length)notifyStudyRestored(restored);
 }
 async flush(){
  if(this.disposed)return;if(this.busy)return this.busy;
  clearTimeout(this.timer);this.timer=null;
  if(navigator.onLine===false){this.report('offline');return}
  this.busy=this.run();
  try{await this.busy}finally{this.busy=null;if(!this.disposed&&Object.keys(this.pending).length)this.schedule(12000)}
 }
 async run(){
  this.report(this.needsRead?'loading':'syncing');
  try{
   if(this.needsRead){const data=await this.request('GET');if(this.disposed)return;this.applyRemote(data.records||[]);this.needsRead=false}
   for(let round=0;round<3&&Object.keys(this.pending).length;round++){
    const sent={},changes=[];let size=0;
    for(const [key,pending] of Object.entries(this.pending)){
     const change={key,value:pending.value,version:pending.version},bytes=new TextEncoder().encode(JSON.stringify(change)).length;
     if(changes.length&&(changes.length>=25||size+bytes>850000))break;
     changes.push(change);sent[key]={...pending};size+=bytes;
    }
    const result=await this.request('PATCH',{changes});if(this.disposed)return;
    for(const record of result.records||[]){
     const current=this.pending[record.key];this.known[record.key]=record;
     if(current&&current.sequence===sent[record.key]?.sequence)delete this.pending[record.key];
     else if(current)this.pending[record.key]={...current,base:record.value,version:record.version};
    }
    this.applyRemote(result.conflicts||[]);this.persist();
   }
   this.lastSynced=new Date().toISOString();this.report(Object.keys(this.pending).length?'pending':'synced');
  }catch(error){if(this.disposed||error.name==='AbortError')return;this.needsRead=true;this.report(navigator.onLine===false?'offline':'error',error.message)}
 }
 importGuest(values){
  const restored=[];
  for(const [key,value] of Object.entries(values)){
   if(!validStudyValue(key,value))continue;
   const current=readStored(key,null);
   if(key==='nahjul-profile-name'&&current)continue;
   const merged=mergeStudyValue(key,null,value,current);
   if(!equal(current,merged)){saveStored(key,merged);restored.push(key)}
  }
  if(restored.length)notifyStudyRestored(restored);return this.flush();
 }
 retry(){this.needsRead=true;return this.flush()}
 dispose(){
  this.disposed=true;this.controller.abort();clearTimeout(this.timer);clearInterval(this.interval);
  window.removeEventListener('study:changed',this.changed);window.removeEventListener('online',this.online);window.removeEventListener('study:flush',this.forceFlush);window.removeEventListener('pagehide',this.forceFlush);document.removeEventListener('visibilitychange',this.visibility);
 }
}
