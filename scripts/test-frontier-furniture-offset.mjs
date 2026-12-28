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
import {furnitureOffset,validFurnitureOffsets} from './furnitureOffset';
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
const offset=(s,anchor,piece,x,y)=>({type:'yard-offset',anchor,piece,x,y,revision:s.revision});
let every=s;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y)continue;every=step(every,offset(every,6,WIDE,x,y));ok(furnitureOffset(home(every),6).join(',')===x+','+y,'all eight positions');}every=step(every,offset(every,6,WIDE,0,0));ok(!home(every).furnitureOffsets,'center after all positions');
const invalid=offset(s,6,WIDE,2,0);
ok(play(s,invalid)===s&&play(s,offset(s,6,WIDE,0,0))===s&&play(s,offset(s,7,WIDE,1,1))===s&&play(s,offset(s,6,WIDE+2,1,1))===s,'invalid position, no-op, non-anchor, wrong frame rejected');
const before=snap(s),baseline=JSON.stringify(home(s).plot),goods=JSON.stringify(s.goods);
let changed=step(s,offset(s,6,WIDE,1,-1));
ok(furnitureOffset(home(changed),6).join(',')==='1,-1'&&JSON.stringify(home(changed).plot)===baseline&&JSON.stringify(changed.goods)===goods&&changed.time===s.time&&changed.gold===s.gold,'actual visual-only edit');
ok(owner(home(changed).plot,7)===6&&!canStand(home(changed).plot,7,home(changed).water),'same collision');
ok(play(changed,offset(s,6,WIDE,-1,0))===changed,'stale revision blocked');
let undone=step(changed,{type:'yard-undo',revision:changed.revision});
ok(snap(undone)===before,'undo exact old state');
let redone=step(undone,{type:'yard-redo',revision:undone.revision});
ok(furnitureOffset(home(redone),6).join(',')==='1,-1','redo exact');
let rotated=step(redone,move(redone,7,6,1,WIDE));ok(furnitureOffset(home(rotated),6).join(',')==='1,-1'&&owner(home(rotated).plot,11)===6,'rotate preserves world alignment');
ok(play(rotated,move(rotated,6,14,0,WIDE+1))===rotated,'occupied target collision');
let moved=step(rotated,move(rotated,6,16,0,WIDE+1));ok(!home(moved).furnitureOffsets[6]&&furnitureOffset(home(moved),16).join(',')==='1,-1','move transfers offset');
let removed=put(moved,17,null);ok(!home(removed).furnitureOffsets,'remove through covered cell clears offset');
let undoRemove=step(removed,{type:'yard-undo',revision:removed.revision});ok(furnitureOffset(home(undoRemove),16).join(',')==='1,-1','reclaim undo restores offset');
let centered=step(undoRemove,offset(undoRemove,16,WIDE,0,0));ok(!home(centered).furnitureOffsets,'center canonical removes field');
let expanded=step(undoRemove,{type:'yard-expand'});ok(furnitureOffset(home(expanded),16).join(',')==='1,-1','expansion preserves anchor');
ok(validFurnitureOffsets(undefined,home(expanded).plot)&&!validFurnitureOffsets({16:[1,2]},home(expanded).plot)&&!validFurnitureOffsets({17:[1,1]},home(expanded).plot),'save validation');
ok(saveAdventure(expanded,null)==='saved'&&furnitureOffset(home(loadAdventures()[0]),16).join(',')==='1,-1','save reload retains');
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
  await tile(7).tap();
  await p.locator('[data-furniture-alignment] summary').tap();
  const orig=p.locator('[data-frame="'+10000020+'"]');
  await orig.waitFor();
  const initX=Number(await orig.getAttribute('x')),initY=Number(await orig.getAttribute('y'));
  await p.locator('[data-furniture-offset-choice="1,-1"]').tap();
  await p.locator('[data-frame="'+10000020+'"][data-furniture-offset="1,-1"]').waitFor();
  assert.equal(Number(await orig.getAttribute('x')),initX+8);assert.equal(Number(await orig.getAttribute('y')),initY-4);
  assert.deepEqual((await actual()).home.plot,before.home.plot);
  await undo.tap();await p.locator('[data-frame="'+10000020+'"][data-furniture-offset="0,0"]').waitFor();
  await redo.tap();await p.locator('[data-frame="'+10000020+'"][data-furniture-offset="1,-1"]').waitFor();
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await decode();await board().screenshot({path:process.env.SHOTS+'/offset-yard-'+width+'.png'});await p.locator('[data-furniture-alignment]').screenshot({path:process.env.SHOTS+'/offset-controls-'+width+'.png'});}
  await begin();await panel.waitFor();await turn();await p.locator('[data-yard-move-ghost][data-furniture-offset="1,-1"]').waitFor();await apply.tap();
  await p.locator('[data-frame="'+10000021+'"][data-furniture-offset="1,-1"]').waitFor();
  assert.equal((await actual()).home.furnitureOffsets[6].join(','),'1,-1');
  await begin();await panel.waitFor();await tile(16).tap();await p.locator('[data-yard-move-ghost][data-furniture-offset="1,-1"]').waitFor();await apply.tap();
  await tile(16).tap();
  await p.locator('[data-furniture-alignment] summary').tap();
  await p.locator('[data-furniture-offset-choice="0,0"]').tap();
  await p.locator('[data-frame="'+10000021+'"][data-furniture-offset="0,0"]').waitFor();
  assert.equal((await actual()).home.furnitureOffsets,undefined);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.deepEqual(errors,[]);console.log('Subplot furniture alignment + rotation + save',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
