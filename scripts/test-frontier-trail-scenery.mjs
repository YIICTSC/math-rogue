import './frontier-webp.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {ACADEMY_WORLD,townAt,addressKey} from './world';
import {landscape,neighbors} from './landscape';
import {BIOME_IDS} from './content';
import {trailScenery} from './trailScenery';
import {propFor} from './plot';
const root=createRoot(document.querySelector('main'));
const loc={};for(let x=-12;x<=12;x++)for(let y=-12;y<=12;y++){
 const l={world:ACADEMY_WORLD,x,y},b=townAt(l).biome;if(!loc[b])loc[b]=l;
}
let tested=0;
for(const b of BIOME_IDS)for(const x of [-3,0,6])for(const y of [-4,1,7]){
 const f=landscape(b,x,y),before=JSON.stringify([f.cells,f.trees,f.pond,f.paths]),groups=new Set();
 for(const i of f.trees){const art=trailScenery(b,x,y,i);groups.add(art.id);if(f.available(i)||!propFor(art.id)||art.frame<0||art.frame>3||art.anchorX<=0||art.anchorY<=0||art.anchorX>=1||art.anchorY>=1||JSON.stringify(art)!==JSON.stringify(trailScenery(b,x,y,i)))throw Error('invalid art footprint');tested++}
 if(groups.size<2||JSON.stringify([f.cells,f.trees,f.pond,f.paths])!==before)throw Error('scenery diversity or terrain changed');
}
let s,key=0;
function render(){root.render(<WorldMap key={key} state={s} t={v=>v[0]} send={send}/>);}
function send(a){const p=s;s=play(s,a);if(p===s)return false;render();return true}
window.reset=(b)=>{s=startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1'},'scenery-proof');s.location=loc[b];s.homeGate=s.location;s.knownTowns[addressKey(s.location)]={...s.location};key++;render();};
window.info=()=>{const b=townAt(s.location).biome,f=landscape(b,s.location.x,s.location.y);return {tested,b,count:f.trees.length,trees:f.trees,available:neighbors(12).filter(f.available),groups:new Set(f.trees.map(i=>trailScenery(b,s.location.x,s.location.y,i).id)).size,expected:f.trees.map(i=>trailScenery(b,s.location.x,s.location.y,i).id)}};
window.reset('academy');
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [biome,width,height] of [['academy',1200,850],['grove',390,844],['coast',844,390],['alpine',568,320],['ember',1200,850],['sky',1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
 await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()});
 await p.goto('http://local.test/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:outputFiles[0].text});
 await p.evaluate(b=>window.reset(b),biome);await p.locator('[data-enter-trail]').waitFor();await p.locator('[data-enter-trail]').click();const board=p.locator('[data-trail]');await board.waitFor();
 await p.locator('[data-overview]').tap();await p.locator('[data-trail][data-scale="3"]').waitFor();
 const actual=await board.locator('[data-trail-scenery]').evaluateAll(nodes=>nodes.map(x=>Number(x.dataset.trailScenery)));
 const info=await p.evaluate(()=>window.info());assert.equal(info.b,biome);assert.equal(actual.length,info.count);assert.deepEqual(actual.sort((a,b)=>a-b),info.expected.sort((a,b)=>a-b));assert.equal(new Set(actual).size,info.groups);
 const urls=await board.locator('[data-trail-scenery] image').evaluateAll(nodes=>[...new Set(nodes.map(x=>x.href.baseVal))]);
 assert(urls.length>=2);await p.evaluate(urls=>Promise.all(urls.map(src=>{const i=new Image();i.src=src;return i.decode()})),urls);
 await p.locator('[data-overview]').tap();await p.locator('[data-trail][data-scale="1"]').waitFor();
 const button=p.locator('[data-trail-move]:enabled').first();await button.tap();await p.waitForFunction(()=>document.querySelector('[data-trail]')?.dataset.trail!=='12');
 if(process.env.SHOTS&&['sky','grove'].includes(biome)){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-trail]').screenshot({path:process.env.SHOTS+'/trail-scenery-'+biome+'.jpg',type:'jpeg',quality:90});}
 assert.deepEqual(errors,[]);console.log('PASS original diversified art with unchanged terrain footprint',biome,width,height,info.tested,info.count,info.groups);await p.close();
}}finally{await browser.close()}
