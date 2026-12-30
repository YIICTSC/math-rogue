import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
const root=process.env.FRONTIER_ROOT??process.cwd(),dir=resolve(root,'src/mini-games/school-trpg/adventure');
const req=createRequire(resolve(root,'package.json')), {build}=await import(pathToFileURL(req.resolve('esbuild'))),{chromium}=req('playwright');
const atlasSource=new Map(),metadata={},seen=new Set(),knownSha=new Map();
const {outputFiles:catalogOutput}=await build({entryPoints:[resolve(dir,'heroActionArt.ts')],bundle:true,write:false,format:'esm'});
const {HERO_ACTION_ATLASES}=await import('data:text/javascript;base64,'+Buffer.from(catalogOutput[0].contents).toString('base64'));
for(const [id,actions] of Object.entries(HERO_ACTION_ATLASES))for(const [action,a] of Object.entries(actions)){
 if(!['strike','cast','special','evade','hurt','down'].includes(action)||(process.env.SINGLE_ONLY==='1'&&a.frames.length!==1))continue;
 if(process.env.PORTRAITS&&!process.env.PORTRAITS.split(',').includes(id))continue;
 const key=id+'/'+action;assert(!seen.has(key),'duplicate logical record '+key);seen.add(key);
 assert(a.file==='sprites/frontier-quarter/hero-actions/'+id+'/'+action+'.webp','wrong logical file '+key);
 const data=readFileSync(resolve(root,'public',a.file));assert.equal(createHash('sha256').update(data).digest('hex'),a.sha256,'exact source '+key);
 assert(!atlasSource.has('/'+a.file),'duplicate source URI '+a.file);
 if(a.frames.length===1){assert(!knownSha.has(a.sha256),'duplicate single-pose physical source '+key);knownSha.set(a.sha256,key);}
 atlasSource.set('/'+a.file,data);(metadata[id]??={})[action]=a;
}
assert(seen.size>0,'no matching registered hero action');
if(process.env.REQUIRE_ALL_SINGLE_POSES==='1'){assert.equal(seen.size,195);assert.equal([...atlasSource].length,195);assert.equal(knownSha.size,195);}
if(process.env.REQUIRE_ALL_HERO_ACTIONS==='1'){
 assert.equal(Object.keys(metadata).length,40);assert.equal(seen.size,240);
}
const {outputFiles}=await build({stdin:{resolveDir:dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {flushSync} from 'react-dom';
import {HeroActionSprite} from './HeroActionSprite';
import {HERO_ACTION_ATLASES,heroActionPlan} from './heroActionArt';
const hero={side:'hero',cell:1},foe={side:'foe',index:0,cell:2};
const xy=[{x:40,y:-20},{x:40,y:20},{x:-40,y:20},{x:-40,y:-20}];
const root=createRoot(document.querySelector('main'));window.decodes=[];
const NativeImage=window.Image;window.Image=function(...args){const img=new NativeImage(...args);img.addEventListener('load',()=>window.decodes.push([new URL(img.src).pathname,img.naturalWidth,img.naturalHeight]));return img};
window.run=(id,action,dir,revision)=>{
 const incoming=['evade','hurt','down'].includes(action),event={art:action==='cast'?'arcane':action==='special'?'cometfall':'slash',from:incoming?foe:hero,to:incoming?hero:foe,outcome:action==='evade'?'miss':'hit',hp:action==='evade'?undefined:action==='down'?-1:-2};
 const cue={revision,events:[event],delays:[0],duration:640,alliesAct:false,ending:action==='down'?{hp:1}:undefined};
 const point=p=>p.side==='hero'?{x:0,y:0}:xy[dir],hp=action==='down'?0:9;
 flushSync(()=>root.render(<div style={{position:'relative',width:400,height:300,background:'#384c45'}}><HeroActionSprite portrait={id} direction={0} motion={true} cue={cue} point={point} hp={hp}/></div>));
 return {clip:heroActionPlan(cue,0,point,hp)[0],atlas:HERO_ACTION_ATLASES[id][action]};
};
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:568,height:320},reducedMotion:'no-preference'});
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.route('**/*',r=>{const p=new URL(r.request().url()).pathname;if(p==='/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}.sa-quarter-hero{width:220px;height:220px;position:absolute;left:40px;top:20px}</style><main></main>'});if(atlasSource.has(p))return r.fulfill({body:atlasSource.get(p),contentType:'image/webp'});try{return r.fulfill({body:readFileSync(root+'/public'+p),contentType:'image/webp'})}catch{return r.abort()}});
 const origin=new Date(2026,0,1);await page.clock.install({time:origin});await page.clock.pauseAt(new Date(origin.getTime()+1000));await page.goto('http://localhost/');await page.addScriptTag({content:outputFiles[0].text});
 const hero=page.locator('.sa-quarter-hero');let rev=1,count=0;
 const until=async(fn,label)=>{for(let i=0;i<160;i++){if(await fn())return;await delay(20)}assert.fail(label)};
 for(const [id,actions] of Object.entries(metadata).filter(([id])=>!process.env.PORTRAITS||process.env.PORTRAITS.split(',').includes(id)))for(const action of Object.keys(actions))for(let d=0;d<4;d++){
  const {clip,atlas}=await page.evaluate(([id,a,d,r])=>window.run(id,a,d,r),[id,action,d,rev++]);
  assert.equal(clip.action,action);assert.equal(clip.facing,d);
  await until(()=>page.evaluate(a=>window.decodes.some(([p,w,h])=>p==='/'+a.file&&w===a.frames.length*a.cell&&h===4*a.cell),atlas),'native accepted image decode');
  const row=atlas.rows?.[d]??d,col=Math.min(atlas.frames.length-1,action==='down'?atlas.frames.length-1:action==='hurt'?1:2);
  const available=!atlas.directions||atlas.directions.includes(d);
  const wait=clip.start+32;await page.clock.runFor(wait);
  if(!available){
   assert.equal(await hero.getAttribute('data-hero-action'),null,'held direction must not display');
   assert.equal(await hero.getAttribute('viewBox'),`${d%2*256} ${Math.floor(d/2)*256} 256 256`,'held correct standing fallback');
   await page.clock.runFor(960);assert.equal(await hero.getAttribute('data-hero-action'),null);count++;console.log('HELD',id,action,['NE','SE','SW','NW'][d],atlas.sha256.slice(0,12));continue;
  }
  await until(async()=>await hero.getAttribute('data-hero-action')===action,'actual new atlas visible '+id+'/'+action+'/'+d);
  const check=async()=>{assert.equal(await hero.getAttribute('data-hero-action-frame'),String(col));assert.equal(await hero.getAttribute('data-hero-action-row'),String(row));assert.equal(await hero.locator('svg').getAttribute('viewBox'),`${col*atlas.cell} ${row*atlas.cell} ${atlas.cell} ${atlas.cell}`);assert.equal(await hero.locator('svg image').getAttribute('href'),'/'+atlas.file);assert.equal(await hero.locator('svg image').getAttribute('width'),String(atlas.frames.length*atlas.cell));assert.equal(await hero.locator('svg image').getAttribute('height'),String(4*atlas.cell));assert(Math.abs(Number(await hero.locator('svg').getAttribute('x'))+(atlas.feet[row][col][0]-atlas.standingFeet[d][0])*256)<.001);assert(Math.abs(Number(await hero.locator('svg').getAttribute('y'))+(atlas.feet[row][col][1]-atlas.standingFeet[d][1])*256)<.001)};
  await check();await page.clock.runFor(Math.floor((clip.end-wait)/2));await check();
  if(process.env.SHOTS&&(!process.env.SHOT_PORTRAITS||process.env.SHOT_PORTRAITS.split(',').includes(id))){mkdirSync(process.env.SHOTS,{recursive:true});await page.screenshot({path:resolve(process.env.SHOTS,id+'-'+action+'-'+d+'.png')})}
  await page.clock.runFor(960);await until(async()=>await hero.getAttribute('data-hero-action')===null,'cue expires');assert.equal(await hero.locator('image').getAttribute('href'),'/sprites/frontier-quarter/'+id+'.webp');
  count++;console.log('PASS',id,action,['NE','SE','SW','NW'][d],atlas.sha256.slice(0,12));
 }
 assert.deepEqual(errs,[]);assert.equal(count,seen.size*4);console.log('PASS source-exact decoded fixed poses',count,'unique source records',seen.size);
}finally{await browser.close()}
