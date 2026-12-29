import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
const KEY='learning_rogue_frontier_one_block_v1';
const NORMAL='learning_rogue_school_trpg_adventure_v1';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {startOneBlock,oneBlockTransition as step,validOneBlock,CORE,saveOneBlock,loadOneBlock,neighbors,near,frontierCells,walkRoute,islandDay,residentRoutine,migrateOneBlock} from '${dir}/oneBlockState';
import {defaultCharacter,startAdventure} from '${dir}/state';
import {saveAdventure} from '${dir}/save';
const assert=(pass,msg)=>{if(!pass)throw Error(msg)};
const go=(s,a)=>{const n=step(s,a);assert(n!==s&&validOneBlock(n),'rejected or invalid '+JSON.stringify(a));return n};
const move=(s,cell)=>s.player===cell?s:go(s,{type:'walk',cell});
const approach=(s,cell)=>near(s.player,cell)?s:go(s,{type:'approach',cell});
const gather=s=>{s=approach(s,CORE);if(!s.energy)s=go(s,{type:'rest'});return go(s,{type:'gather'})};
const waitFor=(s,test)=>{for(let i=0;i<60&&!test(s);i++)s=go(s,{type:'rest'});assert(test(s),'time gate impossible');return s};
function prep(){
 let s=startOneBlock({...defaultCharacter(),name:'アオ'},'life-proof');
 s=gather(s);
 for(const cell of ['1,0','0,1','-1,0'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=go(s,{type:'fixture',cell:'1,0',fixture:'workbench'});
 s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'fixture',cell:'0,1',fixture:'chest'});s=go(s,{type:'fixture',cell:'-1,0',fixture:'garden'});
 s=go(s,{type:'plant',cell:'-1,0'});s=go(s,{type:'rest'});s=go(s,{type:'rest'});s=go(s,{type:'harvest',cell:'-1,0'});
 s=gather(s);s=gather(s);s=go(s,{type:'make-planks'});
 s=go(s,{type:'floor',cell:'0,-1',surface:'soil'});s=move(s,'0,-1');
 for(const cell of ['1,-1','-1,-1'])s=go(s,{type:'floor',cell,surface:'soil'});
 s=waitFor(s,p=>[7,8].includes(p.time%24));
 assert(Object.keys(s.tiles).length===7&&s.stock.plank===2&&s.stock.wood===1,'fixture prep');
 return s;
}
function firstResident(s){
 assert(step(s,{type:'fixture',cell:'1,-1',fixture:'bed'})===s,'bed before eight tiles');
 s=go(s,{type:'floor',cell:'0,-2',surface:'soil'});s=go(s,{type:'fixture',cell:'1,-1',fixture:'bed'});
 assert(s.residents.koharu?.joinedAt===undefined&&s.residents.koharu?.bed==='1,-1','visitor arrival');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'visitor cannot work');
 s=go(s,{type:'invite',id:'koharu'});assert(s.residents.koharu.trust===1,'invite trust');
 assert(step(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'})===s,'untrusted cannot work');
 s=go(s,{type:'talk',id:'koharu'});assert(step(s,{type:'talk',id:'koharu'})===s,'daily talk');
 s=go(s,{type:'gift',id:'koharu'});assert(s.residents.koharu.trust===4,'gift trust');
 const seed=s.stock.seed,grain=s.stock.grain,time=s.time,energy=s.energy;
 s=go(s,{type:'commission',id:'koharu',job:'plant',cell:'-1,0'});
 assert(s.stock.seed===seed-1&&s.stock.grain===grain-1&&s.time===time&&s.energy===energy,'real commissioned planting');
 s=go(s,{type:'rest'});s=go(s,{type:'rest'});
 assert(step(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'})===s,'daily quota even when mature');
 const worked=islandDay(s);s=waitFor(s,p=>islandDay(p)>worked&&residentRoutine(p,'koharu')?.working);
 const before=s.stock.grain,harvests=s.crops;
 s=go(s,{type:'commission',id:'koharu',job:'harvest',cell:'-1,0'});
 assert(s.stock.grain===before+2&&s.crops===harvests+1&&s.residents.koharu.workCount===2,'commission harvest yields minus fee');
 return s;
}
function grow(s,count){
 for(let i=0;Object.keys(s.tiles).length<count&&i<200;i++){
   if(!s.stock.soil)s=gather(s);
   const target=frontierCells(s).find(c=>walkRoute(s,c,true)!==null);
   assert(target,'reachable edge');
   s=approach(s,target);s=go(s,{type:'floor',cell:target,surface:'soil'});
 }
 assert(Object.keys(s.tiles).length===count,'growth count');return s;
}
function secondResident(s){
 s=grow(s,16);
 for(let i=0;i<16&&(s.stock.wood<2||s.stock.stone<1);i++)s=gather(s);
 s=approach(s,'1,0');s=go(s,{type:'make-planks'});
 const candidates=Object.keys(s.tiles).filter(c=>c!==CORE&&!s.tiles[c].fixture&&walkRoute(s,c,true)!==null);
 let placed=false;
 for(const c of candidates){let n=approach(s,c);const r=step(n,{type:'fixture',cell:c,fixture:'bed'});if(r!==n){s=r;placed=true;break;}}
 assert(placed&&s.residents.sora?.bed,'second residence');
 s=waitFor(s,p=>residentRoutine(p,'sora')?.present);
 s=move(s,residentRoutine(s,'sora').position);s=go(s,{type:'invite',id:'sora'});
 s=move(s,residentRoutine(s,'sora').position);s=go(s,{type:'talk',id:'sora'});s=go(s,{type:'gift',id:'sora'});
 if(!s.stock.wood)s=gather(s);
 s=waitFor(s,p=>residentRoutine(p,'sora')?.working);
 s=move(s,residentRoutine(s,'sora').position);
 const boards=s.stock.plank,grain=s.stock.grain;
 s=go(s,{type:'commission',id:'sora',job:'boards'});
 assert(s.stock.plank===boards+2&&s.stock.grain===grain-1&&s.residents.sora.workCount===1,'carpenter work');
 return s;
}
window.prepare=()=>{
 const stage=prep();let s=firstResident(stage);s=secondResident(s);s=grow(s,32);s=gather(s);assert(validOneBlock(s),'large island');
 const route=walkRoute(s,CORE);assert(route!==null&&route.every((c,i)=>neighbors(i?route[i-1]:s.player).includes(c)&&!!s.tiles[c]&&!s.tiles[c].fixture),'true connected route');
 const bad=structuredClone(s);bad.residents.sora.bed=bad.residents.koharu.bed;assert(!validOneBlock(bad),'duplicate housing validation');
 const broken=structuredClone(s);broken.residents.koharu.workDay=islandDay(s)+1;assert(!validOneBlock(broken),'future work day');
 const old=structuredClone(stage);old.version=1;delete old.residents;
 const upgraded=migrateOneBlock(old);assert(upgraded?.version===6&&upgraded.revision===old.revision&&upgraded.player===old.player&&!Object.keys(upgraded.residents).length,'v1 migration');
 localStorage.setItem('${KEY}',JSON.stringify(old));
 const ordinary=startAdventure({...defaultCharacter(),name:'普通の冒険'},'normal-proof');
 assert(saveAdventure(ordinary,null)==='saved','ordinary setup');
 window.large=s;
 window.largeTarget=frontierCells(s).filter(c=>!near(s.player,c)&&walkRoute(s,c,true)?.length>=2).at(-1);
 assert(window.largeTarget&&s.stock.soil>0,'reachable remote construction target');
};
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="JAPANESE" onBack={()=>{}} problemMode="ADD_1DIGIT"/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const javascript=outputFiles.find(x=>x.path.endsWith('.js')).text;
const css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shotDir=process.env.SHOTS;
if(shotDir)await mkdir(shotDir,{recursive:true});
async function shot(name,p) {
 await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-one-block] image,[data-one-block] img')].map(node=>{
   const i=new Image();i.src=node instanceof SVGImageElement?node.href.baseVal:node.src;return i.decode();
 })));
 if(shotDir)await p.screenshot({path:shotDir+'/one-block-'+name+'.jpg',type:'jpeg',quality:86});
 if(process.env.GITHUB_ACTIONS==='true'){const jpg=await p.screenshot({type:'jpeg',quality:80});for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-'+name+' '+chunk);}
}
const saved=(p)=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),KEY);
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([width])=>!process.env.FRONTIER_OB_DESKTOP_ONLY&&(!process.env.FRONTIER_OB_VIEWPORT||Number(process.env.FRONTIER_OB_VIEWPORT)===width))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});p.on('pageerror',e=>console.error('PAGE',e));
  await p.route('**/*',async route=>{
   const path=new URL(route.request().url()).pathname,file='public'+path;
   if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
   if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
   return route.fulfill({status:404,body:''});
  });
  await p.goto('http://localhost/');
  await p.addStyleTag({content:css});await p.addScriptTag({content:javascript});
  await p.evaluate(()=>window.prepare());
  const ordinary=await p.evaluate(key=>localStorage.getItem(key),NORMAL);
  await p.evaluate(()=>window.mount());
  await p.locator('[data-ob-entry]').waitFor();await p.locator('[data-ob-entry]').tap();
  await p.locator('[data-one-block]').waitFor();
  assert.equal(await p.locator('[data-one-block]').getAttribute('data-ob-count'),'7');
  const map=p.locator('[data-ob-map]');
  const fit=await map.getAttribute('viewBox');
  await p.locator('[data-ob-camera=in]').tap();
  const zoomed=await map.getAttribute('viewBox');
  assert(Number(zoomed.split(' ')[2])<Number(fit.split(' ')[2]));
  const box=await map.boundingBox();
  const center={x:box.x+box.width/2,y:box.y+box.height/2};
  const client=await p.context().newCDPSession(p);
  const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  await touch('touchStart',{x:center.x-19,y:center.y,id:1},{x:center.x+19,y:center.y,id:2});
  await touch('touchMove',{x:center.x-40,y:center.y,id:1},{x:center.x+40,y:center.y,id:2});await touch('touchEnd');
  await p.waitForFunction(old=>document.querySelector('[data-ob-map]').getAttribute('viewBox')!==old,zoomed);
  const pinched=await map.getAttribute('viewBox');
  assert(Number(pinched.split(' ')[2])<Number(zoomed.split(' ')[2]));
  await touch('touchStart',{x:center.x,y:center.y,id:1});await touch('touchMove',{x:center.x+25,y:center.y+17,id:1});await touch('touchEnd');
  await p.waitForFunction(old=>document.querySelector('[data-ob-map]').getAttribute('viewBox')!==old,pinched);
  assert.equal((await saved(p)).version,1,'camera does not write save');
  await p.locator('[data-ob-camera=locate]').tap();await p.locator('[data-ob-camera=fit]').tap();
  await p.waitForTimeout(420);
  async function choose(cell){await p.locator('[data-ob-select="'+cell+'"]').tap();}
  async function click(selector){const b=p.locator(selector);await b.scrollIntoViewIfNeeded();assert(await b.isEnabled(),'expected enabled '+selector+' '+width+'x'+height);await b.tap();}
  await choose('0,-2');await click('[data-ob-action=expand]');
  await choose('1,-1');await click('[data-ob-action=bed]');
  assert.equal((await saved(p)).version,6,'v1 migrated on first write');
  await p.locator('[data-ob-tab=residents]').tap();
  const card=p.locator('[data-ob-resident-card=koharu]');
  assert.match(await card.innerText(),/来訪中/);
  await click('[data-ob-invite=koharu]');await click('[data-ob-talk=koharu]');await click('[data-ob-gift=koharu]');
  const before=await saved(p);await click('[data-ob-job=koharu-plant]');
  const after=await saved(p);assert.equal(after.residents.koharu.workCount,1);assert.equal(after.stock.grain,before.stock.grain-1);
  assert.equal(after.stock.seed,before.stock.seed-1);assert.equal(after.time,before.time);assert.match(await card.innerText(),/今日の仕事 · 1\/1/);
  await p.locator('.ob-control-body').evaluate(el=>el.scrollTop=0);
  await shot('resident-'+width+'x'+height,p);
  await p.getByRole('button',{name:'タイトルへ',exact:true}).tap();await p.locator('[data-ob-entry]').tap();
  await p.locator('[data-ob-tab=residents]').tap();assert.match(await p.locator('[data-ob-resident-card=koharu]').innerText(),/絆 4\/5/);
  assert.equal((await saved(p)).residents.koharu.workCount,1);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary,'ordinary save unchanged');
  if(width===1200){
   // A long island produced by real model actions is restored through the same entry.
   await p.getByRole('button',{name:'タイトルへ',exact:true}).tap();
   await p.evaluate(key=>localStorage.setItem(key,JSON.stringify(window.large)),KEY);
   await p.locator('[data-ob-entry]').tap();await p.locator('[data-one-block]').waitFor();
   assert.equal(await p.locator('[data-one-block]').getAttribute('data-ob-count'),'32');
   await p.locator('[data-ob-tab=residents]').tap();
   assert.equal(await p.locator('[data-ob-resident-card]').count(),2);
   await shot('expanded-two-residents-desktop',p);
   await p.locator('[data-ob-camera=locate]').tap();
   await p.locator('[data-ob-camera=in]').tap();
   assert(await p.locator('[data-ob-player]').isVisible(),'player remains in view');
   await shot('camera-locate-desktop',p);
   await p.locator('[data-ob-camera=fit]').tap();
   await p.locator('[data-ob-tab=actions]').tap();
   const target=await p.evaluate(()=>window.largeTarget);
   await choose(target);
   await click('[data-ob-action=approach]');
   const [px,py]=(await saved(p)).player.split(',').map(Number),[tx,ty]=target.split(',').map(Number);
   assert.equal(Math.abs(px-tx)+Math.abs(py-ty),1,'real route to remote edge');
   await click('[data-ob-action=expand]');
   assert.equal(await p.locator('[data-one-block]').getAttribute('data-ob-count'),'33');
   assert.equal(await p.evaluate(key=>localStorage.getItem(key),NORMAL),ordinary,'ordinary save unchanged even after remote expansion');
  }
  console.log('One Block life/camera/migration/ordinary save',width,height);
  await p.close();
 }
 const pc=await browser.newPage({viewport:{width:1200,height:850}});
 await pc.route('**/*',async route=>{
  const path=new URL(route.request().url()).pathname,file='public'+path;
  if(path==='/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
  if(existsSync(file)&&/\.webp$/.test(file))return route.fulfill({path:file,contentType:'image/webp'});
  return route.fulfill({status:404,body:''});
 });
 await pc.goto('http://localhost/');await pc.addStyleTag({content:css});await pc.addScriptTag({content:javascript});
 await pc.evaluate(()=>{window.prepare();localStorage.setItem('learning_rogue_frontier_one_block_v1',JSON.stringify(window.large));window.mount();});
 await pc.locator('[data-ob-entry]').click();
 const map=pc.locator('[data-ob-map]');await map.waitFor();
 await pc.locator('[data-ob-camera=fit]').click();
 const box=await map.boundingBox(),center={x:box.x+box.width/2,y:box.y+box.height/2};
 const before=await map.getAttribute('viewBox');
 await pc.mouse.move(center.x,center.y);await pc.mouse.wheel(0,-120);
 await pc.waitForFunction(old=>document.querySelector('[data-ob-map]').getAttribute('viewBox')!==old,before,{timeout:5000});
 const wheeled=await map.getAttribute('viewBox');assert(Number(wheeled.split(' ')[2])<Number(before.split(' ')[2]),'mouse wheel zoom');
 await pc.mouse.move(center.x,center.y);await pc.mouse.down();await pc.mouse.move(center.x-45,center.y+25,{steps:5});await pc.mouse.up();
 await pc.waitForFunction(old=>document.querySelector('[data-ob-map]').getAttribute('viewBox')!==old,wheeled,{timeout:5000});
 const panned=await map.getAttribute('viewBox');
 await map.focus();
 // Plain arrows move on the focused map; Shift+Arrow pans the camera explicitly.
 const player=await saved(pc);
 const available=pc.locator('[data-ob-move]:enabled').first();
 const heading=(Number(await available.getAttribute('data-ob-move'))+1)%4;
 await pc.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][heading]);
 await pc.waitForFunction(({key,previous})=>JSON.parse(localStorage.getItem(key)).player!==previous,{key:KEY,previous:player.player});
 const priorPan=await map.getAttribute('viewBox');
 await pc.keyboard.press('Shift+ArrowRight');
 await pc.waitForFunction(old=>document.querySelector('[data-ob-map]').getAttribute('viewBox')!==old,priorPan,{timeout:5000});
 assert.equal(await pc.locator('[data-one-block]').getAttribute('data-ob-count'),'32');
 console.log('One Block desktop wheel, mouse drag and keyboard camera controls');
 await pc.close();
}finally{await browser.close();}
