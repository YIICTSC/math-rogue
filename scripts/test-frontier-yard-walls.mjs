import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,statSync} from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {addressKey} from './world';
import {edgeId,edgeGeometry,edgeSupport,wallAt,wallPosts,yardRooms,validWalls,validPlot,canWalk,EDGE_DIRECTIONS} from './plot';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main'));
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'wall-yard');
 a.workshop[addressKey(a.location)]={level:1,planted:[]};
 a.goods.timber=100;a.goods.ore=100;a.goods.relic=100;
 return a;
};
let s=fresh();
const key=addressKey(s.location);
const current=()=>s.workshop[key];
const edit=(cell,piece)=>play(s,{type:'plot',cell,piece});
const liquid=(cell,radius,mode)=>play(s,{type:'water',cell,radius,mode});
const grade=(cell,radius,mode)=>play(s,{type:'terrain',cell,radius,mode});
const wall=(cell,direction,operation='place',material=0)=>play(s,{type:'edge-wall',cell,direction,operation,material});
const step=(from,to)=>canWalk(current().plot,from,to,current().terrain,current().water,current().walls);
function ok(condition,message){if(!condition)throw Error(message);}
const initial=s;
ok(saveAdventure(s,null)==='saved'&&loadAdventures()[0].workshop[key].walls===undefined,'legacy save');
const edges=new Set();
for(let c=0;c<25;c++)for(const d of EDGE_DIRECTIONS){
 const id=edgeId(c,d),g=edgeGeometry(id);edges.add(id);
 ok(g&&[g.front,g.back].includes(c),'valid canonical edge');
 const other=g.front===c?g.back:g.front;
 if(other!==null)ok(edgeId(other,-d)===id,'shared edge canonical');
}
ok(edges.size===60&&edgeId(-1,1)===-1&&edgeId(12,2)===-1&&edgeGeometry(60)===null,'bounded grid');
for(const bad of [
 [],null,{'01':{kind:'wall',material:0}},{60:{kind:'wall',material:0}},{0:{kind:'wall',material:4}},
 {0:{kind:'unknown',material:0}},{0:{kind:'wall',material:0,open:false}},{0:{kind:'door',material:0}},
 {0:{kind:'door',material:0,open:1}}
])ok(!validWalls(bad,current()),'invalid wall save');
ok(validWalls(undefined,current()),'optional migration');
const outside=[[6,-5],[7,-5],[6,-1],[11,-1],[7,1],[12,1],[11,5],[12,5]];
const ids=outside.map(([c,d])=>edgeId(c,d));
const doorId=edgeId(12,5),windowId=edgeId(7,-5);
s=wall(12,1,'place',2);
ok(!step(12,13)&&step(12,11),'wall blocks only shared edge');
ok(wall(13,-1,'place')===s,'duplicate edge rejected');
ok(wallAt(current().walls,12,1)===wallAt(current().walls,13,-1),'two sides same object');
s=wall(12,1,'remove');ok(step(12,13),'removed edge restores movement');
s=fresh();for(const [c,d] of outside)s=wall(c,d);
ok(validWalls(current().walls,current())&&yardRooms(current()).length===1,'closed enclosure');
ok(JSON.stringify(yardRooms(current())[0].cells)===JSON.stringify([6,7,11,12]),'room cells exact');
ok(yardRooms(current())[0].roofHeight===42,'flat roof height');
ok(wallPosts(current(),edgeId(6,-5))[1]===false&&wallPosts(current(),edgeId(7,-5))[0]===false,'collinear no seam posts');
ok(Number(wallPosts(current(),edgeId(6,-5))[0])+Number(wallPosts(current(),edgeId(6,-1))[0])===1,'one shared corner post');
ok(!step(17,12)&&step(12,11),'room connected inside, closed outside');
s=wall(12,5,'door');s=wall(7,-5,'window');
ok(!step(17,12)&&!step(2,7),'door initially closed and window blocked');
s=wall(17,-5,'toggle');
ok(step(17,12)&&step(12,17)&&yardRooms(current()).length===1,'open shared door persists structural enclosure');
s=wall(12,5,'toggle');ok(!step(17,12)&&yardRooms(current()).length===1,'close door');
s=wall(12,5,'plain');ok(current().walls[doorId].kind==='wall','door restored to wall');
s=wall(12,5,'door');s=wall(12,5,'toggle');
s=wall(6,-5,'remove');ok(yardRooms(current()).length===0,'opening boundary removes roof');
s=wall(6,-5,'place');
ok(yardRooms(current()).length===1&&saveAdventure(s,initial.revision)==='saved','room save');
ok(JSON.stringify(loadAdventures()[0].workshop[key])===JSON.stringify(current()),'wall/door save reload exact');

