import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const cache = await mkdtemp(join(tmpdir(), 'mini-game-rush-'));
const output = process.env.QA_OUTPUT;
if (output) await mkdir(output, { recursive: true });
const chrome = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox'] });
const vite = await createServer({
  configFile: false, esbuild:{jsx:'automatic'}, cacheDir: cache, logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: ['react', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'lucide-react'] },
  plugins: [{
    name: 'mini-game-rush-test-clock', enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/after-school-rush/AfterSchoolRush.tsx')) return;
      return code.replaceAll('performance.now()', '(window.__rushClock ?? performance.now())')
        .replace('show(step(stageRef.current, now));', 'if (window.__rushClock === undefined) show(step(stageRef.current, now));')
        .replace("import { rushCategory } from './rushRotation';", "import { RUSH_ORIGINAL_ENTRIES, rushCategory } from './rushRotation';")
        .replace('  const game = active ?', `  window.__mixQA = { get stage() { return stageRef.current; }, startOriginal: id => launch({kind:'practice',entry:RUSH_ORIGINAL_ENTRIES.find(e=>e.game.id===id)}), advance: ms => { window.__rushClock += ms; show(step(stageRef.current, window.__rushClock)); } };\n  const game = active ?`);
    },
    configureServer(server) {
      server.middlewares.use('/rush-test', async (_,res) => {
        res.setHeader('content-type','text/html');
        res.end(await server.transformIndexHtml('/rush-test','<!doctype html><html lang="ja"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/after-school-rush.tsx"></script></html>'));
      });
    },
  }],
});
const plans = {
  keyhole: [[600,'■□■□□']],
  'lost-name': [[600,'★ △']],
  'after-class-roll': [[2750,'2']],
  'memory-cover': [[1800,'gem']],
  'high-five': [[475,null],[1325,null]],
  'quiet-zone': [[900,1],[1750,2],[2500,1]],
  'bar-count': [[900,0],[1750,2]],
};
try {
  await vite.listen();
  const base = 'http://127.0.0.1:'+vite.httpServer.address().port+'/rush-test';
  for (const [width,height,touch] of [[1280,800,false],[390,844,true],[844,390,true],[568,320,true]]) {
    const p = await chrome.newPage({ viewport:{width,height}, hasTouch:touch, reducedMotion:'reduce', locale:'ja-JP' });
    const errors=[]; p.on('pageerror', e=>errors.push(e.message));
    const buttons=p.locator('[data-asr-choice]');
    const action = async locator => touch ? locator.tap() : locator.click();
    const step = ms => p.evaluate(ms => window.__mixQA.advance(ms), ms);
    const state = () => p.evaluate(() => ({tag:__mixQA.stage.tag,outcome:__mixQA.stage.outcome,cursor:__mixQA.stage.round?.cursor,entry:__mixQA.stage.round?.entry?.game?.id}));
    const layout = async loc => {
      const b=await loc.boundingBox(); assert(b && b.x>=0 && b.y>=0 && b.x+b.width<=width+1 && b.y+b.height<=height+1, JSON.stringify({ width,height,selector:String(loc),b })); return b;
    };
    try {
      await p.addInitScript(()=>{window.__rushClock=1000;window.__answers=[];Math.random=()=>19/2**32;});
      await p.goto(base);
      await p.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor();
      const art = await p.locator('.asr-title-key-art').evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];});
      assert.deepEqual(art,[1080,1080]);
      const badge=p.locator('.asr-title-kicker img');
      assert.match(await badge.getAttribute('src'), /menu-icon-microgame-rush-cast-v3\.webp/);
      assert.deepEqual(await badge.evaluate(async img=>{await img.decode();return [img.naturalWidth,img.naturalHeight];}),[256,256]);
      assert.match(await p.locator('.asr-title-key-art').getAttribute('src'), /title-microgame-rush-cast-v3\.webp/);
      if (width > height && height <= 540) {
        const portrait = await p.locator('.asr-title-art').boundingBox();
        const menu = await p.locator('.asr-title-copy').boundingBox();
        assert(portrait.height >= height * .60, 'Wide phones must not crop the cast to a banner');
        assert(portrait.x + portrait.width <= menu.x + 1, 'Art and controls sit side by side');
        assert.equal(await p.locator('.asr-title-key-art').evaluate(image => getComputedStyle(image).objectFit), 'contain');
      }
      if(output)await p.screenshot({path:join(output,`rush-title-${width}.png`)});
      // Pick only a seed, using the real rotation: newly licensed rounds may
      // share the timing pool. The first round is still played to completion.
      const lensSeed = await p.evaluate(async()=>{
        const {rushSpecial}=await import('/src/mini-games/after-school-rush/rushRotation.ts');
        const seed=Array.from({length:1024},(_,i)=>Math.imul(i,2654435761)>>>0).find(s=>rushSpecial(s,0,1).game.id==='lens-focus');
        if(seed===undefined)throw new Error('No ordinary second-round Lens seed');
        Math.random=()=>seed/2**32;
        return seed;
      });
      await action(p.getByRole('button',{name:/^ミックスラッシュ/}));
      assert.equal(await p.evaluate(()=>__mixQA.stage.run.seed),lensSeed);
      await step(1800);
      await p.locator('.asr-action-stage').waitFor();
      if(output)await p.screenshot({path:join(output,`rush-action-${width}.png`)});
      // Use the actual first action family's key controls to advance into an
      // unscripted decision round of the normal Mix Rush run.
      await p.evaluate(async()=>{
        const {actionDriver}=await import('/scripts/fixtures/rush-action-driver.ts');
        const held=new Set(),root=document.querySelector('.asr-root');
        const send=(type,key)=>root.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
        for(let n=0;n<800&&__mixQA.stage.tag==='play';n++){
          const a=actionDriver(__mixQA.stage),wanted=new Set();
          if(a.x<-.12)wanted.add('ArrowLeft');if(a.x>.12)wanted.add('ArrowRight');if(a.y<-.12)wanted.add('ArrowUp');if(a.y>.12)wanted.add('ArrowDown');
          for(const k of held)if(!wanted.has(k)){send('keyup',k);held.delete(k);}
          for(const k of wanted)if(!held.has(k)){send('keydown',k);held.add(k);}
          if(a.a){send('keydown','z');send('keyup','z');}if(a.b){send('keydown','x');send('keyup','x');}
          __mixQA.advance(24);
          if(n%8===0)await new Promise(r=>setTimeout(r,0));
        }
        for(const k of held)send('keyup',k);
      });
      assert.notEqual((await state()).tag,'play');
      await step(1800);await step(1800);
      await p.locator('[data-asr-presentation=decision]').waitFor();
      assert.equal(await p.locator('.asr-action-stage').count(),0,'The next round is not an action reskin');
      assert.equal((await state()).entry,'lens-focus','Seeded regular Mix rotation reaches the lens through ordinary gameplay');
      const signal= p.locator('.asr-signal-lens-display');
      await signal.waitFor();
      await layout(signal);
      assert.match(await p.locator('.asr-signal-lens-rule').innerText(),/● で押す.*▲ では待つ/);
      // From actual play, use relative time (the regular route enters at its own READY boundary).
      let logical = await p.evaluate(()=>__mixQA.stage.now-__mixQA.stage.since);
      const toTime=async time=>{await step(time-logical);logical=time;};
      for(const [index,start] of [1350,3400].entries()){
        await toTime(start+100);
        // The synthetic clock updates the rules synchronously; React still commits
        // the next signal on its own frame after the previous press receipt.
        await p.waitForFunction(()=>/^本番 [●▲]$/.test(document.querySelector('.asr-signal-lens-display')?.textContent?.trim()??''));
        const tells=await signal.innerText();
        assert.match(tells,/本番 [●▲]/);
        const target=buttons.first();const size=await layout(target);
        if(touch)assert(size.width>=44&&size.height>=44,'Signal touch target');
        const note=await p.locator('.asr-signal-lens-rule').boundingBox(), screen=await signal.boundingBox();
        assert(note.y+note.height<=screen.y || note.x+note.width<=screen.x || screen.x+screen.width<=note.x,'Rule and signal cannot cover each other');
        if(output)await p.screenshot({path:join(output,`signal-lens-${tells.includes('●')?'go':'wait'}-${width}.png`)});
        if(tells.includes('●')){
          if(touch) await action(target); else await p.keyboard.press('1');
        }
        await toTime(start+1251);
        if(index===0)assert.equal((await state()).tag,'play','One press or one wait alone never clears');
      }
      assert.equal((await state()).outcome,'clear');
      // Keep the original known seed for the independent practice fixtures.
      await p.evaluate(()=>{Math.random=()=>19/2**32;});
      for (const [id,plan] of Object.entries(plans)) {
        await p.evaluate(id=>__mixQA.startOriginal(id),id);
        await p.locator('.asr-cabinet[data-asr-phase=ready]').waitFor();
        assert.equal(await buttons.count(),0,'READY reveals no answers');
        await step(2000);
        await p.locator('.asr-original').waitFor();
        await layout(p.locator('.asr-time'));
        let elapsed=0;
        if (id==='after-class-roll') {
          await step(100); elapsed=100;
          assert(await buttons.first().getAttribute('aria-disabled'));
          assert.equal(await buttons.first().isVisible(),false);
        }
        for (const [time,target] of plan) {
          await step(time-elapsed);elapsed=time;
          const index=await p.evaluate(({time,target})=>{
            const r=__mixQA.stage.round;
            const items=r.entry.game.mechanic.display(r.state,{now:time,before:time,dt:0}).buttons;
            return typeof target==='number'?target:target===null?0:items.findIndex(x=>x.text?.[0]===target||x.art===target);
          },{time,target});
          assert(index>=0,id);
          await layout(buttons.nth(index));
          if (id==='memory-cover') {
            assert.equal(await p.locator('[data-asr-memory-phase=recall] .asr-field-object').count(),0,'Decoration must not disclose the answer');
          }
          if (output && id==='memory-cover') await p.screenshot({path:join(output,`rush-memory-${width}.png`)});
          if (touch) await action(buttons.nth(index)); else await p.keyboard.press('1234567890QW'[index]);
        }
        assert.equal((await state()).outcome,'clear',id);
      }
      await p.evaluate(()=>__mixQA.startOriginal('lens-focus'));await step(2000);await step(120);
      await action(buttons.first());assert.equal((await state()).outcome,'mistake');
      await p.evaluate(()=>__mixQA.startOriginal('keyhole'));await step(2000);
      await action(p.getByRole('button',{name:'一時停止',exact:true}));await step(10000);
      assert.equal((await state()).tag,'play');
      await action(p.locator('[data-asr-resume]'));await step(20000);assert.equal((await state()).outcome,'time');
      assert.deepEqual(errors,[]);
      console.log('PASS',width,height,'title art, real Mix Rush action→decision, eight play types, pause, mistake and timeout');
    } finally { await p.close(); }
  }
} finally { await chrome.close();await vite.close();await rm(cache,{recursive:true,force:true});}
