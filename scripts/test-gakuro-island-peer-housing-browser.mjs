import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

// Deterministic local link fixture. Real browsers and IndexedDB, but the
// injected Peer signaling/data channel is not an Internet/WebRTC test.
const bundle=await build({stdin:{contents:`
 import React from 'react';
 import {createRoot} from 'react-dom/client';
 import {createNativeIslandHousingAdapter} from './src/mini-games/gakuro-island/IslandHostHousingEntry';
 import {IslandHostHousingRoomPanel} from './src/mini-games/gakuro-island/IslandHostHousingRoomPanel';
 import {createIslandWithFacilityPlan,getIslandForState,readIslandSave,writeIslandSave} from './src/mini-games/gakuro-island/engine';
 import {islandVisitNativeHousingSite} from './src/mini-games/gakuro-island/islandVisitNativeHousingSite';
 import {createIslandVisitPeerAdapter,islandVisitPeerCode} from './src/mini-games/gakuro-island/islandVisitPeerTransport';
 const listeners=()=>{const m=new Map();return {on:(n,f)=>{m.set(n,[...(m.get(n)||[]),f]);},fire:(n,...args)=>{for(const f of m.get(n)||[])f(...args);}}};
 const links=new Map(), peers=new Map();
 const init=(node,label,generation,native=false)=>{
  const register=(type,extra={})=>globalThis.toHarness({node,type,...extra});
  function link(id,other,metadata,host){
   const handlers=listeners();
   const l={...handlers,open:true,peer:other,metadata,dataChannel:{readyState:'open',bufferedAmount:0},
    send:raw=>register('packet',{id,raw,host}),close(){if(l.open){l.open=false;l.fire('close');void register('closed',{id,host});}}};
   links.set(id,l);return l;
  }
  function factory(peerId){
   const h=listeners();
   const id=peerId||'guest-'+node;
   const p={...h, id,connect(host,opts){
    const lid=id+'to'+host,l=link(lid,host,opts.metadata,false);
    void register('dial',{lid,host,metadata:opts.metadata,guest:id});
    return l;
   },destroy(){peers.delete(id);for(const l of links.values())l.close();}};
   peers.set(id,p);
   setTimeout(()=>{if(peers.has(id))p.fire('open',id)},0);
   if(peerId)void register('host',{id});
   return p;
  }
  const map={version:1,access:'view-only',width:7,height:7,terrain:Array(49).fill('grass')};
  const events=[];
  let setUpdate;
  const nativeKey='native-island-test-slot';
  if(native&&generation&&!localStorage.getItem(nativeKey)){
   const slot=createIslandWithFacilityPlan({seed:'ribbon-river',name:'private-test-island',playerName:'private-test-player',mode:'real'},0);
   localStorage.setItem(nativeKey,writeIslandSave({...slot,cottageSaveGeneration:generation}));
  }
  const readHost=()=>readIslandSave(localStorage.getItem(nativeKey));
  const adapter=native?createNativeIslandHousingAdapter({readHost,prepareHost:readHost,options:{},factory,db:indexedDB,
    changed:(view,status)=>{events.push({view,status});setUpdate?.(u=>({number:u.number+1,status:status??(view?u.status:undefined)}));},
  }):createIslandVisitPeerAdapter({project:()=>map,factory,housing:{db:indexedDB,
   fullMap:()=>generation?{generation,site:(x,z)=>x>0&&z>0&&!(x===3&&z===3)}:null,
   changed:(view,status)=>events.push({view,status}),
  }});
  if(native){
   function View(){const [update,set]=React.useState({number:0});setUpdate=set;
    return React.createElement(IslandHostHousingRoomPanel,{lang:0,adapter,mode:node==='host'?'host':'join',housingUpdate:update.number,housingStatus:update.status});
   }
   createRoot(document.getElementById('app')).render(React.createElement(View));
  }
  return {
   lot:()=>{const base=readHost();if(!base)return null;const ok=islandVisitNativeHousingSite(base);const world=getIslandForState(base);const tile=world.tiles.filter(({x,z})=>ok(x,z)).sort((a,b)=>Math.hypot(a.x-world.spawn.x,a.z-world.spawn.z)-Math.hypot(b.x-world.spawn.x,b.z-world.spawn.z))[0];return tile&&{x:tile.x,z:tile.z};},
   adapter,events,code:()=>islandVisitPeerCode(adapter.getSnapshot().code),state:()=>adapter.getSnapshot(),
   connected:(lid,host,guest,md)=>{const p=peers.get(host);if(p)p.fire('connection',link(lid,guest,md,true));},
   begin:id=>links.get(id)?.fire('open'),
   packet:(id,raw)=>{const l=links.get(id);if(l?.open)l.fire('data',raw);},
   end:id=>{const l=links.get(id);if(l?.open){l.open=false;l.fire('close');}},
  };
 };
 globalThis.islandTest={init};
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,outfile:'test.js',format:'esm',platform:'browser',jsx:'automatic',plugins:[
 {name:'only injected peer factory',setup(b){b.onResolve({filter:/^peerjs$/},()=>({path:'peer',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export default class Peer {constructor(){throw Error("Use the injected link factory")}}',loader:'js'}));}},
]});
const server=createServer((req,res)=>{
 if(req.url==='/test.js'||req.url==='/test.css'){
  const ext=req.url.endsWith('.js')?'js':'css';
  res.setHeader('Content-Type',ext==='js'?'text/javascript':'text/css');res.end(bundle.outputFiles.find(f=>f.path.endsWith('.'+ext))?.text??'');
 }else res.end('<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:12px;color:#193726;background:#f7ffef;font:16px system-ui} button{color:#15301e}</style><link rel=stylesheet href=/test.css><div id=app></div><script type=module src=/test.js></script>');
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const names=['host','guest','other'], page=new Map(), hosts=new Map(), links=new Map(), packets=[], errors=[];
try{
 for(const node of names){
  const c=await browser.newContext(node==='guest'?{hasTouch:true,isMobile:true,viewport:{width:390,height:844}}:{});
  const p=await c.newPage();page.set(node,p);p.on('pageerror',e=>errors.push(e.message));
  await p.exposeFunction('toHarness',async m=>{
   try{
    if(m.node!==node)return;
    if(m.type==='host'){hosts.set(m.id,node);return;}
    if(m.type==='dial'){
     const h=hosts.get(m.host);if(!h)return;
     links.set(m.lid,{h,g:node});
     await page.get(h).evaluate(m=>fi.connected(m.lid,m.host,m.guest,m.metadata),m);
     await p.evaluate(id=>fi.begin(id),m.lid);return;
    }
    const hit=links.get(m.id);if(!hit||node!==(m.host?hit.h:hit.g))return;
    const target=page.get(m.host?hit.g:hit.h);
    if(m.type==='packet'){packets.push({from:node,m:JSON.parse(m.raw)});await target.evaluate(m=>fi.packet(m.id,m.raw),m);}
    if(m.type==='closed'){links.delete(m.id);await target.evaluate(id=>fi.end(id),m.id);}
   }catch(e){if(!/context|closed|navigation/i.test(String(e)))errors.push(String(e));}
  });
 }
 const setup=async(node,generation,native=false)=>{const p=page.get(node);await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>!!globalThis.islandTest);await p.evaluate(([n,g,m])=>{globalThis.fi=islandTest.init(n,n,g,m)},[node,generation,native]);};
 const run=(n,f,arg)=>page.get(n).evaluate(f,arg);
 const wait=(n,f,arg)=>page.get(n).waitForFunction(f,arg,{timeout:7000});
 const hostOpen=async()=>{
  await run('host',()=>fi.adapter.open({confirmed:true}));
  await wait('host',()=>fi.state().phase==='hosting');
  return run('host',()=>fi.code());
 };
 const connect=async(n,code)=>{
  await run(n,code=>fi.adapter.request(code),code);
  await wait(n,()=>fi.state().phase==='waiting');
  assert.equal(await run(n,()=>fi.adapter.housing.own()),null);
  assert.equal(await run(n,()=>fi.adapter.housing.edit({kind:'remove'})),false);
  await wait('host',()=>fi.state().guests?.some(g=>!g.approved));
  const seat=await run('host',()=>fi.state().guests.find(g=>!g.approved).seat);
  await run('host',seat=>fi.adapter.decide('approve',seat),seat);
  await wait(n,()=>fi.state().phase==='viewing'&&fi.adapter.housing.own()!==null);
  return seat;
 };
 const gen='a'.repeat(32),fresh='b'.repeat(32);
 await Promise.all([setup('host',gen),setup('guest'),setup('other')]);
 const code=await hostOpen();
 const seat=await connect('guest','H-'+code);
 await run('guest',()=>fi.adapter.housing.edit({kind:'place',x:3,z:3,style:'mint'}));
 await wait('guest',()=>fi.events.some(e=>e.status==='invalid-site'));
 assert.equal(await run('guest',()=>fi.adapter.housing.own().revision),0);
 await run('guest',()=>fi.adapter.housing.edit({kind:'place',x:2,z:2,style:'mint'}));
 await wait('guest',()=>fi.adapter.housing.own().revision===1);
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{x:2,z:2,style:'mint'});
 await connect('other','H-'+code);
 assert.equal(await run('other',()=>fi.adapter.housing.own().own),null);
 await run('host',()=>fi.adapter.cooperate({type:'coop-start'}));
 await Promise.all(['guest','other'].map(n=>wait(n,()=>fi.state().cooperative?.status==='offered')));
 for(const n of ['guest','other']){
  await run(n,()=>fi.adapter.cooperate({type:'coop-join'}));
  await wait(n,()=>fi.state().cooperative?.type==='coop-progress');
 }
 const checkpoint=await run('guest',()=>fi.state().cooperative.checkpoints[0].id);
 for(const [i,n] of ['guest','other'].entries()){
  await run(n,id=>fi.adapter.cooperate({type:'coop-observe',checkpoint:id}),checkpoint);
  await wait('host',([id,count])=>fi.state().cooperative?.checkpoints?.find(c=>c.id===id)?.observedCount===count,[checkpoint,i+1]);
 }
 assert.equal(await run('other',id=>fi.state().cooperative.checkpoints.find(c=>c.id===id).done,checkpoint),true);
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{x:2,z:2,style:'mint'});
 await run('host',()=>fi.adapter.cooperate({type:'coop-stop'}));
 await wait('guest',()=>fi.state().cooperative?.status==='off');

 await run('other',()=>fi.adapter.housing.edit({kind:'place',x:2,z:2,style:'navy'}));
 await wait('other',()=>fi.events.some(e=>e.status==='invalid-site'));
 await run('other',()=>fi.adapter.housing.edit({kind:'remove'}));
 await wait('other',()=>fi.events.some(e=>e.status==='same'));
 const plot=await run('host',()=>fi.adapter.housing.hostPlots());
 assert.deepEqual(plot,[{x:2,z:2,style:'mint'}]);
 assert(!JSON.stringify(packets).includes(gen));
 for(const {from,m} of packets.filter(p=>p.from==='host'&&p.m.type==='housing-view')){
  assert.deepEqual(Object.keys(m.view).sort(),['own','plots','revision']);
  assert(m.view.plots.every(p=>Object.keys(p).sort().join(',')==='style,x,z'));
 }
 await run('host',seat=>fi.adapter.decide('revoke',seat),seat);
 await wait('guest',()=>['expired','ended','denied'].includes(fi.state().phase));
 assert.equal(await run('guest',()=>fi.adapter.housing.edit({kind:'remove'})),false);
 await run('host',()=>fi.adapter.clear());await run('other',()=>fi.adapter.clear());
 await Promise.all([setup('host',gen),setup('guest')]);
 const second=await hostOpen();assert.notEqual(code,second);
 await connect('guest','H-'+second);
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{x:2,z:2,style:'mint'});
 await run('host',()=>fi.adapter.clear());await run('guest',()=>fi.adapter.clear());
 await Promise.all([setup('host',fresh),setup('guest')]);
 await connect('guest','H-'+await hostOpen());
 assert.equal(await run('guest',()=>fi.adapter.housing.own().own),null);
 await run('host',()=>fi.adapter.clear());await run('guest',()=>fi.adapter.clear());
 const nativeGen='c'.repeat(32);
 const hostPage=page.get('host'),guestPage=page.get('guest');
 const startNative=async()=>{
  await Promise.all([setup('host',nativeGen,true),setup('guest',undefined,true)]);
  await hostPage.getByRole('checkbox').check();
  await hostPage.locator('[data-island-housing-open]').click();
  const codeLabel=await hostPage.locator('[data-island-housing-invite]').textContent();
  await guestPage.getByPlaceholder('H-…').fill(codeLabel);
  await guestPage.getByRole('button',{name:'参加を申し込む'}).tap();
  await hostPage.getByRole('button',{name:'承認',exact:true}).click();
  await guestPage.locator('select').waitFor();
 };
 await startNative();
 const lot=await run('host',()=>fi.lot());
 assert(lot);
 const map=guestPage.locator('.island-housing-map');
 const at=await map.evaluate((e,p)=>{const q=new DOMPoint(p.x+.5,p.z+.5).matrixTransform(e.getScreenCTM());return {x:q.x,y:q.y};},lot);
 await guestPage.touchscreen.tap(at.x,at.y);
 await guestPage.locator('[data-island-housing-place]').tap();
 await guestPage.getByText('家を保存しました。',{exact:true}).waitFor();
 await guestPage.getByText('あなたの家があります。',{exact:false}).waitFor();
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{...lot,style:'mint'});
 await guestPage.locator('[data-island-housing-preview-3d] canvas').waitFor();
 if(process.env.ISLAND_HOUSING_SHOTS){
  await mkdir(process.env.ISLAND_HOUSING_SHOTS,{recursive:true});
  await guestPage.screenshot({path:process.env.ISLAND_HOUSING_SHOTS+'/guest-house.png',fullPage:true});
  await hostPage.screenshot({path:process.env.ISLAND_HOUSING_SHOTS+'/host-room.png',fullPage:true});
 }
 await Promise.all([wait('host',()=>fi.adapter.live.getSnapshot()?.players.length===2),wait('guest',()=>fi.adapter.live.getSnapshot()?.players.length===2)]);
 await hostPage.locator('[data-island-live-start]').click();
 await guestPage.locator('[data-island-live-start]').tap();
 const hostWalk=hostPage.locator('[data-island-live-walk]'), guestWalk=guestPage.locator('[data-island-live-walk]');
 const canvases=[hostWalk.locator('canvas'),guestWalk.locator('canvas')];
 for(const canvas of canvases){await canvas.waitFor();assert(await canvas.evaluate(c=>!!c.getContext('webgl2')&&!c.getContext('webgl2').isContextLost()));}
 const before=await run('guest',()=>fi.adapter.live.getSnapshot());
 const guestAt=before.players.find(p=>p.slot===before.self);
 for(const direction of ['down','left','up','right']){
  await new Promise(resolve=>setTimeout(resolve,300));
  await guestWalk.locator(`[data-island-live-move=${direction}]`).tap();
  try{await page.get('host').waitForFunction(old=>fi.adapter.live.getSnapshot().players.some(p=>p.slot===old.slot&&(p.x!==old.x||p.z!==old.z)),guestAt,{timeout:1200});break;}catch{}
 }
 const moved=await run('host',seat=>fi.adapter.live.getSnapshot().players.find(p=>p.slot===seat),before.self);
 assert.notDeepEqual(moved,guestAt);
 await wait('guest',p=>fi.adapter.live.getSnapshot().players.some(q=>q.slot===p.slot&&q.x===p.x&&q.z===p.z),moved);
 const hostBefore=await run('host',()=>fi.adapter.live.getSnapshot().players.find(p=>p.slot===0));
 await hostWalk.focus();
 for(const key of ['ArrowRight','ArrowDown','ArrowUp','ArrowLeft']){
  await new Promise(resolve=>setTimeout(resolve,300));
  await hostPage.keyboard.press(key);
  try{await guestPage.waitForFunction(old=>fi.adapter.live.getSnapshot().players.some(p=>p.slot===0&&(p.x!==old.x||p.z!==old.z)),hostBefore,{timeout:1200});break;}catch{}
 }
 assert.notDeepEqual(await run('guest',()=>fi.adapter.live.getSnapshot().players.find(p=>p.slot===0)),hostBefore);
 for(const name of ['host','guest'])assert.deepEqual(await run(name,()=>fi.adapter.live.getSnapshot().plots),[{...lot,style:'mint'}]);
 if(process.env.ISLAND_HOUSING_SHOTS){
  await guestWalk.screenshot({path:process.env.ISLAND_HOUSING_SHOTS+'/guest-shared-walk.png'});
  await hostWalk.screenshot({path:process.env.ISLAND_HOUSING_SHOTS+'/host-shared-walk.png'});
 }
 await guestWalk.getByRole('button',{name:'地図表示',exact:true}).tap();
 await guestWalk.locator('svg.island-housing-map').waitFor();
 await guestWalk.getByRole('button',{name:'部屋メニューへ',exact:true}).tap();
 await guestPage.locator('[data-island-housing-place]').waitFor();
 await run('host',()=>fi.adapter.clear());await run('guest',()=>fi.adapter.clear());
 await startNative();
 await guestPage.getByText('あなたの家があります。',{exact:false}).waitFor();
 assert.deepEqual(await run('guest',()=>fi.adapter.housing.own().own),{...lot,style:'mint'});
 assert(!JSON.stringify(packets).includes(nativeGen));
 for(const privateField of ['private-test-player','private-test-island','cottageSaveGeneration','inventory','learningMissions']){
  assert(!JSON.stringify(packets).includes(privateField));
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: two live avatars/plots in actual WebGL and map fallback; touch and keyboard in sync (injected data channel)');
 console.log('PASS: actual host and mobile guest panels, native map placement and restoration after new invitation');
 console.log('PASS: hosted invite, approval, two distinct guests, denied terrain/overwrite, revocation, reload with new invite, new island isolation and shared checkpoint progress (injected data channel)');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
