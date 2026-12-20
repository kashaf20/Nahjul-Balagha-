import {test,expect} from '@playwright/test';
import {AccountSync} from '../src/account-sync.js';
import {setStudyOwner,readStored,saveStored} from '../src/study.js';
const names=['window','document','navigator','localStorage','fetch'];let descriptors,engines;
const clone=value=>JSON.parse(JSON.stringify(value));
test.beforeEach(()=>{
 descriptors=Object.fromEntries(names.map(name=>[name,Object.getOwnPropertyDescriptor(globalThis,name)]));engines=[];
 const memory=new Map();const storage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key)};
 for(const [name,value] of Object.entries({window:new EventTarget(),document:Object.assign(new EventTarget(),{hidden:false}),navigator:{onLine:true},localStorage:storage}))Object.defineProperty(globalThis,name,{value,configurable:true,writable:true});
 setStudyOwner('alice');
});
test.afterEach(()=>{for(const engine of engines)engine.dispose();setStudyOwner(null);for(const name of names){if(descriptors[name])Object.defineProperty(globalThis,name,descriptors[name]);else delete globalThis[name]}});
function server(initial=[]){
 const records=new Map(initial.map(value=>[value.key,clone(value)]));const state={records,beforePatch:null};
 globalThis.fetch=async(_url,options)=>{
  if(options.method==='GET')return Response.json({records:clone([...records.values()])});
  if(state.beforePatch)await state.beforePatch();
  const accepted=[],conflicts=[];
  for(const change of JSON.parse(options.body).changes){const old=records.get(change.key);if((old?.version||0)!==change.version){conflicts.push(old||{key:change.key,value:null,version:0});continue}const record={key:change.key,value:change.value,version:change.version+1};records.set(change.key,record);accepted.push(record)}
  return Response.json({records:accepted,conflicts});
 };
 return state;
}
function engine(){const value=new AccountSync('alice',async()=> 'valid-token',()=>{});engines.push(value);return value}
test('offline changes survive disposal and merge with cloud additions after reopening',async()=>{
 const cloud=server([{key:'bookmarks',value:['Letters53'],version:1}]);navigator.onLine=false;
 const first=engine();saveStored('bookmarks',['Sayings81']);first.dispose();
 navigator.onLine=true;const reopened=engine();await reopened.flush();
 expect(new Set(cloud.records.get('bookmarks').value)).toEqual(new Set(['Letters53','Sayings81']));
 expect(readStored('bookmarks',[])).toEqual(cloud.records.get('bookmarks').value);expect(Object.keys(reopened.pending)).toHaveLength(0);
});
test('a deletion made offline preserves another device’s new bookmark',async()=>{
 const cloud=server([{key:'bookmarks',value:['Letters53'],version:1}]),sync=engine();await sync.flush();
 navigator.onLine=false;saveStored('bookmarks',[]);
 cloud.records.set('bookmarks',{key:'bookmarks',value:['Letters53','Sayings81'],version:2});
 navigator.onLine=true;await sync.retry();
 expect(cloud.records.get('bookmarks').value).toEqual(['Sayings81']);expect(readStored('bookmarks',[])).toEqual(['Sayings81']);
});
test('an edit made during an upload is not cleared by the older response',async()=>{
 const cloud=server(),sync=engine();await sync.flush();let release,started;
 const gate=new Promise(resolve=>{release=resolve}),uploadStarted=new Promise(resolve=>{started=resolve});
 cloud.beforePatch=async()=>{cloud.beforePatch=null;started();await gate};
 saveStored('bookmarks',['Letters53']);const uploading=sync.flush();await uploadStarted;
 saveStored('bookmarks',['Letters53','Sayings81']);release();await uploading;
 expect(cloud.records.get('bookmarks').value).toEqual(['Letters53','Sayings81']);expect(Object.keys(sync.pending)).toHaveLength(0);
});
test('a late response from a disposed account cannot populate the next account’s cache',async()=>{
 let release;const gate=new Promise(resolve=>{release=resolve});
 globalThis.fetch=async()=>{await gate;return Response.json({records:[{key:'bookmarks',value:['Letters53'],version:1}]})};
 const sync=engine(),pending=sync.flush();await Promise.resolve();sync.dispose();setStudyOwner('bob');release();await pending;
 expect(readStored('bookmarks',[])).toEqual([]);
});
