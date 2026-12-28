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
import {validPlot,validTerrain,validWater,validWalls,terrainPreview,waterPreview,canEditEdgeWall,canReclaimPlot,owner,yardRooms,validRoomSettings,roomKey} from './plot';
const root=createRoot(document.querySelector('main'));
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'history-yard');
 a.workshop[addressKey(a.location)]={level:1,planted:[]};
 a.goods.timber=100;a.goods.ore=100;a.goods.relic=100;
 return a;
};
let s=fresh();
const key=addressKey(s.location);
const current=()=>s.workshop[key];
const snap=a=>{const {plot,terrain,water,walls,roomSettings}=a.workshop[key];return JSON.stringify({plot,terrain,water,walls,roomSettings,goods:a.goods});};
const status=a=>yardHistoryStatus(a);
const undo=a=>play(a,{type:'yard-undo',revision:a.revision});
const redo=a=>play(a,{type:'yard-redo',revision:a.revision});
const confirm=(action)=>{const next=play(s,action);if(next===s)throw Error('failed confirmed edit '+JSON.stringify(action));s=next;};
function ok(condition,message){if(!condition)throw Error(message);}
const initial=s;
ok(saveAdventure(s,null)==='saved'&&status(s).undo===0,'old save unaffected');
const base=snap(s),states=[base];
for(const action of [
 {type:'plot',cell:7,piece:0},{type:'plot',cell:8,piece:0},{type:'plot',cell:7,piece:10000020},
 {type:'terrain',cell:0,radius:0,mode:'raise'},{type:'water',cell:24,radius:0,mode:'fill'},
 {type:'edge-wall',cell:12,direction:1,operation:'place',material:2},
 {type:'edge-wall',cell:12,direction:1,operation:'door'},{type:'edge-wall',cell:12,direction:1,operation:'toggle'},
 {type:'plot',cell:8,piece:null}
]){
 confirm(action);states.push(snap(s));
}
const completed=s;
ok(status(s).undo===states.length-1&&status(s).redo===0,'confirmed types recorded');
ok(status(initial).undo===0,'stale old instance invalidated');
const sequenceRevision=s.revision;
for(let i=states.length-2;i>=0;i--){
 const old=s;s=undo(s);
 ok(s!==old&&snap(s)===states[i],'exact undo step '+i);
 ok(validPlot(current().plot)&&validTerrain(current().terrain,current().plot)&&validWater(current().water,current().plot)&&validWalls(current().walls,current()),'undo preserves valid support');
 ok(undo(old)===old,'stale previously used state rejected');
}
ok(status(s).undo===0&&status(s).redo===states.length-1&&undo(s)===s&&s.revision===sequenceRevision+states.length-1,'undo bound and monotonic revision');
for(let i=1;i<states.length;i++){
 const old=s;s=redo(s);ok(s!==old&&snap(s)===states[i],'exact redo '+i);
 ok(redo(old)===old,'stale previous redo rejected');
}
ok(status(s).redo===0&&redo(s)===s,'redo bound');
// Repeated old revision cannot apply after first confirmation.
const staleAction={type:'yard-undo',revision:s.revision};
s=play(s,staleAction);ok(play(s,staleAction)===s,'duplicate old click blocked');
ok(owner(current().plot,8)===7,'undo reclaim restores complete prop footprint');
confirm({type:'plot',cell:8,piece:null});
ok(status(s).redo===0&&redo(s)===s,'new branch drops old redo');
const beforeSave=snap(s),historyCount=status(s).undo;
ok(saveAdventure(s,initial.revision)==='saved','successful save after edits');
const loaded=loadAdventures()[0];
ok(JSON.stringify(loaded)===JSON.stringify(s)&&snap(loaded)===beforeSave,'entire save roundtrip equal');
ok(status(s).undo===historyCount&&status(loaded).undo===0&&undo(loaded)===loaded,'save doesn\u2019t disrupt active session, reload no authority');
const fake=structuredClone(s);fake.yardEditHistory={entries:[{invented:true}]};
ok(status(fake).undo===0&&undo(fake)===fake,'cloned or injected history not authorized');
// Preview checks and rejected actions cannot consume a valid chain.
const historyStatus=status(s);
terrainPreview(current(),0,0,'lower');waterPreview(current(),24,0,'dry');
canEditEdgeWall(current(),s.goods,12,1,'toggle');
canReclaimPlot(current(),s.goods,7);
ok(play(s,{type:'plot',cell:99,piece:3})===s&&JSON.stringify(status(s))===JSON.stringify(historyStatus),'previews/invalid actions leave history');
const oldTrade=s;
s=play(s,{type:'trade',good:'timber',sell:true});
ok(s!==oldTrade&&s.goods.timber===oldTrade.goods.timber-1&&status(s).undo===0&&undo(s)===s&&undo(oldTrade)===oldTrade,'successful economy invalidates without refund exploit');
// Successful non-building actions without a material change invalidate too.
confirm({type:'terrain',cell:0,radius:0,mode:'lower'});
const oldGoal=s;
s=play(s,{type:'goal',text:'new objective'});
ok(s!==oldGoal&&status(s).undo===0,'unrelated successful action clears');
confirm({type:'terrain',cell:0,radius:0,mode:'raise'});
const beforeTravel=s;
s=play(s,{type:'travel',direction:0});
ok(s!==beforeTravel&&addressKey(s.location)!==key&&status(s).undo===0&&undo(s)===s,'travel drops history');
// In-place material or other state mutations cannot reopen an earlier snapshot.
s=fresh();confirm({type:'plot',cell:7,piece:0});s.goods.timber++;
ok(undo(s)===s&&status(s).undo===0,'material mismatch permanently clears');
s.goods.timber--;ok(undo(s)===s,'restoring count does not revive old history');
s=fresh();confirm({type:'plot',cell:7,piece:0});s.gold++;
ok(undo(s)===s&&status(s).undo===0,'gold mutation rejects snapshot');
// New chain bounded to 20, undo never grants extra material or replays old work.
s=fresh();for(let i=0;i<24;i++)confirm({type:'terrain',cell:0,radius:0,mode:i%2?'lower':'raise'});
ok(status(s).undo===20,'bounded history');
for(let i=0;i<20;i++)s=undo(s);
ok(status(s).undo===0&&status(s).redo===20&&undo(s)===s&&s.goods.timber===100,'history cap and no resource creation');

