import {test,expect} from '@playwright/test';

const guide=page=>page.locator('.reader-tour-dialog');
test('a new guest gets eight steps with three controls each, real screenshots, then login',async({page})=>{
 const failures=[];page.on('pageerror',error=>failures.push(error.message));
 await page.goto('/#/letters/53');await expect(guide(page)).toBeVisible();
 await expect.poll(()=>guide(page).evaluate(el=>el.matches(':modal'))).toBe(true);
 await expect(page.getByRole('heading',{name:'Meet your reading tools',exact:true})).toBeFocused();
 await expect(guide(page).getByRole('button',{name:'Back',exact:true})).toBeDisabled();
 await page.keyboard.press('s');await page.keyboard.press('a');await page.keyboard.press('c');
 await expect(page.locator('.reader-side-panel')).toHaveCount(0);
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('bookmarks')||'[]'))).toHaveLength(0);
 await expect(guide(page)).toContainText('Select');await expect(guide(page)).toContainText('Marker');await expect(guide(page)).toContainText('Pencil');
 for(let index=0;index<8;index++){
  await expect(guide(page).locator('.reader-guide-cards>li')).toHaveCount(3);
  await expect(guide(page).locator('.reader-guide-progress')).toContainText(`Step ${index+1} of 8`);
  await expect.poll(()=>guide(page).locator('img').evaluate(image=>image.complete&&image.naturalWidth>0)).toBe(true);
  await expect(guide(page).getByRole('link',{name:'View full screenshot',exact:true})).toHaveAttribute('href',/tutorial\/[\w-]+\.png$/);
  if(index<7)await guide(page).getByRole('button',{name:'Next',exact:true}).click();
 }
 await guide(page).getByRole('button',{name:'Back',exact:true}).click();await expect(guide(page)).toContainText('Step 7 of 8');
 await guide(page).getByRole('button',{name:'Next',exact:true}).click();await guide(page).getByRole('button',{name:'Continue to login',exact:true}).click();
 await expect(guide(page)).toHaveCount(0);await expect(page.getByRole('dialog',{name:'Sign in to your library',exact:true})).toBeVisible();
 await expect(page.getByLabel('Email address',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Continue with Google',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('nahjul-reader-tour-v1'))).toBe('complete');
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 await expect(page).toHaveURL(/#\/letters\/53$/);await expect(page.locator('.annotatable-text')).toBeVisible();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('nahjul-annotations-v1')||'[]'))).toHaveLength(0);
 await page.reload();await expect(page.locator('.annotatable-text')).toBeVisible();await expect(page.locator('.study-login-dialog')).toHaveCount(0);
 expect(failures).toEqual([]);
});

test('tutorial screenshots do not download until the guide opens',async({page})=>{
 const images=[];page.on('request',request=>{if(request.url().includes('/tutorial/'))images.push(request.url())});
 await page.goto('/');await expect(page.locator('.home-intro')).toBeVisible();expect(images).toHaveLength(0);
 await page.evaluate(()=>location.hash='#/letters/1');await expect(guide(page)).toBeVisible();
 await expect.poll(()=>images.length).toBe(1);
});

test('guide skips to login, can be dismissed, and can be replayed from the reader',async({page})=>{
 await page.goto('/#/letters/1');await expect(guide(page)).toBeVisible();
 await page.getByRole('button',{name:'Skip tour',exact:true}).click();await expect(page.getByLabel('Email address',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 await page.getByRole('button',{name:'Reader guide',exact:true}).click();await expect(guide(page)).toBeVisible();
 await page.getByRole('button',{name:'Go to guide step 4',exact:true}).click();await expect(guide(page)).toContainText('Make the text comfortable');
 await page.keyboard.press('ArrowRight');await expect(guide(page)).toContainText('Move through the book');
 await expect(page).toHaveURL(/#\/letters\/1$/);
 await page.keyboard.press('ArrowLeft');await expect(guide(page)).toContainText('Make the text comfortable');
 await page.keyboard.press('Escape');await expect(guide(page)).toHaveCount(0);
 await expect(page.locator('.reader-side-panel')).toHaveCount(0);await expect(page.locator('.annotatable-text')).toBeVisible();
 await page.getByRole('button',{name:'Reader guide',exact:true}).click();await expect(guide(page)).toContainText('Meet your reading tools');
 await page.getByRole('button',{name:'Close reader guide',exact:true}).click();await expect(page.getByRole('button',{name:'Reader guide',exact:true})).toBeFocused();
});

test('tutorial is shown on the first letter even when the guest has already read a saying',async({page})=>{
 await page.goto('/#/sayings/81');await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 await page.evaluate(()=>location.hash='#/letters/1');await expect(guide(page)).toBeVisible();
 await page.getByRole('button',{name:'Close reader guide',exact:true}).click();await page.reload();
 await expect(page.locator('.annotatable-text')).toBeVisible();await expect(guide(page)).toHaveCount(0);
});

for(const [width,height,theme] of [[320,480,'light'],[390,844,'sepia'],[768,700,'gray'],[1440,900,'dark'],[844,390,'sepia']]){
 test(`reader guide fits ${width}x${height} ${theme} with accessible footer and reduced motion`,async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width,height});
  await page.addInitScript(theme=>localStorage.setItem('theme',theme),theme);
  await page.goto('/#/letters/53');await expect(guide(page)).toBeVisible();
  const box=await guide(page).boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);expect(box.y+box.height).toBeLessThanOrEqual(height);
  expect(await guide(page).evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  expect(await page.locator('.reader-guide-layout').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  for(let index=0;index<7;index++){
   await expect(page.getByRole('button',{name:'Close reader guide',exact:true})).toBeInViewport();await expect(guide(page).getByRole('button',{name:'Next',exact:true})).toBeInViewport();
   await guide(page).getByRole('button',{name:'Next',exact:true}).click();
  }
  await expect(guide(page).getByRole('button',{name:'Continue to login',exact:true})).toBeInViewport();
  await page.screenshot({path:`tmp/reader-guide-${width}-${theme}.png`});
  await guide(page).getByRole('button',{name:'Continue to login',exact:true}).click();await expect(page.getByRole('button',{name:'Continue reading',exact:true})).toBeInViewport();
  await page.getByRole('button',{name:'Continue reading',exact:true}).click();await expect(page.locator('.reader-context-actions')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
 });
}
