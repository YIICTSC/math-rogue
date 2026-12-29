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
import {roomBlueprint,roomBlueprintPreview,cellAt,edgeId,canWalk,yardRooms,validWalls,roomKey} from './plot';
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'wall-perimeter');a.workshop[addressKey(a.location)]={level:1,planted:[]};a.goods.timber=a.goods.ore=a.goods.relic=200;a.gold=500;return a;};
let s=fresh(),locale=0;
const home=()=>s.workshop[addressKey(s.location)];
const check=(yes,label)=>{if(!yes)throw Error(label);};
const run=action=>{const n=play(s,action);check(n!==s,'action '+JSON.stringify(action));s=n;};
const action=(source,target)=>({type:'yard-room-blueprint',source,target,revision:s.revision});
const edge=(cell,direction,operation,material=0)=>run({type:'edge-wall',cell,direction,operation,material});
const snap=()=>JSON.stringify([home(),s.goods]);
const rejected=(a,label)=>{const before=snap();check(play(s,a)===s&&snap()===before,label);};
function buildSource(){
 for(const [cell,piece] of [[0,0],[1,4],[5,8],[6,12],[0,32]])run({type:'plot',cell,piece});
 run({type:'yard-wall-perimeter',from:0,to:6,material:2,revision:s.revision});
 edge(1,1,'door');edge(1,1,'toggle');edge(1,-5,'window');
 run({type:'yard-room',room:roomKey(yardRooms(home())[0]),name:'Original',purpose:'study',roof:1});
}
buildSource();const source='0-1-5-6';
let plan=roomBlueprintPreview(home(),s.goods,source,3),before=snap();
check(plan.cells.length===4&&plan.edges.length===8&&!plan.issue,'exact copy preview');
check(plan.cost.timber===2&&plan.cost.ore===20&&plan.cost.relic===1,'all materials, including fittings');
check(snap()===before,'immutable preview');
const a=action(source,3);run(a);const after=snap();
check(yardHistoryStatus(s).undoKind==='yard-room-blueprint'&&yardRooms(home()).length===2,'one actual enclosed second room');
check(home().walls[edgeId(4,1)].kind==='door'&&home().walls[edgeId(4,1)].open&&home().walls[edgeId(4,-5)].kind==='window','copy door/window facing and state');
check(home().plot[3].join(',')==='0'&&home().plot[4].join(',')==='4'&&home().plot[8].join(',')==='8'&&home().plot[9].join(',')==='12'&&home().plot[0].at(-1)===32,'copies floor materials only');
check(home().roomSettings[source].name==='Original'&&home().roomSettings[plan.key].roof===1&&home().roomSettings[plan.key].purpose==='living'&&home().roomSettings[plan.key].name==='','roof only; original intact');
rejected(a,'stale');rejected(action(source,3),'already occupied');
run({type:'yard-undo',revision:s.revision});check(snap()===before,'one undo exact');
run({type:'yard-redo',revision:s.revision});check(snap()===after,'one redo exact');
const repeatCost=roomBlueprintPreview(home(),s.goods,source,15).cost,repeatBefore={...s.goods};
run(action(source,15));check(yardRooms(home()).length===3&&['timber','ore','relic'].every(g=>s.goods[g]===repeatBefore[g]-repeatCost[g]),'same source stamps another room with a full second payment');
rejected(action(source,24),'out of bounds');rejected(action('missing',3),'invalid source');
s=fresh();buildSource();s.goods.ore=1;rejected(action(source,3),'not enough materials');
s=fresh();buildSource();run({type:'terrain',cell:3,radius:0,mode:'raise'});rejected(action(source,3),'height');
s=fresh();buildSource();run({type:'water',cell:3,radius:0,mode:'fill'});rejected(action(source,3),'water');
s=fresh();buildSource();run({type:'plot',cell:3,piece:10000020});rejected(action(source,3),'furniture');
s=fresh();buildSource();edge(3,-5,'place');rejected(action(source,3),'existing edge conflict');
s=fresh();buildSource();edge(1,1,'remove');check(roomBlueprint(home(),source)===null,'missing wall invalidates source');
s=fresh();buildSource();const oldWalls=JSON.stringify(home().walls);
run({type:'yard-expand'});run({type:'yard-expand-large',revision:s.revision});
for(const side of [9]){
 const target=cellAt(7,7,side);plan=roomBlueprintPreview(home(),s.goods,source,target);
 check(plan.cells.length===4&&plan.edges.some(id=>id>=112),'annex stable IDs');run(action(source,target));
 check(Object.entries(JSON.parse(oldWalls)).every(([id,wall])=>JSON.stringify(home().walls[id])===JSON.stringify(wall))&&validWalls(home().walls,home()),'preserve old IDs');
}
const old=s;check(saveAdventure(s,null)==='saved','save model');s=loadAdventures()[0];check(JSON.stringify(s)===JSON.stringify(old)&&yardHistoryStatus(s).undo===0,'saved exact, history absent');
const root=createRoot(document.querySelector('main'));
s=fresh();buildSource();function render(){root.render(<PlotBuilder home={home()} s={s} t={v=>v[locale]??v[0]} send={send}/>);}
function send(a){const old=s;s=play(s,a);render();return old!==s;}
window.current=()=>({walls:home().walls,plot:home().plot,roomSettings:home().roomSettings,goods:s.goods,rooms:yardRooms(home()),history:yardHistoryStatus(s),revision:s.revision});
window.language=n=>{locale=n;render();};window.fixture=()=>{run({type:'water',cell:17,radius:0,mode:'fill'});render();};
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
 for(const [language,label] of [[0,'部屋の複製'],[1,'Room blueprint'],[2,'へやの ふくせい']]){await p.evaluate(n=>window.language(n),language);await p.getByRole('button',{name:label,exact:true}).waitFor();}
 await p.evaluate(n=>window.language(n),width===568?1:width===844?2:0);
 const before=await state();await tap('[data-yard-blueprint-mode]');await tap('[data-plot="0"]');await tap('[data-blueprint-capture]');await tap('[data-plot="3"]');
 await p.waitForFunction(()=>document.querySelectorAll('[data-blueprint-plot="valid"]').length===4);
 assert.equal(await p.locator('[data-blueprint-edge]').count(),8);
 assert.deepEqual((await state()).goods,before.goods);
 if(process.env.SHOTS&&[390,1200].includes(width)){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/blueprint-preview-'+width+'.jpg',type:'jpeg',quality:85});}
 await tap('[data-blueprint-apply]');await p.waitForFunction(()=>window.current().rooms.length===2);
 await p.waitForFunction(()=>document.querySelectorAll('[data-blueprint-edge]').length===0);
 const built=await state();assert.equal(built.goods.timber,before.goods.timber-2);assert.equal(built.goods.ore,before.goods.ore-20);assert.equal(built.goods.relic,before.goods.relic-1);
 assert.equal(built.history.undo,before.history.undo+1);assert.deepEqual(built.plot[3],[0]);assert.equal(built.roomSettings['3-4-8-9'].roof,1);
 if(process.env.SHOTS&&[390,1200].includes(width))await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/blueprint-confirmed-'+width+'.jpg',type:'jpeg',quality:85});
 await tap('[data-yard-undo]');await p.waitForFunction(()=>window.current().rooms.length===1);
 assert.deepEqual((await state()).goods,before.goods);await tap('[data-yard-redo]');await p.waitForFunction(()=>window.current().rooms.length===2);
 assert.deepEqual((await state()).walls,built.walls);
 await p.evaluate(()=>window.fixture());await tap('[data-plot="16"]');
 await p.locator('[data-blueprint-plot="blocked"]').first().waitFor();assert.equal(await p.locator('[data-blueprint-apply]').isDisabled(),true);
 assert.equal((await state()).goods.ore,built.goods.ore);await tap('[data-blueprint-cancel]');
 assert.deepEqual(await p.evaluate(()=>window.reload()),['saved',true]);assert.equal((await state()).history.undo,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log('Room blueprint actual capture, preview, confirm, undo, redo, blocked, save',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
