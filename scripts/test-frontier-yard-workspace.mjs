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
const root=createRoot(document.querySelector('main'));
let s=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'workspace-yard');
const key=addressKey(s.location);
s.workshop[key]={level:2,planted:[]};s.goods.timber=80;s.goods.ore=80;s.goods.relic=80;
for(const [cell,piece] of [[0,1],[1,1],[4,32],[15,10000020],[20,40]])s=play(s,{type:'plot',cell,piece});
const current=()=>s.workshop[key];
function render(){root.render(<PlotBuilder home={current()} s={s} t={v=>v[0]} send={send}/>);}
function send(action){const next=play(s,action);if(next===s)return false;s=next;render();return true;}
window.snapshot=()=>({garden:current(),goods:s.goods,history:yardHistoryStatus(s)});
window.saveCheck=()=>{const result=saveAdventure(s,null);return [result,JSON.stringify(loadAdventures()[0])===JSON.stringify(s)]};
render();`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;box-sizing:border-box;width:min(100%,1000px);margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort()});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addScriptTag({content:outputFiles[0].text});
 const board=p.locator('[data-yard-board-pane]'),tools=p.locator('[data-yard-tools]'),mode=p.locator('[data-yard-mode-bar]'),secondary=p.locator('[data-yard-secondary]');
 await board.waitFor();
 const dimensions=async()=>p.evaluate(()=>Object.fromEntries(['board-pane','tools','mode-bar','secondary'].map(name=>{const {x,y,width,height}=document.querySelector('[data-yard-'+name+']').getBoundingClientRect();return [name,{x,y,width,height}]})));
 const d=await dimensions();
 assert.ok(d['board-pane'].y<height*.60,'board starts in first screen '+JSON.stringify(d));
 if(width>=550){assert.ok(d.tools.x>d['board-pane'].x&&Math.abs(d.tools.y-d['board-pane'].y)<3,'landscape tools side by side')}else assert.ok(d.tools.y>=d['board-pane'].y+d['board-pane'].height,'portrait tool pane below board');
 assert.ok(d['secondary'].y>=d.tools.y+d.tools.height-1,'services not between board and build controls');
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal page overflow');
 const tile=i=>p.locator('[data-plot="'+i+'"]'),snap=()=>p.evaluate(()=>window.snapshot());
 await tile(12).tap();
 const before=await snap();
 await p.getByRole('button',{name:'床',exact:true}).tap();
 await p.getByRole('button',{name:/^設置 ·/}).tap();await p.waitForFunction(()=>window.snapshot().garden.plot[12]?.at(-1)===0);
 assert.equal((await snap()).goods.timber,before.goods.timber-1);
 await p.locator('[data-yard-undo]').tap();await p.waitForFunction(()=>!window.snapshot().garden.plot[12]?.length);
 assert.deepEqual((await snap()).goods,before.goods);
 await p.locator('[data-yard-redo]').tap();await p.waitForFunction(()=>window.snapshot().garden.plot[12].at(-1)===0);
 await mode.locator('[data-grade-mode]').tap();await tile(13).tap();
 await p.locator('[data-grade-radius="0"]').tap();assert.equal(await p.locator('[data-terrain-preview="change"]').count(),1);
 await p.locator('[data-grade-apply]').tap();await p.waitForFunction(()=>window.snapshot().garden.terrain[13]===1);
 await mode.locator('[data-water-mode]').tap();await tile(24).tap();
 await p.locator('[data-water-radius="0"]').tap();await p.locator('[data-water-apply]').tap();await p.waitForFunction(()=>window.snapshot().garden.water[24]===1);
 await mode.getByRole('button',{name:'建築',exact:true}).tap();await tile(18).tap();
 const beforeWalk=await snap();
 await p.getByRole('button',{name:'ここから試し歩き'}).tap();await p.locator('[data-yard-walk]').first().waitFor();
 const perspective=p.locator('[data-yard-view]');
 await p.locator('[data-yard-camera=focus]').waitFor();
 const focusBefore=await perspective.getAttribute('viewBox');
 const measure=()=>perspective.evaluate(map=>{const r=map.getBoundingClientRect(),h=map.querySelector('[data-yard-hero-face]').getBoundingClientRect();return {scale:map.getScreenCTM().a,visible:h.x>=r.x-1&&h.right<=r.right+1&&h.y>=r.y-1&&h.bottom<=r.bottom+1}});
 assert((await measure()).visible,'walking focus keeps the hero visible');
 assert((await measure()).scale>.45,'walking camera is not a tiny full-yard overview');

 const wb=await board.boundingBox(),pad=await p.locator('[data-field-pad=yard-walk]').boundingBox(),wt=await tools.boundingBox();
 assert(wb.width>=width*.94&&wb.y+wb.height<=pad.y,'full-width walking yard above controls');
 assert(pad.x<width*.08&&pad.y+pad.height>=height-12&&pad.x+pad.width<=wt.x+1,'lower-left walking pad separated from tools');
 const cpu=await p.context().newCDPSession(p);if(width<900)await cpu.send('Emulation.setCPUThrottlingRate',{rate:4});
 const durations=[];
 for(const [index,target,facing,box] of [[-1,17,3,'1 1 1 1'],[-5,12,0,'0 0 1 1'],[5,17,2,'0 1 1 1'],[1,18,1,'1 0 1 1']]){
  const button=p.locator('[data-yard-walk="'+index+'"]');assert(await button.isEnabled(),'walk route '+index);
  assert(await button.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}),'walk button center accessible '+index);
  const ts=Date.now();await button.tap();await p.locator('[data-ground-cell="'+target+'"] > svg[data-yard-hero-face="'+facing+'"][viewBox="'+box+'"]').waitFor();durations.push(Date.now()-ts);
  assert((await measure()).visible,'moving camera keeps hero visible');
  if(index===-1)assert.notEqual(await perspective.getAttribute('viewBox'),focusBefore,'walking changes camera position');
 }
 if(width<900)await cpu.send('Emulation.setCPUThrottlingRate',{rate:1});await cpu.detach();console.log('Four-direction actual touch, CPU throttle',width,width<900?'4x':'1x',durations);

 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/yard-walking-'+width+'.png'});}

 assert.deepEqual(await snap(),beforeWalk,'camera and walking do not edit home or materials');
 await p.getByRole('button',{name:'建築に戻る'}).tap();await mode.waitFor();await p.locator('[data-yard-camera=overview]').waitFor();
 assert.deepEqual(await p.evaluate(()=>window.saveCheck()),['saved',true]);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:process.env.SHOTS+'/yard-workspace-'+width+'.png'});}
 assert.deepEqual(errors,[]);console.log('PASS building workspace position, real placement/cost, undo/redo, grading, water, walking/save',width,height,JSON.stringify(d));await p.close();
 }
}finally{await browser.close()}
