import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright';
import { createServer } from 'vite';

function option(name, fallback, min, max) {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < min || n > max) {
    throw Error(name + ' must be an integer from ' + min + ' to ' + max);
  }
  return n;
}
const seconds = option('ISLAND_SOAK_SECONDS', 10, 2, 3600);
const windowMs = option('ISLAND_SOAK_WINDOW_MS', 750, 350, 15000);
const pageTimeout = option('ISLAND_SOAK_TIMEOUT_MS', 45000, 5000, 120000);
const profiles = (process.env.ISLAND_SOAK_PROFILES || 'normal,low').split(',');
assert(profiles.length && profiles.every(p => p === 'normal' || p === 'low') &&
  new Set(profiles).size === profiles.length, 'ISLAND_SOAK_PROFILES accepts normal,low');
const entry = process.env.ISLAND_SOAK_ENTRY || 'selector';
assert(entry==='direct'||entry==='selector','ISLAND_SOAK_ENTRY accepts direct or selector');
const software = process.env.ISLAND_SOAK_SOFTWARE_GPU !== '0';
const output = process.env.QA_OUTPUT || await mkdtemp(join(tmpdir(), 'island-session-audit-'));
await mkdir(output, {recursive:true});
const key = 'gakuro-island-save-v1', now = new Date(2026, 11, 5, 11).valueOf();
const rnd = n => Math.round(n * 100) / 100;
const report = {
  source: 'local Vite '+entry+' fixture and synthetic save; no production data',
  gpu: software ? 'Chromium SwiftShader' : 'Chromium default GPU selection (not validated hardware)',
  secondsPerProfile: seconds, windowMs, profiles: [], errors: [],
};
function percentile(sorted, ratio) {
  return sorted[Math.max(0, Math.ceil(sorted.length * ratio) - 1)];
}

