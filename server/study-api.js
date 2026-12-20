import {createRemoteJWKSet,jwtVerify} from 'jose';
import {MongoClient} from 'mongodb';
import {isStudyKey,validStudyValue} from '../shared/study-schema.js';

const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
const project='nahjulbalagah';
export async function verifyFirebaseToken(token){
 const {payload}=await jwtVerify(token,keys,{algorithms:['RS256'],issuer:`https://securetoken.google.com/${project}`,audience:project,requiredClaims:['sub','exp','iat','auth_time'],clockTolerance:5});
 const now=Date.now()/1000;
 if(typeof payload.sub!=='string'||!payload.sub.length||payload.sub.length>128||payload.iat>now+5||typeof payload.auth_time!=='number'||payload.auth_time>now+5)throw Error('Invalid identity');
 return payload;
}
async function openDatabase(env){
 const client=new MongoClient(env.MONGODB_URI,{maxPoolSize:1,serverSelectionTimeoutMS:8000,connectTimeoutMS:6000,socketTimeoutMS:8000});
 try{await client.connect();return {db:client.db(env.MONGODB_DATABASE||'nahjul_balagha'),close:()=>client.close()}}catch(error){await client.close();throw error}
}
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','Vary':'Authorization','X-Content-Type-Options':'nosniff'}});
async function readBody(request){
 const reader=request.body?.getReader();if(!reader)throw {status:400};let size=0;const parts=[];
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>1000000){await reader.cancel();throw {status:413}}parts.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.length}
 try{return JSON.parse(new TextDecoder().decode(bytes))}catch{throw {status:400}}
}
const recordId=(uid,key)=>JSON.stringify([uid,key]);
const publicRecord=record=>record?{key:record.key,value:record.value,version:record.version,updatedAt:record.updatedAt}:null;
export function createStudyApi({verify=verifyFirebaseToken,connect=openDatabase}={}){
 return async function studyApi(request,env){
  if(new URL(request.url).pathname!=='/api/study')return json({error:'Not found.'},404);
  if(!['GET','PATCH'].includes(request.method))return json({error:'Method not allowed.'},405);
  const origin=request.headers.get('Origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Request origin is not allowed.'},403);
  const authorization=request.headers.get('Authorization');if(!authorization?.startsWith('Bearer ')||authorization.length>10000)return json({error:'Sign in to sync your library.'},401);
  let identity;
  try{identity=await verify(authorization.slice(7))}catch{return json({error:'Your sign-in has expired. Please sign in again.'},401)}
  if(!env.MONGODB_URI)return json({error:'Cloud sync is not configured yet. Your changes remain saved on this device.'},503);
  let changes;
  if(request.method==='PATCH'){
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected JSON.'},415);
   let body;try{body=await readBody(request)}catch(error){return json({error:error.status===413?'This sync is too large. Export your saved study to keep a backup.':'Invalid request.'},error.status||400)}
   changes=body?.changes;
   if(!Array.isArray(changes)||!changes.length||changes.length>25||new Set(changes.map(v=>v?.key)).size!==changes.length||changes.some(v=>!v||!isStudyKey(v.key)||!validStudyValue(v.key,v.value)||!Number.isSafeInteger(v.version)||v.version<0))return json({error:'Invalid saved-study data.'},400);
  }
  let connection;
  try{
   connection=await connect(env);const db=connection.db,uid=identity.sub,records=db.collection('study_records');
   await db.collection('users').updateOne({_id:uid},{$set:{email:identity.email||null,lastSeenAt:new Date()},$setOnInsert:{createdAt:new Date()}},{upsert:true});
   if(request.method==='GET')return json({records:(await records.find({uid},{projection:{_id:0,uid:0},maxTimeMS:5000}).limit(1000).toArray()).filter(r=>isStudyKey(r.key)).map(publicRecord)});
   const accepted=[],conflicts=[];
   for(const change of changes){
    const _id=recordId(uid,change.key),updatedAt=new Date().toISOString();let result;
    try{result=await records.updateOne({_id,uid,version:change.version},{$set:{key:change.key,value:change.value,updatedAt},$inc:{version:1},$setOnInsert:{uid}},{upsert:change.version===0})}catch(error){if(error.code!==11000)throw error}
    if(result?.matchedCount||result?.upsertedCount)accepted.push({key:change.key,value:change.value,version:change.version+1,updatedAt});
    else conflicts.push(publicRecord(await records.findOne({_id,uid}))||{key:change.key,value:null,version:0});
   }
   return json({records:accepted,conflicts});
  }catch(error){console.error('Study storage unavailable',{name:error?.name||'Error',code:Number.isInteger(error?.code)?error.code:null});return json({error:'Cloud sync is temporarily unavailable. Your changes are kept on this device.'},503)}
  finally{if(connection)await connection.close().catch(()=>{})}
 };
}
export const studyApi=createStudyApi();
