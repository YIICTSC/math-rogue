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
import {canStand,waterDepth,owner,shapeOf,cellAt} from './plot';
import {yardHens} from './yardHens';
import {henFacilities,NEST_PROP,FEED_PROP} from './livestock';
const home=s=>s.workshop[addressKey(s.location)];
function ok(v,msg){if(!v)throw Error(msg)}
function step(s,action){const next=play(s,action);ok(next!==s,'rejected '+JSON.stringify(action));return next;}
function fixture(){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'hen-art');
 s.workshop[addressKey(s.location)]={level:2,planted:[]};
 s.gold=200;for(const good of Object.keys(s.goods))s.goods[good]=100;
 // Both nest boxes and actual wide feed trough. Other garden decoration
 // gives the image a real placement scale, not a mock screenshot.
 for(const [cell,piece] of [[3,FEED_PROP],[17,NEST_PROP],[19,NEST_PROP],[0,32],[1,40],[14,36]])s=step(s,{type:'plot',cell,piece});
 return s;
}
function adopt(s){return step(s,{type:'livestock',mode:'adopt',town:addressKey(s.location),revision:s.revision});}
function verify(s,expected){
 const h=home(s),before=JSON.stringify(h),actors=yardHens(h);
 ok(actors.length===expected,'real flock count');
 ok(JSON.stringify(h)===before&&JSON.stringify(yardHens(h))===JSON.stringify(actors),'pure deterministic');
 ok(new Set(actors.map(a=>a.cell)).size===actors.length,'distinct positions');
 for(const a of actors)ok(canStand(h.plot,a.cell,h.water)&&owner(h.plot,a.cell)<0&&waterDepth(h.water,a.cell)===0&&h.plot[a.cell].every(n=>shapeOf(n)===0)&&a.frame>=0&&a.frame<=3,'safe dry unoccupied terrain');
 return actors;
}
let s=fixture();
verify(s,0);s=adopt(s);verify(s,1);s=adopt(s);const positions=verify(s,2);
ok(yardHens(home(s),[positions[0].cell]).every(a=>a.cell!==positions[0].cell),'walker/preview exclusion');
const lost=step(s,{type:'plot',cell:3,piece:null});ok(home(lost).hens.count===2&&yardHens(home(lost)).length===0,'missing rack hides map animals without losing flock');
const restored=step(lost,{type:'plot',cell:3,piece:FEED_PROP});verify(restored,2);
const dry=structuredClone(home(s));dry.water=Array(25).fill(0);for(const a of positions)dry.water[a.cell]=1;
ok(yardHens(dry).every(a=>!dry.water[a.cell]),'avoid even shallow wet ground');
const high=structuredClone(home(s));for(const a of positions)high.plot[a.cell]=[2];ok(yardHens(high).every(a=>high.plot[a.cell].every(n=>shapeOf(n)===0)),'no high platform overlap');
let crowded=s;for(let c=0;c<25;c++)if(owner(home(crowded).plot,c)<0&&!home(crowded).plot[c].length)crowded=step(crowded,{type:'plot',cell:c,piece:1});
ok(henFacilities(home(crowded)).capacity===2&&home(crowded).hens.count===2&&yardHens(home(crowded)).length===0,'crowded enclosure uses panel fallback');
let expanded=step(crowded,{type:'yard-expand'});verify(expanded,2);ok(yardHens(home(expanded)).every(a=>a.cell>=25),'real new land can host hens');
const annexNest=cellAt(6,6,7);expanded=step(expanded,{type:'plot',cell:17,piece:null});expanded=step(expanded,{type:'plot',cell:annexNest,piece:NEST_PROP});
ok(yardHens(home(expanded)).some(a=>a.cell>=25),'expanded nest near newly purchased plots');
const root=createRoot(document.querySelector('main'));
s=fixture();
function render(){root.render(<React.StrictMode><PlotBuilder home={home(s)} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.henState=()=>({count:home(s).hens?.count??0,actors:yardHens(home(s)),home:home(s)});
window.rack=()=>{send({type:'plot',cell:3,piece:home(s).plot[3].length?null:FEED_PROP});};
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
  const actors=p.locator('[data-yard-hen]');
  assert.equal(await actors.count(),0);
  await p.locator('[data-livestock] > summary').tap();
  await p.locator('[data-hen-adopt]').tap();assert.equal(await actors.count(),1);
  await p.locator('[data-hen-adopt]').tap();assert.equal(await actors.count(),2);
  await actors.locator('image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  const panelImages=p.locator('[data-livestock] image');assert.equal(await panelImages.count(),2);
  await panelImages.evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  const chosen=Number(await actors.first().getAttribute('data-yard-hen'));
  await p.locator('[data-plot="'+chosen+'"]').tap();
  await p.getByRole('button',{name:'ここから試し歩き',exact:true}).tap();
  assert.equal(await p.locator('[data-yard-hen="'+chosen+'"]').count(),0);
  assert.equal(await p.locator('[data-ground-cell="'+chosen+'"] image').count(),1);
  await p.getByRole('button',{name:'建築に戻る',exact:true}).tap();
  await p.evaluate(()=>window.rack());assert.equal(await actors.count(),0);assert.equal((await p.evaluate(()=>window.henState())).count,2);
  await p.evaluate(()=>window.rack());assert.equal(await actors.count(),2);
  const preview=p.getByRole('button',{name:'プレビュー',exact:true});if(await preview.getAttribute('aria-pressed')==='true')await preview.tap();
  if(await p.locator('[data-livestock]').getAttribute('open')===null)await p.locator('[data-livestock] > summary').tap();
  await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/hen-garden-'+width+'.jpg',type:'jpeg'});if(width===390)await p.locator('[data-livestock]').screenshot({path:process.env.SHOTS+'/hen-panel-390.jpg',type:'jpeg'});}
  await p.locator('[data-yard-expand]').tap();await p.locator('[data-yard-expand-buy]').tap();
  assert.equal(await p.locator('[data-plot]').count(),49);assert.equal(await actors.count(),2);
  assert.equal((await p.evaluate(()=>window.henState())).count,2);
  if(process.env.SHOTS&&width===1200)await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/hen-expanded-1200.jpg',type:'jpeg'});
  assert.deepEqual(errors,[]);console.log('Actual hen art and safe visual placement',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
