import {test,expect} from '@playwright/test';
import {createStudyApi,studyApi} from '../server/study-api.js';
import {mergeStudyValue,validStudyValue} from '../shared/study-schema.js';

function fixture(){
 const records=new Map();let connections=0;
 const collection={
  async updateOne(filter,update,options){
   const previous=records.get(filter._id);
   if(previous&&previous.uid===filter.uid&&previous.version===filter.version){records.set(filter._id,{...previous,...update.$set,version:previous.version+1});return {matchedCount:1}}
   if(options.upsert){if(previous)throw {code:11000};records.set(filter._id,{...filter,...update.$setOnInsert,...update.$set,version:filter.version+1});return {upsertedCount:1}}
   return {matchedCount:0};
  },
  find(filter){return {limit(){return this},async toArray(){return [...records.values()].filter(row=>row.uid===filter.uid)}}},
  async findOne(filter){const row=records.get(filter._id);return row?.uid===filter.uid?row:null},
 };
 const api=createStudyApi({verify:async token=>{if(!['alice','bob'].includes(token))throw Error('Bad token');return {sub:token,email:token+'@example.invalid'}},connect:async()=>{connections++;return {db:{collection:name=>name==='study_records'?collection:{updateOne:async()=>({matchedCount:1})}},close:async()=>{}}}});
 const send=(method='GET',body,token='alice',headers={})=>api(new Request('https://library.example/api/study',{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{}),...headers},...(body?{body:typeof body==='string'?body:JSON.stringify(body)}:{})}),{MONGODB_URI:'server-secret'});
 return {send,records,connections:()=>connections};
}
test('production account API rejects absent or invalid identities before opening the database',async()=>{
 for(const authorization of [null,'Bearer not-a-token','Basic no']){
  const request=new Request('https://library.example/api/study',{headers:authorization?{Authorization:authorization}:{}});
  const response=await studyApi(request,{MONGODB_URI:'never-connect'});expect(response.status).toBe(401);expect(response.headers.get('Cache-Control')).toContain('no-store');
 }
 const f=fixture();expect((await f.send('GET',null,'invalid')).status).toBe(401);expect(f.connections()).toBe(0);
});
test('authenticated reads and writes are scoped to the verified Firebase UID',async()=>{
 const f=fixture();const write=await f.send('PATCH',{uid:'bob',changes:[{key:'bookmarks',value:['Letters53'],version:0}]});expect(write.status).toBe(200);
 expect((await write.json()).records[0].version).toBe(1);
 expect((await(await f.send()).json()).records[0].value).toEqual(['Letters53']);
 expect((await(await f.send('GET',null,'bob')).json()).records).toEqual([]);
 await f.send('PATCH',{changes:[{key:'bookmarks',value:['Sayings81'],version:0}]},'bob');
 expect((await(await f.send()).json()).records[0].value).toEqual(['Letters53']);
});
test('stale versions return the latest record without overwriting another device',async()=>{
 const f=fixture();await f.send('PATCH',{changes:[{key:'bookmarks',value:['Letters53'],version:0}]});
 const stale=await(await f.send('PATCH',{changes:[{key:'bookmarks',value:['Sayings81'],version:0}]})).json();
 expect(stale.records).toEqual([]);expect(stale.conflicts[0]).toMatchObject({version:1,value:['Letters53']});
 const updated=await(await f.send('PATCH',{changes:[{key:'bookmarks',value:['Letters53','Sayings81'],version:1}]})).json();expect(updated.records[0].version).toBe(2);
});
test('invalid values, unsupported keys, large bodies and cross-site writes are rejected',async()=>{
 const f=fixture();
 for(const change of [{key:'admin',value:true,version:0},{key:'bookmarks',value:{$where:'no'},version:0},{key:'bookmarks',value:['bad-reference'],version:0},{key:'nahjul-profile-name',value:'x'.repeat(51),version:0},{key:'bookmarks',value:[],version:-1}])expect((await f.send('PATCH',{changes:[change]})).status).toBe(400);
 expect((await f.send('PATCH','{not-json')).status).toBe(400);
 expect((await f.send('PATCH','x'.repeat(1000001))).status).toBe(413);
 expect((await f.send('PATCH',{changes:[]},'alice',{Origin:'https://other.example'})).status).toBe(403);
 expect(f.connections()).toBe(0);
 expect(validStudyValue('nahjul-reading-preferences',JSON.parse('{"__proto__":{"admin":true}}'))).toBe(false);
});
test('connection failures never expose credentials and remain recoverable',async()=>{
 const api=createStudyApi({verify:async()=>({sub:'alice'}),connect:async()=>{throw Error('mongodb+srv://private-credential')}});
 const response=await api(new Request('https://library.example/api/study',{headers:{Authorization:'Bearer test'}}),{MONGODB_URI:'secret'});
 expect(response.status).toBe(503);expect(await response.text()).not.toContain('private-credential');
});
test('three-way merges preserve additions, removals, exact highlights and newer progress',()=>{
 expect(mergeStudyValue('bookmarks',['Letters53'],[],['Letters53','Sayings81'])).toEqual(['Sayings81']);
 expect(mergeStudyValue('bookmarks',[],['Letters53'],['Sayings81'])).toEqual(['Sayings81','Letters53']);
 const old={id:'first',text:'Exact marked words'},added={id:'second',text:'Another selection'};
 expect(mergeStudyValue('nahjul-annotations-v1',[old],[],[old,added])).toEqual([added]);
 const local={time:10,updatedAt:'2026-12-20T10:00:00Z'},remote={time:5,updatedAt:'2026-12-20T11:00:00Z'};
 expect(mergeStudyValue('nahjul-dua-noor-progress-v1',null,local,remote)).toEqual(remote);
 expect(mergeStudyValue('nahjul-reading-preferences',{font:'Manrope',brightness:100},{font:'Georgia',brightness:100},{font:'Manrope',brightness:80})).toEqual({font:'Georgia',brightness:80});
});
