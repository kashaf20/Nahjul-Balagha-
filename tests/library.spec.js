import {test,expect} from '@playwright/test';
import fs from 'node:fs';
import crypto from 'node:crypto';
const entries=JSON.parse(fs.readFileSync('public/data/library.json','utf8'));
const pages=JSON.parse(fs.readFileSync('public/data/pages.json','utf8'));
const source=JSON.parse(fs.readFileSync('src/data/source.json','utf8'));
test('import preserves page archive, source hash, numbering, and references',()=>{
 expect(pages).toHaveLength(1024);expect(entries).toHaveLength(806);
 expect(crypto.createHash('sha256').update(fs.readFileSync('public/source/nahjul-balagha.pdf')).digest('hex')).toBe(source.sha256);
 for(const [type,count] of Object.entries(source.counts)){
  const items=entries.filter(e=>e.type===type);expect(items).toHaveLength(count);
  expect(new Set(items.map(e=>e.number)).size).toBe(count);
  for(const item of items){expect(item.text.length).toBeGreaterThan(10);expect(item.sections.length).toBeGreaterThan(0);for(const section of item.sections){expect(section.page).toBeGreaterThanOrEqual(item.pageStart);expect(section.page).toBeLessThanOrEqual(item.pageEnd);}}
 }
 expect(entries.some(e=>e.type==='Sermons'&&e.number===24)).toBe(false);
 expect(entries.find(e=>e.type==='Sayings'&&e.number===332).editorialNote).toContain('352');
 expect(entries.find(e=>e.type==='Letters'&&e.number===53).pageStart).toBe(816);
 expect(entries.find(e=>e.type==='Sayings'&&e.number===474).text).toContain('Eulogizing the Ansar');
});
test('collections, full text search, reader, bookmarks, and deep links',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.getByRole('heading',{name:'The peak of eloquence.'})).toBeVisible();
 await page.getByRole('navigation').getByRole('button',{name:'Letters',exact:true}).click();
 await expect(page.getByText('79 passages',{exact:true})).toBeVisible();
 await page.getByRole('textbox',{name:'Search passages'}).fill('Letter 53');
 await expect(page.getByText('1 passage',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Read Letter 53',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Letter 53',exact:true})).toBeVisible();
 await expect(page.getByRole('article')).toContainText('Malik');
 await page.getByRole('button',{name:'Bookmark passage',exact:true}).click();
 await page.reload();await expect(page.getByRole('heading',{name:'Letter 53',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'My bookmarks (1)'}).click();
 await expect(page.getByText('1 passage',{exact:true})).toBeVisible();
 await page.goto('/#/sermons/1');await expect(page.getByRole('heading',{name:entries.find(e=>e.type==='Sermons'&&e.number===1).title,exact:true})).toBeVisible();
 await expect(page.getByRole('article')).toContainText('Praise is due to Allah');
 expect(errors).toEqual([]);
});
test('all source pages are available and searchable',async({page})=>{
 await page.goto('/#/source/925');await expect(page.getByLabel('PDF page number')).toHaveValue('925');
 await expect(page.locator('.source-page')).toContainText('352. Imam Ali');
 await page.getByRole('textbox',{name:'Search all source pages'}).fill('Theology and Metaphysics');
 await expect(page.locator('.source-results button').first()).toBeVisible();
 await page.locator('.source-results button').first().click();
 await expect(page.getByLabel('PDF page number')).toBeVisible();
 await page.getByLabel('PDF page number').selectOption('1024');
 await expect(page.locator('.source-controls').getByRole('button',{name:'Next',exact:true})).toBeDisabled();
});
test('mobile layout and paginated sayings remain usable',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/#/sayings');
 await expect(page.getByText('489 passages',{exact:true})).toBeVisible();
 await expect(page.locator('.results article')).toHaveCount(24);
 await page.getByRole('button',{name:'Next →',exact:true}).click();
 await expect(page.getByText('Page 2 of 21',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 await page.screenshot({path:'tmp/pdfs/mobile-library.png',fullPage:true});
 await page.goto('/#/letters/53');await expect(page.getByRole('heading',{name:'Letter 53',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
