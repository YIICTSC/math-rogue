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
import {validWallDecor,wallFaceFor,edgeId,validWalls,canWalk,yardRooms,roomKey,cellAt,structurePiece} from './plot';
import {WALL_DECOR} from './wallDecor';
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'wall-decor');a.workshop[addressKey(a.location)]={level:1,planted:[]};a.goods.timber=a.goods.ore=a.goods.relic=200;a.gold=500;return a;};
let s=fresh(),locale=0;
const home=()=>s.workshop[addressKey(s.location)];
const check=(yes,label)=>{if(!yes)throw Error(label);};
const run=action=>{const n=play(s,action);check(n!==s,'action '+JSON.stringify(action));s=n;};
const edge=(cell,direction,operation,material=0)=>run({type:'edge-wall',cell,direction,operation,material});
const action=(cell,direction,art)=>({type:'yard-wall-decor',cell,direction,art,revision:s.revision});
const snap=()=>JSON.stringify([home(),s.goods]);
const rejected=(a,label)=>{const before=snap();check(play(s,a)===s&&snap()===before,label);};
function buildSource(){
 run({type:'yard-floor-area',from:6,to:12,material:0,revision:s.revision});
 run({type:'yard-wall-perimeter',from:6,to:12,material:4,revision:s.revision});
 edge(12,1,'door');edge(12,1,'toggle');edge(12,5,'window');
}
buildSource();const base=snap();
const left=edgeId(6,-1),right=edgeId(7,1),top=edgeId(6,-5),bottom=edgeId(11,5);
check(wallFaceFor(home(),6,-1)==='front'&&wallFaceFor(home(),5,1)==='back','real two faces');
const oldPlot=JSON.stringify(home().plot),oldWalls=JSON.stringify(home().walls),walk=canWalk(home().plot,12,13,home().terrain,home().water,home().walls);
let a=action(6,-1,'grove');run(a);
check(home().wallDecor[left].front==='grove'&&s.goods.timber===200-4-1-2,'paid one face (floor + door + picture)');
rejected(a,'stale');rejected(action(6,-1,'sky'),'cannot overwrite paid art');run(action(5,1,'coast'));
check(home().wallDecor[left].back==='coast'&&home().wallDecor[left].front==='grove','independent opposite face');
check(JSON.stringify(home().plot)===oldPlot&&JSON.stringify(home().walls)===oldWalls&&canWalk(home().plot,12,13,home().terrain,home().water,home().walls)===walk,'no floor/support/collision changes');
rejected(action(12,1,'sky'),'door');rejected(action(12,5,'sky'),'window');rejected(action(7,-1,'unknown'),'bad art/no wall');
for(const op of ['remove','door','window'])rejected({type:'edge-wall',cell:6,direction:-1,operation:op,material:0},'must reclaim both '+op);
run(action(6,-1,null));rejected({type:'edge-wall',cell:6,direction:-1,operation:'remove',material:0},'other face still paid');
run(action(5,1,null));check(!home().wallDecor&&snap()===base,'both exact reimburse no residual layer');
run(action(6,-1,'grove'));run(action(7,1,'coast'));run(action(6,-5,'academy'));run(action(11,5,'stars'));
const placed=snap();run({type:'yard-undo',revision:s.revision});check(!home().wallDecor[bottom]&&yardHistoryStatus(s).redoKind==='yard-wall-decor','undo one face');run({type:'yard-redo',revision:s.revision});check(snap()===placed,'redo exact');
run({type:'yard-finish',target:{kind:'edge',edge:left,expected:4},material:6,revision:s.revision});check(home().wallDecor[left].front==='grove'&&home().walls[left].material===6,'refinish retains attachment');
run({type:'plot',cell:6,piece:32});check(home().wallDecor[left].front==='grove','floor furniture unaffected');
check(validWallDecor(home().wallDecor,home())&&validWalls(home().walls,home()),'validated layer');
for(const bad of [{},{[left]:{front:'bogus'}},{[edgeId(12,1)]:{front:'sky'}},{[left]:{top:'coast'}},{'-1':{front:'sky'}}])check(!validWallDecor(bad,home()),'reject malformed attachment '+JSON.stringify(bad));
let badSave=structuredClone(s);badSave.workshop[addressKey(s.location)].wallDecor={999:{front:'sky'}};check(saveAdventure(badSave,null)==='unavailable','malformed save rejected');
const original=s;check(saveAdventure(s,null)==='saved','save');s=loadAdventures()[0];check(JSON.stringify(s)===JSON.stringify(original)&&yardHistoryStatus(s).undo===0,'exact old-compatible save restore');
s=fresh();buildSource();run(action(6,-1,'grove'));const record=JSON.stringify(home().wallDecor);
run({type:'yard-expand'});run({type:'yard-expand-large',revision:s.revision});
run({type:'yard-room-blueprint',source:'6-7-11-12',target:cellAt(6,6,9),revision:s.revision});
check(JSON.stringify(home().wallDecor)===record&&yardRooms(home()).length===2&&validWallDecor(home().wallDecor,home()),'expand and blueprint retain source only');
s=fresh();edge(4,1,'place',6);const boundary=edgeId(4,1);run(action(4,1,'leaf'));
check(home().wallDecor[boundary].back==='leaf'&&!home().wallDecor[boundary].front,'outside boundary only inside face');
run({type:'yard-expand'});const annex=cellAt(5,0,7);check(edgeId(annex,-1,7)===boundary&&home().wallDecor[boundary].back==='leaf','old outside edge ID and face stable after expansion');
run(action(annex,-1,'sky'));check(home().wallDecor[boundary].front==='sky'&&validWallDecor(home().wallDecor,home()),'new annex face independently mountable');
s=fresh();buildSource();s.goods.ore=0;rejected(action(6,-5,'academy'),'insufficient');s=fresh();check(validWallDecor(undefined,home()),'legacy missing layer');
const root=createRoot(document.querySelector('main'));
s=fresh();buildSource();run({type:'plot',cell:7,piece:10000004});function render(){root.render(<PlotBuilder home={home()} s={s} t={v=>v[locale]??v[0]} send={send}/>);}
function send(a){const old=s;s=play(s,a);render();return old!==s;}
window.current=()=>({walls:home().walls,wallDecor:home().wallDecor,goods:s.goods,plot:home().plot,history:yardHistoryStatus(s),revision:s.revision});
window.language=n=>{locale=n;render();};
window.reload=()=>{const old=loadAdventures()[0];const result=saveAdventure(s,old.revision);const text=JSON.stringify(s);s=loadAdventures()[0];render();return [result,text===JSON.stringify(s)];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height,locale] of [[568,320,1],[390,844,0],[844,390,2],[1200,850,0]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(45000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const css of ['adventure','frontierLayout','frontierParameters'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-yard-view]').waitFor();await p.evaluate(n=>window.language(n),locale);
 const tap=selector=>p.locator(selector).tap();const state=()=>p.evaluate(()=>window.current());const before=await state();
 await tap('[data-edge-mode]');
 const side=async(cell,dir)=>{await tap('[data-plot="'+cell+'"]');await tap('[data-edge-direction="'+dir+'"]');const detail=p.locator('[data-wall-decor-panel]');await detail.waitFor();if(await detail.getAttribute('open')===null)await detail.locator('summary').tap();};
 for(const [cell,dir,id] of [[6,-1,'grove'],[7,1,'coast'],[6,-5,'academy'],[11,5,'stars']]){
  await side(cell,dir);await tap('[data-wall-decor-place="'+id+'"]');await p.locator('[data-wall-decoration="'+id+'"]').waitFor();
 }
 let got=await state();assert.equal(got.goods.timber,before.goods.timber-4);assert.equal(got.goods.ore,before.goods.ore-5);
 assert.deepEqual(got.plot,before.plot);assert.deepEqual(got.walls,before.walls);
 assert.equal(await p.locator('[data-edge-operation="remove"]').isDisabled(),true);assert.equal(await p.locator('[data-edge-operation="door"]').isDisabled(),true);assert.equal(await p.locator('[data-edge-operation="window"]').isDisabled(),true);
 await tap('[data-yard-undo]');await p.waitForFunction(()=>!Object.values(window.current().wallDecor).some(x=>Object.values(x).includes('stars')));
 await tap('[data-yard-redo]');await p.waitForFunction(()=>Object.values(window.current().wallDecor).some(x=>Object.values(x).includes('stars')));
 assert.deepEqual((await state()).goods,got.goods);
 await side(5,1);await tap('[data-wall-decor-place="sky"]');await p.locator('[data-wall-decoration="sky"][data-wall-decoration-face="back"]').waitFor();
 await tap('[data-wall-decor-remove]');await p.waitForFunction(()=>!Object.values(window.current().wallDecor).some(x=>Object.values(x).includes('sky')));assert.deepEqual((await state()).goods,got.goods);
 await side(5,1);await tap('[data-wall-decor-place="botanical"]');const portrait=p.locator('[data-wall-decoration="botanical"] image');await portrait.waitFor();assert((await portrait.getAttribute('href')).endsWith('/wall/cx-000081.webp'));await portrait.evaluate(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode().then(()=>{if(im.naturalWidth!==288||im.naturalHeight!==384)throw Error('wrong wall texture dimensions')})});assert.equal((await state()).goods.timber,got.goods.timber-2);assert.equal(Object.values((await state()).wallDecor).flatMap(Object.values).length,5);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/wall-decor-botanical-'+width+'.jpg',type:'jpeg',quality:88});}
 await side(6,-1);
 await p.locator('[data-yard-view] [data-wall-decoration] image').evaluateAll(nodes=>Promise.all(nodes.map(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode()})));
 assert.equal(await p.locator('[data-yard-view] [data-wall-decoration]').count(),4);assert.equal(Object.values((await state()).wallDecor).flatMap(Object.values).length,5,'the selected opposite wall face is obscured, not deleted');
 await tap('[data-yard-roof-mode="transparent"]');
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/wall-decor-'+width+'.jpg',type:'jpeg',quality:88});}
 assert.equal(await p.locator('[data-yard-view] [data-yard-roof]').count(),1);
 await tap('[data-yard-light-mode="night"]');assert.ok(Number(await p.locator('[data-ground-cell="7"]').getAttribute('data-yard-light-level'))>=2);
 if(process.env.SHOTS&&width===1200)await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/wall-decor-night.jpg',type:'jpeg',quality:88});
 assert.deepEqual(await p.evaluate(()=>window.reload()),['saved',true]);assert.equal((await state()).history.undo,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log('Wall art four facings, two-sided selection, exact pay/reclaim, undo/redo, night/roof/save',width,height,locale,'passed');await p.close();
 }
}finally{await browser.close();}
