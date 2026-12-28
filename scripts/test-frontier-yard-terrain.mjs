import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,statSync} from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:[".ts",".tsx",".js",".jsx",".json"],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {addressKey} from './world';
import {terrainPreview,terrainBrush,validTerrain,canWalk,owner,validPlot} from './plot';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main'));
const fresh=()=>startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'terrain-yard');
let s=fresh();
const key=addressKey(s.location);
s.workshop[key]={level:1,planted:[]};
s.goods.timber=50;s.goods.ore=50;s.goods.relic=10;
const initial=s;
const current=()=>s.workshop[key];
function assert(value,message){if(!value)throw Error(message);}
function send(action){
 s=play(s,action); render();return true;
}
function render(){ root.render(<PlotBuilder home={current()} s={s} t={v=>v[0]} send={send}/>); }
const edit=(cell,piece)=>play(s,{type:'plot',cell,piece});
const grade=(cell,radius,mode)=>play(s,{type:'terrain',cell,radius,mode});
const initialPreview=terrainPreview(current(),0,2,'raise');
assert(terrainBrush(0,2).length===9&&initialPreview.changed.length===9&&!current().terrain,'brush clips edges without mutation');
assert(terrainPreview(current(),24,3,'raise')===null,'invalid radius');
assert(terrainPreview(current(),25,0,'raise')===null,'invalid center');
assert(terrainPreview(current(),0,0,'flood')===null,'invalid operation');
assert(validTerrain(undefined)&&!validTerrain(Array(25).fill(0.2))&&!validTerrain(Array(25).fill(5))&&!validTerrain(Array(25))&&!validTerrain([]),'safe migration and bounds');
assert(saveAdventure(s,null)==='saved','legacy save');
assert(loadAdventures()[0].workshop[key].terrain===undefined,'legacy remains flat');
s=grade(7,0,'raise');
assert(!canWalk(current().plot,12,7,current().terrain),'cliff collision');
s=edit(12,3);
assert(canWalk(current().plot,12,7,current().terrain)&&canWalk(current().plot,7,12,current().terrain),'stairs across terrain difference');
assert(!canWalk(current().plot,12,13,current().terrain),'stairs only on axis');
assert(grade(12,0,'raise')===s,'no moving installed stair');
s=edit(12,null);
s=edit(7,10000020);
assert(owner(current().plot,7)<0,'multi-cell placement rejected across different ground heights');
s=grade(8,0,'raise');s=edit(7,10000020);
assert(owner(current().plot,7)===7&&owner(current().plot,8)===7,'multi-cell level placement');
assert(grade(8,0,'lower')===s,'multi-cell footprint protected');
assert(!validTerrain(current().terrain.map((l,i)=>i===8?0:l),current().plot),'invalid split-level footprint rejected');
assert(validPlot(current().plot)&&validTerrain(current().terrain,current().plot),'new save validates');
assert(saveAdventure(s,initial.revision)==='saved','new save');
assert(JSON.stringify(loadAdventures()[0].workshop[key])===JSON.stringify(current()),'terrain and furniture save/reload');
const raised=s;
for(let i=0;i<4;i++)s=grade(24,0,'raise');
assert(current().terrain[24]===4&&grade(24,0,'raise')===s,'height cap');
for(let i=0;i<4;i++)s=grade(24,0,'lower');
assert(current().terrain[24]===0&&grade(24,0,'lower')===s,'floor cap');
assert(grade(0,0,'level')===s,'level no-op');
s=raised;s=edit(8,null);
// Fresh board for real mouse/touch operations and visual inspection.
s=fresh();s.workshop[key]={level:1,planted:[]};s.goods.timber=50;s.goods.ore=50;s.goods.relic=10;
s=edit(0,1);s=edit(1,1);s=edit(4,32);
window.terrain=()=>current().terrain??Array(25).fill(0);
window.stack=i=>current().plot?.[i]??[];
window.geometry=()=>document.querySelector('[data-yard-view]').getBBox().width;
window.testWalk=()=>canWalk(current().plot,12,7,current().terrain);
window.materialDemo=()=>{
 s=grade(16,0,'lower');s=edit(16,3);
 for(const [cell,piece] of [[11,12],[10,12],[6,5],[7,5],[13,8],[17,9],[18,9],[23,2]])s=edit(cell,piece);
 assert(canWalk(current().plot,16,11,current().terrain),'visible stairs route');
 render();
};
window.saveCheck=()=>{const existing=loadAdventures().find(a=>a.id===s.id);const status=saveAdventure(s,existing.revision);const found=loadAdventures().find(a=>a.id===s.id);return [status,JSON.stringify(found.workshop[key])===JSON.stringify(current())];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const assetFolder='public/sprites/frontier-quarter/codex/webp/';
 const oldSize=existsSync(assetFolder+'buildkit.webp')?statSync(assetFolder+'buildkit.webp').size:null;
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
  await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:850px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({path:dir+'/adventure.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-view]').waitFor();
  await p.locator('[data-grade-mode]').tap();
  await p.locator('[data-grade-radius="1"]').tap();
  assert.equal(await p.locator('[data-terrain-preview="change"]').count(),9);
  assert.equal((await p.evaluate(()=>window.terrain())).every(n=>n===0),true);
  await p.locator('[data-grade-apply]').tap();
  await p.waitForFunction(()=>window.terrain()[12]===1);
  assert.equal((await p.evaluate(()=>window.terrain())).filter(n=>n===1).length,9);
  assert.deepEqual(await p.evaluate(()=>window.stack(4)),[32]);
  await p.locator('[data-grade-operation="lower"]').tap();
  assert.equal(await p.locator('[data-terrain-preview="change"]').count(),9);
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  assert.equal((await p.evaluate(()=>window.terrain())).filter(n=>n===1).length,9);
  assert.equal(await p.locator('[data-ground-cell="12"]').getAttribute('data-terrain-level'),'1');
  // A build piece can be placed on top of the raised terrain.
  await p.getByRole('button',{name:'床',exact:true}).tap();
  await p.getByRole('button',{name:/^設置/}).tap();
  await p.waitForFunction(()=>window.stack(12).length===1);
  assert.deepEqual(await p.evaluate(()=>window.stack(12)),[0]);
  await p.getByRole('button',{name:'最上段を回収'}).tap();
  await p.waitForFunction(()=>window.stack(12).length===0);
  await p.locator('[data-grade-mode]').tap();
  await p.locator('[data-grade-operation="level"]').tap();
  await p.locator('[data-grade-radius="2"]').tap();
  const count=await p.locator('[data-terrain-preview="change"]').count();
  assert.equal(count,13); // 25 minus 9 plateau cells minus 3 occupied plots.
  await p.locator('[data-grade-apply]').tap();
  await p.waitForFunction(()=>window.terrain().filter(n=>n===1).length===22);
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  // Raise a second stage, then place a floor, mirrored walls and real chair.
  await p.locator('[data-grade-mode]').tap();
  await p.locator('[data-grade-radius="0"]').tap();
  await p.locator('[data-grade-operation="raise"]').tap();
  await p.locator('[data-grade-apply]').tap();
  await p.waitForFunction(()=>window.terrain()[12]===2);
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  await p.getByRole('button',{name:'石材',exact:true}).tap();
  await p.getByRole('button',{name:'土台',exact:true}).tap();
  await p.getByRole('button',{name:/^設置/}).tap();
  await p.waitForFunction(()=>window.stack(12).length===1);
  const [result,saved]=await p.evaluate(()=>window.saveCheck());assert.equal(result,'saved');assert.equal(saved,true);
  assert.deepEqual(errors,[]);
  assert.equal(requests.some(url=>url.includes('buildkit.webp')),false);
  await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  await p.getByRole('button',{name:'プレビュー',exact:true}).tap();
  if(process.env.SHOTS){
   mkdirSync(process.env.SHOTS,{recursive:true});
   await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/terrain-'+width+'.png'});
   if(width===1200){
    await p.evaluate(()=>window.materialDemo());
    await p.locator('[data-ground-cell="16"] [data-piece="3"]').waitFor();
    await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/terrain-demo.png'});
    await p.locator('.sa-build-yard').screenshot({path:process.env.SHOTS+'/terrain-full.png'});
   }
  }
  console.log('Terrain yard',width,height,'passed; legacy texture avoided',oldSize,'bytes');
  await p.close();
 }
} finally {await browser.close();}
