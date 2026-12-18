import {test,expect} from '@playwright/test';

test('all appearance modes persist and branding follows the selected theme',async({page})=>{
 await page.goto('/');await expect(page.locator('.home-intro')).toBeVisible();
 for(const theme of ['Sepia','Gray','Dark','Light']){
  await page.locator('.site-header').getByRole('button',{name:`${theme} theme`,exact:true}).click();
  await expect(page.locator('.app')).toHaveClass(`app ${theme.toLowerCase()}`);
  await page.reload();await expect(page.locator('.app')).toHaveClass(`app ${theme.toLowerCase()}`);
  await expect(page.locator('.site-header .brand-logo')).toHaveAttribute('src',new RegExp(`logo-${theme==='Dark'?'dark':'light'}-660\\.webp$`));
 }
});

test('global search supports references, category filters, keyboard selection and focus return',async({page})=>{
 await page.goto('/');const trigger=page.locator('.site-header').getByRole('button',{name:'Search library',exact:true});await trigger.click();
 const dialog=page.getByRole('dialog',{name:'Search the collection',exact:true});
 await expect(page.getByRole('textbox',{name:'Search everything',exact:true})).toBeFocused();
 await page.getByRole('textbox',{name:'Search everything',exact:true}).fill('Letter 53');
 await dialog.getByRole('button',{name:'Letters',exact:true}).click();
 await expect(page.locator('.global-result')).toHaveCount(1);
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(trigger).toBeFocused();
 await page.keyboard.press('/');await page.getByRole('textbox',{name:'Search everything',exact:true}).fill('Letter 53');await page.keyboard.press('Enter');
 await expect(page).toHaveURL(/#\/letters\/53$/);await expect(page.getByRole('heading',{name:'Letter 53',exact:true})).toBeVisible();
 await page.keyboard.press('/');await page.getByRole('textbox',{name:'Search everything',exact:true}).fill('no-such-passage-123xyz');
 await expect(page.getByRole('heading',{name:'No matching passages',exact:true})).toBeVisible();await page.keyboard.press('Escape');
});

test('reader settings persist, contents change pages, and focus mode can be exited',async({page})=>{
 await page.goto('/#/letters/53');await expect(page.locator('.manuscript-paper')).toBeVisible();
 await page.keyboard.press('a');await expect(page.getByRole('dialog',{name:'Reader settings',exact:true})).toBeVisible();
 await page.getByRole('button',{name:'More font size',exact:true}).click();
 await page.getByRole('button',{name:'Text Customize your reading',exact:true}).click();
 await page.getByLabel('Font',{exact:true}).selectOption('Georgia');
 await page.keyboard.press('Escape');
 await expect(page.locator('.manuscript-paper')).toHaveCSS('font-size','23px');
 await expect(page.locator('.annotatable-text p').first()).toHaveCSS('font-family',/Georgia/);
 await page.reload();await expect(page.locator('.manuscript-paper')).toHaveCSS('font-size','23px');
 await page.keyboard.press('c');await expect(page.locator('.reader-contents button')).toHaveCount(17);
 await page.locator('.reader-contents button').nth(2).click();await expect(page).toHaveURL(/#\/letters\/53\/3$/);
 await page.getByRole('button',{name:'Focus mode',exact:true}).click();await expect(page.locator('.site-header')).not.toBeVisible();
 await page.getByRole('button',{name:'Exit focus mode',exact:true}).click();await expect(page.locator('.site-header')).toBeVisible();
 await page.keyboard.press('s');await expect(page.getByRole('button',{name:'Bookmark passage',exact:true})).toHaveAttribute('aria-pressed','true');
});

test('mobile menu, search and reader settings remain within the screen',async({page})=>{
 await page.setViewportSize({width:320,height:800});await page.goto('/');
 await page.getByRole('button',{name:'Open navigation',exact:true}).click();
 await page.getByRole('button',{name:/Search the collection/}).click();
 await expect(page.getByRole('dialog',{name:'Search the collection',exact:true})).toBeVisible();
 await page.getByRole('textbox',{name:'Search everything',exact:true}).fill('Saying 81');await page.keyboard.press('Enter');
 await page.getByRole('button',{name:'Reader settings',exact:true}).click();
 const panel=await page.locator('.reader-side-panel').boundingBox();expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.x+panel.width).toBeLessThanOrEqual(320);
 await page.getByRole('button',{name:'Close reader panel',exact:true}).click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
