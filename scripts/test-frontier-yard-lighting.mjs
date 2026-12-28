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
import {canStand,cellAt,owner,edgeId,yardRooms,roomKey,validPlot,validTerrain,validWater,validWalls,validRoomSettings,furnitureMovePreview,finishPreview,stairPiece,stairDirection} from './plot';
import {yardLighting,YARD_LANTERN} from './yardLighting';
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
 let s=fresh('night-yard');s.time=21;
 for(const c of [6,7])s=put(s,c,0);
 s=put(s,6,YARD_LANTERN);for(const [c,d] of [[6,-5],[7,-5],[6,-1],[7,1],[6,5],[7,5]])s=e(s,c,d,'place',0);
 s=e(s,7,1,'door');s=put(s,18,40);s=put(s,11,0);s=put(s,12,0);s=put(s,13,4);
 return s;
}
let s=fixture(),before=snap(s);const light=()=>yardLighting(home(s));
ok(light().lanterns.join(',')==='6'&&light().strength[6]===4&&light().strength[7]===3&&light().strength[8]===0,'closed room confines lantern lighting');
s=e(s,7,1,'toggle');ok(light().strength[8]===2&&light().strength[9]===1&&light().strength[3]===1,'open door lights actual adjacent land');verify(s);
s=e(s,6,-1,'window');ok(light().strength[5]===2&&light().strength[0]===1,'window admits weaker light');
s=put(s,4,YARD_LANTERN+3);ok(light().lanterns.length===2&&light().strength[4]===4&&Math.max(...light().strength)===4,'multiple rotated lanterns do not stack brightness');
s=step(s,{type:'yard-expand'});const annex=cellAt(5,0,7);ok(light().strength.length===49&&light().strength[annex]===3,'expanded connected cell lights');
let high=fresh('high');high=grade(high,7);high=grade(high,7);high=put(high,6,YARD_LANTERN);ok(yardLighting(home(high)).strength[7]===0,'two-step cliff interrupts local illumination');
let block=fresh('block');block=put(block,6,YARD_LANTERN);block=put(block,7,1);ok(yardLighting(home(block)).strength[7]===0,'legacy full-tile wall shadows');
ok(saveAdventure(s,null)==='saved'&&JSON.stringify(yardLighting(home(loadAdventures()[0])))===JSON.stringify(light()),'lighting derived on genuine save restore');
s=fixture();
function render(){root.render(<React.StrictMode><PlotBuilder home={home(s)} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.actual=()=>({home:home(s),goods:s.goods,history:yardHistoryStatus(s),revision:s.revision,time:s.time,lighting:yardLighting(home(s))});
window.saveHere=()=>{const old=loadAdventures()[0];const before=JSON.stringify(s);const result=saveAdventure(s,old.revision);s=loadAdventures()[0];render();return [result,before===JSON.stringify(s)];};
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
  const board=p.locator('[data-yard-view]');
  const state=await actual();
  const level=(c,n)=>p.waitForFunction(({c,n})=>document.querySelector('[data-ground-cell="'+c+'"]')?.getAttribute('data-yard-light-level')===String(n),{c,n});
  const mode=m=>p.locator('[data-yard-light-mode="'+m+'"]').tap();
  const imageReady=()=>board.locator('image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  await level(6,4);await level(8,0);assert.equal(await p.locator('[data-yard-lantern-glow]').count(),1);
  await p.locator('[data-yard-roof-mode="hidden"]').tap();
  await imageReady();
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await board.screenshot({path:process.env.SHOTS+'/yard-night-closed-'+width+'.jpg',type:'jpeg'});}
  await mode('day');await p.locator('[data-yard-night="false"]').waitFor();assert.equal(await p.locator('[data-yard-lantern-glow]').count(),0);
  assert.deepEqual(await actual(),state);
  if(process.env.SHOTS&&width===1200)await board.screenshot({path:process.env.SHOTS+'/yard-day-1200.jpg',type:'jpeg'});
  await mode('auto');await level(6,4);
  await p.locator('[data-edge-mode]').tap();await tile(7).tap();await p.locator('[data-edge-direction="1"]').tap();
  await p.locator('[data-edge-operation="toggle"]').tap();await level(8,2);
  assert.equal((await actual()).lighting.strength[8],2);
  if(process.env.SHOTS)await board.screenshot({path:process.env.SHOTS+'/yard-night-open-'+width+'.jpg',type:'jpeg'});
  await p.locator('[data-yard-undo]').tap();await level(8,0);
  await p.locator('[data-yard-redo]').tap();await level(8,2);
  // A lamp real furniture rotation retains the lit cell. Expansion must not
  // remap the original source, and the save reconstitutes the light field.
  await p.locator('button').filter({hasText:'建築'}).first().tap();
  await tile(6).tap();await p.locator('[data-yard-move-start]').tap();await p.locator('[data-yard-move-turn]').tap();
  await p.locator('[data-yard-move-apply]').tap();
  await p.waitForFunction(()=>window.actual().home.plot[6].at(-1)===10000005);
  await level(6,4);
  await p.locator('[data-yard-expand]').tap();await p.locator('[data-yard-expand-buy]').tap();
  await p.locator('[data-yard-size="7"]').waitFor();await level(6,4);
  const [saved,equal]=await p.evaluate(()=>window.saveHere());assert.equal(saved,'saved');assert.equal(equal,true);
  await level(8,2);await p.waitForFunction(()=>document.querySelector('[data-yard-undo]')?.disabled===true);
  assert.deepEqual(errors,[]);console.log('Night lighting, closed/open door, material/rotation, expansion and save',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