// Room labels and roof style are independent, saved building edits. Topology
// changes prune only the affected identity; undo of a split restores it.
s=fresh();for(const [cell,direction] of [[12,-5],[13,-5],[12,-1],[13,1],[12,5],[13,5]])confirm({type:'edge-wall',cell,direction,operation:'place',material:2});
const room=roomKey(yardRooms(current())[0]);ok(room==='12-13','stable exact room footprint');
const setting={type:'yard-room',room,name:'空の 工房',purpose:'workshop',roof:3};
ok(play(s,{...setting,room:'99'})===s&&play(s,{...setting,name:'x'.repeat(25)})===s&&play(s,{...setting,roof:4})===s&&play(s,{...setting,purpose:'other'})===s,'invalid room settings rejected');
confirm(setting);
ok(current().roomSettings[room].name==='空の 工房'&&validRoomSettings(current().roomSettings,current())&&status(s).undoKind==='yard-room','room setting saved and tracked');
ok(!validRoomSettings({'99':current().roomSettings[room]},current()),'stale room ID rejected');
const styled=snap(s);s=undo(s);
ok(!current().roomSettings&&yardRooms(current()).length===1,'undo only room style');
s=redo(s);ok(snap(s)===styled,'redo exact room style');
confirm({type:'edge-wall',cell:12,direction:1,operation:'place',material:0});
ok(!current().roomSettings&&yardRooms(current()).length===2,'split prunes exact old room ID');
s=undo(s);ok(snap(s)===styled&&yardRooms(current()).length===1,'undo restores room identity and finish');
s=redo(s);ok(!current().roomSettings&&yardRooms(current()).length===2,'redo split prunes again');

 // Actual UI interactions use exact engine-returned state references.
