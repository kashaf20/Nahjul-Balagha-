import http from 'node:http';
import {Readable} from 'node:stream';
import {studyApi} from '../server/study-api.js';
try{process.loadEnvFile('.env.local')}catch{}
http.createServer(async(incoming,outgoing)=>{
 try{
  const request=new Request(`http://${incoming.headers.host}${incoming.url}`,{method:incoming.method,headers:incoming.headers,...(!['GET','HEAD'].includes(incoming.method)?{body:Readable.toWeb(incoming),duplex:'half'}:{})});
  const response=await studyApi(request,process.env);outgoing.writeHead(response.status,Object.fromEntries(response.headers));outgoing.end(Buffer.from(await response.arrayBuffer()));
 }catch{outgoing.writeHead(500,{'Content-Type':'application/json'});outgoing.end(JSON.stringify({error:'Local API unavailable.'}))}
}).listen(8787,'127.0.0.1',()=>console.log('Account API ready on http://127.0.0.1:8787 (credentials remain server-side)'));
