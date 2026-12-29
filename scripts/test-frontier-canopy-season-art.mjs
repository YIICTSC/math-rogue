import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';
import {RegionExpeditionView} from './RegionExpedition';
import {adventureTransition as play} from './engine';import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt} from './world';import {validRegionState,canopyBridgeOpen,canopyRoute} from './expeditionRegions';import {seasonAt,SEASONS} from './journeyContent';
const root=createRoot(document.querySelector('main'));
let s;const check=(v,m)=>{if(!v)throw Error(m)};
window.init=(season,locale)=>{let location;for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++){const p={world:ACADEMY_WORLD,x,y};if(townAt(p).biome==='grove')location=p}
 // An explicitly marked visual QA clock fixture, not the fresh UI journey.
 s=startAdventure({...defaultCharacter(),name:'Season art QA',portrait:'f1'},'canopy-season-art');s.location=location;s.knownTowns[addressKey(location)]={...location};s.homeGate={...location};s.frontier.anchor={...location};
 s.time=(28+season*7)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;
 s=play(s,{type:'region-enter',kind:'canopy'});check(validRegionState(s),'valid seasonal entry');check(seasonAt(s.time)===SEASONS[season],'real season function');check(canopyRoute(s.regionExpedition.cell,49,canopyBridgeOpen(s,s.time))?.length,'thicket reachable');
 const send=a=>{s=play(s,a);render()};const render=()=>root.render(<RegionExpeditionView s={s} t={v=>v[locale]??v[0]} send={send}/>);render();};
`},resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height,locale] of [[568,320,1],[390,844,0],[844,390,2],[1200,850,0]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:true});page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort()});
 await page.goto('http://localhost/');for(const css of ['adventure','frontierLayout','regionExpedition'])await page.addStyleTag({path:dir+'/'+css+'.css'});await page.addScriptTag({content:outputFiles[0].text});
 for(const season of [0,1,2,3]){
  await page.evaluate(([season,locale])=>window.init(season,locale),[season,locale]);const v=page.locator('.sa-region-view[data-region="canopy"]');await v.waitFor();
  if(await v.getAttribute('data-region-rendered')!=='225')await page.locator('[data-region-overview]').tap();assert.equal(await v.getAttribute('data-region-rendered'),'225');
  const herb=page.locator('[data-region-prop="canopyherbbank"] image'),berry=page.locator('[data-region-prop="canopyautumnthicket"] image');
  const trees=page.locator('[data-region-prop="'+['canopyplum','canopywillow','canopymaple','spruce'][season]+'"] image');assert(await trees.count()>=4,'season-specific tree stands');
  if(season===2){assert.equal(await herb.count(),1);assert.equal(await berry.count(),1);for(const [el,name] of [[herb,'cx-000079.webp'],[berry,'cx-000080.webp']]){assert((await el.getAttribute('href')).endsWith(name));await el.evaluate(n=>{const im=new Image();im.src=n.href.baseVal;return im.decode()})}}
  else if(season===3){assert.equal(await herb.count(),0);assert.equal(await berry.count(),0);assert.equal(await page.locator('[data-canopy-habitat="herbs"]').count(),1);assert.equal(await page.locator('[data-canopy-bridge="closed"]').count(),2);}
  await page.locator('.sa-region-board image').evaluateAll(nodes=>Promise.all([...new Set(nodes.map(el=>el.href.baseVal))].map(src=>{const im=new Image();im.src=src;return im.decode()})));
  if(process.env.SHOTS&&[2,3].includes(season)&&[390,1200].includes(width)){mkdirSync(process.env.SHOTS,{recursive:true});await page.screenshot({path:process.env.SHOTS+'/canopy-'+(season===2?'autumn':'winter')+'-art-'+width+'.jpg',type:'jpeg',quality:86});}
 }
 assert.deepEqual(errors,[]);await page.close();console.log('PASS seasonal visual clock fixture, autumn actual herb and thicket atlas, winter dormancy, closed crossings',width,height);
}}finally{await browser.close()}
