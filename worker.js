// Workers' static asset handler returns whole files for Range requests.
// Media needs real byte ranges for lyric seeking and mobile video playback.
import {studyApi} from './server/study-api.js';
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/'))return studyApi(request,env);
  const media=(path.startsWith('/audio/')&&path.endsWith('.mp3'))||(path.startsWith('/video/')&&path.endsWith('.mp4'));
  if(!media||!['GET','HEAD'].includes(request.method))return env.ASSETS.fetch(request);
  const assetHeaders=new Headers(request.headers);
  assetHeaders.delete('Range');assetHeaders.delete('If-Range');
  assetHeaders.set('Accept-Encoding','identity');
  const asset=await env.ASSETS.fetch(new Request(request,{headers:assetHeaders}));
  if(asset.status!==200||!/^(audio|video)\//.test(asset.headers.get('Content-Type')||''))return asset;
  const headers=new Headers(asset.headers);headers.set('Accept-Ranges','bytes');
  const full=()=>new Response(request.method==='HEAD'?null:asset.body,{status:200,headers});
  const range=request.headers.get('Range');
  if(request.method==='HEAD'||!range)return full();
  const validator=request.headers.get('If-Range');
  if(validator){
   const etag=asset.headers.get('ETag'),modified=asset.headers.get('Last-Modified');
   const matches=(!validator.startsWith('W/')&&validator===etag)||(modified&&Number.isFinite(Date.parse(validator))&&Date.parse(modified)<=Date.parse(validator));
   if(!matches)return full();
  }
  const match=/^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  // HTTP permits ignoring malformed or unsupported multipart ranges.
  if(!match||(!match[1]&&!match[2]))return full();
  const first=match[1]?Number(match[1]):null,last=match[2]?Number(match[2]):null;
  if((first!==null&&!Number.isSafeInteger(first))||(last!==null&&!Number.isSafeInteger(last)))return full();
  const buffer=await asset.arrayBuffer(),size=buffer.byteLength;
  const start=first===null?Math.max(0,size-last):first,end=first===null?size-1:last===null?size-1:Math.min(last,size-1);
  headers.delete('Content-Encoding');
  if(!size||start>=size||end<start||(first===null&&last===0)){
   headers.set('Content-Range',`bytes */${size}`);headers.set('Content-Length','0');
   return new Response(null,{status:416,headers});
  }
  headers.set('Content-Range',`bytes ${start}-${end}/${size}`);headers.set('Content-Length',String(end-start+1));
  return new Response(buffer.slice(start,end+1),{status:206,headers});
 }
};
