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
import {validFurnitureDyes,furnitureDyeChoices,furnitureDyeSheet} from './furnitureDye';
import {cellAt,owner,footprint} from './plot';
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'furniture-dye');a.workshop[addressKey(a.location)]={level:1,planted:[]};a.goods.timber=a.goods.ore=a.goods.relic=200;a.gold=500;return a;};
let s=fresh(),locale=0;
const home=()=>s.workshop[addressKey(s.location)];
const check=(yes,label)=>{if(!yes)throw Error(label);};
const run=action=>{const n=play(s,action);check(n!==s,'action '+JSON.stringify(action));s=n;};
const place=(cell,piece)=>run({type:'plot',cell,piece});
const dye=(anchor,piece,dye)=>({type:'yard-dye',anchor,piece,dye,revision:s.revision});
const undo=()=>run({type:'yard-undo',revision:s.revision}),redo=()=>run({type:'yard-redo',revision:s.revision});
const snap=()=>JSON.stringify([home(),s.goods]);
const reject=(a,label)=>{const before=snap();check(play(s,a)===s&&snap()===before,label);};
place(12,10000184);place(20,10000036);place(0,10000040);place(24,32);
const old=snap(),oldGoods={...s.goods},oldPlot=JSON.stringify(home().plot);
let a=dye(12,10000184,'sage');run(a);reject(a,'stale dye');reject(dye(12,10000184,'sage'),'same');
reject(dye(13,10000184,'wine'),'not anchor');reject(dye(12,10000185,'wine'),'wrong direction');reject(dye(12,10000184,'walnut'),'wrong material');reject(dye(24,32,'wine'),'unsupported');
run(dye(0,10000040,'wine'));run(dye(20,10000036,'ash'));
check(s.goods.ore===oldGoods.ore-2&&s.goods.timber===oldGoods.timber-1&&JSON.stringify(home().plot)===oldPlot,'paid selective finishes; geometry unchanged');
const colored=snap();undo();check(!home().furnitureDyes[20]&&s.goods.timber===oldGoods.timber,'undo exact costs');redo();check(snap()===colored,'redo exact');
run({type:'yard-offset',anchor:12,piece:10000184,x:1,y:-1,revision:s.revision});
run({type:'yard-move',source:12,target:14,piece:10000184,direction:1,revision:s.revision});
check(home().furnitureDyes[14]==='sage'&&!home().furnitureDyes[12]&&home().furnitureOffsets[14][0]===1,'relocation preserves both layers');undo();check(home().furnitureDyes[12]==='sage','undo relocation returns finish');redo();
const beforeOre=s.goods.ore;run(dye(14,10000185,null));check(s.goods.ore===beforeOre&&!home().furnitureDyes[14],'restore original free, no refund');undo();check(home().furnitureDyes[14]==='sage','undo restore');
run({type:'plot',cell:14,piece:null});check(!home().furnitureDyes[14]&&s.goods.ore===beforeOre,'reclaim furniture no color refund');undo();check(home().furnitureDyes[14]==='sage','undo reclaim restores paid finish');
check(validFurnitureDyes(home().furnitureDyes,home().plot),'valid layer');
for(const bad of [{},{0:'walnut'},{13:'wine'},{24:'wine'},{'06':'sage'},{999:'sage'},{0:null}])check(!validFurnitureDyes(bad,home().plot),'reject '+JSON.stringify(bad));
let malformed=structuredClone(s);malformed.workshop[addressKey(s.location)].furnitureDyes={24:'wine'};check(saveAdventure(malformed,null)==='unavailable','malformed save');
const original=s;check(saveAdventure(s,null)==='saved','save');s=loadAdventures()[0];check(JSON.stringify(s)===JSON.stringify(original)&&yardHistoryStatus(s).undo===0,'save exact');
run({type:'yard-expand'});run({type:'yard-expand-large',revision:s.revision});check(home().furnitureDyes[14]==='sage'&&home().furnitureDyes[0]==='wine'&&validFurnitureDyes(home().furnitureDyes,home().plot),'expansion preserves same anchors');
s=fresh();place(12,10000184);s.goods.ore=0;reject(dye(12,10000184,'sage'),'insufficient pigment');check(validFurnitureDyes(undefined,home().plot),'legacy save');
const root=createRoot(document.querySelector('main'));
s=fresh();place(12,10000184);place(20,10000036);place(0,10000040);place(24,32);
function render(){root.render(<PlotBuilder home={home()} s={s} t={v=>v[locale]??v[0]} send={send}/>);}
function send(a){const old=s;s=play(s,a);render();return old!==s;}
window.current=()=>({dyes:home().furnitureDyes,goods:s.goods,plot:home().plot,history:yardHistoryStatus(s),revision:s.revision});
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
 const editor=()=>p.locator('[data-furniture-dye-editor]');
 for(const [cell,id] of [[12,'sage'],[0,'wine'],[20,'ash']]){
  await tap('[data-plot="'+cell+'"]');await editor().waitFor();if(await editor().getAttribute('open')===null)await editor().locator('summary').tap();
  await tap('[data-furniture-dye-choice="'+id+'"]');assert.equal((await state()).dyes?.[cell],undefined,'preview does not mutate');
  await editor().locator('[data-furniture-dye-choice="'+id+'"] image').evaluate(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode()});
  await tap('[data-furniture-dye-apply]');await p.locator('[data-frame][data-furniture-dye="'+id+'"]').waitFor();
  assert.equal((await state()).dyes[cell],id);
 }
 const got=await state();assert.equal(got.goods.ore,before.goods.ore-2);assert.equal(got.goods.timber,before.goods.timber-1);assert.deepEqual(got.plot,before.plot);
 await tap('[data-yard-undo]');await p.waitForFunction(()=>!window.current().dyes[20]);await tap('[data-yard-redo]');await p.waitForFunction(()=>window.current().dyes[20]==='ash');
 await p.locator('[data-frame][data-furniture-dye]:not([data-furniture-dye="original"]) image').evaluateAll(nodes=>Promise.all(nodes.map(el=>{const im=new Image();im.src=el.href.baseVal;return im.decode()})));
 await tap('[data-plot="24"]');assert.equal(await editor().count(),0);
 await tap('[data-plot="23"]');
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/furniture-dye-'+width+'.jpg',type:'jpeg',quality:90});}
 await tap('[data-plot="12"]');if(await editor().getAttribute('open')===null)await editor().locator('summary').tap();
 if(process.env.SHOTS&&width===1200)await editor().screenshot({path:process.env.SHOTS+'/furniture-dye-options.jpg',type:'jpeg',quality:90});
 await tap('[data-yard-move-start]');await tap('[data-plot="14"]');await tap('[data-yard-move-turn="0"]');
 const ghost=p.locator('[data-yard-move-ghost="14"][data-furniture-dye="sage"]');await ghost.waitFor();
 const ghostImage=ghost.locator('image');assert((await ghostImage.getAttribute('href')).endsWith('/dyes/10000184-sage.webp'));
 await tap('[data-yard-move-apply]');await p.waitForFunction(()=>window.current().dyes[14]==='sage'&&!window.current().dyes[12]);
 assert.deepEqual((await state()).goods,got.goods);assert.equal(await p.locator('[data-frame="10000185"][data-furniture-dye="sage"]').count(),1);
 assert.deepEqual(await p.evaluate(()=>window.reload()),['saved',true]);assert.equal((await state()).history.undo,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log('Furniture fabric/wood, real previews/costs, move/rotate, save, undo/redo',width,height,locale,'passed');await p.close();
 }
}finally{await browser.close();}
