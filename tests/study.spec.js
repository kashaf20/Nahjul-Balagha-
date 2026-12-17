import {test,expect} from '@playwright/test';
const key='nahjul-annotations-v1';
async function selectText(page,start=0,end=35){
 await page.locator('.annotatable-text p').first().evaluate((p,{start,end})=>{
  const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),nodes=[];let node;while(node=walker.nextNode())nodes.push(node);
  const locate=offset=>{for(const n of nodes){if(offset<=n.textContent.length)return [n,offset];offset-=n.textContent.length}return [nodes.at(-1),nodes.at(-1).textContent.length]};
  const [a,b]=locate(start),[c,d]=locate(end);const range=document.createRange();range.setStart(a,b);range.setEnd(c,d);const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
  p.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'mouse'}));
 },{start,end});
}
test('marker, notes and pencil persist and are accessible through profile',async({page})=>{
 await page.goto('/#/sayings/81');await expect(page.locator('.annotatable-text')).toBeVisible();
 await page.getByRole('button',{name:'Marker',exact:true}).click();await selectText(page);
 await expect(page.locator('mark')).toHaveCount(1);
 await page.reload();await expect(page.locator('mark')).toHaveCount(1);
 await page.getByRole('button',{name:'Add note',exact:true}).click();await selectText(page,40,70);
 await expect(page.getByRole('dialog')).toBeVisible();await page.getByLabel('Your reflection').fill('Remember to put knowledge into practice.');await page.getByRole('button',{name:'Save note',exact:true}).click();
 await expect(page.locator('.page-notes')).toContainText('Remember to put knowledge into practice.');
 await page.getByRole('button',{name:'Pencil',exact:true}).click();
 const box=await page.locator('.drawing-layer').boundingBox();
 await page.mouse.move(box.x+80,box.y+120);await page.mouse.down();await page.mouse.move(box.x+155,box.y+145,{steps:10});await page.mouse.up();
 await expect(page.locator('[data-drawing-id]')).toHaveCount(1);
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).map(a=>a.type),key)).toEqual(['highlight','note','drawing']);
 await page.reload();await expect(page.locator('[data-drawing-id]')).toHaveCount(1);await expect(page.locator('.page-notes')).toContainText('Remember to put knowledge into practice.');
 await page.getByRole('button',{name:'My saved study',exact:true}).click();
 await expect(page.getByRole('heading',{name:'My saved study',exact:true})).toBeVisible();
 await expect(page.locator('.saved-card')).toHaveCount(3);
 await page.getByRole('button',{name:'Notes',exact:true}).click();await expect(page.locator('.saved-card')).toHaveCount(1);
 await page.locator('.saved-card .text-link').click();await expect(page.locator('.page-notes')).toContainText('Remember to put knowledge into practice.');
 await page.getByRole('button',{name:'Eraser',exact:true}).click();await page.locator('mark').first().click();
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).filter(a=>a.type==='highlight').length,key)).toBe(0);
 await page.getByRole('button',{name:'Undo last mark',exact:true}).click();await expect(page.locator('[data-drawing-id]')).toHaveCount(0);
 await page.reload();await expect(page.locator('[data-drawing-id]')).toHaveCount(0);await expect(page.locator('.page-notes')).toContainText('Remember to put knowledge into practice.');
});
test('language buttons show pending state and keep English annotations intact',async({page})=>{
 await page.goto('/#/sayings/81');await expect(page.locator('.annotatable-text')).toBeVisible();
 await page.getByRole('button',{name:'Marker',exact:true}).click();await selectText(page);
 await page.getByRole('button',{name:'العربية Arabic',exact:true}).click();await expect(page.locator('.translation-request')).toContainText('Arabic reading is coming soon');
 await page.getByRole('button',{name:'اردو Urdu',exact:true}).click();await expect(page.locator('.translation-request')).toContainText('مستند ماخذ');
 await page.getByRole('button',{name:'Continue in English',exact:true}).click();await expect(page.locator('mark')).toHaveCount(1);
});
test('study tools, profile and consistent framing work on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto('/#/letters/1');await expect(page.locator('.study-tools')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'My profile and saved study',exact:true}).click();await expect(page.getByRole('heading',{name:'My saved study',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Edit profile name',exact:true}).click();await page.getByLabel('Profile name',{exact:true}).fill('Kashaf');await page.getByRole('button',{name:'Save profile name',exact:true}).click();
 await page.reload();await expect(page.getByRole('heading',{name:'Kashaf’s library',exact:false})).toBeVisible();
 await page.screenshot({path:'tmp/profile-mobile.png',fullPage:true});
});


