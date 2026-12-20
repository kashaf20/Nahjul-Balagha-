import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import worker from '../worker.js';

for(const width of [390,1440])test(`hero video autoplays silently, loops and stays controllable at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 const downloads=[];page.on('request',request=>{if(request.url().includes('/video/'))downloads.push(request.url())});
 await page.goto('/');const video=page.locator('.hero-video');
 await expect.poll(()=>video.evaluate(v=>!v.paused&&v.currentTime>.1)).toBe(true);
 expect(await video.evaluate(v=>({muted:v.muted,loop:v.loop,inline:v.playsInline}))).toEqual({muted:true,loop:true,inline:true});
 expect(new Set(downloads.map(u=>new URL(u).pathname))).toEqual(new Set([width<=700?'/video/library-hero-mobile-v1.mp4':'/video/library-hero-v1.mp4']));
 await page.getByRole('button',{name:'Pause background video',exact:true}).click();
 await expect.poll(()=>video.evaluate(v=>v.paused)).toBe(true);
 await page.getByRole('button',{name:'Play background video',exact:true}).click();
 await expect.poll(()=>video.evaluate(v=>!v.paused)).toBe(true);
 await video.evaluate(v=>{v.currentTime=v.duration-.15});
 await expect.poll(()=>video.evaluate(v=>v.currentTime<2&&!v.paused)).toBe(true);
 await expect.poll(()=>video.evaluate(v=>v.currentTime>.2&&v.currentTime<3)).toBe(true);
 const background=await page.locator('.home-intro-background').boundingBox(),copy=await page.locator('.home-intro-copy').boundingBox();
 if(width<=700)expect(copy.y+copy.height).toBeLessThanOrEqual(background.y+1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('a failed video keeps the supplied photo and hero actions available',async({page})=>{
 await page.route('**/video/*.mp4',route=>route.abort());await page.goto('/');
 await expect(page.getByRole('button',{name:/background video/})).toHaveCount(0);
 const photo=page.locator('.home-intro-background img');await expect(photo).toBeVisible();
 await expect.poll(()=>photo.evaluate(v=>v.complete&&v.naturalWidth>0)).toBe(true);
 await expect(page.locator('.hero-video')).toHaveCSS('opacity','0');
 await page.getByRole('button',{name:'Start reading',exact:true}).click();await expect(page).toHaveURL(/#\/sermons$/);
});

test('reduced motion waits for a play action and other pages do not download hero media',async({page})=>{
 const downloads=[];page.on('request',request=>{if(request.url().includes('/video/'))downloads.push(request.url())});
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/#/sermons');await expect(page.locator('.library-results')).toBeVisible();expect(downloads).toHaveLength(0);
 await page.goto('/');await expect(page.locator('.home-intro')).toBeVisible();
 expect(await page.locator('.hero-video').evaluate(v=>v.paused)).toBe(true);expect(downloads).toHaveLength(0);
 await page.getByRole('button',{name:'Play background video',exact:true}).click();
 await expect.poll(()=>page.locator('.hero-video').evaluate(v=>!v.paused&&v.currentTime>.1)).toBe(true);
});

test('optimized fast-start videos support exact byte ranges on the production Worker',async()=>{
 for(const name of ['library-hero-v1.mp4','library-hero-mobile-v1.mp4']){
  const bytes=fs.readFileSync(`public/video/${name}`);
  expect(bytes.length).toBeLessThan(name.includes('mobile')?450000:1100000);
  expect(bytes.indexOf(Buffer.from('moov'))).toBeLessThan(bytes.indexOf(Buffer.from('mdat')));
  const env={ASSETS:{fetch:async()=>new Response(bytes,{headers:{'Content-Type':'video/mp4','Content-Length':String(bytes.length)}})}};
  const response=await worker.fetch(new Request(`https://library.example/video/${name}`,{headers:{Range:'bytes=1000-1999'}}),env);
  expect(response.status).toBe(206);expect(response.headers.get('Content-Range')).toBe(`bytes 1000-1999/${bytes.length}`);
  expect(Buffer.from(await response.arrayBuffer()).equals(bytes.subarray(1000,2000))).toBe(true);
 }
});