// Outer-yard borders are also real walls. One missing edge leaves all outside.
s=fresh();for(let c=0;c<25;c++)for(const d of EDGE_DIRECTIONS){
 const g=edgeGeometry(edgeId(c,d));
 if(g.back===null||g.front===null)s=wall(c,d);
}
ok(Object.keys(current().walls).length===20&&yardRooms(current())[0].cells.length===25,'outer perimeter room');
s=wall(24,1,'remove');ok(yardRooms(current()).length===0,'perimeter opening outside');
s=fresh();
for(const [c,d] of [[12,-5],[13,-5],[12,-1],[13,1],[12,5],[13,5],[12,1]])s=wall(c,d);
ok(yardRooms(current()).length===2,'interior wall splits rooms');
s=wall(12,1,'door');s=wall(12,1,'toggle');
ok(yardRooms(current()).length===2&&step(12,13),'two rooms through an open interior door');

// Protect underlying terrain, platform foundations and furniture footprints.
s=fresh();s=grade(12,0,'raise');ok(wall(12,1)===s,'unsupported height rejected');
s=grade(13,0,'raise');s=wall(12,1);ok(grade(12,0,'raise')===s&&liquid(13,0,'fill')===s,'edge ground protected');
s=wall(12,1,'remove');s=fresh();
s=liquid(12,0,'fill');s=liquid(12,0,'fill');s=liquid(13,0,'fill');s=liquid(13,0,'fill');
ok(wall(12,1)===s,'bare water cannot support edge');
s=edit(12,2);s=edit(13,2);s=wall(12,1);
ok(!step(12,13)&&edit(12,null)===s,'wall foundation protected on bridges');
s=wall(12,1,'door');s=wall(12,1,'toggle');ok(step(12,13),'door on deck allows crossing');
ok(validWalls(current().walls,current()),'edge/bridge save support');
s=fresh();s=edit(7,10000020);ok(wall(7,1)===s,'edge cannot cut installed multi-tile furniture');
s=fresh();s=wall(7,1);ok(edit(7,10000020)===s,'furniture cannot cross an installed edge');
const startCash=s.goods.timber;
s=wall(7,1,'door');ok(s.goods.timber===startCash-1,'door material charged');
s=wall(7,1,'plain');ok(s.goods.timber===startCash,'door restoration refunds extra');
s=wall(7,1,'remove');ok(s.goods.timber===startCash+1,'wall reclaimed');
s=fresh();s=wall(12,1);s=edit(12,0);ok(validWalls(current().walls,current()),'thin flooring still allowed after wall');
ok(edit(13,2)===s,'unsupported platform rejected on adjacent wall');

