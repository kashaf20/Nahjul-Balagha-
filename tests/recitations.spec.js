import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {activeCueAt} from '../src/recitation.js';
const track=JSON.parse(fs.readFileSync('public/data/recitations/ziyarat-ashura.json','utf8'));
const audio=page=>page.locator('#recitation-audio');
async function openRecitation(page){
 await page.goto('/#/recitations/ziyarat-ashura');await expect(page.locator('.recitation-line-item')).toHaveCount(136);
 await expect.poll(()=>audio(page).evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await audio(page).evaluate(a=>{a.muted=true});
}
async function pause(page){await audio(page).evaluate(a=>a.pause());await expect(audio(page)).toHaveJSProperty('paused',true)}

test('timings belong to the supplied recording and preserve all text and instructions',()=>{
 expect(crypto.createHash('sha256').update(fs.readFileSync('public/'+track.audio)).digest('hex')).toBe(track.audioSha256);
 expect(track.lines).toHaveLength(136);expect(track.lines.filter(line=>line.instruction)).toHaveLength(4);
 const source=fs.readFileSync('data/recitations/ziyarat-ashura-source.txt','utf8');
 for(const [index,line] of track.lines.entries()){
  expect(source).toContain(line.arabic);expect(source).toContain(line.transliteration);expect(source).toContain(line.translation);
  expect(line.id).toBe(index+1);expect(line.start).toBeGreaterThanOrEqual(0);expect(line.end).toBeGreaterThan(line.start);expect(line.end).toBeLessThanOrEqual(track.duration);
  if(index)expect(line.start).toBe(track.lines[index-1].end);
 }
 // Anchor examples cover the intro, separated phrases, closing salams and outro.
 expect(activeCueAt(track.lines,0)).toBe(-1);
 for(const id of [1,2,18,20,75,107,113,119,136])expect(activeCueAt(track.lines,track.lines[id-1].start+.05)).toBe(id-1);
 expect(activeCueAt(track.lines,690)).toBe(-1);
 // Acoustic checkpoints guard against restoring the earlier pause-based map.
 expect(track.timing.revision).toBe(2);
 expect(track.lines[21].start).toBeCloseTo(117.16,1);
 expect(track.lines[51].start).toBeCloseTo(252.80,1);
 expect(track.lines[97].start).toBeCloseTo(463.32,1);
 expect(track.lines[121].start).toBeCloseTo(604.52,1);
});

test('home and navigation open recitations without downloading audio on the homepage',async({page})=>{
 const requests=[];page.on('request',request=>{if(request.url().endsWith('.mp3'))requests.push(request.url())});
 await page.goto('/');await expect(page.locator('.home-recitations')).toBeVisible();expect(requests).toHaveLength(0);
 await page.locator('.home-recitations .recitation-card').filter({hasText:'Ziyarat Ashura'}).click();
 await expect(page).toHaveURL(/#\/recitations\/ziyarat-ashura$/);await expect(page.locator('.recitation-line-item')).toHaveCount(136);
 await expect(audio(page)).toHaveJSProperty('paused',true);
});

test('actual audio playback, seeking and line navigation follow the recording clock',async({page})=>{
 await openRecitation(page);
 await page.getByRole('button',{name:'Play from line 20',exact:true}).click();
 await expect(audio(page)).toHaveJSProperty('paused',false);await expect(page.locator('.is-active[data-line="20"]')).toBeVisible();
 expect(await audio(page).evaluate(a=>a.currentTime)).toBeGreaterThanOrEqual(track.lines[19].start);
 expect(await audio(page).evaluate(a=>a.currentTime)).toBeLessThan(track.lines[19].start+2);
 await expect.poll(async()=>{const box=await page.locator('[data-line="20"]').boundingBox();return box.y}).toBeGreaterThan(0);
 await expect(page.locator('[data-line="20"]')).toBeInViewport({ratio:.5});
 // A real seek event (as on the transport) must update the line without waiting
 // for an estimated interval or replaying from the beginning.
 await audio(page).evaluate((a,time)=>{a.currentTime=time},track.lines[74].start+.1);
 await expect(page.locator('.is-active[data-line="75"]')).toBeVisible();
 await expect.poll(async()=>{const box=await page.locator('[data-line="75"]').boundingBox();return box.y}).toBeGreaterThan(0);
 await expect(page.locator('[data-line="75"]')).toBeInViewport({ratio:.5});
 await pause(page);await page.getByRole('button',{name:'Next recitation line',exact:true}).click();
 await expect(page.locator('.is-active[data-line="76"]')).toBeVisible();await expect(audio(page)).toHaveJSProperty('paused',true);
 await page.getByRole('button',{name:'Previous recitation line',exact:true}).click();await expect(page.locator('.is-active[data-line="75"]')).toBeVisible();
});

test('translation, Arabic settings and listening position survive reload',async({page})=>{
 await openRecitation(page);
 await page.getByRole('button',{name:'Translation',exact:true}).click();await expect(page.locator('.recitation-translation')).toHaveCount(0);
 await page.getByRole('button',{name:'Transliteration',exact:true}).click();await expect(page.locator('.recitation-transliteration')).toHaveCount(0);
 await page.getByRole('button',{name:'Play from line 50',exact:true}).click();await expect(audio(page)).toHaveJSProperty('paused',false);await pause(page);
 const position=await audio(page).evaluate(a=>a.currentTime);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Reading Settings',exact:true})).toBeVisible();
 await page.getByRole('slider',{name:'Arabic size',exact:false}).evaluate(input=>{const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;setter.call(input,46);input.dispatchEvent(new Event('input',{bubbles:true}))});
 await page.keyboard.press('Escape');
 await expect(page.locator('.recitation-arabic').first()).toHaveCSS('font-size','46px');
 await page.reload();await expect.poll(()=>audio(page).evaluate(a=>a.readyState)).toBeGreaterThan(0);
 await expect(page.locator('.recitation-line-item')).toHaveCount(136);await expect(page.locator('.recitation-translation')).toHaveCount(0);await expect(page.locator('.recitation-transliteration')).toHaveCount(0);
 expect(Math.abs(await audio(page).evaluate(a=>a.currentTime)-position)).toBeLessThan(.4);await expect(audio(page)).toHaveJSProperty('paused',true);
 await expect(page.locator('.recitation-arabic').first()).toHaveCSS('font-size','46px');
});

test('speed, volume and line repeat control the actual audio element',async({page})=>{
 await openRecitation(page);
 await page.getByRole('button',{name:'Playback speed 1 times',exact:true}).click();await page.getByRole('group',{name:'Playback speed',exact:true}).getByRole('button',{name:'1.5×',exact:true}).click();await expect(audio(page)).toHaveJSProperty('playbackRate',1.5);
 await page.getByRole('button',{name:'Recitation volume',exact:true}).click();await page.getByRole('button',{name:'Mute audio',exact:true}).click();await expect(audio(page)).toHaveJSProperty('muted',true);
 await page.getByRole('button',{name:'Play from line 10',exact:true}).click();
 await page.getByRole('button',{name:'Repeat: off',exact:true}).click();
 await audio(page).evaluate((a,time)=>{a.currentTime=time},track.lines[9].end-.08);
 await expect.poll(()=>audio(page).evaluate(a=>a.currentTime)).toBeLessThan(track.lines[9].start+1);
 await expect(page.locator('.is-active[data-line="10"]')).toBeVisible();await pause(page);
});

test('follow can be paused for reading and playback continues between site pages',async({page})=>{
 await openRecitation(page);await page.getByRole('button',{name:'Play from line 30',exact:true}).click();
 await expect(page.locator('.is-active[data-line="30"]')).toBeVisible();await page.mouse.wheel(0,420);
 await expect(page.getByRole('button',{name:'Return to current line',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Return to current line',exact:true}).click();
 await expect(page.getByRole('button',{name:'Return to current line',exact:true})).not.toBeVisible();
 await page.locator('#main-navigation').getByRole('button',{name:'Home',exact:true}).click();
 await expect(page.locator('.home-intro')).toBeVisible();await expect(audio(page)).toHaveJSProperty('paused',false);await expect(page.locator('.recitation-player-track')).toBeVisible();
 await page.locator('.recitation-player-track').click();await expect(page).toHaveURL(/#\/recitations\/ziyarat-ashura$/);await expect(audio(page)).toHaveJSProperty('paused',false);await pause(page);
});

for(const width of [320,390,768,1440])test(`recitation and controls fit ${width}px in all themes`,async({page})=>{
 await page.setViewportSize({width,height:900});await openRecitation(page);
 for(const theme of ['Light','Sepia','Gray','Dark']){
  await page.locator('.site-header').getByRole('button',{name:`${theme} theme`,exact:true}).click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const player=await page.locator('.recitation-player').boundingBox();expect(player.x).toBeGreaterThanOrEqual(0);expect(player.x+player.width).toBeLessThanOrEqual(width);
 }
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();const panel=await page.locator('.recitation-settings').boundingBox();expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.x+panel.width).toBeLessThanOrEqual(width);
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Play from line 19',exact:true}).click();await expect(page.locator('.is-active[data-line="19"]')).toBeVisible();await pause(page);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
