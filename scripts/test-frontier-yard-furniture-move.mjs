import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {addressKey} from './world';
import {saveAdventure,loadAdventures} from './save';
import {yardHistoryStatus} from './yardHistory';
import {canStand,cellAt,owner,edgeId,yardRooms,roomKey,validPlot,validTerrain,validWater,validWalls,validRoomSettings,furnitureMovePreview} from './plot';
import {henFacilities,NEST_PROP,FEED_PROP} from './livestock';
const root=createRoot(document.querySelector('main'));
const WIDE=10000020;
function fresh(id='move-yard'){
 const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},id);
 a.workshop[addressKey(a.location)]={level:2,planted:[]};a.gold=200;
 for(const good of Object.keys(a.goods))a.goods[good]=100;
 return a;
}
const home=s=>s.workshop[addressKey(s.location)];
function ok(v,msg){if(!v)throw Error(msg);}
function step(s,action){const next=play(s,action);ok(next!==s,'rejected '+JSON.stringify(action));return next;}
const put=(s,cell,piece)=>step(s,{type:'plot',cell,piece});
const e=(s,cell,direction,operation='place',material=2)=>step(s,{type:'edge-wall',cell,direction,operation,material});
const grade=(s,cell)=>step(s,{type:'terrain',cell,radius:0,mode:'raise'});
const pour=(s,cell)=>step(s,{type:'water',cell,radius:0,mode:'fill'});
const move=(s,source,target,direction,piece)=>({type:'yard-move',source,target,direction,piece,revision:s.revision});
const snap=s=>JSON.stringify({home:home(s),goods:s.goods,gold:s.gold,time:s.time});
function verify(s){const h=home(s);ok(validPlot(h.plot)&&validTerrain(h.terrain,h.plot)&&validWater(h.water,h.plot)&&validWalls(h.walls,h)&&validRoomSettings(h.roomSettings,h),'all layers still valid');}
function fixture(){
 let s=fresh();for(const c of [6,7,8,11])s=put(s,c,0);
 s=put(s,6,WIDE);s=put(s,14,32);s=put(s,20,40);
 return s;
}
let s=fixture();
const baseline=snap(s),before=s;
ok(owner(home(s).plot,7)===6,'source can be selected from covered cell');
const q=furnitureMovePreview(home(s),7,6,1,WIDE);
ok(q&&q.source===6&&q.piece===WIDE+1&&q.plot[6].at(-1)===WIDE+1&&snap(s)===baseline,'pure rotation preview, source unchanged');
ok(play(s,move(s,7,6,0,WIDE))===s,'no-op rejected');
ok(play(s,{...move(s,7,6,1,WIDE),revision:s.revision-1})===s,'stale revision rejected');
ok(play(s,move(s,7,6,1,WIDE+2))===s&&play(s,move(s,7,6,-1,WIDE))===s&&play(s,move(s,7,6,4,WIDE))===s,'invalid expected frame or orientation rejected');
ok(play(s,move(s,8,6,1,0))===s,'cannot relocate floor as furniture');
let changed=step(s,move(s,7,6,1,WIDE));
ok(owner(home(changed).plot,11)===6&&owner(home(changed).plot,7)===-1 ,'same-anchor rotation updates collision footprint');
ok(home(changed).plot[6][0]===0&&home(changed).plot[7][0]===0&&home(changed).plot[11][0]===0,'support floors preserved');
ok(JSON.stringify(changed.goods)===JSON.stringify(s.goods)&&changed.time===s.time&&changed.gold===s.gold,'rotation is free');
ok(yardHistoryStatus(changed).undoKind==='yard-move'&&play(changed,move(s,7,6,1,WIDE))===changed,'move history and duplicate blocked');
verify(changed);const afterRotation=snap(changed);
s=step(changed,{type:'yard-undo',revision:changed.revision});ok(snap(s)===baseline,'undo exact rotation');
s=step(s,{type:'yard-redo',revision:s.revision});ok(snap(s)===afterRotation,'redo exact rotation');
s=step(s,move(s,11,7,0,WIDE+1));ok(owner(home(s).plot,8)===7&&owner(home(s).plot,6)===-1&&canStand(home(s).plot,6,home(s).water),'overlapping old footprint shift, collision vacated');
ok(home(s).plot[6][0]===0&&home(s).plot[7][0]===0&&home(s).plot[8][0]===0,'no old support removal');verify(s);
ok(play(s,move(s,7,13,0,WIDE))===s&&play(s,move(s,7,4,0,WIDE))===s,'occupied and out-of-bound target rejected');
s=grade(s,13);ok(play(s,move(s,7,12,0,WIDE))===s,'unequal terrain rejected');
s=pour(s,1);ok(play(s,move(s,7,0,0,WIDE))===s,'bare wet destination rejected');
s=put(s,0,0);s=put(s,1,0);s=step(s,move(s,7,0,0,WIDE));
ok(home(s).plot[0][0]===0&&home(s).plot[1][0]===0&&owner(home(s).plot,1)===0,'supported shallow boardwalk accepts footprint');verify(s);
let wall=fixture();wall=e(wall,12,1);const wallBefore=snap(wall);
ok(play(wall,move(wall,6,12,0,WIDE))===wall&&snap(wall)===wallBefore,'cannot slice a boundary wall with rotated furniture');
let blocked=fixture();blocked=put(blocked,12,2);ok(play(blocked,move(blocked,6,12,0,WIDE))===blocked,'unequal support heights rejected');
blocked=put(blocked,13,2);blocked=step(blocked,move(blocked,6,12,0,WIDE));verify(blocked);
let large=fresh();large=put(large,0,10000040);
const largeGoods=JSON.stringify(large.goods);large=step(large,move(large,6,12,1,10000040));
ok([12,13,17,18].every(c=>owner(home(large).plot,c)===12)&&owner(home(large).plot,0)===-1&&home(large).plot[12].at(-1)===10000041&&JSON.stringify(large.goods)===largeGoods,'2×2 rotated stall entire footprint moved without charge');verify(large);
let zero=fixture();zero.goods.timber=0;zero.goods.ore=0;zero.goods.relic=0;
zero=step(zero,move(zero,7,12,0,WIDE));ok(zero.goods.timber===0&&owner(home(zero).plot,13)===12,'relocation not disguised purchase');
let room=fresh();room=put(room,0,32);for(const [c,d] of [[0,-5],[1,-5],[0,-1],[1,1],[0,5],[1,5]])room=e(room,c,d);
room=step(room,{type:'yard-room',room:'0-1',name:'古い部屋',purpose:'guest',roof:3});
const walls=JSON.stringify(home(room).walls),settings=JSON.stringify(home(room).roomSettings);
room=step(room,move(room,0,2,3,32));
ok(JSON.stringify(home(room).walls)===walls&&JSON.stringify(home(room).roomSettings)===settings&&yardRooms(home(room)).some(r=>roomKey(r)==='0-1'),'moving out of named room preserves walls, room key and roof');verify(room);
let livestock=fresh();livestock=put(livestock,17,NEST_PROP);livestock=put(livestock,3,FEED_PROP);
livestock=step(livestock,{type:'livestock',mode:'adopt',town:addressKey(livestock.location),revision:livestock.revision});
livestock=step(livestock,{type:'livestock',mode:'feed',town:addressKey(livestock.location),revision:livestock.revision});
const cycle=JSON.stringify(home(livestock).hens);livestock=step(livestock,move(livestock,4,8,0,FEED_PROP));
ok(JSON.stringify(home(livestock).hens)===cycle&&henFacilities(home(livestock)).capacity===1,'facility relocation preserves active livestock cycle');verify(livestock);
let enlarged=fixture();ok(saveAdventure(enlarged,null)==='saved','legacy yard save');
const rev=enlarged.revision;
enlarged=step(enlarged,{type:'yard-expand'});
const annex=cellAt(5,4,7);
enlarged=step(enlarged,move(enlarged,7,24,2,WIDE));ok(owner(home(enlarged).plot,annex)===24,'full footprint crosses legacy/annex seam');verify(enlarged);
const exact=snap(enlarged);ok(saveAdventure(enlarged,rev)==='saved'&&snap(loadAdventures()[0])===exact,'new moved orientation exact save reload');
ok(yardHistoryStatus(loadAdventures()[0]).undo===0,'session history not serialized');
// Actual UI starts using ordinary controls and the real reducer.
s=fixture();
function render(){root.render(<React.StrictMode><PlotBuilder home={home(s)} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.actual=()=>({home:home(s),goods:s.goods,gold:s.gold,history:yardHistoryStatus(s),revision:s.revision,ownerAnnex:owner(home(s).plot,cellAt(5,4,7))});
window.saveHere=()=>{const old=loadAdventures()[0];const before=JSON.stringify(s);const result=saveAdventure(s,old.revision);s=loadAdventures()[0];render();return [result,before===JSON.stringify(s)];};
window.externalEdit=()=>send({type:'goal',text:'新しい目標'});
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;width:min(100%,850px);margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-view]').waitFor();
  const actual=()=>p.evaluate(()=>window.actual());
  const tile=cell=>p.locator('[data-plot="'+cell+'"]');
  const begin=()=>p.locator('[data-yard-move-start]').tap();
  const panel=p.locator('[data-yard-move-panel]');
  const apply=p.locator('[data-yard-move-apply]');
  const turn=()=>p.locator('[data-yard-move-turn]').tap();
  const undo=p.locator('[data-yard-undo]'),redo=p.locator('[data-yard-redo]');
  const button=async(selector,disabled)=>{await p.waitForFunction(({selector,disabled})=>document.querySelector(selector)?.disabled===disabled,{selector,disabled});assert.equal(await p.locator(selector).isDisabled(),disabled);};
  const board=()=>p.locator('[data-yard-view]');
  const decode=()=>board().locator('image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  const before=await actual();
  await tile(7).tap();await begin();await panel.waitFor();
  await button('[data-yard-move-apply]',true);
  assert.equal(await p.locator('[data-yard-move-origin="true"]').count(),2);
  await tile(14).tap();await p.locator('[data-yard-move-target="invalid"]').first().waitFor();
  await button('[data-yard-move-apply]',true);assert.equal(await p.locator('[data-yard-move-ghost]').count(),0);
  assert.deepEqual((await actual()).home,before.home);
  await tile(6).tap();await turn();await button('[data-yard-move-apply]',false);
  await p.locator('[data-yard-move-ghost="6"][data-frame="10000021"]').waitFor();
  assert.deepEqual((await actual()).home,before.home);
  await p.locator('[data-yard-move-cancel]').tap();await panel.waitFor({state:'detached'});
  assert.deepEqual((await actual()).home,before.home);
  await tile(7).tap();await begin();await turn();await tile(13).tap();
  await button('[data-yard-move-apply]',false);
  await p.locator('[data-yard-move-ghost="13"][data-frame="10000021"]').waitFor();
  await p.locator('[data-yard-move-source="6"]').waitFor();
  await decode();
  await p.evaluate(()=>document.activeElement?.blur());
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await board().screenshot({path:process.env.SHOTS+'/furniture-preview-'+width+'.jpg',type:'jpeg'});if(width===390)await panel.screenshot({path:process.env.SHOTS+'/furniture-panel-390.jpg',type:'jpeg'});}
  assert.deepEqual((await actual()).home,before.home);
  await apply.tap();await panel.waitFor({state:'detached'});
  await p.waitForFunction(()=>window.actual().home.plot[13].at(-1)===10000021);
  const placed=await actual();
  assert.deepEqual(placed.goods,before.goods);assert.deepEqual(placed.home.plot[6],[0]);assert.deepEqual(placed.home.plot[13],[10000021]);assert.equal(placed.history.undoKind,'yard-move');
  await undo.tap();await p.waitForFunction(()=>window.actual().home.plot[6].at(-1)===10000020);assert.deepEqual((await actual()).home,before.home);
  await redo.tap();await p.waitForFunction(()=>window.actual().home.plot[13].at(-1)===10000021);assert.deepEqual((await actual()).home,placed.home);
  // External edits cancel the old draft (no stale commit).
  await tile(18).tap();await begin();await tile(16).tap();
  await p.evaluate(()=>window.externalEdit());await panel.waitFor({state:'detached'});assert.deepEqual((await actual()).home,placed.home);
  await p.locator('[data-yard-expand]').tap();await p.locator('[data-yard-expand-buy]').tap();
  await p.locator('[data-yard-size="7"]').waitFor();
  await tile(18).tap();await begin();await turn();await tile(24).tap();await button('[data-yard-move-apply]',false);
  await p.locator('[data-yard-move-ghost="24"][data-frame="10000022"]').waitFor();
  await apply.tap();await panel.waitFor({state:'detached'});
  await p.waitForFunction(()=>window.actual().ownerAnnex===24);
  assert.deepEqual((await actual()).goods,before.goods);await decode();
  await p.evaluate(()=>document.activeElement?.blur());
  if(process.env.SHOTS)await board().screenshot({path:process.env.SHOTS+'/furniture-expanded-'+width+'.jpg',type:'jpeg'});
  const [saved,equal]=await p.evaluate(()=>window.saveHere());assert.equal(saved,'saved');assert.equal(equal,true);
  await button('[data-yard-undo]',true);await button('[data-yard-redo]',true);
  assert.deepEqual(errors,[]);console.log('Atomic furniture movement + rotation + save',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