test('dedicated Highlights and Saved passages sections show exact selections after reload',async({page})=>{
 await page.goto('/#/sayings/81');await expect(page.locator('.annotatable-text')).toBeVisible();
 const text=await page.locator('.annotatable-text p').first().textContent();
 const first='The worth of every man',second='his attainments';
 await page.getByRole('button',{name:'Marker',exact:true}).click();
 await selectText(page,text.indexOf(first),text.indexOf(first)+first.length);
 await page.getByRole('button',{name:'sage color',exact:true}).click();
 await selectText(page,text.indexOf(second),text.indexOf(second)+second.length);
 await page.getByRole('button',{name:'Bookmark passage',exact:true}).click();
 await page.getByRole('button',{name:'My saved study',exact:true}).click();
 await page.getByRole('button',{name:'Open highlights section',exact:true}).click();
 await expect(page).toHaveURL(/#\/profile\/highlights$/);
 await expect(page.getByRole('heading',{name:'My highlights',exact:true})).toBeVisible();
 await expect(page.locator('.highlight-card')).toHaveCount(2);
 expect((await page.locator('.exact-marked-words mark').allTextContents()).sort()).toEqual([first,second].sort());
 await page.reload();await expect(page.locator('.highlight-card')).toHaveCount(2);
 await page.getByRole('button',{name:'gold highlights',exact:true}).click();
 await expect(page.locator('.highlight-card')).toHaveCount(1);await expect(page.locator('.exact-marked-words mark')).toHaveText(first);
 await page.getByRole('button',{name:'All colors',exact:true}).click();
 await page.getByLabel('Search saved study',{exact:true}).fill(second);
 await expect(page.locator('.highlight-card')).toHaveCount(1);await expect(page.locator('.exact-marked-words mark')).toHaveText(second);
 await page.getByText('See surrounding text',{exact:true}).click();await expect(page.locator('.highlight-context p')).toContainText(second);
 await page.getByRole('button',{name:'Read in context',exact:true}).click();
 await expect(page.locator('.focused-highlight')).toHaveText(second);
 await page.getByRole('button',{name:'My saved study',exact:true}).click();
 await page.getByRole('button',{name:'Open saved passages section',exact:true}).click();
 await expect(page.getByRole('heading',{name:'My saved passages',exact:true})).toBeVisible();
 await expect(page.locator('.bookmark-card')).toHaveCount(1);await expect(page.locator('.highlight-card')).toHaveCount(0);
 await page.reload();await expect(page.getByRole('heading',{name:'My saved passages',exact:true})).toBeVisible();
});

test('a selection across paragraphs is saved as one complete highlight',async({page})=>{
 await page.goto('/#/sayings/81');await expect(page.locator('.annotatable-text')).toBeVisible();
 await page.getByRole('button',{name:'Marker',exact:true}).click();
 const selected=await page.locator('.annotatable-text').evaluate(container=>{
  const ps=container.querySelectorAll('p'),a=ps[0].firstChild,b=ps[1].firstChild;
  const range=document.createRange();range.setStart(a,15);range.setEnd(b,35);
  const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
  const texts=[ps[0].textContent.slice(15),ps[1].textContent.slice(0,35)];
  ps[1].dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerType:'mouse'}));return texts;
 });
 await page.getByRole('button',{name:'My saved study',exact:true}).click();
 await page.getByRole('button',{name:'Open highlights section',exact:true}).click();
 await expect(page.locator('.highlight-card')).toHaveCount(1);
 expect(await page.locator('.exact-marked-words mark').allTextContents()).toEqual(selected);
 await page.reload();await expect(page.locator('.exact-marked-words mark')).toHaveCount(2);expect(await page.locator('.exact-marked-words mark').allTextContents()).toEqual(selected);
 await page.getByRole('button',{name:'Delete saved annotation',exact:true}).click();
 await expect(page.locator('.highlight-card')).toHaveCount(0);
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).length,key)).toBe(0);
});

test('legacy highlights stay readable and section cards work on mobile',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.addInitScript(()=>localStorage.setItem('nahjul-annotations-v1',JSON.stringify([{id:'legacy-highlight',type:'highlight',contentId:'Sayings81',entryTitle:'Saying 81',contentType:'Sayings',number:81,language:'en',section:0,paragraph:'en:0:0',start:0,end:14,text:'Imam Ali ibn A',color:'gold',createdAt:'2026-12-17T12:00:00Z'}])));
 await page.goto('/#/profile/highlights');await expect(page.getByRole('heading',{name:'My highlights',exact:true})).toBeVisible();
 await expect(page.locator('.exact-marked-words mark')).toHaveText('Imam Ali ibn A');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'Open saved passages section',exact:true}).click();
 await expect(page.getByRole('heading',{name:'My saved passages',exact:true})).toBeVisible();
 await page.screenshot({path:'tmp/saved-sections-mobile.png',fullPage:true});
});

