import './frontier-webp.mjs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {ACADEMY_WORLD,addressKey} from './world';
import {festivalOffer} from './festival';
const root=createRoot(document.querySelector('main'));
let s;
const send=a=>{const n=play(s,a);const ok=n!==s;s=n;draw();return ok};
function draw(){root.render(<WorldMap state={s} send={send} t={v=>v[0]}/>)}
window.reset=(x,y)=>{s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'festival-plaza');s.location={world:ACADEMY_WORLD,x,y};s.homeGate={...s.location};s.frontier.anchor={...s.location};s.knownTowns[addressKey(s.location)]={...s.location};s.time=12;s.lastMealAt=12;for(const k of Object.keys(s.goods))s.goods[k]=12;draw()};
window.at=time=>{s={...s,time,lastMealAt:time};draw()};
window.offer=()=>festivalOffer(s.location,s.time);
window.wallet=()=>[s.gold,s.time,s.festivalHistory??{}];
window.reset(0,0);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height,x,y] of [[568,320,0,0],[390,844,-1,0],[844,390,1,0],[1200,850,0,-1]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(10000);
  const err=[];p.on('pageerror',e=>err.push(e.message));
  await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;if(f==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(f)?r.fulfill({path:f}):r.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});await p.evaluate(([x,y])=>window.reset(x,y),[x,y]);
  await p.locator('[data-enter-trail]').tap();await p.locator('[data-visit-plaza]').tap();
  const plaza=p.locator('[data-plaza="square"]'),arch=p.locator('[data-festival-arch]');await arch.waitFor();
  const initial=await p.evaluate(()=>window.wallet());
  assert.equal(await arch.locator('image').getAttribute('href'),'/sprites/frontier-quarter/codex/webp/codex/cx-000009.webp');
  await plaza.evaluate(svg=>Promise.all([...svg.querySelectorAll('image')].map(el=>{const i=new Image();i.src=el.href.baseVal;return i.decode().catch(e=>{throw Error(i.src+': '+e.message)});})));
  assert.equal(await p.locator('[data-festival-plaza]').count(),1);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  if(process.env.SHOTS&&[390,1200].includes(width)){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/festival-plaza-'+width+'.jpg',type:'jpeg',quality:88});}
  await p.locator('[data-festival-plaza]').tap();await p.locator('[data-plaza="market"]').waitFor();await p.locator('[data-festival-sale]').waitFor();
  assert.deepEqual(await p.evaluate(()=>window.wallet()),initial,'fair visit must not spend or advance time');
  await p.locator('[data-plaza-back]').tap();await plaza.waitFor();
  await p.evaluate(()=>window.at(48));await arch.waitFor({state:'detached'});assert.equal(await p.locator('[data-festival-plaza]').count(),0);
  await p.locator('[data-market-stall]').tap();await p.locator('[data-plaza="market"]').waitFor();assert.deepEqual(err,[]);
  await p.close();console.log('PASS actual plaza festival art, market entrance and closed day',width,height);
 }
}finally{await browser.close()}
