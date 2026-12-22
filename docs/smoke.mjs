import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('python3',['-m','http.server','8871','--bind','127.0.0.1','--directory','docs/dist'],{stdio:'ignore'});
let browser;
try {
  for(let i=0;i<30;i++){try{if((await fetch('http://127.0.0.1:8871/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch(); const page=await browser.newPage({viewport:{width:1440,height:900}}); const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8871/'); assert.match(await page.title(),/Firebase Authentication Components/);
  await page.getByRole('button',{name:'Search'}).click();await page.getByRole('textbox',{name:'Search documentation'}).fill('phone');await page.locator('#search-results').getByText('Phone authentication').click();
  await page.locator('[data-framework]').selectOption('vite');await page.locator('[data-language]').selectOption('js');assert.match(await page.locator('#source-code code').textContent(),/window.location.assign/);assert.match(await page.locator('#install-code code').textContent(),/--framework vite --language js/);
  await page.getByRole('textbox',{name:'Phone number'}).fill('+15550101000');await page.getByRole('button',{name:'Send code'}).click();assert.match(await page.locator('.demo-status').textContent(),/no SMS/);
  await page.getByRole('button',{name:'Toggle color theme'}).click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.getByRole('button',{name:'Menu'}).click();assert(await page.locator('#sidebar').isVisible());await page.locator('#sidebar').getByText('Sign in',{exact:true}).click();assert(await page.getByRole('heading',{name:'Firebase Email and Password Login in React & Next.js',exact:true}).isVisible());assert.equal(errors.length,0,errors.join('\n'));console.log('Browser smoke tests passed.');
} finally {if(browser)await browser.close();server.kill();}
