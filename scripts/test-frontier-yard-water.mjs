import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,statSync} from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {addressKey} from './world';
import {waterPreview,waterBank,canStand,canWalk,validWater,validPlot,stairPiece,stairDirection,resourceOf,costOf,frameOf,shapeOf,owner,props} from './plot';
import {saveAdventure,loadAdventures} from './save';
const root=createRoot(document.querySelector('main'));
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'water-yard');
 a.workshop[addressKey(a.location)]={level:1,planted:[]};
 a.goods.timber=50;a.goods.ore=50;a.goods.relic=10;
 return a;
};
let s=fresh();
const key=addressKey(s.location);
const current=()=>s.workshop[key];
const edit=(cell,piece)=>play(s,{type:'plot',cell,piece});
const liquid=(cell,radius,mode)=>play(s,{type:'water',cell,radius,mode});
const grade=(cell,radius,mode)=>play(s,{type:'terrain',cell,radius,mode});
function ok(condition,message){if(!condition)throw Error(message);}
const initial=s;
ok(saveAdventure(s,null)==='saved'&&loadAdventures()[0].workshop[key].water===undefined,'old save stays dry');
ok(validWater(undefined)&&!validWater([])&&!validWater(Array(25))&&!validWater(Array(25).fill(4))&&!validWater(Array(25).fill(.5)),'water save bounds');
ok(waterPreview(current(),0,2,'fill')?.changed.length===9&&!current().water,'clamped preview');
ok(waterPreview(current(),25,0,'fill')===null&&waterPreview(current(),0,3,'fill')===null&&waterPreview(current(),0,0,'other')===null,'invalid brush');
s=liquid(7,0,'fill');
ok(!canStand(current().plot,7,current().water)&&!canWalk(current().plot,12,7,current().terrain,current().water),'bare shallows blocked');
s=edit(7,0);
ok(canStand(current().plot,7,current().water)&&canWalk(current().plot,12,7,current().terrain,current().water),'shallow floor boardwalk');
ok(liquid(7,0,'fill')===s&&liquid(7,0,'dry')===s,'deck protection');
ok(!validWater(current().water.map((d,i)=>i===7?2:d),current().plot),'invalid deep floor rejected');
s=edit(7,null);
s=liquid(7,0,'fill');s=liquid(7,0,'fill');
ok(liquid(7,0,'fill')===s,'depth cap');
ok(edit(7,0)===s&&edit(7,3)===s&&edit(7,1)===s&&edit(7,32)===s,'bare deep water rejects floor, stairs, walls, furniture');
s=edit(7,2);
ok(canStand(current().plot,7,current().water)&&!canWalk(current().plot,12,7,current().terrain,current().water),'platform bridge but cliff remains');
s=edit(12,3);
ok(canWalk(current().plot,12,7,current().terrain,current().water),'legacy stairs reach deck');
s=edit(12,null);s=edit(7,null);
ok(!canStand(current().plot,7,current().water),'deck removal restores water collision');
s=liquid(7,0,'dry');
ok(current().water[7]===0&&liquid(7,0,'dry')===s&&canStand(current().plot,7,current().water),'drain and dry cap');
s=liquid(7,0,'fill');s=liquid(12,0,'fill');s=liquid(12,0,'fill');
ok(!waterBank(current().terrain,current().water,7,5)&&!waterBank(current().terrain,current().water,12,-5),'depth mix joins');
s=grade(12,0,'raise');
ok(waterBank(current().terrain,current().water,7,5)&&waterBank(current().terrain,current().water,12,-5),'uneven banks exposed');

// Existing 0–31 and prop IDs stay unchanged; every new facing is a valid,
 // reclaimable stair with the same frame/cost/material as its legacy equivalent.
