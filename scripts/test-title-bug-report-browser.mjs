import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const form='https://docs.google.com/forms/d/e/1FAIpQLSfzUIQqGhhrD9HpquBPYqc0J9KKevCB_nfVaSqgxiGxyS-X3g/viewform';
const out=process.env.BUG_REPORT_QA??await mkdtemp(join(tmpdir(),'bug-report-qa-'));
await mkdir(out,{recursive:true});
let server,browser;
try {
  server=await createServer({cacheDir:join(out,'vite'),optimizeDeps:{entries:['index.html']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},logLevel:'error'});
  await server.listen();
  const base='http://127.0.0.1:'+server.httpServer.address().port;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  for (const v of [
    {name:'desktop',width:1440,height:880,mode:'JAPANESE',label:'バグ報告フォーム'},
    {name:'portrait',width:390,height:844,mode:'HIRAGANA',label:'バグほうこくフォーム'},
    {name:'landscape',width:844,height:390,mode:'ENGLISH',label:'Bug report form'},
  ]) {
    const context=await browser.newContext({viewport:{width:v.width,height:v.height},hasTouch:v.name!=='desktop',serviceWorkers:'block'});
    try {
      await context.addInitScript(mode=>{
        localStorage.setItem('pixel_spire_language_mode_v1',mode);
        localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',schoolYear:2026,dailyAssignmentLanguageMode:mode}));
        localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
      },v.mode);
      await context.route(/^https:\/\//,route=>route.request().url()===form
        ? route.fulfill({contentType:'text/html',body:'<!doctype html><title>Expected popup destination</title>'})
        : route.abort());
      const page=await context.newPage();
      page.setDefaultTimeout(65000);
      await page.goto(base+'/',{waitUntil:'domcontentloaded'});
      const gear=page.locator('button[title]').filter({has:page.locator('svg.lucide-settings')});
      await gear.first().click();
      const modal=page.locator('.app-settings-modal');
      await modal.waitFor();
      const link=modal.getByRole('link',{name:new RegExp(v.label,'i')});
      await link.scrollIntoViewIfNeeded();
      assert.equal(await link.getAttribute('href'),form);
      assert.equal(await link.getAttribute('target'),'_blank');
      assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
      assert.equal(await link.evaluate(a=>a.parentElement.lastElementChild===a),true);
      const bounds=await link.boundingBox();
      assert(bounds&&bounds.height>=44&&bounds.x>=0&&bounds.x+bounds.width<=v.width+1);
      await page.screenshot({path:join(out,v.name+'.png')});
      const popupWait=page.waitForEvent('popup');
      await (v.name==='desktop'?link.click():link.tap());
      const popup=await popupWait;
      await popup.waitForLoadState('domcontentloaded');
      assert.equal(popup.url(),form);
      assert.equal(await popup.evaluate(()=>window.opener),null);
      assert(await modal.isVisible(),'original game remains open');
      console.log('PASS',v.name,'real title settings, final row, expected form in an isolated tab');
    } finally {await context.close();}
  }
} finally {await browser?.close();await server?.close();}
