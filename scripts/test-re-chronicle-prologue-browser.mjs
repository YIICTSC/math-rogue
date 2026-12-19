import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {chronicleSlotKey} from '../src/mini-games/re-chronicle/chronicleSaveSlots.ts';
import {newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';

const server=await createServer({configFile:false,css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},
  cacheDir:await mkdtemp(join(tmpdir(),'rc-prologue-vite-')),optimizeDeps:{noDiscovery:true,include:['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom','react-dom/client','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false}});
await server.listen();
const output=process.env.QA_OUTPUT;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  if(output)await mkdir(output,{recursive:true});
  const resolveScene=server.resolvedUrls.local[0]+'qa-prologue';
  const fixture='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box} html,body,#root{height:100%;margin:0}h1,h2,p{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/re-chronicle-belfry.tsx"></script>';
  const old=JSON.stringify({...newChronicleProgress(),version:2,room:'basement',leap:true,cleared:true,preserved:'legacy unknown field'});
  const seeded=[[chronicleSlotKey('A'),old],[chronicleSlotKey('A')+':undo',old],[chronicleSlotKey('B'),old],[chronicleSlotKey('C'),'unreadable future save']];
  async function play(touch){
    const name=touch?'touch-portrait':'keyboard-landscape';
    const viewport=touch?{width:390,height:844}:{width:844,height:390};
    const page=await browser.newPage({viewport,hasTouch:touch,reducedMotion:'reduce'});
    page.setDefaultTimeout(100000);
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.route('**/qa-prologue',route=>route.fulfill({contentType:'text/html',body:fixture}));
    if(touch)await page.addInitScript(snapshot=>snapshot.forEach(([key,value])=>localStorage.setItem(key,value)),seeded);
    const button=label=>page.getByRole('button',{name:label,exact:true});
    const activate=async el=>touch?el.tap():el.click();
    const saved=()=>page.evaluate(key=>Object.keys(localStorage).filter(k=>k.startsWith(key)).sort().map(k=>[k,localStorage.getItem(k)]),chronicleSlotKey('A'));
    const state=s=>page.waitForSelector('.rc-field[data-rc-prologue="'+s+'"]');
    const snapshot=()=>page.evaluate(()=>{const d=document.querySelector('canvas')?.dataset;return [document.querySelector('.rc-field')?.dataset.rcPrologue,d?.reChroniclePlayerX,d?.reChroniclePlayerY];});
    const shot=label=>output&&page.screenshot({path:join(output,name+'-'+label+'.jpg'),quality:91});
    const reach=target=>page.waitForFunction(x=>Number(document.querySelector('canvas')?.dataset.reChroniclePlayerX)>=x,target,{polling:20});
    await page.goto(resolveScene);
    if(touch)await activate(button('主人公と練習'));
    const before=await saved();
    // Confirm the two routes (new title shortcut and returning player’s practice entry).
    await activate(page.getByRole('button',{name:/^はじめのしるし/}));
    await state('move');
    await page.locator('canvas[data-re-chronicle-player-x]').waitFor();
    await shot('01-opening');
    assert.equal(await page.locator('.rc-boss').count(),0);
    assert.equal(await page.locator('.rc-interact').count(),0);
    assert.equal(await page.getByRole('button',{name:'術・技'}).count(),0);
    console.log(name,'start',await snapshot());
    if(touch){
      const cdp=await page.context().newCDPSession(page);
      const mid=async(selector,id)=>{const b=await page.locator(selector).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2,id};};
      const right=await mid('.rc-direction--right',1), jump=await mid('.rc-emblem--jump',2);
      const dispatch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      await dispatch('touchStart',[right]);await reach(190);await state('jump');console.log(name,'jump',await snapshot());
      await dispatch('touchStart',[right,jump]);await reach(250);console.log(name,'approach',await snapshot());
      await dispatch('touchEnd',[]);
    }else{
      await page.keyboard.down('ArrowRight');await reach(190);await state('jump');console.log(name,'jump',await snapshot());
      await page.keyboard.down('z');await reach(250);console.log(name,'approach',await snapshot());
      await page.keyboard.up('ArrowRight');await state('inspect');await page.keyboard.up('z');
    }
    await state('inspect');
    console.log(name,'inspect',await snapshot());
    const action=page.getByRole('button',{name:/^しるしを調べる/});
    await action.waitFor();
    const rect=await action.boundingBox(), canvas=await page.locator('canvas[data-re-chronicle-player-x]').boundingBox();
    assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=viewport.width&&rect.y+rect.height<=viewport.height);
    await shot('02-inspect');
    if(touch)await activate(action);else await page.keyboard.press('e');
    await state('done');
    assert.deepEqual(await page.locator('canvas[data-re-chronicle-player-x]').boundingBox(),canvas);
    await shot('03-complete');
    assert.deepEqual(await saved(),before,'completing the optional route must not write an adventure or backup');
    await activate(button('タイトルに戻る'));
    await page.locator('.rc-title').waitFor();
    if(touch){
      // Replay and skip without migrating/clearing the old slot. Resume only on explicit Continue.
      await activate(button('主人公と練習'));
      await activate(page.getByRole('button',{name:/^はじめのしるし/}));await state('move');
      await activate(page.locator('.rc-hud .rc-back'));
      await page.locator('.rc-title').waitFor();
      assert.deepEqual(await saved(),before);
      await activate(page.locator('.rc-title-actions .rc-primary'));
      await page.waitForSelector('[data-re-chronicle-room="basement"]');
      assert.equal(await page.locator('[data-rc-prologue]').count(),0);
      assert.deepEqual((await saved()).filter(([k])=>k!==chronicleSlotKey('A')),before.filter(([k])=>k!==chronicleSlotKey('A')));
    }else{
      assert.deepEqual(await saved(),[]);
      await activate(page.locator('.rc-title-actions .rc-primary'));
      await page.waitForSelector('[data-re-chronicle-room="hall"]');
      assert.equal(await page.locator('[data-rc-prologue]').count(),0,'new adventure skips the optional route');
    }
    assert.deepEqual(errors,[]);
    console.log(name+': input path, visible action, full completion, stable playfield, unchanged saves, skip/resume');
    await page.close();
  }
  await play(false);await play(true);
}finally{await browser?.close();await server.close();}
