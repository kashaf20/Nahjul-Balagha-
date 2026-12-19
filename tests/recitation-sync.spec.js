import {test,expect} from '@playwright/test';
import fs from 'node:fs';
const track=JSON.parse(fs.readFileSync('public/data/recitations/ziyarat-ashura.json','utf8'));
async function open(page){
 await page.goto('/#/recitations/ziyarat-ashura');await expect(page.locator('.recitation-line-item')).toHaveCount(136);
 await expect.poll(()=>page.locator('#recitation-audio').evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await page.locator('#recitation-audio').evaluate(a=>{a.muted=true});
}
async function inReadingArea(page){
 return page.evaluate(()=>{
  const line=document.querySelector('.is-active .recitation-arabic'),player=document.querySelector('.recitation-player'),header=document.querySelector('.site-header');if(!line||!player)return false;
  const bounds=line.getBoundingClientRect(),headerBottom=header&&getComputedStyle(header).display!=='none'?header.getBoundingClientRect().bottom:0;
  return bounds.top>=headerBottom+8&&bounds.bottom<=player.getBoundingClientRect().top-8;
 });
}

test('cue changes follow the audio clock at normal and double playback speed',async({page})=>{
 await open(page);await page.getByRole('button',{name:'Play from line 19',exact:true}).click();
 await page.evaluate(()=>{
  window.cueChanges=[];new MutationObserver(()=>{
   const node=document.querySelector('.recitation-line-item.is-active');if(node)window.cueChanges.push({line:Number(node.dataset.line),time:document.querySelector('#recitation-audio').currentTime});
  }).observe(document.querySelector('.recitation-lines'),{subtree:true,attributes:true,attributeFilter:['class']});
 });
 for(const [id,rate] of [[20,1],[42,2]]){
  const start=track.lines[id-1].start;
  await page.locator('#recitation-audio').evaluate((audio,{time,rate})=>{audio.playbackRate=rate;audio.currentTime=time-.8},{time:start,rate});
  await expect(page.locator(`.is-active[data-line="${id}"]`)).toBeVisible();
  const change=await page.evaluate(id=>window.cueChanges.find(change=>change.line===id),id);
  expect(change).toBeTruthy();expect(change.time).toBeGreaterThanOrEqual(start-.015);expect(change.time-start).toBeLessThan(.20);
 }
 await page.locator('#recitation-audio').evaluate(a=>a.pause());
});

test('phone follow avoids the transport, settles smoothly and survives viewport resizing',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);
 await page.getByRole('button',{name:'Play from line 19',exact:true}).click();
 await expect.poll(()=>inReadingArea(page)).toBe(true);
 await expect.poll(()=>page.evaluate(async()=>{
  const samples=[];const start=performance.now();while(performance.now()-start<220){samples.push(scrollY);await new Promise(requestAnimationFrame)}
  return Math.max(...samples)-Math.min(...samples);
 })).toBeLessThan(2);
 await page.setViewportSize({width:390,height:660});
 await expect.poll(()=>inReadingArea(page)).toBe(true);
 await page.setViewportSize({width:390,height:844});
 await expect.poll(()=>inReadingArea(page)).toBe(true);
 await page.locator('#recitation-audio').evaluate(a=>a.pause());
});

test('a real phone swipe pauses follow temporarily and then returns to the active line',async({browser})=>{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const page=await context.newPage();
 try{
  await open(page);await page.getByRole('button',{name:'Play from line 19',exact:true}).click();await expect.poll(()=>inReadingArea(page)).toBe(true);
  const session=await context.newCDPSession(page);
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:180,y:590}]});
  for(const y of [550,510,470,430,390,350])await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:180,y}]});
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect(page.getByRole('button',{name:'Return to current line',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Return to current line',exact:true})).not.toBeVisible({timeout:7000});
  await expect.poll(()=>inReadingArea(page),{timeout:5000}).toBe(true);
  await page.locator('#recitation-audio').evaluate(a=>a.pause());
 }finally{await context.close()}
});

test('long Arabic lines remain readable after text size and focus changes',async({page})=>{
 await page.setViewportSize({width:320,height:740});await open(page);
 await page.getByRole('button',{name:'Play from line 19',exact:true}).click();await expect.poll(()=>inReadingArea(page)).toBe(true);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();
 await page.getByRole('slider',{name:'Arabic size',exact:false}).evaluate(input=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,48);input.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.getByRole('button',{name:'Close recitation settings',exact:true}).click();
 await expect.poll(()=>inReadingArea(page)).toBe(true);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();await page.getByRole('button',{name:'Focus',exact:true}).click();
 await expect(page.locator('.site-header')).not.toBeVisible();await expect.poll(()=>inReadingArea(page)).toBe(true);
 await page.getByRole('button',{name:'Exit focus',exact:true}).click();await expect.poll(()=>inReadingArea(page)).toBe(true);
 await page.locator('#recitation-audio').evaluate(a=>a.pause());
});