for(let material=0;material<4;material++)for(const direction of [-5,-1,5,1]){
 s=fresh();
 const n=stairPiece(material,direction),legacy=material*4+3;
 ok(!props.some(p=>n>=p.id&&n<p.id+4),'stair/furniture IDs disjoint');
 ok(shapeOf(n)===3&&frameOf(n)===legacy&&resourceOf(n)===resourceOf(legacy)&&costOf(n)===costOf(legacy)&&stairDirection(n)===direction,'stair identity');
 const resource=resourceOf(n),stock=s.goods[resource];
 s=grade(12+direction,0,'raise');s=edit(12,n);
 ok(validPlot(current().plot)&&owner(current().plot,12)<0&&s.goods[resource]===stock-costOf(n),'stair placement');
 ok(canWalk(current().plot,12-direction,12,current().terrain,current().water)&&canWalk(current().plot,12,12+direction,current().terrain,current().water)&&canWalk(current().plot,12+direction,12,current().terrain,current().water),'stair faces correct way');
 ok(!canWalk(current().plot,12,12+(Math.abs(direction)===5?1:5),current().terrain,current().water),'side blocked');
 s=edit(12,null);ok(s.goods[resource]===stock,'reclaim exact cost');
}
// Cross an actual deck from dry bank to dry bank in both directions.
s=fresh();s=liquid(12,0,'fill');s=liquid(12,0,'fill');s=liquid(12,0,'fill');
s=edit(12,2);s=edit(11,stairPiece(0,1));s=edit(13,stairPiece(0,-1));
for(const [a,b] of [[10,11],[11,12],[12,13],[13,14]])ok(canWalk(current().plot,a,b,current().terrain,current().water)&&canWalk(current().plot,b,a,current().terrain,current().water),'complete crossing');
ok(validPlot(current().plot)&&validWater(current().water,current().plot),'bridge save valid');
ok(saveAdventure(s,initial.revision)==='saved'&&JSON.stringify(loadAdventures()[0].workshop[key])===JSON.stringify(current()),'bridge save reload');
// Separate case: multi-square prop supported by two platforms over a pond.
s=fresh();for(const i of [7,8]){s=liquid(i,0,'fill');s=liquid(i,0,'fill');s=edit(i,2);}
s=edit(7,10000020);ok(owner(current().plot,8)===7,'supported prop footprint');
ok(liquid(8,0,'dry')===s&&liquid(7,0,'fill')===s&&validWater(current().water,current().plot),'water change cannot remove prop footing');