async function runProfile(browser, url, quality) {
  const touch = quality === 'low';
  const context = await browser.newContext({
    locale: 'ja-JP', timezoneId: 'Asia/Tokyo',
    viewport: touch ? {width:390,height:844} : {width:1200,height:760}, hasTouch:touch,
    serviceWorkers:'block',
  });
  const origin = new URL(url).origin, blocked = new Set();
  await context.route('**/*', route => {
    const req = route.request();
    if (new URL(req.url()).origin === origin && req.method() === 'GET') return route.continue();
    if (blocked.size < 30) blocked.add(new URL(req.url()).origin);
    return route.abort();
  });
  const profile = {
    quality, input:touch?'touch':'mouse', viewport:touch?'390x844':'1200x760',
    cycles:0, launch:null, windows:[], memory:[], gpuChecks:0, blockedOrigins:[],
  };
  report.profiles.push(profile);
  let page, step = 'prepare browser context';
  const errors = [], dialogs = [], consoleErrors = [], responses = [];
  const keep = (items,event) => { if(items.length>=32) items.shift(); items.push(event); };
  try {
    await context.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      window.islandAuditContexts = new WeakMap();
      window.islandAuditHeld = new Map();
      window.islandAuditNext = 0;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        const gl = original.call(this, type, ...args);
        if (gl && String(type).startsWith('webgl')) window.islandAuditContexts.set(this, gl);
        return gl;
      };
    });
    page = await context.newPage();
    page.setDefaultTimeout(pageTimeout);
    page.on('pageerror', e => keep(errors,e.stack || e.message));
    page.on('console', e => { if (e.type()==='error') keep(consoleErrors,e.text().slice(0,800)); });
    page.on('response', res => {
      if (res.status()>=400 && ['document','script','stylesheet','fetch','xhr'].includes(res.request().resourceType())) {
        keep(responses,{status:res.status(),path:new URL(res.url()).pathname});
      }
    });
    page.on('requestfailed', req => {
      if (req.resourceType()==='script' && new URL(req.url()).origin===origin) {
        keep(responses,{failure:req.failure()?.errorText || 'unknown',path:new URL(req.url()).pathname});
      }
    });
    page.on('crash', () => errors.push('renderer crashed'));
    page.on('dialog', async d => { dialogs.push(d.message()); await d.dismiss(); });
    const cdp = await context.newCDPSession(page);
    await page.clock.setFixedTime(now);
    step = 'open local '+entry+' fixture';
    await page.goto(url+'?lang=ja', { waitUntil:'domcontentloaded' });
    step = 'seed isolated save';
    const initial = await page.evaluate(async ({now,key,quality}) => {
      const engine = await import('/src/mini-games/gakuro-island/engine.ts');
      const state = engine.createIsland({seed:'ribbon-river',name:'試験の島',playerName:'ミナト',mode:'real'}, now);
      const world = engine.getIslandForState(state), hall = world.entities.find(e => e.id==='hall');
      const approach = world.tiles.find(p => engine.canWalk(world,p) && Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
      if (!approach) throw Error('No walkable guide-hall approach in test seed');
      state.position={x:approach.x,z:approach.z}; state.coins=22; state.energy=13; state.inventory.apple=4;
      localStorage.setItem(key,engine.writeIslandSave(state));
      localStorage.setItem('learning-rogue:gakuro-island:quality:v2',quality);
      const fields = ({position,coins,energy,inventory}) => ({position,coins,energy,inventory});
      return fields(state);
    }, {now,key,quality});
    const activate = locator => touch ? locator.tap() : locator.click();
    const button = name => page.getByRole('button', {name,exact:true});
    const field = page.locator('[data-island-scene][data-island-renderer=webgl] canvas').first();
    const hall = page.locator('[data-island-interior=workshop]');
    const stage = hall.locator('[data-civic-room=guideHall][data-store-renderer=webgl] canvas');
    const orchard = page.locator('[data-island-interior=orchard]');
    const grow = orchard.locator('[data-civic-room=orchard][data-store-renderer=webgl] canvas');
    async function hold(locator) {
      return locator.evaluate(el => {
        const gl = window.islandAuditContexts.get(el);
        if (!gl || gl.isContextLost()) throw Error('Expected a live WebGL context');
        const id = ++window.islandAuditNext;
        window.islandAuditHeld.set(id,gl);
        return id;
      });
    }
    async function release(id, label) {
      try {
        await page.waitForFunction(id => window.islandAuditHeld.get(id)?.isContextLost(), id, {timeout:5000});
        profile.gpuChecks++;
      } catch (err) {
        throw Error('Closing '+label+' did not release its WebGL context', {cause:err});
      } finally {
        await page.evaluate(id => window.islandAuditHeld.delete(id), id);
      }
    }
    async function readSave() {
      return page.evaluate(k => {
        const {position,coins,energy,inventory} = JSON.parse(localStorage.getItem(k)).state;
        return {position,coins,energy,inventory};
      }, key);
    }
    async function planFromPicker() {
      step = 'open island problem picker';
      const picker = page.locator('[data-island-problem-entry]');
      await picker.waitFor();
      step = 'choose calculation subject';
      await activate(picker.getByRole('button',{name:'計算',exact:true}));
      step = 'choose Grade 1 addition';
      await activate(picker.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
      await activate(picker.getByRole('button',{name:/この条件で開始/}));
    }
    async function realFieldEntry(withPicker) {
      if(withPicker) {
        if(entry==='selector') {
          step = 'open Island from mini-game selector';
          await activate(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
        }
        await planFromPicker();
      }
      step = 'continue saved island';
      await activate(page.getByRole('button',{name:/つづきから/}));
      await page.locator('[data-island-phase=field]').waitFor();
      return hold(field);
    }
    await page.evaluate(() => { performance.clearResourceTimings(); performance.setResourceTimingBufferSize(2000); });
    const start = performance.now();
    const outdoor = await realFieldEntry(true);
    const entryMs = performance.now()-start;
    profile.launch = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource');
      return {
        resourceCount:resources.length,
        resourceTransferBytes:resources.reduce((total,e)=>total+e.transferSize,0),
      };
    });
    profile.launch.wallMs = rnd(entryMs);
    async function memory(cycle, stage) {
      const [heap,dom] = await Promise.all([
        cdp.send('Runtime.getHeapUsage'), cdp.send('Memory.getDOMCounters'),
      ]);
      profile.memory.push({
        cycle, stage, usedJSBytes:heap.usedSize, committedJSBytes:heap.totalSize,
        embedderHeapUsedBytes:heap.embedderHeapUsedSize??null,
        backingStorageBytes:heap.backingStorageSize??null,
        nodes:dom.nodes, documents:dom.documents, jsEventListeners:dom.jsEventListeners,
      });
    }
    const all = {};
    async function sample(label, cycle) {
      // Real browser wall time and RAF, not virtual frames. Start after entry.
      const intervals = await page.evaluate(ms => new Promise((resolve,reject) => {
        const out=[];
        let first, last, frame;
        const watchdog=setTimeout(()=>{
          cancelAnimationFrame(frame);
          reject(Error('No usable foreground requestAnimationFrame window'));
        }, Math.max(10000,ms*4));
        function tick(t) {
          if (last !== undefined) out.push(t-last);
          first ??= t;
          last=t;
          if (t-first >= ms) { clearTimeout(watchdog); resolve(out); }
          else frame=requestAnimationFrame(tick);
        }
        frame=requestAnimationFrame(tick);
      }),windowMs);
      assert(intervals.length && intervals.every(v=>Number.isFinite(v)&&v>0), 'Invalid or empty RAF sample: '+label);
      const values = [...intervals].sort((a,b)=>a-b);
      (all[label] ??= []).push(...values);
      profile.windows.push({cycle, scene:label, frames:values.length,
        p50Ms:rnd(percentile(values,.5)), p95Ms:rnd(percentile(values,.95)), maxMs:rnd(values.at(-1))});
    }
    const deadline = performance.now()+seconds*1000;
    await memory(0,'loaded');
    do {
      const n = ++profile.cycles;
      step = 'cycle '+n+': outdoor field';
      await sample('field', n);
      step = 'cycle '+n+': guide hall';
      await activate(button('工作台を開く'));
      const guide = await hold(stage);
      await sample('guideHall', n);
      await activate(hall.locator('[data-island-service=life]').filter({visible:true}));
      step = 'cycle '+n+': orchard';
      await activate(hall.locator('[data-island-open-orchard]'));
      await release(guide,'guide hall to orchard');
      const orchardContext = await hold(grow);
      await sample('orchard', n);
      if (n===1 && process.env.ISLAND_SOAK_SCREENSHOT==='1') {
        await page.screenshot({path:join(output,'orchard-'+quality+'.png'),timeout:pageTimeout});
      }
      step = 'cycle '+n+': return via guide hall';
      await activate(orchard.locator('[data-orchard-leave]'));
      await release(orchardContext,'orchard to guide hall');
      const newGuide = await hold(stage);
      await activate(hall.locator('[data-island-service-close]'));
      await activate(hall.locator(':scope > header > button'));
      await release(newGuide,'guide hall to field');
      await hall.waitFor({state:'detached'});
      assert(await page.evaluate(id=>!window.islandAuditHeld.get(id)?.isContextLost(),outdoor),
        'Outdoor context must still be alive after facility transitions');
      await memory(n,'returnedToField');
    } while (profile.cycles<2 || performance.now()<deadline);
    profile.elapsedAuditMs = rnd(performance.now()-(deadline-seconds*1000));
    profile.scenes = Object.fromEntries(Object.entries(all).map(([name,frames])=>{
      frames.sort((a,b)=>a-b);
      return [name,{samples:frames.length,p50Ms:rnd(percentile(frames,.5)),
        p95Ms:rnd(percentile(frames,.95)),p99Ms:rnd(percentile(frames,.99)),
        over33ms:frames.filter(t=>t>1000/30+.1).length,maxMs:rnd(frames.at(-1))}];
    }));
    const old = profile.memory[1], latest = profile.memory.at(-1);
    profile.returnedToFieldDelta = {
      cycles:latest.cycle-old.cycle, usedJSBytes:latest.usedJSBytes-old.usedJSBytes,
      nodes:latest.nodes-old.nodes, documents:latest.documents-old.documents,
      jsEventListeners:latest.jsEventListeners-old.jsEventListeners,
    };
    await activate(button('島のタイトルへ'));
    await page.locator('[data-island-phase=title]').waitFor();
    await release(outdoor,'field to island title');
    const restarted = await realFieldEntry(false);
    assert.deepEqual(await readSave(),initial,'Isolated synthetic save changed after re-entry');
    assert.deepEqual(errors, []);
    assert.deepEqual(dialogs, []);
    await activate(button('島のタイトルへ'));
    await page.locator('[data-island-phase=title]').waitFor();
    await release(restarted,'restarted field to island title');
    assert.deepEqual(errors, []);
    assert.deepEqual(dialogs, []);
    profile.pass = true;
    console.log('PASS', quality, profile.cycles, 'cycles', JSON.stringify(profile.scenes),
      'heap trend bytes',profile.returnedToFieldDelta.usedJSBytes,'WebGL checks',profile.gpuChecks);
  } catch (err) {
    const visibleText = await page?.locator('body').innerText({timeout:2500}).then(t=>t.trim().slice(0,2000),()=>null);
    const filename = 'failure-'+quality+'.png';
    const screenshot = await page?.screenshot({path:join(output,filename),timeout:4000}).then(()=>filename,()=>null);
    profile.failure = {step,visibleText,errors,dialogs,consoleErrors,responses,screenshot};
    console.error('DIAGNOSTIC',quality,JSON.stringify(profile.failure));
    throw err;
  } finally {
    profile.blockedOrigins = [...blocked].sort();
    await context.close();
  }
}

let vite,browser;
try {
  vite = await createServer({
    configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
    esbuild:{jsx:'automatic'},
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
    plugins:[{name:'island-session-audit',configureServer(server) {
      server.middlewares.use('/island-test', async (_req,res) => {
        res.setHeader('Content-Type','text/html');
        res.end(await server.transformIndexHtml('/island-test',
          '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/'+(entry==='direct'?'gakuro-island-field-tools':'gakuro-island')+'.tsx"></script>'));
      });
    }}],
  });
  await vite.listen();
  browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--no-sandbox','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1',
      ...(software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])],
  });
  const url = 'http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
  for (const quality of profiles) {
    try { await runProfile(browser,url,quality); }
    catch (err) {
      process.exitCode = 1;
      report.errors.push({quality,error:err.stack||String(err)});
      console.error('FAIL',quality,err);
    }
  }
} catch (err) {
  process.exitCode = 1;
  report.errors.push({error:err.stack||String(err)});
  console.error(err);
} finally {
  try { await browser?.close(); } finally {
    try { await vite?.close(); } finally {
      const file=join(output,'island-session-audit.json');
      await writeFile(file,JSON.stringify(report,null,2)+'\n');
      console.log('Report:',file);
    }
  }
}
