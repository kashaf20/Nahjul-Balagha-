import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import worker from '../worker.js';
const bytes=fs.readFileSync('public/audio/dua-noor-ali-fani.mp3');
const env={ASSETS:{fetch:async request=>new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(bytes.length),ETag:'"noor-recording"'}})}};
const request=(range,options={})=>new Request('https://library.example/audio/dua-noor-ali-fani.mp3',{...options,headers:{...(range?{Range:range}:{}),...options.headers}});

test('audio byte ranges contain the exact original recording bytes',async()=>{
 for(const [range,start,end] of [['bytes=0-1',0,1],['bytes=1000-4095',1000,4095],['bytes=2900000-',2900000,bytes.length-1],['bytes=-128',bytes.length-128,bytes.length-1],['bytes=2941700-9999999',2941700,bytes.length-1]]){
  const result=await worker.fetch(request(range),env);expect(result.status).toBe(206);expect(result.headers.get('Content-Range')).toBe(`bytes ${start}-${end}/${bytes.length}`);expect(result.headers.get('Accept-Ranges')).toBe('bytes');
  const body=Buffer.from(await result.arrayBuffer());expect(body.equals(bytes.subarray(start,end+1))).toBe(true);expect(Number(result.headers.get('Content-Length'))).toBe(body.length);
 }
});
test('unsatisfiable audio ranges return 416 and a valid total length',async()=>{
 for(const range of [`bytes=${bytes.length}-`,'bytes=10-5','bytes=-0']){
  const result=await worker.fetch(request(range),env);expect(result.status).toBe(416);expect(result.headers.get('Content-Range')).toBe(`bytes */${bytes.length}`);expect((await result.arrayBuffer()).byteLength).toBe(0);
 }
});
test('whole, HEAD, multipart and stale validator requests remain valid',async()=>{
 for(const req of [request(),request('items=0-1'),request('bytes=0-1,5-9'),request('bytes=0-1',{headers:{'If-Range':'"outdated"'}})]){
  const result=await worker.fetch(req,env);expect(result.status).toBe(200);expect((await result.arrayBuffer()).byteLength).toBe(bytes.length);
 }
 const head=await worker.fetch(request('bytes=0-1',{method:'HEAD'}),env);expect(head.status).toBe(200);expect(head.headers.get('Content-Length')).toBe(String(bytes.length));expect((await head.arrayBuffer()).byteLength).toBe(0);
 const match=await worker.fetch(request('bytes=0-1',{headers:{'If-Range':'"noor-recording"'}}),env);expect(match.status).toBe(206);
});
test('non-audio assets and failed responses pass through unchanged',async()=>{
 const response=new Response('Not found',{status:404});const other={ASSETS:{fetch:async()=>response}};
 expect(await worker.fetch(request('bytes=0-1'),other)).toBe(response);
 const page=new Response('<html>Library</html>',{headers:{'Content-Type':'text/html'}});
 expect(await worker.fetch(new Request('https://library.example/'),{ASSETS:{fetch:async()=>page}})).toBe(page);
});
