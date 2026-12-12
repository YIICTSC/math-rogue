// Run against a local Vite development server. The debug route exists only in
// this Playwright context, so the production entry and saves stay untouched.
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {CHRONICLE_SAVE_KEY, newChronicleProgress, ROOM_IDS, ROUTE_IDS} from '../src/mini-games/re-chronicle/save.ts';

const origin=new URL(process.env.RC_APP_URL??'http://127.0.0.1:5193/');
assert(['localhost','127.0.0.1'].includes(origin.hostname));
const output=process.env.QA_OUTPUT??'/tmp/chronicle-practice';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'});
  page.setDefaultTimeout(120000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/rc-training-check',route=>route.fulfill({contentType:'text/html',body:`<!doctype html>
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <style>html,body,#root{margin:0;height:100%}</style><div id="root"></div>
    <script type="module">
      import RefreshRuntime from '/@react-refresh';
      RefreshRuntime.injectIntoGlobalHook(window);
      window.$RefreshReg$=()=>{};
      window.$RefreshSig$=()=>type=>type;
      window.__vite_plugin_react_preamble_installed__=true;
      await import('/scripts/fixtures/re-chronicle-practice.tsx');
    </script>`}));
  const save=newChronicleProgress();
  for(const key of Object.keys(save))if(typeof save[key]==='boolean')save[key]=true;
  Object.assign(save,{version:16,visited:ROOM_IDS,discovered:ROUTE_IDS,relays:3,boundaryMirrors:3,forgeValves:3});
  await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[CHRONICLE_SAVE_KEY,save]);
  const click=name=>page.getByRole('button',{name,exact:typeof name==='string'}).click();
  const read=()=>page.evaluate(key=>localStorage.getItem(key),CHRONICLE_SAVE_KEY);
  await page.goto(new URL('/rc-training-check',origin).href);
  if(process.env.RC_ENDING==='1'){
    // Load the previous release's completed notebook. Use the same game as
    // the practice smoke check, with only keyboard events driving the battle.
    const legacy={...save,room:'rememberedClassroom',version:15,daybreak:undefined};
    await page.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[CHRONICLE_SAVE_KEY,legacy]);
    await click('Continue');
    await page.waitForSelector('canvas[data-re-chronicle-player-x]');
    await page.keyboard.down('ArrowRight');
    await page.waitForSelector('button.rc-interact');
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('e');
    await page.waitForSelector('.rc-meeting');
    await page.screenshot({path:join(output,'last-bell.png')});
    await click('Set the hands in motion');
    const result=await page.evaluate(()=>new Promise(resolve=>{
      let direction='',time=0,lastMode='',wave=0;
      const modes=new Set();
      const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));
      const press=code=>{key(code,true);key(code,false);};
      const play=()=>{
        const boss=document.querySelector('.rc-boss');
        const hero=document.querySelector('.rc-field')?.dataset.reChronicleHero;
        const x=Number(document.querySelector('canvas')?.dataset.reChroniclePlayerX);
        if(document.querySelector('.rc-ending')||time++>900||(!boss&&x===1268)){
          if(direction)key(direction,false);
          resolve({modes:[...modes],x,hero,time});return;
        }
        if(boss){
          const {phase,mode}=boss.dataset;
          modes.add(phase+'-'+mode);
          const ink=boss.innerText.includes('columns');
          if(lastMode!==mode){wave=performance.now();lastMode=mode;}
          const target=ink?1208:1297;
          const next=x<target-6?'ArrowRight':x>target+12?'ArrowLeft':'';
          if(direction!==next){
            if(direction)key(direction,false);
            if(next)key(next,true);
            direction=next;
          }
          if(phase==='2'&&hero==='ronin'&&!modes.has('swap')){press('KeyQ');modes.add('swap');}
          if(mode==='open')press('KeyX');
          if(mode==='warning'&&!ink&&performance.now()-wave>760)key('KeyZ',true);
          else key('KeyZ',false);
        }
        requestAnimationFrame(play);
      };
      play();
    }));
    assert(result.modes.includes('1-open')&&result.modes.includes('2-open'),JSON.stringify(result));
    assert.equal(result.hero,'akari');
    await page.waitForSelector('.rc-ending');
    assert.equal(JSON.parse(await read()).daybreak,true);
    for(let i=0;i<4;i++){
      await page.locator('.rc-ending img').evaluate(img=>img.decode());
      await page.screenshot({path:join(output,'ending-'+i+'.png')});
      await page.locator('.rc-ending .rc-primary').click();
    }
    await page.waitForSelector('[data-re-chronicle-room="hall"]');
    await click('Back');
    await click('The Morning Bell');
    await click('Back');
    await click('Continue');
    await page.waitForSelector('[data-re-chronicle-room="hall"] canvas[data-re-chronicle-player-x]');
    assert.equal(await page.locator('.rc-ending').count(),0);
    await click('Back');
    assert.deepEqual(errors,[]);
    console.log('PASS final battle, four ending pages, free exploration, replay and continue');
  }else{
    await click('Hero practice');
    for(const [w,h] of [[844,390],[1280,800],[568,320],[390,844]]){
      await page.setViewportSize({width:w,height:h});
      await page.waitForFunction(v=>document.querySelector('.rc-practice-art')?.src.includes('portrait')===v,w<h);
      await page.locator('.rc-practice-art').evaluate(img=>img.decode());
      const box=await page.locator('.rc-gallery').evaluate(el=>({
        width:el.scrollWidth,height:el.scrollHeight,
        bottom:Math.max(...Array.from(el.querySelectorAll('button'),b=>b.getBoundingClientRect().bottom))
      }));
      assert(box.width<=w+1&&box.height<=h+1&&box.bottom<=h+1,JSON.stringify(box));
      await page.screenshot({path:join(output,'practice-'+w+'.png')});
    }
    await page.keyboard.press('Escape');
    await click('The Morning Bell');
    await click('Back');
    await click('Hero practice');
    await click(/Akari/);
    await page.waitForSelector('[data-re-chronicle-hero="akari"] canvas[data-re-chronicle-player-x]');
    await page.setViewportSize({width:844,height:390});
    await page.waitForFunction(()=>document.querySelector(".rc-illustrations")?.width===2560);
    assert.equal(await page.locator(".rc-illustrations").count(),1);
    await page.screenshot({path:join(output,"akari-play.png")});
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(()=>Number(document.querySelector('canvas').dataset.reChroniclePlayerX)>182);
    await page.keyboard.press('z');
    await page.keyboard.press('x');
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('q');
    await page.waitForSelector('[data-re-chronicle-hero="ronin"]');
    await page.screenshot({path:join(output,"ronin-play.png")});
    await page.keyboard.press('c');
    await page.keyboard.press('x');
    await click('Retry');
    await click('Back');
    assert.equal(await page.locator(".rc-illustrations").count(),0);
    assert.equal(await read(),JSON.stringify(save));
    assert.deepEqual(errors,[]);
    console.log('PASS practice layout, replay, rotation, swap and unchanged adventure save');
  }
}finally{await browser.close();}
