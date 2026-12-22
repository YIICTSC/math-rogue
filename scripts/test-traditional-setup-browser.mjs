import { createServer } from 'vite';
import { chromium, webkit } from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const file = '.traditional-setup-fixture.tsx';
const scratch = await fs.mkdtemp((await import('node:os')).tmpdir() + '/traditional-setup-');
const screenshots = process.env.TRADITIONAL_SCREENSHOT_DIR || scratch;
await fs.mkdir(screenshots, { recursive: true });
await fs.writeFile(
  file,
  `
import React from 'react';
import {createRoot} from 'react-dom/client';
import MiniGameSelectScreen from './src/components/MiniGameSelectScreen';
import MiniGameRouter from './src/components/MiniGameRouter';
import {GameMode} from './src/types';
import {TraditionalRoom, TraditionalSession} from './src/mini-games/traditional-games/session';
TraditionalRoom.prototype.join = async function(profile, code) { window.checkedJoin = {profile, code}; this.practice(profile); };
TraditionalRoom.prototype.create = async function(profile) { window.checkedHost=profile;
  this.code = '246810';
  this.practice(profile);
};
const startTable = TraditionalSession.prototype.start;
TraditionalSession.prototype.start = function(seed) {
  return startTable.call(this, document.querySelector('.tt-theme-domino') ? 1995 : seed);
};
import './src/styles.css';
import {audioService} from './src/services/audioService';
audioService.playBGM=async()=>{};
const lang=new URLSearchParams(location.search).get('lang')||'ENGLISH';
function Menu(){const [screen,select]=React.useState(null);return screen?<MiniGameRouter screen={screen} onBack={()=>select(null)} problemMode={GameMode.MIXED} languageMode={lang}/>:<MiniGameSelectScreen onSelect={select} onBack={()=>{}} totalMathCorrect={0} mainClearCount={0} isDebug={false} languageMode={lang}/>}
createRoot(document.getElementById('root')!).render(<Menu/>);
`,
);
const vite = await createServer({
  cacheDir: scratch + '/vite',
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: { ignored: () => true } },
  optimizeDeps: {
    noDiscovery: true,
    include: [
      'react',
      'react-dom/client',
      'react/jsx-runtime',
      'peerjs',
      'three',
      'lucide-react',
      '@capacitor/core',
    ],
  },
  plugins: [
    {
      name: 'pull-fixture',
      configureServer(s) {
        s.middlewares.use('/traditional-setup-qa', async (req, res) => {
          res.setHeader('Content-Type', 'text/html');
          res.end(
            await s.transformIndexHtml(
              '/traditional-setup-qa',
              `<html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/></head><body style="margin:0"><div id="root" style="height:100dvh;position:relative"></div><script type="module" src="/${file}"></script></body></html>`,
            ),
          );
        });
      },
    },
  ],
});
let browser;
try {
  await vite.listen();
  const engine = process.env.TRADITIONAL_BROWSER === 'webkit' ? webkit : chromium;
  browser = await engine.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const errors=[];
  page.on('pageerror', (err) => { errors.push(err.message); console.error('Page error:',err.stack||err.message); });
  const url = 'http://127.0.0.1:' + vite.httpServer.address().port + '/traditional-setup-qa';
  const family = page.locator('.tt-families');
  const picker = page.getByRole('dialog', { name: 'Choose character', exact: true });
  const gameScreen = page.locator('.traditional-tables');
  const back = gameScreen.locator('.tt-nav').getByRole('button', { name: 'Back', exact: true });
  const start = () => page.locator('button[data-mini-game-id=TRADITIONAL]').click();
  await page.goto(url);
  await start();
  await page.getByRole('button', { name: 'Play solo', exact: true }).click();
  await family.waitFor();
  for (const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(()=>document.querySelectorAll('.tt-families [data-table-family]').length===4);
    assert.equal(await family.getByRole('button').count(),4);
    const regions = await family.locator('.tt-family-region').allTextContents();
    assert.deepEqual(regions, ['Worldwide, including Jamaica', 'South Korea', 'Ontario, Canada', 'Ushitsu, Noto, Ishikawa, Japan']);
    assert.equal(await family.locator('.tt-family-guide').count(),4);
    assert.equal(await page.locator('.tt-profile').count(),0);
    const metrics = await family.evaluate((el)=>Array.from(el.querySelectorAll('button')).map(b=>{
      const box=b.getBoundingClientRect(), heading=b.querySelector('strong').getBoundingClientRect(),
        region=b.querySelector('.tt-family-region').getBoundingClientRect(),
        guide=b.querySelector('.tt-family-guide').getBoundingClientRect();
      return {w:box.width,h:box.height,right:box.right,bottom:box.bottom,top:box.top,
        readable: region.top>=heading.bottom-1&&guide.top>=region.bottom-1&&guide.right<=box.right&&guide.bottom<=box.bottom};
    }));
    assert(metrics.every(b=>b.w>=44&&b.h>=44&&b.top>0&&b.right<=width&&b.bottom<=height&&b.readable), JSON.stringify({width,height,metrics}));
    assert(await gameScreen.evaluate(el=>el.scrollHeight<=el.clientHeight+2),'overview needs no scroll at '+width);
    if(process.env.TRADITIONAL_SCREENSHOT_DIR)await page.screenshot({path:screenshots+'/overview-'+width+'.png'});
  }
  await family.getByRole('button',{name:'Peeper',exact:true}).click();
  await page.getByRole('heading',{name:'Peeper',exact:true}).waitFor();
  assert.equal(await family.locator('.tt-family-notes').count(),0,'selected row is compact');
  const name = page.getByRole('textbox', { name: 'Name', exact: true });
  await name.fill('Test practice');
  const trigger = page.getByRole('button',{name:'Choose character',exact:true});
  const previous = await page.evaluate(()=>localStorage.getItem('traditional-table-hero'));
  const cardList = picker.locator('.tt-hero-dialog-list');
  const selected = cardList.getByRole('button',{pressed:true});
  for (const [width,height] of [[320,568],[390,844],[844,390],[1440,900]]) {
    await page.setViewportSize({width,height});
    const faux = width===844 ? await page.addStyleTag({content:'.tt-hero-dialog { --tt-dialog-left:47px !important;--tt-dialog-right:30px !important;--tt-dialog-bottom:21px !important; }'}) : null;
    await trigger.click();await picker.waitFor();
    const bounds=await picker.boundingBox();
    assert(bounds.x >= (width===844 ? 46 : 0) && bounds.x+bounds.width <= width-(width===844?29:0));
    assert(bounds.height+bounds.y<=height-(width===844?20:0));
    assert(await cardList.getByRole('button').count()>=6);
    assert.equal(await picker.evaluate(el=>document.activeElement?.getAttribute('aria-pressed')),'true');
    for(const button of [picker.getByRole('button',{name:'Close',exact:true}),picker.getByRole('button',{name:'Cancel',exact:true}),picker.getByRole('button',{name:'Confirm character',exact:true})]){
      const b=await button.boundingBox();
      assert(b&&b.width>=43.9&&b.height>=43.9&&b.y+b.height<=height);
    }
    const old = await selected.innerText();
    const last = cardList.getByRole('button').last();
    const chosen = await last.innerText();
    await last.click();assert.equal(await selected.innerText(),chosen);
    assert.equal(await page.evaluate(()=>localStorage.getItem('traditional-table-hero')),previous,'draft selection is not yet committed');
    if(process.env.TRADITIONAL_SCREENSHOT_DIR)await page.screenshot({path:screenshots+'/hero-'+width+'.png'});
    if(width===1440)await page.mouse.click(2,2);
    else if (width===844) await page.keyboard.press('Escape');
    else if(width===390)await picker.getByRole('button',{name:'Cancel',exact:true}).click();
    else await picker.getByRole('button',{name:'Close',exact:true}).click();
    await picker.waitFor({state:'hidden'});
    await page.waitForFunction(()=>document.activeElement?.classList.contains('tt-hero-trigger'));
    await trigger.click();await picker.waitFor();
    assert.equal(await selected.innerText(),old,'cancel restored previous character');
    await picker.getByRole('button',{name:'Close',exact:true}).click();
    if(faux) await faux.evaluate(el=>el.remove());
  }
  await trigger.click();await picker.waitFor();
  const roster = cardList.getByRole('button');
  const next = roster.nth(1);
  const choice = await next.innerText();await next.click();
  await picker.getByRole('button',{name:'Confirm character',exact:true}).click();
  assert.equal(await name.inputValue(),'Test practice');
  assert(await page.evaluate(()=>localStorage.getItem('traditional-table-hero')),'confirmed hero was saved');
  await trigger.click();await picker.waitFor();assert.equal(await selected.innerText(),choice);
  await picker.getByRole('button',{name:'Close',exact:true}).click();
  await page.getByRole('combobox',{name:'Seats',exact:true}).selectOption('3');
  await page.getByRole('button',{name:'Play against CPU',exact:true}).click();
  await page.locator('.traditional-tables[data-table-kind=peeper]').waitFor();
  assert(await page.getByText('Test practice',{exact:false}).count(),'real CPU table receives the name');
  await back.click();
  await page.getByRole('button',{name:'Create online room',exact:true}).click();
  await page.getByRole('textbox',{name:'Player name',exact:true}).fill('Host practice');
  await page.getByRole('button',{name:'Change character',exact:true}).click();
  await picker.waitFor();await picker.getByRole('button',{name:'Confirm character',exact:true}).click();
  await page.getByRole('button',{name:'Create room',exact:true}).click();
  await page.locator('.cc-lobby').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.checkedHost),{name:'Host practice',hero:await page.evaluate(()=>localStorage.getItem('traditional-table-hero'))});
  await back.click();
  await page.getByRole('button',{name:'Join invitation',exact:true}).click();
  await page.getByRole('textbox',{name:'Player name',exact:true}).fill('Guest practice');
  const code = page.getByRole('textbox',{name:'Invitation code',exact:true});
  const join = page.getByRole('button',{name:'Join room',exact:true});
  assert(await join.isDisabled());
  await code.fill('２４６８１０');assert.equal(await code.inputValue(),'246810');
  await page.getByRole('button',{name:'Change character',exact:true}).click();
  await picker.waitFor();await picker.getByRole('button',{name:'Confirm character',exact:true}).click();
  assert.equal(await code.inputValue(),'246810');
  await join.click();
  await page.locator('.cc-lobby').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.checkedJoin),{profile:{name:'Guest practice',hero:await page.evaluate(()=>localStorage.getItem('traditional-table-hero'))},code:'246810'});
  assert.deepEqual(errors,[]);
  for(const [lang,startLabel,region,localTitle] of [
    ['JAPANESE','ひとりで遊ぶ','韓国','キャラを選ぶ'],
    ['HIRAGANA','ひとりで あそぶ','かんこく','キャラを えらぶ'],
  ]){
    await page.goto(url+'?lang='+lang);await start();
    await page.getByRole('button',{name:startLabel,exact:true}).click();
    await family.locator('[data-table-family=peeper] .tt-family-region').waitFor();
    assert.equal(await family.locator('[data-table-family=peeper] .tt-family-region').innerText(),region);
    await family.locator('[data-table-family=peeper]').click();
    await page.getByRole('button',{name:localTitle,exact:true}).click();
    await page.getByRole('dialog',{name:localTitle,exact:true}).waitFor();
  }
  console.log('Traditional Games: menu/router, four family notes and bounds, native modal focus/cancel/confirm, real Peeper CPU game and preserved host/join profiles; all 4 viewports and JA/EN/kana.');
} catch(error){
  console.error('Traditional setup proof failed',error);
  if(process.env.TRADITIONAL_SCREENSHOT_DIR)await browser?.contexts().at(-1)?.pages().at(-1)?.screenshot({path:screenshots+'/failure.png'}).catch(()=>{});
  throw error;
} finally {
  await browser?.close();
  await vite.close();
  await fs.unlink(file);
  if (!process.env.TRADITIONAL_SCREENSHOT_DIR) await fs.rm(scratch, { recursive: true, force: true });
}
