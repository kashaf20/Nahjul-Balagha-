export const studyKeys=new Set(['bookmarks','nahjul-annotations-v1','nahjul-profile-name','lastRead','nahjul-font-size','nahjul-reading-preferences','nahjul-recitation-preferences-v1','nahjul-recitation-rate','nahjul-recitation-volume','nahjul-ashura-progress-v1','nahjul-dua-ahd-progress-v1','nahjul-dua-noor-progress-v1','nahjul-last-recitation','nahjul-reader-progress-v1','nahjul-source-progress']);
export const isStudyKey=key=>typeof key==='string'&&studyKeys.has(key);
export const equal=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.getPrototypeOf(value)===Object.prototype;
const forbidden=new Set(['__proto__','prototype','constructor']);
function safe(value,depth=0){
 if(depth>12)return false;
 if(value===null||typeof value==='boolean')return true;
 if(typeof value==='string')return value.length<=100000;
 if(typeof value==='number')return Number.isFinite(value);
 if(Array.isArray(value))return value.length<=10000&&value.every(v=>safe(v,depth+1));
 return plain(value)&&Object.keys(value).length<=1000&&Object.entries(value).every(([k,v])=>k.length<=100&&!k.startsWith('$')&&!k.includes('.')&&!forbidden.has(k)&&safe(v,depth+1));
}
export function validStudyValue(key,value){
 if(!isStudyKey(key)||!safe(value)||new TextEncoder().encode(JSON.stringify(value)).length>600000)return false;
 if(value===null)return true;
 if(key==='bookmarks')return Array.isArray(value)&&value.length<=1000&&value.every(id=>/^(Sermons|Letters|Sayings)\d{1,3}$/.test(id));
 if(key==='nahjul-annotations-v1')return Array.isArray(value)&&value.length<=2500&&new Set(value.map(v=>v?.id)).size===value.length&&value.every(v=>plain(v)&&typeof v.id==='string'&&v.id.length<=150&&['highlight','note','drawing'].includes(v.type)&&['en','ar','ur'].includes(v.language)&&typeof v.contentId==='string'&&typeof v.contentType==='string'&&Number.isInteger(v.section)&&v.section>=0&&v.section<1024&&Number.isInteger(v.number)&&typeof v.createdAt==='string'&&(v.type==='drawing'?Array.isArray(v.points)&&v.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)):typeof v.text==='string'));
 if(key==='nahjul-profile-name')return typeof value==='string'&&value.length<=50;
 if(key==='lastRead')return typeof value==='string'&&/^(Sermons|Letters|Sayings)\d{1,3}$/.test(value);
 if(key==='nahjul-font-size')return typeof value==='number'&&value>=16&&value<=36;
 if(key==='nahjul-recitation-rate')return [.5,.75,1,1.25,1.5,2].includes(value);
 if(key==='nahjul-recitation-volume')return typeof value==='number'&&value>=0&&value<=1;
 if(['nahjul-ashura-progress-v1','nahjul-dua-ahd-progress-v1','nahjul-dua-noor-progress-v1'].includes(key))return plain(value)&&Number.isFinite(value.time)&&value.time>=0&&value.time<=7200&&typeof value.updatedAt==='string';
 if(key==='nahjul-source-progress')return plain(value)&&Number.isInteger(value.page)&&value.page>=1&&value.page<=1024;
 if(key==='nahjul-last-recitation')return plain(value)&&['ziyarat-ashura','dua-ahd','dua-noor'].includes(value.id);
 if(key==='nahjul-reader-progress-v1')return plain(value)&&Object.entries(value).every(([id,v])=>/^(Sermons|Letters|Sayings)\d{1,3}$/.test(id)&&plain(v)&&Number.isInteger(v.section)&&v.section>=0&&v.section<1024);
 return plain(value);
}
// Apply only the local changes since the shared baseline. Concurrent additions
// survive, and deleting a highlight/bookmark does not resurrect it on refresh.
export function mergeStudyValue(key,base,local,remote){
 if(equal(local,base))return remote??null;
 if(equal(remote,base))return local??null;
 if(key==='bookmarks'){
  const before=new Set(base||[]),after=new Set(local||[]),result=new Set(remote||[]);
  for(const id of before)if(!after.has(id))result.delete(id);
  for(const id of after)if(!before.has(id))result.add(id);
  return [...result];
 }
 if(key==='nahjul-annotations-v1'){
  const before=new Map((base||[]).map(v=>[v.id,v])),after=new Map((local||[]).map(v=>[v.id,v])),result=new Map((remote||[]).map(v=>[v.id,v]));
  for(const id of before.keys())if(!after.has(id))result.delete(id);
  for(const [id,value] of after)if(!equal(value,before.get(id)))result.set(id,value);
  return [...result.values()];
 }
 if(key.includes('progress')&&key!=='nahjul-reader-progress-v1'&&local?.updatedAt&&remote?.updatedAt)return Date.parse(remote.updatedAt)>Date.parse(local.updatedAt)?remote:local;
 if(plain(local)&&plain(remote)){
  const result={...remote};
  for(const property of new Set([...Object.keys(base||{}),...Object.keys(local)])){
   if(forbidden.has(property))continue;
   if(!equal(local[property],base?.[property])){
    if(Object.hasOwn(local,property)){
     if(key==='nahjul-reader-progress-v1'&&Date.parse(remote[property]?.updatedAt||0)>Date.parse(local[property]?.updatedAt||0))continue;
     result[property]=local[property];
    }else delete result[property];
   }
  }
  return result;
 }
 return local??null;
}
