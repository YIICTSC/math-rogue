import './frontier-webp.mjs';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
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
let s,key=0;const root=createRoot(document.querySelector('.sa-app')),t=v=>v[1]??v[0];
const onMusicScene=()=>{};
function fresh(x=0,y=0){const a=startAdventure({...defaultCharacter(),name:'Town entry proof',portrait:'f1',deathRule:'return-town'},'town-entry');a.location={world:ACADEMY_WORLD,x,y};a.knownTowns={[addressKey(a.location)]:a.location};a.homeGate={...a.location};a.frontier.anchor={...a.location};a.time=9;a.lastMealAt=9;a.frontier.hydration=9;a.gold=1000;a.goods.ration=10;return a;}
function render(){root.render(<AdventurePlay key={key} state={s} t={t} send={send} onMusicScene={onMusicScene} language="ENGLISH" mode="ADDITION" back={()=>{}} saveResult="saved" retrySave={()=>{}}/>)}
function send(a){const previous=s;s=play(s,a);if(s===previous)return false;if(saveAdventure(s,previous.revision)!=='saved')throw Error('save');render();return true}
window.reset=(x=0,y=0)=>{localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY);s=fresh(x,y);saveAdventure(s,null);key++;render()};
window.snapshot=()=>JSON.stringify(s);
window.address=()=>s.location;
window.reloadOld=()=>{s=loadAdventures()[0];key++;render()};
window.path=(x,y,id)=>{const map=cityLayout(s.location);return cityRoute(map,{x,y},map.sites.find(a=>a.id===id).door)};
window.gates=()=>{let count=0;for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++){const map=cityLayout({...s.location,x,y});for(let d=0;d<4;d++){const gate=cityEntryGate(d);if(!map.can(gate)||!cityRoute(map,gate,{x:0,y:0}).length)throw Error('impassable gate');count++}}return count};
window.reset();
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{for(const [width,height,direction] of [[390,844,0],[844,390,1],[568,320,2],[1200,850,3]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
 await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
 await p.goto('http://localhost/');
 for(const css of ['adventure.css','frontierLayout.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css','townPlaza.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
 await p.addScriptTag({content:outputFiles[0].text});
 assert.equal(await p.evaluate(()=>window.gates()),324);
 const gate=['0,12','-12,0','0,-12','12,0'];
 const pos=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
 const checkGate=async d=>{await p.locator('[data-city-position='+JSON.stringify(gate[d])+']').waitFor();assert.equal(await p.locator('[data-city-hero-face]').getAttribute('data-city-hero-face'),String(d));assert.equal(await p.locator('.sa-town-hub').count(),0);assert.equal(await p.locator('[data-city-square]').count(),0);assert(await p.locator('[data-city-gate='+JSON.stringify(String(d))+']').count());assert(await p.locator('[data-city-road-exit]').isVisible());};
 await checkGate(0);const old=await p.evaluate(()=>window.snapshot());
 await p.locator('[data-city-step="0"]').tap();assert.equal(await pos(),'0,11');
 assert.equal(await p.evaluate(()=>window.snapshot()),old,'local walking must not mutate legacy save');
 await p.locator('[data-plaza-back]').tap();await p.locator('.sa-town-hub').waitFor();
 await p.locator('[data-enter-city]').tap();assert.equal(await pos(),'0,11','manual info menu must return to the same tile');
 await p.locator('[data-city-road-exit]').tap();
 if(direction===1){await p.getByRole('button',{name:'Roads and notes'}).tap();await p.getByRole('button',{name:/^East · /}).tap();}
 else if(direction===3){await p.locator('[data-open-continent]').tap();await p.locator('[data-continent-step='+JSON.stringify(String(direction))+']').tap();}
 else await p.locator('[data-road-step='+JSON.stringify(String(direction))+']').tap();
 const history=await p.evaluate(()=>window.address());const [dx,dy]=[[0,-1],[1,0],[0,1],[-1,0]][direction];assert.deepEqual({x:history.x,y:history.y},{x:dx,y:dy});
 if(await p.locator('[data-trail]').isVisible()){
  if(direction===2){await p.getByRole('button',{name:'Town life',exact:true}).tap();await p.getByRole('button',{name:'Map',exact:true}).tap();await p.locator('[data-trail]').waitFor();}
  await p.locator('[data-leave-trail]').tap();
 }
 await checkGate(direction);
 if(width===568){const hero=await p.locator('[data-city-hero-face]').boundingBox(),guide=await p.locator('.sa-city-guide').boundingBox();assert(hero&&guide&&hero.x+hero.width<=guide.x,'compact guide covers the centred hero');assert(await p.locator('[data-city-arrival-hint]').isVisible());}
 if(shots){await p.locator('svg.sa-city-map image').evaluateAll(images=>Promise.all(images.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode().catch(()=>{})})));await p.screenshot({path:shots+'/arrival-'+width+'x'+height+'.jpg',type:'jpeg',quality:88});}
 const [x,y]=gate[direction].split(',').map(Number),path=await p.evaluate(([x,y])=>window.path(x,y,'market'),[x,y]);assert(path.length>5);
 const walkSave=await p.evaluate(()=>window.snapshot());
 await p.locator('[data-city-guide]').selectOption('market');
 assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),String(path.length-1));
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);await p.locator('[data-city-position='+JSON.stringify(b.x+','+b.y)+']').waitFor();}
 assert.equal(await p.evaluate(()=>window.snapshot()),walkSave);
 assert.equal(await p.locator('[data-city-venue="market"]').count(),1);
 if(await p.locator('[data-city-venue="market"]').isEnabled()){await p.locator('[data-city-venue="market"]').tap();await p.locator('[data-city-interior="market"]').waitFor();await p.locator('[data-interior-exit]').tap();assert.equal(await pos(),path.at(-1).x+','+path.at(-1).y);}
 // Old saved adventures reopen at a real entrance, not the activity picker.
 const beforeResume=await p.evaluate(()=>window.snapshot());await p.evaluate(()=>window.reloadOld());await checkGate(0);assert.equal(await p.evaluate(()=>window.snapshot()),beforeResume);
 await p.locator('[data-city-road-exit]').tap();await p.getByRole('button',{name:'Cross into another realm'}).tap();await p.getByLabel('World code').fill('town-proof-'+width);await p.getByRole('button',{name:'Cross',exact:true}).tap();await checkGate(0);
 await p.locator('[data-city-road-exit]').tap();await p.getByRole('button',{name:'Cross into another realm'}).tap();await p.getByRole('button',{name:/^Return to your home base/}).tap();await checkGate(0);
 assert.deepEqual(errors,[]);await p.close();
 console.log('PASS town entrance, road arrival including event, walking to real service, menu return, legacy resume and realm/home portals',width,height,direction);
}}finally{await browser.close();}