s=fresh();
function render(){root.render(<React.StrictMode><PlotBuilder home={current()} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.state=()=>({plot:current().plot,terrain:current().terrain,water:current().water,walls:current().walls,roomSettings:current().roomSettings,goods:s.goods,history:status(s),revision:s.revision});
window.roomFixture=()=>{
 s=fresh();
 for(const cell of [6,7,11,12])confirm({type:'plot',cell,piece:0});
 confirm({type:'plot',cell:6,piece:32});
 for(const [cell,direction] of [[6,-5],[7,-5],[6,-1],[11,-1],[7,1],[12,1],[11,5],[12,5]])confirm({type:'edge-wall',cell,direction,operation:'place',material:2});
 confirm({type:'edge-wall',cell:12,direction:5,operation:'door',material:2});
 render();
};
window.reload=()=>{const old=loadAdventures()[0];const result=saveAdventure(s,old.revision);const original=JSON.stringify(s);s=loadAdventures()[0];render();return [result,JSON.stringify(s)===original];};
window.trade=()=>send({type:'trade',good:'timber',sell:true});
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;width:min(100%,850px);margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-view]').waitFor();
  const undo=p.locator('[data-yard-undo]'),redo=p.locator('[data-yard-redo]');
  const value=()=>p.evaluate(()=>window.state());
  // Model edits and reload complete synchronously, but React's concurrent
  // root.render commits the corresponding controls later. Never read the
  // pre-reload button state (e.g. on a faster Playwright browser).
  const buttonState=async(selector,disabled)=>{
   await p.waitForFunction(({selector,disabled})=>{
    const el=document.querySelector(selector);
    return el instanceof HTMLButtonElement&&el.disabled===disabled;
   },{selector,disabled});
   assert.equal(await p.locator(selector).isDisabled(),disabled);
  };
  const historyButtons=async(undoDisabled,redoDisabled)=>{
   await buttonState('[data-yard-undo]',undoDisabled);
   await buttonState('[data-yard-redo]',redoDisabled);
  };
  const historyCleared=async()=>{
   const {history}=await value();
   assert.equal(history.undo,0);assert.equal(history.redo,0);
   await historyButtons(true,true);
  };
  const attribute=async(selector,name,expected)=>{
   await p.waitForFunction(({selector,name,expected})=>document.querySelector(selector)?.getAttribute(name)===expected,{selector,name,expected});
   assert.equal(await p.locator(selector).getAttribute(name),expected);
  };
  const none=async selector=>{
   await p.locator(selector).first().waitFor({state:'detached'});
   assert.equal(await p.locator(selector).count(),0);
  };
  await historyButtons(true,true);
  await p.getByRole('button',{name:'床',exact:true}).tap();
  await p.getByRole('button',{name:/^設置/}).tap();
  await p.waitForFunction(()=>window.state().plot[12][0]===0);
  assert.equal((await value()).goods.timber,99);
  await undo.tap();await p.waitForFunction(()=>!window.state().plot);
  assert.equal((await value()).goods.timber,100);await buttonState('[data-yard-redo]',false);
  await redo.tap();await p.waitForFunction(()=>window.state().plot[12][0]===0);
  assert.equal((await value()).goods.timber,99);
  // Real brush previews and cancellation aren't edits.
  await p.locator('[data-grade-mode]').tap();
  await p.locator('[data-plot="7"]').tap();
  assert.equal((await value()).history.undo,1);
  await p.locator('[data-grade-apply]').tap();await p.waitForFunction(()=>window.state().terrain[7]===1);
  await undo.tap();await p.waitForFunction(()=>!window.state().terrain);
  await attribute('[data-ground-cell="7"]','data-terrain-level','0');await none('[data-terrain-preview="change"]');
  await redo.tap();await p.waitForFunction(()=>window.state().terrain[7]===1);
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  await p.locator('[data-water-mode]').tap();
  await p.locator('[data-plot="17"]').tap();
  await p.locator('[data-water-apply]').tap();await p.waitForFunction(()=>window.state().water[17]===1);
  await undo.tap();await p.waitForFunction(()=>!window.state().water);
  await none('[data-ground-cell="17"] [data-water-depth]');
  await redo.tap();await p.waitForFunction(()=>window.state().water[17]===1);
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  // Place, fit, undo, redo a real edge. The visible door and balances change.
  await p.locator('[data-edge-mode]').tap();
  await p.locator('[data-edge-hit="0"]').tap();
  await p.locator('[data-edge-material="2"]').tap();
  await p.locator('[data-edge-operation="place"]').tap();await p.waitForFunction(()=>window.state().walls[0].kind==='wall');
  const ore=(await value()).goods.ore;
  await p.locator('[data-edge-operation="door"]').tap();await p.waitForFunction(()=>window.state().walls[0].kind==='door');
  assert.equal((await value()).goods.timber,98);
  await undo.tap();await p.waitForFunction(()=>window.state().walls[0].kind==='wall');
  assert.equal((await value()).goods.timber,99);
  await undo.tap();await p.waitForFunction(()=>!window.state().walls);
  await none('[data-edge-wall="0"]');await none('[data-edge-ghost]');
  assert.equal((await value()).goods.ore,ore+2);
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('.sa-build-yard').screenshot({path:process.env.SHOTS+'/undo-'+width+'.png'});if(width===1200)await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/undo-yard-1200.png'});}
  await redo.tap();await p.waitForFunction(()=>window.state().walls[0].kind==='wall');
  await redo.tap();await p.waitForFunction(()=>window.state().walls[0].kind==='door');
  assert.equal((await value()).goods.timber,98);assert.equal((await value()).goods.ore,ore);
  if(process.env.SHOTS&&width===1200){await p.locator('.sa-build-yard').screenshot({path:process.env.SHOTS+'/redo-1200.png'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/redo-yard-1200.png'});}
  const [saved,equal]=await p.evaluate(()=>window.reload());assert.equal(saved,'saved');assert.equal(equal,true);
  await historyCleared();
  await p.locator('[data-edge-operation="toggle"]').tap();await p.waitForFunction(()=>window.state().walls[0].open===true);
  await buttonState('[data-yard-undo]',false);
  await p.evaluate(()=>window.trade());await p.waitForFunction(()=>window.state().history.undo===0);
  await historyCleared();
  assert.deepEqual(errors,[]);
  // Open a real enclosed room and change its title, purpose and procedural roof.
  await p.evaluate(()=>window.roomFixture());
  await p.getByRole('button',{name:'建築',exact:true}).tap();
  await p.locator('[data-plot="12"]').tap();
  await p.locator('[data-yard-room-settings] summary').tap();
  await p.locator('[data-room-name]').fill('木漏れ日工房');
  await p.locator('[data-room-purpose]').selectOption('workshop');
  await p.locator('[data-room-roof]').selectOption('3');
  await p.locator('[data-room-save]').tap();
  await p.waitForFunction(()=>window.state().roomSettings['6-7-11-12'].name==='木漏れ日工房');
  await attribute('[data-yard-roof]','data-roof-material','3');
  await p.waitForFunction(()=>document.querySelector('.sa-build-yard h3')?.textContent?.includes('木漏れ日工房'));
  assert.ok((await p.locator('.sa-build-yard h3').textContent()).includes('木漏れ日工房'));
  await undo.tap();await p.waitForFunction(()=>!window.state().roomSettings);
  await attribute('[data-yard-roof]','data-roof-material','2');
  await redo.tap();await p.waitForFunction(()=>window.state().roomSettings['6-7-11-12'].roof===3);
  await p.locator('[data-yard-roof-mode="solid"]').tap();
  await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(process.env.SHOTS){
   if(width===1200)await p.locator('[data-yard-room-settings]').screenshot({path:process.env.SHOTS+'/room-settings-1200.png'});
   await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/named-roof-'+width+'.png'});
  }
  const [roomSaved,roomEqual]=await p.evaluate(()=>window.reload());assert.equal(roomSaved,'saved');assert.equal(roomEqual,true);
  await historyCleared();
  assert.equal((await value()).roomSettings['6-7-11-12'].purpose,'workshop');
  console.log('Yard undo history and named room',width,height,'passed');
  await p.close();
 }
} finally {await browser.close();}
