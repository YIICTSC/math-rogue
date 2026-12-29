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
import {floorAreaPreview,cellAt,validPlot,validWater,validTerrain,validWalls,wallPerimeterPreview,roomKey,yardRooms} from './plot';
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'floor-area');a.workshop[addressKey(a.location)]={level:1,planted:[]};a.goods.timber=a.goods.ore=a.goods.relic=100;a.gold=200;return a;};
let s=fresh(),locale=0;
const home=()=>s.workshop[addressKey(s.location)];
const check=(yes,label)=>{if(!yes)throw Error(label);};
const run=action=>{const n=play(s,action);check(n!==s,'action '+JSON.stringify(action));s=n;};
const action=(from,to,material=0)=>({type:'yard-floor-area',from,to,material,revision:s.revision});
const snap=()=>JSON.stringify([home(),s.goods]);
const rejected=(a,label)=>{const before=snap();check(play(s,a)===s&&snap()===before,label);};
let plan=floorAreaPreview(home(),s.goods,12,0,2);
check(plan.cells.join(',')==='0,1,2,5,6,7,10,11,12'&&plan.cost===18&&plan.resource==='ore'&&!plan.issue,'reverse rectangle + brick rate');
check(!home().plot&&s.goods.ore===100,'preview immutable');
const before=snap(),a=action(12,0,2);run(a);const after=snap();
check(s.goods.ore===82&&plan.cells.every(i=>home().plot[i][0]===8)&&yardHistoryStatus(s).undo===1,'atomic edit');
rejected(a,'stale revision');
run({type:'yard-undo',revision:s.revision});check(snap()===before,'one undo');
run({type:'yard-redo',revision:s.revision});check(snap()===after,'one redo');
rejected(action(0,12),'overlapping floor');
rejected(action(-1,12),'bad coordinate');rejected(action(0,25),'out of bounds');rejected(action(0,12,8),'invalid material');
s=fresh();delete s.workshop[addressKey(s.location)];check(play(s,action(0,6))===s,'no owned dwelling');
s=fresh();s.goods.timber=3;rejected(action(0,6),'material underflow');
s=fresh();run({type:'terrain',cell:6,radius:0,mode:'raise'});rejected(action(0,12),'uneven');
s=fresh();run({type:'water',cell:6,radius:0,mode:'fill'});rejected(action(0,12),'shallow water');
s=fresh();run({type:'plot',cell:0,piece:10000020});rejected(action(1,6),'multi-cell occupancy');
s=fresh();run({type:'edge-wall',cell:6,direction:1,operation:'place',material:0});rejected(action(0,12),'wall contact');
// Build another room beside a completed one without removing the shared wall.
s=fresh();run(action(6,12));run({type:'yard-wall-perimeter',from:6,to:12,material:0,revision:s.revision});
run({type:'edge-wall',cell:11,direction:-1,operation:'door',material:0});
const priorRoom=roomKey(yardRooms(home())[0]);run({type:'yard-room',room:priorRoom,purpose:'shop',name:'First room',roof:0});
const previousWalls=JSON.stringify(home().walls),previousSettings=JSON.stringify(home().roomSettings),oldTimber=s.goods.timber;
plan=floorAreaPreview(home(),s.goods,13,19,0);check(!plan.issue&&plan.cost===4,'supported adjacent floor extension');
run(action(13,19));check(s.goods.timber===oldTimber-4&&JSON.stringify(home().walls)===previousWalls&&JSON.stringify(home().roomSettings)===previousSettings,'shared wall and first room untouched');
const ext=wallPerimeterPreview(home(),s.goods,13,19,0);check(!ext.issue&&ext.existing.length===1,'reuse supported shared wall');
run({type:'yard-wall-perimeter',from:13,to:19,material:0,revision:s.revision});check(yardRooms(home()).length===2&&JSON.stringify(home().roomSettings)===previousSettings,'two rooms; first retained');

