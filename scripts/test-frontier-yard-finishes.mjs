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
 s=put(s,6,WIDE);s=e(s,12,-5,'place',0);s=e(s,12,-5,'door');s=e(s,12,-5,'toggle');
 return s;
}
const pieceFinish=(s,cell,layer,expected,material)=>({type:'yard-finish',target:{kind:'piece',cell,layer,expected},material,revision:s.revision});
const edgeFinish=(s,edge,expected,material)=>({type:'yard-finish',target:{kind:'edge',edge,expected},material,revision:s.revision});
let s=fixture(),before=snap(s),edge=edgeId(12,-5,5);
let edit=pieceFinish(s,6,0,0,2);
ok(finishPreview(home(s),s.goods,edit.target,2).home.plot[6][0]===8&&snap(s)===before,'pure preview below furniture');
ok(play(s,{...edit,revision:s.revision-1})===s&&play(s,pieceFinish(s,6,0,4,2))===s&&play(s,pieceFinish(s,6,1,WIDE,2))===s,'invalid revision, frame and furniture rejected');
ok(play(s,{...edit,material:-1})===s&&play(s,{...edit,material:4})===s&&play(s,{...edit,material:0})===s,'invalid or identical material rejected');
const old=s;s=step(s,edit);ok(home(s).plot[6][0]===8&&owner(home(s).plot,7)===6&&home(s).plot[6][1]===WIDE,'structural shape, occupied furniture preserved');
ok(s.goods.ore===old.goods.ore-2&&s.goods.timber===old.goods.timber+1&&s.gold===old.gold&&s.time===old.time,'exact exchange');
const finished=snap(s);s=step(s,{type:'yard-undo',revision:s.revision});ok(snap(s)===before,'exact undo');s=step(s,{type:'yard-redo',revision:s.revision});ok(snap(s)===finished,'exact redo');
s=step(s,edgeFinish(s,edge,0,3));ok(home(s).walls[edge].material===3&&home(s).walls[edge].kind==='door'&&home(s).walls[edge].open,'door state intact');verify(s);
s=step(s,move(s,7,7,0,WIDE));ok(home(s).plot[6][0]===8,'floor finish survives furniture relocation');
let stair=fresh();stair=put(stair,12,stairPiece(0,1));stair=step(stair,pieceFinish(stair,12,0,stairPiece(0,1),1));ok(stairDirection(home(stair).plot[12][0])===1,'reverse stair preserved');
let poor=fixture();poor.goods.relic=0;ok(play(poor,pieceFinish(poor,6,0,0,3))===poor,'cannot afford');
let wide=fixture();wide=step(wide,{type:'yard-expand'});const annex=cellAt(5,4,7);wide=put(wide,annex,0);wide=step(wide,pieceFinish(wide,annex,0,0,2));ok(home(wide).plot[annex][0]===8&&home(wide).plot[6][0]===0,'annex independent stable IDs');verify(wide);
ok(saveAdventure(wide,null)==='saved'&&snap(loadAdventures()[0])===snap(wide),'finish save reload');
s=fixture();
function render(){root.render(<React.StrictMode><PlotBuilder home={home(s)} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.actual=()=>({home:home(s),goods:s.goods,history:yardHistoryStatus(s),revision:s.revision});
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
  const before=await actual();
  await p.locator('[data-finish-mode]').tap();await tile(6).tap();await p.locator('[data-finish-material="2"]').tap();
  await p.locator('[data-finish-preview="piece"][data-piece="8"]').waitFor();
  assert.deepEqual((await actual()).home,before.home);
  await p.locator('[data-finish-cancel]').tap();await p.locator('[data-finish-controls]').waitFor({state:'detached'});
  assert.deepEqual((await actual()).home,before.home);
  await p.locator('[data-finish-mode]').tap();await tile(6).tap();await p.locator('[data-finish-material="2"]').tap();
  await p.locator('[data-finish-apply]').tap();await p.waitForFunction(()=>window.actual().home.plot[6][0]===8);
  assert.equal((await actual()).goods.ore,before.goods.ore-2);assert.equal((await actual()).goods.timber,before.goods.timber+1);
  assert.equal((await actual()).history.undoKind,'yard-finish');
  await p.locator('[data-yard-undo]').tap();await p.waitForFunction(()=>window.actual().home.plot[6][0]===0);assert.deepEqual((await actual()).home,before.home);
  await p.locator('[data-yard-redo]').tap();await p.waitForFunction(()=>window.actual().home.plot[6][0]===8);
  await tile(8).tap();await p.locator('[data-finish-material="2"]').tap();
  await p.locator('[data-finish-preview="piece"][data-piece="8"]').waitFor();
  if(process.env.SHOTS&&width===1200)await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/finish-preview-1200.jpg',type:'jpeg'});
  await p.locator('[data-finish-apply]').tap();await p.waitForFunction(()=>window.actual().home.plot[8][0]===8);
  await p.locator('[data-finish-kind="edge"]').tap();await tile(12).tap();
  await p.locator('[data-finish-direction="-5"]').tap();await p.locator('[data-finish-material="3"]').tap();
  await p.locator('[data-finish-preview="edge"][data-edge-kind="door"][data-edge-open="true"]').waitFor();
  await p.locator('[data-finish-apply]').tap();await p.waitForFunction(()=>Object.values(window.actual().home.walls).some(w=>w.material===3&&w.kind==='door'&&w.open));
  const board=p.locator('[data-yard-view]');
  await board.locator('image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await board.screenshot({path:process.env.SHOTS+'/finish-yard-'+width+'.jpg',type:'jpeg'});}
  const [saved,equal]=await p.evaluate(()=>window.saveHere());assert.equal(saved,'saved');assert.equal(equal,true);
  await p.waitForFunction(()=>document.querySelector('[data-yard-undo]')?.disabled===true&&document.querySelector('[data-yard-redo]')?.disabled===true);
  assert.deepEqual(errors,[]);console.log('Reversible material exchange with occupied floor and open door',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
