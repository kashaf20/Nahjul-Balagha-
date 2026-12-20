import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {activeCueAt,repeatCueAt} from '../src/recitation.js';
const track=JSON.parse(fs.readFileSync('public/data/recitations/dua-ahd.json','utf8'));
const media=page=>page.locator('#recitation-audio');
async function open(page){
 await page.goto('/#/recitations/dua-ahd');await expect(page.locator('.recitation-line-item')).toHaveCount(80);
 await expect.poll(()=>media(page).evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await media(page).evaluate(a=>{a.muted=true});
}
async function navigate(page,name){await page.locator('#main-navigation').getByRole('button',{name,exact:true}).click()}
async function currentArabicIsVisible(page){
 return page.evaluate(()=>{
  const line=document.querySelector('.is-active .recitation-arabic'),player=document.querySelector('.recitation-player');if(!line||!player)return false;
  const box=line.getBoundingClientRect(),header=document.querySelector('.site-header');
  return box.top>=(header?.getBoundingClientRect().bottom||0)+8&&box.bottom<=player.getBoundingClientRect().top-8;
 });
}

test('Dua Ahad preserves the supplied text, original audio and recording differences',()=>{
 expect(crypto.createHash('sha256').update(fs.readFileSync('public/'+track.audio)).digest('hex')).toBe(track.audioSha256);
 const source=fs.readFileSync('data/recitations/dua-ahd-source.txt','utf8');
 expect(track.lines).toHaveLength(80);expect(track.lines.filter(l=>l.spoken!==false)).toHaveLength(79);
 for(const [index,line] of track.lines.entries()){
  for(const key of ['arabic','transliteration','translation'])expect(source).toContain(line[key]);
  expect(line.id).toBe(index+1);expect(line.end).toBeLessThanOrEqual(track.duration);
  expect(line.end-line.start).toBeGreaterThanOrEqual(0);
  if(index)expect(line.start).toBe(track.lines[index-1].end);
 }
 expect(track.lines[62].spoken).toBe(false);expect(track.lines[62].end).toBe(track.lines[62].start);
 expect(activeCueAt(track.lines,361.8)).toBe(63);
 expect(track.lines[0].start).toBeCloseTo(7.223,2);
 expect(track.lines[39].start).toBeCloseTo(250.162,2);
 expect(track.lines[79].start).toBeCloseTo(474.282,2);
 for(const time of [475,487,500])expect(activeCueAt(track.lines,time)).toBe(79);
 expect(activeCueAt(track.lines,510)).toBe(-1);
 expect(track.timing.revision).toBe(2);expect(track.opening.start).toBeCloseTo(.683,2);expect(track.opening.end).toBe(track.lines[0].start);
 expect(repeatCueAt(track,2)).toBe(-1);expect(repeatCueAt(track,200)).toBe(29);
 const openingSource=fs.readFileSync('data/recitations/ziyarat-ashura-source.txt','utf8');
 for(const key of ['arabic','transliteration','translation'])expect(openingSource).toContain(track.opening[key]);
});

test('Dua Ahad is discoverable on home, recitation index and global search',async({page})=>{
 await page.goto('/');await expect(page.locator('.home-recitations .recitation-card')).toHaveCount(3);
 await page.locator('.home-recitations .recitation-card').filter({hasText:'Dua Ahad'}).click();
 await expect(page).toHaveURL(/#\/recitations\/dua-ahad$/);await expect(page.locator('.recitation-line-item')).toHaveCount(80);
 await navigate(page,'Recitations');await page.getByLabel('Search recitations',{exact:true}).fill('Ahad');
 await expect(page.locator('.recitation-card')).toHaveCount(1);await expect(page.locator('.recitation-card')).toContainText('Dua Ahad');
 await page.getByLabel('Search recitations',{exact:true}).blur();await page.keyboard.press('/');await page.getByLabel('Search everything',{exact:true}).fill('Dua Ahad');
 await page.locator('.global-result').filter({hasText:'Dua Ahad'}).click();await expect(page.locator('.recitation-line-item')).toHaveCount(80);
});

test('Dua follows real playback on a phone and skips the unrecited salutation',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);
 await page.getByRole('button',{name:'Play from line 40',exact:true}).click();
 await expect(media(page)).toHaveJSProperty('paused',false);
 await expect(page.locator('.is-active[data-line="40"]')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>{
  const box=document.querySelector('.is-active .recitation-arabic').getBoundingClientRect();
  return box.top>document.querySelector('.site-header').getBoundingClientRect().bottom&&box.bottom<document.querySelector('.recitation-player').getBoundingClientRect().top;
 })).toBe(true);
 await media(page).evaluate((a,time)=>{a.currentTime=time},track.lines[40].start-.65);
 await expect(page.locator('.is-active[data-line="41"]')).toBeVisible();
 await media(page).evaluate((a,time)=>{a.pause();a.currentTime=time},track.lines[61].start+.1);
 await expect(page.locator('.is-active[data-line="62"]')).toBeVisible();
 await page.getByRole('button',{name:'Next recitation line',exact:true}).click();
 await expect(page.locator('.is-active[data-line="64"]')).toBeVisible();
 await expect(page.getByRole('button',{name:'Line 63, not recited in this recording',exact:true})).toBeDisabled();
});

