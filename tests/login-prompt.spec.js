import {test,expect} from '@playwright/test';
test.beforeEach(async({page})=>{await page.addInitScript(()=>localStorage.setItem('nahjul-reader-tour-v1','complete'))});

const dialog=page=>page.getByRole('dialog',{name:'Save your reading progress',exact:true});
async function highlight(page){
 await page.getByRole('button',{name:'Marker',exact:true}).click();
 return page.locator('[data-paragraph]').first().evaluate(p=>{
  const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),node=walker.nextNode(),range=document.createRange();
  range.setStart(node,0);range.setEnd(node,Math.min(30,node.length));const text=range.toString();
  const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
  p.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));return text;
 });
}
test('reading invitation is optional, appears once per tab and preserves guest highlights',async({page})=>{
 await page.goto('/#/sayings/81');
 await expect(dialog(page)).toBeVisible();
 await expect(dialog(page)).toContainText('place in the book');
 await expect(dialog(page)).toContainText('Signing in is optional');
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 await expect(page.locator('.study-login-dialog')).toHaveCount(0);
 const text=await highlight(page);
 const prompt=page.getByRole('dialog',{name:'Keep your highlights',exact:true});
 await expect(prompt).toBeVisible();await expect(prompt).toContainText('saved on this device');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('nahjul-annotations-v1'))[0].text)).toBe(text);
 await page.keyboard.press('Escape');await expect(prompt).not.toBeVisible();
 await page.reload();await expect(page.locator('.annotatable-text mark').first()).toContainText(text);
 await expect(page.locator('.study-login-dialog')).toHaveCount(0);
 await page.evaluate(()=>location.hash='#/letters/1');await expect(page.locator('.reader-title')).toContainText('Letter 1');
 await expect(page.locator('.study-login-dialog')).toHaveCount(0);
 await highlight(page);await expect(prompt).toBeVisible();
 await expect(page.getByLabel('Email address',{exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Sign in & save my study',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Continue with Google',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 await expect(page.locator('.study-login-dialog')).toHaveCount(0);await expect(page).toHaveURL(/#\/letters\/1$/);
});

test('login is discoverable from desktop header and mobile navigation',async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.goto('/');await page.locator('.site-header').getByRole('button',{name:'Sign in',exact:true}).click();
 await expect(page.getByLabel('Email address',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Close login prompt',exact:true}).click();
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Open navigation',exact:true}).click();
 await page.getByRole('button',{name:'Sign in / create account',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'Navigation menu',exact:true})).not.toBeVisible();
 await expect(page.getByRole('dialog',{name:'Sign in to your library',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Create account',exact:true}).click();await expect(page.getByLabel('Your name',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.getByRole('button',{name:'Forgot password?',exact:true}).click();
 await expect(page.getByRole('button',{name:'Send reset link',exact:true})).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('.study-login-dialog')).toHaveCount(0);
 expect(await page.evaluate(()=>document.body.style.overflow)).not.toBe('hidden');
});

for(const theme of ['light','sepia','gray','dark'])test(`reading prompt fits small screens in ${theme} and respects reduced motion`,async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
  await page.addInitScript(theme=>{localStorage.setItem('theme',theme);sessionStorage.removeItem('nahjul-reading-invitation-seen')},theme);
  await page.setViewportSize({width:320,height:640});await page.goto('/#/source/925');
  await expect(dialog(page)).toBeVisible();
  expect(await dialog(page).evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  expect(await dialog(page).evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  const box=await dialog(page).boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(320);
  await page.getByRole('button',{name:'Create account',exact:true}).click();
  const form=page.getByRole('dialog',{name:'Create your account',exact:true});
  expect(await form.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.getByRole('button',{name:'Create my account',exact:true}).scrollIntoViewIfNeeded();
  await page.getByRole('button',{name:'Continue reading',exact:true}).click();
  await expect(page.getByLabel('PDF page number')).toHaveValue('925');
});

test('recitation prompt keeps the destination and keyboard focus stays inside the dialog',async({page})=>{
 await page.goto('/#/recitations/dua-noor');await expect(dialog(page)).toBeVisible();
 await expect(page.getByRole('heading',{name:'Save your reading progress',exact:true})).toBeFocused();
 const controls=dialog(page).getByRole('button');await controls.last().focus();await page.keyboard.press('Tab');await expect(controls.first()).toBeFocused();
 await page.keyboard.press('Shift+Tab');await expect(controls.last()).toBeFocused();
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 await expect(page).toHaveURL(/#\/recitations\/dua-noor$/);await expect(page.locator('.recitation-lines')).toBeVisible();
});

test('short phone screens keep close and guest actions visible while forms scroll',async({page})=>{
 await page.setViewportSize({width:320,height:480});await page.goto('/#/letters/53');await expect(dialog(page)).toBeVisible();
 await expect(page.getByRole('heading',{name:'Save your reading progress',exact:true})).toBeFocused();
 await page.getByRole('button',{name:'Create account',exact:true}).click();
 await page.getByLabel('Your name',{exact:true}).fill('A Reader');await page.getByLabel('Password',{exact:true}).fill('A sample password');
 await page.getByRole('button',{name:'Show password',exact:true}).click();await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','text');
 await page.getByRole('button',{name:'Hide password',exact:true}).click();await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','password');
 await page.setViewportSize({width:320,height:360});
 await expect(page.getByRole('button',{name:'Close login prompt',exact:true})).toBeInViewport();
 await expect(page.getByRole('button',{name:'Continue reading',exact:true})).toBeInViewport();
 await page.getByRole('button',{name:'Create my account',exact:true}).scrollIntoViewIfNeeded();
 await expect(page.getByRole('button',{name:'Close login prompt',exact:true})).toBeInViewport();
 await expect(page.getByRole('button',{name:'Continue reading',exact:true})).toBeInViewport();
 expect(await page.locator('.study-login-body').evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();await expect(page).toHaveURL(/#\/letters\/53$/);
});

test('invalid login shows a clear inline error and leaves retry and dismissal available',async({page})=>{
 await page.route('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?*',route=>route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:{code:400,message:'INVALID_LOGIN_CREDENTIALS'}})}));
 await page.goto('/#/sayings/81');await expect(dialog(page)).toBeVisible();
 await page.getByLabel('Email address',{exact:true}).fill('reader@example.com');await page.getByLabel('Password',{exact:true}).fill('A sample password');
 await page.getByRole('button',{name:'Sign in & save my study',exact:true}).click();
 await expect(page.locator('.account-error')).toContainText('The email or password is incorrect.');
 await expect(page.getByRole('button',{name:'Sign in & save my study',exact:true})).toBeEnabled();
 await expect(page.getByLabel('Email address',{exact:true})).toHaveValue('reader@example.com');
 await page.getByRole('button',{name:'Continue reading',exact:true}).click();await expect(page.locator('.study-login-dialog')).toHaveCount(0);
});
