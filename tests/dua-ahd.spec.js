import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {activeCueAt} from '../src/recitation.js';
const track=JSON.parse(fs.readFileSync('public/data/recitations/dua-ahd.json','utf8'));
const media=page=>page.locator('#recitation-audio');
async function open(page){
 await page.goto('/#/recitations/dua-ahd');await expect(page.locator('.recitation-line-item')).toHaveCount(80);
 await expect.poll(()=>media(page).evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await media(page).evaluate(a=>{a.muted=true});
}
async function navigate(page,name){await page.locator('#main-navigation').getByRole('button',{name,exact:true}).click()}

test('Dua Ahd preserves the supplied text, original audio and recording differences',()=>{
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
});

test('Dua Ahd is discoverable on home, recitation index and global search',async({page})=>{
 await page.goto('/');await expect(page.locator('.home-recitations .recitation-card')).toHaveCount(2);
 await page.locator('.home-recitations .recitation-card').filter({hasText:'Dua Ahd'}).click();
 await expect(page).toHaveURL(/#\/recitations\/dua-ahd$/);await expect(page.locator('.recitation-line-item')).toHaveCount(80);
 await navigate(page,'Recitations');await page.getByLabel('Search recitations',{exact:true}).fill('Ahad');
 await expect(page.locator('.recitation-card')).toHaveCount(1);await expect(page.locator('.recitation-card')).toContainText('Dua Ahd');
 await page.getByLabel('Search recitations',{exact:true}).blur();await page.keyboard.press('/');await page.getByLabel('Search everything',{exact:true}).fill('Dua Ahd');
 await page.locator('.global-result').filter({hasText:'Dua Ahd'}).click();await expect(page.locator('.recitation-line-item')).toHaveCount(80);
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
 await page.locator('.recitation-player-track').click();await expect(page).toHaveURL(/#\/recitations\/dua-ahd$/);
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
 await navigate(page,'Recitations');await page.locator('.recitation-card').filter({hasText:'Dua Ahd'}).click();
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
