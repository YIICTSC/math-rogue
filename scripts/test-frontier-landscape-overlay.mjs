import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
console.log('Compiling actual AdventurePlay');
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import AdventurePlay from './Play';
import {cityEntryGate,cityLayout,cityRoute} from './cityLayout';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,atOffset,townAt} from './world';
import {saveAdventure,loadAdventures} from './save';
import { SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY } from '../schoolTrpgSave';
let s,key=0;const root=createRoot(document.querySelector('.sa-app')),t=v=>v[lang]??v[0];let lang=0;
const onMusicScene=()=>{};
function fresh(x=0,y=0){const a=startAdventure({...defaultCharacter(),name:'Town entry proof',portrait:'f1',deathRule:'return-town'},'town-entry');a.location={world:ACADEMY_WORLD,x,y};a.knownTowns={[addressKey(a.location)]:a.location};a.homeGate={...a.location};a.frontier.anchor={...a.location};a.time=9;a.lastMealAt=9;a.frontier.hydration=9;a.gold=1000;a.goods.ration=10;return a;}
function render(){root.render(<AdventurePlay key={key} state={s} t={t} send={send} onMusicScene={onMusicScene} language="ENGLISH" mode="ADDITION" back={()=>{}} saveResult="saved" retrySave={()=>{}}/>)}
function send(a){const previous=s;s=play(s,a);if(s===previous)return false;if(saveAdventure(s,previous.revision)!=='saved')throw Error('save');render();return true}
window.reset=(x=0,y=0)=>{localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY);s=fresh(x,y);saveAdventure(s,null);key++;render()};
window.snapshot=()=>JSON.stringify(s);window.locale=l=>{lang=l;render()};
window.address=()=>s.location;
window.reloadOld=()=>{s=loadAdventures()[0];key++;render()};
window.path=(x,y,id)=>{const map=cityLayout(s.location);return cityRoute(map,{x,y},map.sites.find(a=>a.id===id).door)};
window.gates=()=>{let count=0;for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){const map=cityLayout({...s.location,x,y});for(let d=0;d<4;d++){const gate=cityEntryGate(d);if(!map.can(gate)||!cityRoute(map,gate,{x:0,y:0}).length)throw Error('impassable gate');count++}}return count};
window.reset();
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});

console.log('Opening browser');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
for(const [width,height,lang] of [[568,320,1],[844,390,0],[932,430,2],[896,414,0],[390,844,0],[1200,850,1]].filter(([w])=>!process.env.WIDTH||+process.env.WIDTH===w)){
 console.log('Testing viewport',width,height,lang);
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
 await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
 await p.goto('http://localhost/');
 for(const css of ['adventure.css','frontierLayout.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css','townPlaza.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
 await p.addScriptTag({content:outputFiles[0].text});await p.evaluate(l=>window.locale(l),lang);
 const safe=width===932?[54,42,16]:width===896?[42,54,16]:[0,0,0];
 if(safe[0]){await p.addStyleTag({content:'.sa-playing{--walk-safe-left:'+safe[0]+'px!important;--walk-safe-right:'+safe[1]+'px!important;--walk-safe-bottom:'+safe[2]+'px!important}'});}
 const landscape=width>height&&height<=540;
 const size=async sel=>p.locator(sel).boundingBox();
 const assertTap=async sel=>{const nodes=p.locator(sel);for(let i=0;i<await nodes.count();i++){const n=nodes.nth(i);if(!await n.isVisible()||!await n.isEnabled())continue;const hit=await n.evaluate(e=>{const b=e.getBoundingClientRect();const hits=[.25,.5,.75].flatMap(x=>[.25,.5,.75].map(y=>{const n=document.elementFromPoint(b.x+b.width*x,b.y+b.height*y);return !!n&&e.contains(n)}));return [hits.every(Boolean),b.x,b.y,b.right,b.bottom]});assert(hit[0],sel+' '+i+' obscured '+hit);assert(hit[1]>=safe[0]-1&&hit[2]>=-1&&hit[3]<=width-safe[1]+1&&hit[4]<=height-safe[2]+1,sel+' outside safe area '+hit);}};
 const check=async(stage,label)=>{const box=await size(stage);assert(box,label+' stage missing');if(landscape){assert(box.width>=width*.98&&box.height>=height*.97,label+' map not full screen '+JSON.stringify(box));assert.equal(Math.round(box.x),0);assert.equal(Math.round(box.y),0);if(safe[0]){const pad=await size('.sa-field-pad');assert(pad&&pad.x>=safe[0]-1&&pad.y+pad.height<=height-safe[2]+1,'safe area pad');}const hud=await size('.sa-status'),nav=await size('.sa-nav');assert(hud.y>=0&&hud.y+hud.height<=height&&nav.y>=hud.y+hud.height-1&&nav.y+nav.height<height/2);await assertTap('.sa-status>button,.sa-nav>button,.sa-feed>button');}
  console.log('PASS board',label,width,height,Math.round(box.width),Math.round(box.height));if(shots){await p.screenshot({path:shots+'/'+label+'-'+width+'.png'});}
 };
 await p.locator('[data-city-position="0,12"]').waitFor();await check('.sa-city-map','city-gate');await assertTap('.sa-city-head>button,.sa-field-pad button,[data-city-guide]');
 const state=await p.evaluate(()=>window.snapshot());await p.locator('[data-city-step="0"]').tap();await p.locator('[data-city-position="0,11"]').waitFor();assert.equal(await p.evaluate(()=>window.snapshot()),state);
 const path=await p.evaluate(()=>window.path(0,11,'market'));await p.locator('[data-city-guide]').selectOption('market');
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position='+JSON.stringify(b.x+','+b.y)+']').waitFor();}
 await check('.sa-city-map','city-market');await assertTap('[data-city-enter]');if(landscape){const hero=await size('[data-city-hero-face]'),guide=await size('.sa-city-guide');assert(hero&&guide&&hero.x+hero.width<=guide.x+2,'city hero covered by side rail');}await p.locator('[data-city-enter]').tap();await p.locator('[data-city-interior="market"]').waitFor();await check('.sa-interior-map','interior');await assertTap('[data-interior-exit],.sa-interior-pad button');
 await p.locator('[data-interior-exit]').tap();await p.locator('[data-city-position]').waitFor();
 await p.locator('.sa-nav button').nth(1).tap();await p.locator('[data-map-city]').waitFor();const stage=await p.locator('.sa-travel-screen').count();assert(stage);
 assert.equal(await p.locator('.sa-main').evaluate(e=>getComputedStyle(e).position)==='absolute',false,'ordinary menu layout not overlay');
 await p.locator('[data-enter-trail]').tap();await p.locator('[data-trail]').waitFor();
 await check('.sa-trail-map','trail');await assertTap('[data-leave-trail],.sa-trail-tools button,[data-trail-move], [data-trail-details-toggle], [data-trail-destination], [data-trail-follow]');
 await p.locator('[data-trail-details-toggle]').tap();await p.locator('[data-trail-actions][data-trail-details-expanded=true]').waitFor();await assertTap('[data-leave-trail],[data-trail-details-toggle]');await p.locator('[data-trail-details-toggle]').tap();await p.locator('[data-leave-trail]').tap();
 await p.locator('.sa-nav button').first().tap();await p.locator('[data-city-position]').waitFor();await check('.sa-city-map','city-return');assert.deepEqual(errors,[]);await p.close();
}
}finally{await browser.close()}
