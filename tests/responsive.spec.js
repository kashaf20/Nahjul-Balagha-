import {test,expect} from '@playwright/test';
const views=[
 ['home','/','.home-intro'],['sermons','/#/sermons','.library-results'],['reader','/#/letters/53','.manuscript-paper'],
 ['highlights','/#/profile/highlights','.profile-collection'],['source','/#/source/324','.source-page'],
 ['about','/#/about','.about-content-grid'],['topics','/#/topics','.library-controls'],['search','/#/search','.library-controls'],
];
for(const width of [320,390,768,1024,1440]){
 test(`layouts stay contained and navigation works at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const [name,url,selector] of views){
   await page.goto(url,{waitUntil:'domcontentloaded'});await expect(page.locator(selector)).toBeVisible();
   const overflow=await page.evaluate(()=>({width:innerWidth,actual:document.documentElement.scrollWidth}));
   expect(overflow.actual,`${name} overflows at ${width}px`).toBeLessThanOrEqual(overflow.width);
   const header=await page.locator('.site-header').boundingBox();expect(header.width).toBeLessThanOrEqual(width);
   if(name==='highlights'&&width<=700){expect(await page.locator('.profile-banner h1').evaluate(e=>e.getBoundingClientRect().width)).toBeGreaterThanOrEqual(140);}
   if(name==='reader'&&width<=700){
    const buttons=await page.locator('.study-tool-modes button').evaluateAll(es=>es.map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})));
    for(const b of buttons){expect(b.w).toBeGreaterThanOrEqual(44);expect(b.h).toBeGreaterThanOrEqual(44)}
    expect(await page.locator('.reader-paper-wrap').evaluate(e=>e.getBoundingClientRect().width)).toBeLessThanOrEqual(width-30);
   }
  }
  if(width<=1100){
   const toggle=page.getByRole('button',{name:'Open navigation',exact:true});await toggle.click();
   await expect(page.getByRole('button',{name:'Close navigation',exact:true})).toHaveAttribute('aria-expanded','true');
   await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('button',{name:'Sermons',exact:true}).click();
   await expect(page.getByRole('heading',{name:'Sermons',exact:true})).toBeVisible();
   await expect(page.getByRole('button',{name:'Open navigation',exact:true})).toHaveAttribute('aria-expanded','false');
  }
  expect(errors).toEqual([]);
 });
}
test('homepage search, reading desk and local library shortcuts work',async({page})=>{
 await page.goto('/');await expect(page.locator('.home-intro')).toBeVisible();
 await page.getByRole('textbox',{name:'Search the library',exact:true}).fill('Letter 53');
 await page.getByRole('search').getByRole('button',{name:'Search',exact:true}).click();
 await expect(page.getByText('1 passage',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Read Letter 53',exact:true}).click();await expect(page.locator('.manuscript-paper')).toBeVisible();
 await page.getByRole('navigation',{name:'Breadcrumb',exact:true}).getByRole('button',{name:'Go to home',exact:true}).click();
 await expect(page.locator('.desk-current')).toContainText('CONTINUE READING');await expect(page.locator('.desk-current h3')).toHaveText('Letter 53');
});