// Actual UI starts with floors and a chair, but the room isn't enclosed yet.
s=fresh();
for(const i of [6,7,11,12])s=edit(i,0);
s=edit(6,32);
function render(){root.render(<PlotBuilder home={current()} s={s} t={v=>v[0]} send={send}/>);}
function send(action){s=play(s,action);render();return true;}
window.walls=()=>current().walls??{};
window.rooms=()=>yardRooms(current());
window.edgeIds=()=>ids;
window.doorId=()=>doorId;
window.windowId=()=>windowId;
window.saveCheck=()=>{const existing=loadAdventures()[0],result=saveAdventure(s,existing.revision);return [result,JSON.stringify(loadAdventures()[0].workshop[key])===JSON.stringify(current())];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const assets='public/sprites/frontier-quarter/codex/webp/';
 const oldSize=existsSync(assets+'buildkit.webp')?statSync(assets+'buildkit.webp').size:null;
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;width:min(100%,850px);margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-view]').waitFor();
  await p.locator('[data-edge-mode]').tap();
  const ids=await p.evaluate(()=>window.edgeIds());
  const doorId=await p.evaluate(()=>window.doorId()),windowId=await p.evaluate(()=>window.windowId());
  const pick=async id=>{await p.locator('[data-edge-hit="'+id+'"]').tap();};
  const op=operation=>p.locator('[data-edge-operation="'+operation+'"]');
  await p.locator('[data-edge-material="2"]').tap();
  for(const id of ids){
   await pick(id);
   assert.equal(await p.locator('[data-edge-ghost="'+id+'"]').count(),1);
   await op('place').tap();
   await p.waitForFunction(id=>Boolean(window.walls()[id]),id);
  }
  assert.equal(await p.locator('[data-yard-rooms]').getAttribute('data-yard-rooms'),'1');
  assert.equal(await p.locator('[data-yard-indoor="true"]').count(),4);
  assert.equal(await p.locator('[data-roof-cell]').count(),4);
  await pick(doorId);await op('door').tap();await p.waitForFunction(id=>window.walls()[id].kind==='door',doorId);
  await pick(windowId);await op('window').tap();await p.waitForFunction(id=>window.walls()[id].kind==='window',windowId);
  assert.equal(await p.locator('[data-edge-wall="'+doorId+'"]').getAttribute('data-edge-open'),'false');
  await p.getByRole('button',{name:'建築',exact:true}).tap();
  await p.getByRole('button',{name:'プレビュー',exact:true}).tap();
  await p.locator('[data-yard-roof-mode="solid"]').tap();
  assert.equal(await p.locator('[data-yard-roof]').getAttribute('opacity'),'1');
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/roof-'+width+'.png'});}
  await p.locator('[data-yard-roof-mode="hidden"]').tap();
  assert.equal(await p.locator('[data-yard-roof]').count(),0);
  await p.locator('[data-plot="17"]').tap();
  await p.getByRole('button',{name:'ここから試し歩き'}).tap();
  const enter=p.getByRole('button',{name:'↗',exact:true});
  assert.ok(await enter.isDisabled());
  await p.locator('[data-door-toggle="'+doorId+'"]').tap();
  assert.equal(await p.locator('[data-edge-wall="'+doorId+'"]').getAttribute('data-edge-open'),'true');
  assert.equal(await enter.isDisabled(),false);
  await enter.tap();
  assert.equal(await p.locator('[data-ground-cell="12"] image').count(),1);
  if(width===1200)assert.ok((await p.locator('[data-yard-view]').boundingBox()).width>500);
  if(process.env.SHOTS){await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/open-door-'+width+'.png'});}
  await p.locator('[data-yard-roof-mode="solid"]').tap();
  assert.equal(await p.locator('[data-yard-roof]').getAttribute('opacity'),'0.32'); // inside cutaway
  if(process.env.SHOTS&&width===1200)await p.locator('.sa-build-yard').screenshot({path:process.env.SHOTS+'/room-cutaway.png'});
  await p.locator('[data-door-toggle="'+doorId+'"]').tap();
  const leave=p.getByRole('button',{name:'↙',exact:true});
  assert.equal(await leave.isDisabled(),true);
  await p.locator('[data-door-toggle="'+doorId+'"]').tap();await leave.tap();
  await p.getByRole('button',{name:'建築に戻る'}).tap();
  const [result,saved]=await p.evaluate(()=>window.saveCheck());assert.equal(result,'saved');assert.equal(saved,true);
  assert.deepEqual(errors,[]);
  assert.equal(requests.some(url=>url.includes('buildkit.webp')),false);
  console.log('Walls/rooms yard',width,height,'passed; legacy texture avoided',oldSize,'bytes');
  await p.close();
 }
} finally {await browser.close();}
