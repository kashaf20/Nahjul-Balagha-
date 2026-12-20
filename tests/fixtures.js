import {test as base,expect} from '@playwright/test';

// These suites exercise guest reading after choosing the optional invitation.
// The invitation and authentication flow have their own unmodified-page tests.
export const test=base.extend({page:async({page},use)=>{
 await page.addInitScript(()=>{sessionStorage.setItem('nahjul-reading-invitation-seen','yes');localStorage.setItem('nahjul-reader-tour-v1','complete')});
 await page.addLocatorHandler(page.locator('.study-login-dialog'),async()=>{
  await page.getByRole('button',{name:'Continue reading',exact:true}).click();
 });
 await use(page);
}});
export {expect};