test('compact player persists across pages and controls the same audio element',async({page})=>{
 await open(page);await page.getByRole('button',{name:'Play from line 20',exact:true}).click();
 await navigate(page,'Home');await expect(page.locator('.recitation-mini')).toBeVisible();
 await expect(media(page)).toHaveCount(1);await expect(media(page)).toHaveJSProperty('paused',false);
 const position=await media(page).evaluate(a=>a.currentTime);
 await page.locator('.recitation-mini').getByRole('button',{name:'Pause recitation',exact:true}).click();await expect(media(page)).toHaveJSProperty('paused',true);
 await page.getByRole('button',{name:'Expand audio controls',exact:true}).click();await expect(page.getByRole('slider',{name:'Seek recitation audio',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Collapse audio controls',exact:true}).click();await expect(page.locator('.recitation-mini')).toBeVisible();
 await page.locator('.recitation-mini').getByRole('button',{name:'Play recitation',exact:true}).click();
 await expect.poll(()=>media(page).evaluate(a=>a.currentTime)).toBeGreaterThan(position);
 await page.locator('.recitation-player-track').click();await expect(page).toHaveURL(/#\/recitations\/dua-ahad$/);
 await expect(page.locator('.is-active[data-line="20"]')).toBeVisible();
 await navigate(page,'Home');await page.getByRole('button',{name:'Close audio player',exact:true}).click();
 await expect(page.locator('.recitation-player')).toHaveCount(0);await expect(media(page)).toHaveJSProperty('paused',true);
});

test('browsing another recitation preserves playback; switching restores each position',async({page})=>{
 await open(page);await page.getByRole('button',{name:'Play from line 30',exact:true}).click();
 await page.getByRole('button',{name:'Repeat: off',exact:true}).click();
 await navigate(page,'Recitations');await page.locator('.recitation-card').filter({hasText:'Ziyarat Ashura'}).click();
 await expect(page.locator('.recitation-line-item')).toHaveCount(136);
 await expect(media(page)).toHaveJSProperty('paused',false);await expect(media(page)).toHaveAttribute('src',/dua-ahd/);
 await expect(page.locator('.recitation-line-item.is-active')).toHaveCount(0);
 await page.getByRole('button',{name:'Play from line 10',exact:true}).click();
 await expect(media(page)).toHaveAttribute('src',/ziyarat-ashura/);await expect(page.locator('.is-active[data-line="10"]')).toBeVisible();
 await expect(media(page)).toHaveJSProperty('paused',false);
 await navigate(page,'Recitations');await page.locator('.recitation-card').filter({hasText:'Dua Ahad'}).click();
 await expect(page.locator('.recitation-line-item')).toHaveCount(80);
 await page.locator('.recitation-hero-actions .primary').click();
 await expect(media(page)).toHaveAttribute('src',/dua-ahd/);await expect(page.locator('.is-active[data-line="30"]')).toBeVisible();
 const position=await media(page).evaluate(a=>{a.pause();return a.currentTime});
 await page.reload();await expect.poll(()=>media(page).evaluate(a=>a.readyState)).toBeGreaterThan(0);
 expect(Math.abs(await media(page).evaluate(a=>a.currentTime)-position)).toBeLessThan(.4);
 await expect(media(page)).toHaveJSProperty('paused',true);await expect(media(page)).toHaveCount(1);
});

test('phone mini player and reference settings fit the viewport with working vertical sliders',async({page})=>{
 await page.setViewportSize({width:320,height:740});await open(page);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();
 const panel=page.getByRole('dialog',{name:'Reading Settings',exact:true});
 for(const name of ['Arabic size','Brightness']){
  const slider=panel.getByRole('slider',{name,exact:true}),box=await slider.boundingBox();expect(box.height).toBeGreaterThan(box.width*2);
  await slider.focus();await page.keyboard.press('ArrowUp');
 }
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('nahjul-recitation-preferences-v1')));expect(saved.arabicSize).toBe(39);
 await expect(panel.locator('a[download]')).toHaveAttribute('href',/dua-ahd/);
 await page.keyboard.press('Escape');
 await page.evaluate(()=>{location.hash='#/'});await expect(page.locator('.recitation-mini')).toBeVisible();
 const box=await page.locator('.recitation-mini').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(320);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});

test('a failed lyric request can be retried without losing audio controls',async({page})=>{
 let fail=true;await page.route('**/data/recitations/dua-ahd.json*',route=>fail?route.fulfill({status:503,body:'Unavailable'}):route.continue());
 await page.goto('/#/recitations/dua-ahd');await expect(page.getByRole('button',{name:'Try again',exact:true})).toBeVisible();
 fail=false;await page.getByRole('button',{name:'Try again',exact:true}).click();await expect(page.locator('.recitation-line-item')).toHaveCount(80);
 await page.getByRole('button',{name:'Play from line 15',exact:true}).click();
 await expect(page.locator('.is-active[data-line="15"]')).toBeVisible();await expect(media(page)).toHaveJSProperty('paused',false);
});

test('phone mini player returns to the current line while paused with Follow off',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);
 await page.getByRole('button',{name:'Play from line 55',exact:true}).click();await media(page).evaluate(a=>a.pause());
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();await page.getByRole('button',{name:'Follow',exact:true}).click();await page.keyboard.press('Escape');
 await page.evaluate(()=>{location.hash='#/'});await expect(page.locator('.recitation-mini')).toBeVisible();
 // The reading DOM is mounted after navigation through a cached-data promise.
 await page.locator('.recitation-player-track').click();await expect(page.locator('.is-active[data-line="55"]')).toBeVisible();
 await expect.poll(()=>currentArabicIsVisible(page)).toBe(true);await expect(media(page)).toHaveJSProperty('paused',true);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('nahjul-recitation-preferences-v1')).follow)).toBe(false);
 // With Follow off, subsequently browsing the text must not snap back.
 await page.mouse.move(100,300);await page.mouse.wheel(0,450);await expect.poll(()=>currentArabicIsVisible(page)).toBe(false);
});

