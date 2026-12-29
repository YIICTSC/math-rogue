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
import {wallPerimeterPreview,cellAt,edgeId,costOf,canWalk,yardRooms,validWalls} from './plot';
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'wall-perimeter');a.workshop[addressKey(a.location)]={level:1,planted:[]};a.goods.timber=a.goods.ore=a.goods.relic=200;a.gold=500;return a;};
let s=fresh(),locale=0;
const home=()=>s.workshop[addressKey(s.location)];
const check=(yes,label)=>{if(!yes)throw Error(label);};
const run=action=>{const n=play(s,action);check(n!==s,'action '+JSON.stringify(action));s=n;};
const action=(from,to,material=0)=>({type:'yard-wall-perimeter',from,to,material,revision:s.revision});
const edge=(cell,direction,operation,material=0)=>run({type:'edge-wall',cell,direction,operation,material});
const snap=()=>JSON.stringify([home(),s.goods]);
const rejected=(a,label)=>{const before=snap();check(play(s,a)===s&&snap()===before,label);};
function entrance(){edge(6,-1,'place',1);edge(6,-1,'door');edge(6,-1,'toggle');edge(6,-5,'place',2);edge(6,-5,'window');}
entrance();
let plan=wallPerimeterPreview(home(),s.goods,12,6,0),before=snap();
check(plan.edges.length===8&&plan.added.length===6&&plan.existing.length===2&&plan.cost===6*costOf(1)&&!plan.issue,'exact perimeter + pre-existing edges');
check(Object.keys(home().walls).length===2&&snap()===before,'immutable preview');
const a=action(6,12);run(a);const after=snap();
check(yardHistoryStatus(s).undoKind==='yard-wall-perimeter'&&yardRooms(home()).some(r=>r.cells.length===4&&r.roofHeight!==null),'one actual enclosed room');
check(home().walls[edgeId(6,-1)].kind==='door'&&home().walls[edgeId(6,-1)].open&&home().walls[edgeId(6,-5)].kind==='window','preserve open door and window');
check(canWalk(home().plot,5,6,home().terrain,home().water,home().walls)&&!canWalk(home().plot,1,6,home().terrain,home().water,home().walls),'door permits walking, window blocks');
rejected(a,'stale');rejected(action(12,6),'already enclosed');
run({type:'yard-undo',revision:s.revision});check(snap()===before,'one undo exact');
run({type:'yard-redo',revision:s.revision});check(snap()===after,'one redo exact');
rejected(action(0,25),'out of bounds');rejected(action(0,12,8),'bad material');
s=fresh();s.goods.timber=1;rejected(action(6,12),'not enough materials');
s=fresh();run({type:'terrain',cell:6,radius:0,mode:'raise'});check(wallPerimeterPreview(home(),s.goods,6,12,0).blocked.length>0,'raised boundary');rejected(action(6,12),'atomic blocked edge');
s=fresh();run({type:'water',cell:6,radius:0,mode:'fill'});rejected(action(6,12),'water boundary');
s=fresh();run({type:'plot',cell:0,piece:10000020});rejected(action(0,0),'multi-cell furnishing cannot be bisected');
s=fresh();delete s.workshop[addressKey(s.location)];check(play(s,action(6,12))===s,'no dwelling');
s=fresh();entrance();const oldWalls=JSON.stringify(home().walls);
run({type:'yard-expand'});run({type:'yard-expand-large',revision:s.revision});
for(const side of [9]){
 const a=cellAt(7,7,side),b=cellAt(8,8,side);
 plan=wallPerimeterPreview(home(),s.goods,a,b,3);check(plan.added.length===8&&plan.edges.some(id=>id>=112),'annex stable IDs');run(action(a,b,3));
 check(Object.entries(JSON.parse(oldWalls)).every(([id,wall])=>JSON.stringify(home().walls[id])===JSON.stringify(wall))&&validWalls(home().walls,home()),'preserve old IDs');
}
const old=s;check(saveAdventure(s,null)==='saved','save model');s=loadAdventures()[0];check(JSON.stringify(s)===JSON.stringify(old)&&yardHistoryStatus(s).undo===0,'saved exact, history absent');
const root=createRoot(document.querySelector('main'));
s=fresh();entrance();function render(){root.render(<PlotBuilder home={home()} s={s} t={v=>v[locale]??v[0]} send={send}/>);}
function send(a){const old=s;s=play(s,a);render();return old!==s;}
window.current=()=>({walls:home().walls,goods:s.goods,rooms:yardRooms(home()),history:yardHistoryStatus(s),revision:s.revision});
window.language=n=>{locale=n;render();};window.fixture=()=>{run({type:'water',cell:18,radius:0,mode:'fill'});render();};
window.reload=()=>{const old=loadAdventures()[0];const res=saveAdventure(s,old.revision);const text=JSON.stringify(s);s=loadAdventures()[0];render();return [res,text===JSON.stringify(s)];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try {
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 p.setDefaultTimeout(45000);const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const css of ['adventure','frontierLayout','frontierParameters'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-yard-view]').waitFor();
 const tap=selector=>p.locator(selector).tap();const state=()=>p.evaluate(()=>window.current());
 for(const [language,label] of [[0,'囲い壁'],[1,'Wall perimeter'],[2,'かこい かべ']]){await p.evaluate(n=>window.language(n),language);await p.getByRole('button',{name:label,exact:true}).waitFor();}
 await p.evaluate(n=>window.language(n),width===568?1:width===844?2:0);
 const before=await state();await tap('[data-yard-perimeter-mode]');await tap('[data-plot="6"]');await tap('[data-perimeter-start]');await tap('[data-plot="12"]');await tap('[data-perimeter-material="2"]');
 await p.waitForFunction(()=>document.querySelectorAll('[data-perimeter-state="valid"]').length===6);
 assert.equal(await p.locator('[data-perimeter-state="existing"]').count(),2);
 const cost=Number(await p.locator('[data-perimeter-cost]').getAttribute('data-perimeter-cost'));assert.ok(cost>0);
 assert.deepEqual((await state()).goods,before.goods);
 if(process.env.SHOTS&&[390,1200].includes(width)){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/perimeter-preview-'+width+'.jpg',type:'jpeg',quality:85});}
 await tap('[data-perimeter-apply]');await p.waitForFunction(()=>Object.keys(window.current().walls).length===8);
 const built=await state();assert.equal(built.goods.ore,before.goods.ore-cost);assert.equal(built.rooms[0].cells.length,4);assert.equal(built.history.undo,before.history.undo+1);
 if(process.env.SHOTS&&[390,1200].includes(width))await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/perimeter-confirmed-'+width+'.jpg',type:'jpeg',quality:85});
 await tap('[data-yard-undo]');await p.waitForFunction(()=>Object.keys(window.current().walls).length===2);
 assert.deepEqual((await state()).goods,before.goods);await tap('[data-yard-redo]');await p.waitForFunction(()=>Object.keys(window.current().walls).length===8);
 assert.deepEqual((await state()).walls,built.walls);
 await p.evaluate(()=>window.fixture());await tap('[data-plot="13"]');await tap('[data-perimeter-start]');await tap('[data-plot="19"]');
 await p.locator('[data-perimeter-state="blocked"]').first().waitFor();assert.equal(await p.locator('[data-perimeter-apply]').isDisabled(),true);
 assert.equal((await state()).goods.ore,built.goods.ore);await tap('[data-perimeter-cancel]');
 assert.deepEqual(await p.evaluate(()=>window.reload()),['saved',true]);assert.equal((await state()).history.undo,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log('Wall perimeter actual preview, confirm, undo, redo, blocked, save',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
