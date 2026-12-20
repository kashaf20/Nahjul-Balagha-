import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {activeCueAt} from '../src/recitation.js';
const track=JSON.parse(fs.readFileSync('public/data/recitations/dua-noor.json','utf8'));
const media=page=>page.locator('#recitation-audio');
async function open(page){
 await page.goto('/#/recitations/dua-noor');await expect(page.locator('.recitation-line-item')).toHaveCount(16);
 await expect.poll(()=>media(page).evaluate(a=>a.readyState)).toBeGreaterThan(0);await media(page).evaluate(a=>{a.muted=true});
}

test('Dua Noor preserves the original recording and matches the supplied recording edition',()=>{
 expect(crypto.createHash('sha256').update(fs.readFileSync('public/'+track.audio)).digest('hex')).toBe(track.audioSha256);
 const source=fs.readFileSync('data/recitations/dua-noor-source.txt','utf8');expect(track.lines).toHaveLength(16);
 for(const [index,line] of track.lines.entries()){
  for(const key of ['arabic','translation','transliteration'])expect(source).toContain(line[key]);
  expect(line.id).toBe(index+1);expect(line.end).toBeGreaterThan(line.start);expect(line.end).toBeLessThan(track.duration);
  if(index)expect(line.start).toBe(track.lines[index-1].end);
 }
 expect(track.lines[0].start).toBeCloseTo(7.923,2);expect(track.lines[4].start).toBeCloseTo(29.302,2);expect(track.lines[8].start).toBeCloseTo(59.163,2);
 expect(track.lines[15].start).toBeCloseTo(96.803,2);expect(track.lines[15].end).toBe(111.8);
 expect(activeCueAt(track.lines,0)).toBe(-1);expect(activeCueAt(track.lines,118)).toBe(-1);
 expect(track.textNotes.unrecitedTransliterationVariants).toHaveLength(2);
 expect(track.lines.some(line=>track.textNotes.unrecitedTransliterationVariants.includes(line.transliteration))).toBe(false);
 expect(track.lines[1].translation).toBe('In the Name of Allah, the Light.');
});

test('Noor is available from the home collection and global search',async({page})=>{
 await page.goto('/');await expect(page.locator('.home-recitations .recitation-card')).toHaveCount(3);
 await page.locator('.home-recitations .recitation-card').filter({hasText:'Dua Noor'}).click();
 await expect(page).toHaveURL(/#\/recitations\/dua-noor$/);await expect(page.locator('.recitation-line-item')).toHaveCount(16);
 await expect(page.locator('.recitation-hero h1')).toHaveText('Dua Noor');await expect(media(page)).toHaveJSProperty('paused',true);
 await page.keyboard.press('/');await page.getByLabel('Search everything',{exact:true}).fill('Noor');
 await page.locator('.global-result').filter({hasText:'Dua Noor'}).click();await expect(page.locator('.recitation-line-item')).toHaveCount(16);
});

test('Noor highlights the native audio clock and follows on a phone at normal and double speed',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);
 await page.getByRole('button',{name:'Play from line 3',exact:true}).click();await expect(media(page)).toHaveJSProperty('paused',false);
 await page.evaluate(()=>{
  window.noorCues=[];new MutationObserver(()=>{const node=document.querySelector('.recitation-line-item.is-active');if(node)window.noorCues.push({id:Number(node.dataset.line),time:document.querySelector('#recitation-audio').currentTime})}).observe(document.querySelector('.recitation-lines'),{subtree:true,attributes:true,attributeFilter:['class']});
 });
 for(const [id,rate] of [[5,1],[9,2],[16,1]]){
  const start=track.lines[id-1].start;
  await media(page).evaluate((a,{start,rate})=>{a.playbackRate=rate;a.currentTime=start-.8},{start,rate});
  await expect(page.locator(`.is-active[data-line="${id}"]`)).toBeVisible();
  const cue=await page.evaluate(id=>window.noorCues.find(c=>c.id===id),id);expect(cue.time).toBeGreaterThanOrEqual(start-.015);expect(cue.time-start).toBeLessThan(.2);
  await expect.poll(()=>page.evaluate(()=>{const text=document.querySelector('.is-active .recitation-arabic').getBoundingClientRect();return text.top>document.querySelector('.site-header').getBoundingClientRect().bottom&&text.bottom<document.querySelector('.recitation-player').getBoundingClientRect().top})).toBe(true);
 }
 await media(page).evaluate(a=>a.pause());
});

for(const width of [320,390,768,1440])test(`balanced player keeps playback centred and every control inside ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});await open(page);
 const player=page.locator('.recitation-player'),play=player.getByRole('button',{name:'Play recitation',exact:true});
 const box=await player.boundingBox(),toggle=await play.boundingBox();expect(Math.abs(toggle.x+toggle.width/2-(box.x+box.width/2))).toBeLessThan(1);
 for(const button of await player.locator('.recitation-player-controls button').all()){
  const b=await button.boundingBox();expect(b.x).toBeGreaterThanOrEqual(box.x);expect(b.x+b.width).toBeLessThanOrEqual(box.x+box.width);
 }
 await expect(player.locator('.recitation-now-playing-copy strong')).toHaveText('Dua Noor');
 await player.getByRole('button',{name:'Auto-scroll lyrics',exact:true}).click();await expect(player.getByRole('button',{name:'Auto-scroll lyrics',exact:true})).toHaveAttribute('aria-pressed','false');
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();await expect(page.getByRole('button',{name:'Follow',exact:true})).toHaveAttribute('aria-pressed','false');
});

test('Noor continues in the mini player and returns to its current reading position',async({page})=>{
 await page.setViewportSize({width:390,height:844});await open(page);await page.getByRole('button',{name:'Play from line 10',exact:true}).click();
 await page.evaluate(()=>{location.hash='#/'});await expect(page.locator('.recitation-mini')).toBeVisible();
 await expect(page.locator('.recitation-mini .recitation-player-track')).toContainText('Dua Noor');await expect(media(page)).toHaveJSProperty('paused',false);
 await page.locator('.recitation-mini').getByRole('button',{name:'Pause recitation',exact:true}).click();await page.locator('.recitation-player-track').click();
 await expect(page).toHaveURL(/#\/recitations\/dua-noor$/);await expect(page.locator('.is-active[data-line="10"]')).toBeInViewport({ratio:.5});
 await expect(media(page)).toHaveJSProperty('paused',true);await expect(media(page)).toHaveCount(1);
});