test('desktop reading sidebar leaves the page interactive and both scroll independently',async({page})=>{
 await page.setViewportSize({width:1440,height:520});await open(page);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();
 const panel=page.getByRole('dialog',{name:'Reading Settings',exact:true});await expect(panel).toHaveAttribute('aria-modal','false');
 const reading=page.locator('.recitation-page');await expect(reading).toHaveAttribute('data-settings-scroll','true');
 await expect(reading).toHaveCSS('overflow-y','auto');
 await page.mouse.move(350,300);await page.mouse.wheel(0,500);
 await expect.poll(()=>reading.evaluate(e=>e.scrollTop)).toBeGreaterThan(250);await expect(panel).toBeVisible();
 await page.mouse.move(1250,470);await page.mouse.wheel(0,350);
 await expect.poll(()=>panel.evaluate(element=>element.scrollTop)).toBeGreaterThan(0);
 await expect(panel).toBeVisible();
 await page.locator('[data-line="3"] .recitation-verse-body').click();await expect(media(page)).toHaveJSProperty('paused',false);
 await expect(page.locator('.is-active[data-line="3"]')).toBeVisible();
 await expect(panel).toBeVisible();
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement,'::-webkit-scrollbar').width)).toBe('6px');
 expect(await panel.evaluate(element=>getComputedStyle(element,'::-webkit-scrollbar').width)).toBe('6px');
});

test('Dua opening and lyric boundaries highlight from the native audio clock at 1x and 2x',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);
 await page.getByRole('button',{name:'Play opening Bismillah',exact:true}).click();
 await expect(page.locator('.recitation-opening.is-active')).toBeVisible();await expect.poll(()=>currentArabicIsVisible(page)).toBe(true);
 await page.getByRole('button',{name:'Repeat: off',exact:true}).click();
 await media(page).evaluate((a,time)=>{a.currentTime=time},track.opening.end-.07);
 await expect.poll(()=>media(page).evaluate(a=>a.currentTime)).toBeLessThan(track.opening.start+1);
 await page.getByRole('button',{name:'Repeat: current line',exact:true}).click();await page.getByRole('button',{name:'Repeat: whole recitation',exact:true}).click();
 await page.evaluate(()=>{
  window.duaCueChanges=[];new MutationObserver(()=>{
   const node=document.querySelector('.recitation-lines .is-active');if(node)window.duaCueChanges.push({line:node.dataset.line,time:document.querySelector('#recitation-audio').currentTime});
  }).observe(document.querySelector('.recitation-lines'),{subtree:true,attributes:true,attributeFilter:['class']});
 });
 for(const [id,rate] of [[1,1],[21,2],[40,1],[64,2],[80,2]]){
  const start=track.lines[id-1].start;
  await media(page).evaluate((a,{start,rate})=>{a.playbackRate=rate;a.currentTime=start-.8},{start,rate});
  await expect(page.locator(`.is-active[data-line="${id}"]`)).toBeVisible();
  const change=await page.evaluate(id=>window.duaCueChanges.find(c=>c.line===String(id)),id);
  expect(change).toBeTruthy();expect(change.time).toBeGreaterThanOrEqual(start-.015);expect(change.time-start).toBeLessThan(.2);
 }
 await media(page).evaluate(a=>a.pause());
 // Review checkpoints span the recording and the three closing repetitions.
 for(const [position,id] of [[7.4,1],[28.7,5],[144.3,21],[177.7,27],[250.4,40],[315.2,51],[358.2,62],[361.9,64],[439.6,75],[474.5,80],[486,80],[500,80]]){
  await media(page).evaluate((a,time)=>{a.currentTime=time},position);
  await expect(page.locator(`.is-active[data-line="${id}"]`)).toBeVisible();
 }
});
