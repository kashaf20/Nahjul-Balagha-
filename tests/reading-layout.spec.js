import {test,expect} from '@playwright/test';

test('Ashura lyrics have a separate usable scroll column and preserve position on close',async({page})=>{
 await page.setViewportSize({width:1440,height:760});await page.goto('/#/recitations/ziyarat-ashura');
 await expect(page.locator('.recitation-line-item')).toHaveCount(136);await page.evaluate(()=>scrollTo(0,850));
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();
 const lyrics=page.getByRole('main',{name:'Recitation text',exact:true}),settings=page.locator('.recitation-settings');
 await expect(lyrics).toHaveAttribute('data-settings-scroll','true');expect(await lyrics.evaluate(e=>e.scrollTop)).toBeCloseTo(850,0);
 const textBox=await lyrics.boundingBox(),panelBox=await settings.boundingBox();expect(panelBox.width).toBe(320);expect(textBox.x+textBox.width).toBeCloseTo(panelBox.x,0);
 await lyrics.focus();await page.keyboard.press('PageDown');await expect.poll(()=>lyrics.evaluate(e=>e.scrollTop)).toBeGreaterThan(1100);
 await page.mouse.move(450,350);await page.mouse.wheel(0,450);await expect.poll(()=>lyrics.evaluate(e=>e.scrollTop)).toBeGreaterThan(1550);
 const position=await lyrics.evaluate(e=>e.scrollTop);await page.keyboard.press('Escape');
 await expect(lyrics).not.toHaveAttribute('data-settings-scroll','true');expect(await page.evaluate(()=>scrollY)).toBeCloseTo(position,0);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();await expect(lyrics).toHaveAttribute('data-settings-scroll','true');
 await page.locator('#main-navigation').getByRole('button',{name:'Home',exact:true}).click();
 await expect(page.locator('.home-intro')).toBeInViewport();await expect(settings).toHaveCount(0);expect(await page.evaluate(()=>scrollY)).toBe(0);
});

test('narrow settings use the active website palette in all four themes',async({page})=>{
 await page.setViewportSize({width:1366,height:720});await page.goto('/#/recitations/ziyarat-ashura');await expect(page.locator('.recitation-line-item')).toHaveCount(136);
 await page.getByRole('button',{name:'Recitation settings',exact:true}).click();
 const colors=[];
 const readPalette=()=>page.evaluate(()=>{
  const app=document.querySelector('.app'),panel=document.querySelector('.recitation-settings'),card=document.querySelector('.recitation-font-tile');
  const probe=document.createElement('div');app.append(probe);probe.style.background='var(--surface-alt)';const cardColor=getComputedStyle(probe).backgroundColor;probe.remove();
  return {body:getComputedStyle(app).backgroundColor,panel:getComputedStyle(panel).backgroundColor,card:getComputedStyle(card).backgroundColor,cardColor,width:panel.getBoundingClientRect().width};
 });
 for(const name of ['Light','Sepia','Gray','Dark']){
  await page.locator('.site-header').getByRole('button',{name:`${name} theme`,exact:true}).click();
  await expect.poll(async()=>{const p=await readPalette();return p.panel===p.body&&p.card===p.cardColor}).toBe(true);
  const palette=await readPalette();
  expect(palette.panel).toBe(palette.body);expect(palette.card).toBe(palette.cardColor);expect(palette.width).toBe(320);colors.push(palette.panel);
 }
 expect(new Set(colors).size).toBe(4);
});

for(const width of [320,390,430])test(`phone hero keeps readable copy, reading action and supplied artwork at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:844});await page.goto('/');const hero=page.locator('.home-intro');await expect(hero).toBeVisible();
 const copy=await hero.locator('.home-intro-copy').boundingBox(),art=await hero.locator('.home-intro-background').boundingBox(),box=await hero.boundingBox();
 expect(box.height).toBeLessThan(850);expect(copy.width).toBeGreaterThan(width-75);expect(art.y+art.height).toBeLessThanOrEqual(box.y+box.height+1);expect(art.height).toBeGreaterThanOrEqual(220);
 await expect(hero.locator('img')).toHaveAttribute('src',/images\/library-hero-sunlit\.webp$/);expect(await hero.locator('img').evaluate(e=>e.naturalWidth)).toBeGreaterThan(0);
 for(const button of await hero.locator('.intro-actions button:visible').all()){
  const bounds=await button.boundingBox();expect(bounds.width).toBeGreaterThan(95);expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.x).toBeGreaterThanOrEqual(box.x);expect(bounds.x+bounds.width).toBeLessThanOrEqual(box.x+box.width);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('phone recitation heroes fit and Dua Ahad uses the corrected title and canonical link',async({page})=>{
 await page.setViewportSize({width:320,height:740});
 for(const [slug,title] of [['ziyarat-ashura','Ziyarat Ashura · Imam Hussain (AS)'],['dua-ahad','Dua Ahad']]){
  await page.goto('/#/recitations/'+slug);await expect(page.locator('.recitation-line-item').first()).toBeVisible();
  await expect(page.locator('.recitation-hero h1')).toHaveText(title);const hero=await page.locator('.recitation-hero').boundingBox();expect(hero.height).toBeLessThan(570);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
 }
});