s=fresh();run({type:'yard-expand'});const c1=cellAt(4,4,7),c2=cellAt(6,6,7);plan=floorAreaPreview(home(),s.goods,c2,c1,3);check(plan.cells.length===9&&plan.cells.includes(24)&&plan.cells.includes(48),'expanded IDs');
run(action(c1,c2,3));check(s.goods.relic===91&&validPlot(home().plot)&&validTerrain(home().terrain,home().plot)&&validWater(home().water,home().plot)&&validWalls(home().walls,home()),'expanded edit valid');
const old=s;check(saveAdventure(s,null)==='saved','save');s=loadAdventures()[0];check(JSON.stringify(s)===JSON.stringify(old)&&yardHistoryStatus(s).undo===0,'reload preserves state not history');

const root=createRoot(document.querySelector('main'));
s=fresh();function render(){root.render(<PlotBuilder home={home()} s={s} t={v=>v[locale]??v[0]} send={send}/>);}
function send(a){const old=s;s=play(s,a);render();return old!==s;}
window.current=()=>({plot:home().plot,goods:s.goods,history:yardHistoryStatus(s),revision:s.revision});
window.language=n=>{locale=n;render();};window.fixture=()=>{run({type:'water',cell:18,radius:0,mode:'fill'});render();};
window.reload=()=>{const old=loadAdventures()[0];const res=saveAdventure(s,old.revision);const text=JSON.stringify(s);s=loadAdventures()[0];render();return [res,text===JSON.stringify(s)];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try {
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-yard-view]').waitFor({timeout:15000});
 const tap=selector=>p.locator(selector).tap();const state=()=>p.evaluate(()=>window.current());
 for(const [language,label] of [[0,'範囲床張り'],[1,'Lay floor area'],[2,'はんいの ゆか']]){await p.evaluate(n=>window.language(n),language);await p.getByRole('button',{name:label,exact:true}).waitFor();}
 await p.evaluate(()=>window.language(0));
 await tap('[data-yard-area-mode]');await tap('[data-plot="0"]');await tap('[data-area-start]');await tap('[data-plot="12"]');await tap('[data-area-material="2"]');
 await p.waitForFunction(()=>document.querySelectorAll('[data-area-preview="valid"]').length===9);
 assert.match(await p.locator('[data-area-cost]').innerText(),/18 \/ 100/);
 assert.equal((await state()).goods.ore,100);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('.sa-yard-workspace').screenshot({path:process.env.SHOTS+'/floor-preview-'+width+'.png'});}
 await tap('[data-area-apply]');await p.waitForFunction(()=>window.current().goods.ore===82);
 assert.equal((await state()).history.undo,1);assert.equal((await state()).plot.filter(s=>s[0]===8).length,9);
 await p.waitForFunction(()=>!document.querySelector('[data-area-preview]'));
 if(process.env.SHOTS&&[390,1200].includes(width))await p.locator('.sa-yard-workspace').screenshot({path:process.env.SHOTS+'/floor-confirmed-'+width+'.png'});
 await tap('[data-yard-undo]');await p.waitForFunction(()=>!window.current().plot);
 await tap('[data-yard-redo]');await p.waitForFunction(()=>window.current().goods.ore===82);
 await p.evaluate(()=>window.fixture());await tap('[data-plot="13"]');await tap('[data-area-start]');await tap('[data-plot="19"]');
 await p.locator('[data-area-preview="blocked"]').waitFor();
 assert.equal(await p.locator('[data-area-apply]').isDisabled(),true);
 assert.equal((await state()).goods.ore,82);
 await tap('[data-area-cancel]');await p.waitForFunction(()=>!document.querySelector('[data-area-preview]'));
 const restored=await p.evaluate(()=>window.reload());assert.deepEqual(restored,['saved',true]);
 await p.waitForFunction(()=>window.current().history.undo===0);assert.equal((await state()).goods.ore,82);assert.equal((await state()).plot.filter(s=>s[0]===8).length,9);
 const bounds=await p.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));
 assert.ok(bounds.scroll<=bounds.w+2,JSON.stringify(bounds));
 assert.deepEqual(errors,[]); console.log('floor area UI passed',width,height);await p.close();
 }
}finally{await browser.close();}
