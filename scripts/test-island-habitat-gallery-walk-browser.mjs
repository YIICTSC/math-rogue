import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-habitat-gallery-'));
const mode=process.env.HABITAT_BROWSER_LAYOUT||'desktop';
const touch=mode!=='desktop',fallback=mode==='2d';
const viewport=mode==='portrait'?{width:320,height:568}:touch?{width:568,height:320}:{width:1280,height:810};
const fixture='/habitat-gallery',saveKey='gakuro-island-save-v1';
await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'island-habitat-gallery',configureServer(s){
  s.middlewares.use(fixture,async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1',...(fallback?['--disable-webgl']:[])]});
 const context=await browser.newContext({viewport,hasTouch:touch,locale:'ja-JP',reducedMotion:'reduce'});
 const page=await context.newPage(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(40000);
 await page.clock.setFixedTime(new Date(2026,11,5,12));
 const url='http://127.0.0.1:'+vite.httpServer.address().port+fixture;
 const game=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 await page.goto(url,{waitUntil:'domcontentloaded'});await game.waitFor();
 const expected=await page.evaluate(async key=>{
  const root='/src/mini-games/gakuro-island/';
  const e=await import(root+'engine.ts');
  const {MUSEUM_ROOM_STATIONS}=await import(root+'museumHabitatLayouts.ts');
  const {HABITAT_EXPANDED_FLOORS}=await import(root+'museumHabitatFloorPlans.ts');
  const state=e.createIsland({mode:'real',seed:'ribbon-river',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'});
  state.position=e.islandFacilityDoor(e.getIslandForState(state),'facility-museum');
  assertPosition(state.position);
  function assertPosition(p){if(!p)throw Error('A real museum entrance must be available.');}
  for(const kind of ['fish','insect','sea']){
   // One authentic donated specimen per case keeps the normal observation buttons
   // while preserving the layout of every cabinet. Catalog totals checked separately.
   state[kind+'Donations']=Object.fromEntries(MUSEUM_ROOM_STATIONS[kind].map(c=>[c.ids[0],true]));
  }
  state.energy=13;state.coins=17;
  localStorage.setItem(key,e.writeIslandSave(state));
  localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
  return Object.fromEntries(['fish','insect','sea'].map(kind=>[kind,{
   zones:HABITAT_EXPANDED_FLOORS[kind].zones.map(z=>z.id),
   westFront:HABITAT_EXPANDED_FLOORS[kind].zones[0].id,
   slots:MUSEUM_ROOM_STATIONS[kind].map(c=>c.id),
   selected:Object.keys(state[kind+'Donations']),
   size:HABITAT_EXPANDED_FLOORS[kind].width+'x'+HABITAT_EXPANDED_FLOORS[kind].depth,
  }]));
 },saveKey);
 await page.reload({waitUntil:'domcontentloaded'});
 const use=async loc=>{await loc.scrollIntoViewIfNeeded();if(touch)await loc.tap();else await loc.click();};
 await use(game);
 const entry=page.locator('[data-island-problem-entry]');
 await use(entry.getByRole('button',{name:'計算',exact:true}));
 await use(entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first());
 await use(entry.getByRole('button',{name:/この条件で開始/}));
 await use(page.getByRole('button',{name:/つづきから/}));
 await use(page.locator('[data-island-facility-entry=facility-museum]'));
 const hall=page.locator('[data-island-museum]');
 await hall.waitFor();
 const cdp=touch?await context.newCDPSession(page):null;
 const position=async()=>String(await hall.getAttribute('data-museum-position')).split(',').map(Number);
 async function go(axis,goal){
  let last;
  for(let attempt=0;attempt<35;attempt++){
   const coords=await position(), delta=goal-coords[axis],sign=Math.sign(delta);
   if(Math.abs(delta)<.085)return;
   const coarse=Math.abs(delta)>.55;
   const hold=Math.min(coarse?225:70,Math.max(24,Math.abs(delta)*(coarse?190:140)));
   const code=axis===0?(sign<0?'a':'d'):(sign<0?'w':'s');
   if(cdp){
    const stick=hall.locator('[data-island-stick]');await stick.scrollIntoViewIfNeeded();
    const p=await stick.boundingBox();assert(p,'Touch joystick is visible');
    const x=p.x+p.width*.5,y=p.y+p.height*.5;
    const hit=await page.evaluate(({x,y})=>{
     const el=document.elementFromPoint(x,y);
     return {right:Boolean(el?.closest('[data-island-museum]') && !el?.closest('button,input,select,a')),tag:el?.tagName,cls:typeof el?.className==='string'?el.className:'svg',viewport:[innerWidth,innerHeight]};
    },{x,y});
    if(!hit.right)await page.screenshot({path:join(output,'habitat-'+mode+'-touch-target.png')});
    assert(hit.right,'The physical stick center can be hit '+JSON.stringify({p,hit}));
    const point={x,y,id:1,radiusX:2,radiusY:2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    try{
     assert.equal(await stick.getAttribute('data-active'),'true','Floating stick captured the actual touch start');
     const fraction=coarse?.33:.141;
     await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:x+(axis===0?sign*p.width*fraction:0),y:y+(axis===1?sign*p.height*fraction:0)}]});
     await page.waitForTimeout(hold);
    }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   }else await page.keyboard.press(code,{delay:hold});
   await page.waitForTimeout(24);
   last=await position();
  }
  assert(Math.abs(last[axis]-goal)<.16,'Reached intended aisle coordinate '+JSON.stringify({axis,goal,after:last}));
 }
 const labels={fish:'魚の水族館',insect:'昆虫展示室',sea:'海の幸展示室'};
 const results=[];
 for(const kind of Object.keys(labels).filter(k=>mode!=='portrait'||k==='fish')){
  await use(hall.getByRole('button',{name:labels[kind],exact:true}));
  await hall.and(page.locator('[data-museum-room='+kind+']')).waitFor();
  assert.deepEqual(await position(),[4,6]);
  assert.equal(await hall.getAttribute('data-museum-floor-size'),expected[kind].size);
  assert.deepEqual((await hall.getAttribute('data-museum-zones')).split(','),expected[kind].zones);
  assert.equal(await hall.locator('[data-museum-zone-current]').getAttribute('data-museum-zone-current'),'main-aisle');
  if(fallback){
   assert.equal(await hall.locator('svg.island-museum-map [data-museum-zone]').count(),4);
   assert.equal(await hall.locator('svg.island-museum-map [data-museum-station]').count(),expected[kind].slots.length);
  }else {
   const canvas=hall.locator('[data-museum-renderer=webgl] canvas');await canvas.waitFor();
   await hall.locator('[data-museum-fixtures][data-museum-camera-span]').waitFor();
   const span=Number(await hall.locator('[data-museum-camera-span]').getAttribute('data-museum-camera-span'));
   assert(span>=5&&span<=26,'Camera dimensions are in room units: '+span);
  }
  await page.screenshot({path:join(output,'habitat-'+mode+'-'+kind+'-entrance.png')});
  await go(1,4.535);await go(0,1.85);
  const branch=await position();
  assert.equal(await hall.locator('[data-museum-zone-current]').getAttribute('data-museum-zone-current'),expected[kind].westFront,'Left branch is identified as a real exhibit zone');
  if(mode==='portrait'){
   const hud=hall.locator('[data-museum-zone-current]');
   await hud.waitFor({state:'visible'});
   const measured=await hud.evaluate(el=>{
    const rectOf=(node)=>{ const r=node?.getBoundingClientRect();return r&&[r.x,r.y,r.width,r.height]; };
    const style=getComputedStyle(el);
    const buttons=[...el.closest('[data-island-museum]').querySelectorAll('button')];
    const button=(term)=>buttons.find(b=>b.textContent?.trim().includes(term));
    const target=(node)=>{const r=node?.getBoundingClientRect();return r&&node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));};
    const inspect=button('展示を調べる'), exit=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim().includes('外へ'));
    return {zone:el.textContent?.trim(),font:style.fontSize,foreground:style.color,background:style.backgroundColor,
     viewport:[innerWidth,innerHeight], documentWidth:document.documentElement.scrollWidth,
     hud:rectOf(el),inspect:rectOf(inspect),exit:rectOf(exit),hit:[target(inspect),target(exit)]};
   });
   console.log('Portrait user-facing geometry',JSON.stringify(measured));
   assert.equal(measured.zone,'川の流れ');
   assert(measured.documentWidth<=measured.viewport[0],'No document side-scroll');
   assert.deepEqual(measured.hit,[true,true],'Inspect/exit visible and unobscured without scroll');
   for(const r of [measured.hud,measured.inspect,measured.exit])assert(r&&r[0]>=0&&r[1]>=0&&r[0]+r[2]<=320.1&&r[1]+r[3]<=568.1,'Zone HUD/exit must fit viewport');
  }
  await page.screenshot({path:join(output,'habitat-'+mode+'-'+kind+'-branch.png')});
  const inspect=hall.getByRole('button',{name:'展示を調べる',exact:true});await use(inspect);
  const specimen=hall.locator('[data-museum-inspected]');await specimen.waitFor();
  const observed=await specimen.getAttribute('data-museum-inspected');
  assert(expected[kind].selected.includes(observed),'Inspection selects an actual donated specimen');
  await use(hall.getByRole('button',{name:'展示室に戻る',exact:true}));
  await specimen.waitFor({state:'detached'});
  assert.deepEqual(await position(),branch,'Returning from the specimen retains room position');
  if(mode==='portrait'){await page.getByRole('button',{name:/外へ/}).first().scrollIntoViewIfNeeded();const pos=await hall.locator('[data-island-stick]').boundingBox();console.log('Portrait stick after close',JSON.stringify(pos));}
  await go(0,4);await go(1,kind==='sea'?-.72:-4.10);
  const far=await position();
  assert.equal(await hall.locator('[data-museum-zone-current]').getAttribute('data-museum-zone-current'),'main-aisle');
  await page.screenshot({path:join(output,'habitat-'+mode+'-'+kind+'-main.png')});
  results.push({kind,branch,far,observed,renderer:fallback?'2d':'webgl',mode});
  console.log('Verified real gallery walk',JSON.stringify(results.at(-1)));
 }
 // Exit on the existing south doorway, then re-enter from the outdoor scene.
 await go(0,4);await go(1,6.12);
 await page.keyboard.press('ArrowDown');
 await hall.waitFor({state:'detached'});
 await use(page.locator('[data-island-facility-entry=facility-museum]'));
 await hall.and(page.locator('[data-museum-room=fossil]')).waitFor();
 assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state.energy,saveKey),13,'Walking and viewing are non-consuming.');
 assert.deepEqual(errors,[]);
 await writeFile(join(output,'habitat-'+mode+'-results.json'),JSON.stringify(results,null,2));
}finally{await browser?.close();await vite?.close();}