s=fresh();s=edit(0,32);
function render(){root.render(<PlotBuilder home={current()} s={s} t={v=>v[0]} send={send}/>);}
function send(action){s=play(s,action);render();return true;}
window.water=()=>current().water??Array(25).fill(0);
window.terrain=()=>current().terrain??Array(25).fill(0);
window.stack=i=>current().plot?.[i]??[];
window.saveCheck=()=>{const existing=loadAdventures()[0];const result=saveAdventure(s,existing.revision);return [result,JSON.stringify(loadAdventures()[0].workshop[key])===JSON.stringify(current())];};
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
  const select=async i=>{await p.locator('[data-plot="'+i+'"]').tap();};
  const apply=()=>p.locator('[data-water-apply]').tap();
  const buildButton=p.getByRole('button',{name:/^設置/});
  await p.locator('[data-water-mode]').tap();
  await p.locator('[data-water-radius="1"]').tap();
  assert.equal(await p.locator('[data-water-preview="change"]').count(),9);
  assert.ok((await p.evaluate(()=>window.water())).every(d=>d===0));
  await apply();
  await p.waitForFunction(()=>window.water().filter(d=>d===1).length===9);
  await p.locator('[data-water-radius="0"]').tap();
  await apply();await p.waitForFunction(()=>window.water()[12]===2);
  await apply();await p.waitForFunction(()=>window.water()[12]===3);
  assert.equal(await p.locator('[data-water-apply]').isDisabled(),true);
  await p.locator('[data-water-operation="dry"]').tap();
  for(const i of [11,13]){await select(i);await apply();await p.waitForFunction(i=>window.water()[i]===0,i);}
  await p.locator('[data-water-operation="fill"]').tap();
  await select(6);await apply();await p.waitForFunction(()=>window.water()[6]===2);
  await select(17);await apply();await p.waitForFunction(()=>window.water()[17]===2);await apply();await p.waitForFunction(()=>window.water()[17]===3);
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  assert.equal(await p.locator('[data-ground-cell="7"] [data-shore-edge="3"]').count(),0);
  assert.equal(await p.locator('[data-ground-cell="7"] [data-water-merge="3"]').count(),1);
  await select(12);assert.equal(await p.getByRole('button',{name:'ここから試し歩き'}).isDisabled(),true);
  await p.getByRole('button',{name:'床',exact:true}).tap();
  assert.equal(await buildButton.isDisabled(),true);
  await select(7);await buildButton.tap();await p.waitForFunction(()=>window.stack(7)[0]===0);
  await select(12);
  await p.getByRole('button',{name:'土台',exact:true}).tap();await buildButton.tap();await p.waitForFunction(()=>window.stack(12)[0]===2);
  await select(11);await p.getByRole('button',{name:'階段',exact:true}).tap();
  for(let i=0;i<3;i++)await p.locator('[data-stair-direction]').tap();
  assert.equal(await p.locator('[data-stair-direction]').getAttribute('data-stair-direction'),'1');
  await buildButton.tap();await p.waitForFunction(()=>window.stack(11)[0]===1001);
  await select(13);
  for(let i=0;i<2;i++)await p.locator('[data-stair-direction]').tap();
  assert.equal(await p.locator('[data-stair-direction]').getAttribute('data-stair-direction'),'-1');
  await buildButton.tap();await p.waitForFunction(()=>window.stack(13)[0]===19);
  await p.getByRole('button',{name:'プレビュー',exact:true}).tap();
  await select(10);await p.getByRole('button',{name:'ここから試し歩き'}).tap();
  for(let i=0;i<4;i++){
   const step=p.getByRole('button',{name:'↘',exact:true});
   assert.equal(await step.isDisabled(),false);await step.tap();
   if(i===1&&process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/bridge-'+width+'.png'});}
  }
  for(let i=0;i<4;i++)await p.getByRole('button',{name:'↖',exact:true}).tap();
  await p.getByRole('button',{name:'建築に戻る'}).tap();
  const [result,saved]=await p.evaluate(()=>window.saveCheck());assert.equal(result,'saved');assert.equal(saved,true);
  assert.deepEqual(errors,[]);
  assert.equal(requests.some(url=>url.includes('buildkit.webp')),false);
  if(process.env.SHOTS&&width===1200){
   await select(12);await p.locator('[data-water-mode]').tap();
   await p.locator('[data-water-operation="fill"]').tap();await p.locator('[data-water-radius="1"]').tap();
   await p.locator('.sa-build-yard').screenshot({path:process.env.SHOTS+'/water-brush.png'});
  }
  if(width===1200&&process.env.SHOTS)await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  // Show an actual stepped water terrace: the raised shore exposes the
  // depth-coloured water column, with soil continuing below it.
  await select(17);await p.locator('[data-grade-mode]').tap();
  await p.locator('[data-grade-radius="0"]').tap();
  await p.locator('[data-grade-operation="raise"]').tap();
  for(let i=1;i<=2;i++){await p.locator('[data-grade-apply]').tap();await p.waitForFunction(i=>window.terrain()[17]===i,i);}
  await p.getByRole('button',{name:'プレビューをやめる',exact:true}).tap();
  assert.equal(await p.locator('[data-ground-cell="17"] [data-water-side="left"]').getAttribute('data-column-visible'),'21');
  assert.equal(await p.evaluate(()=>window.water()[17]),3);
  assert.deepEqual(await p.evaluate(()=>window.saveCheck()),['saved',true]);
  if(width===1200&&process.env.SHOTS)await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/water-terrace.png'});
  console.log('Water yard',width,height,'passed; legacy texture avoided',oldSize,'bytes');
  await p.close();
 }
} finally {await browser.close();}
