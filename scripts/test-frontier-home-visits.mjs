import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {LifePanel} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {addressKey,residentsAt,townAt} from './world';
import {roomKey,yardRooms} from './plot';
import {HOUSEHOLD_BED,HOUSEHOLD_TABLE} from './household';
import {homeVisit,validHomeVisits,VISIT_KINDS} from './homeVisits';
import {WORKSTATIONS} from './artisanOrders';
import {standing} from './factions';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const home=s=>s.workshop[addressKey(s.location)];
function step(s,a){const n=play(s,a);check(n!==s,'step '+JSON.stringify(a));return n}
function clock(s,time){return {...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}}}
function setRoom(s,purpose,name){return step(s,{type:'yard-room',room:roomKey(yardRooms(home(s))[0]),purpose,name,roof:2})}
function make(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 const loc={world:'bellreach',x:0,y:0};s.location=loc;s.knownTowns[addressKey(loc)]=loc;
 s=clock(s,12);s.workshop[addressKey(s.location)]={level:2,planted:[]};s.gold=100;
 for(const good of Object.keys(s.goods))s.goods[good]=80;
 for(const cell of [6,7,8,11,12,13,16,17,18])s=step(s,{type:'plot',cell,piece:0});
 for(const [cell,piece] of [[6,HOUSEHOLD_BED],[16,HOUSEHOLD_TABLE],[13,32],[8,WORKSTATIONS.tonic]])s=step(s,{type:'plot',cell,piece});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=step(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 s=setRoom(s,'guest','旅人の部屋');
 check(!homeVisit(s,home(s),'guest').attraction,'sealed room cannot host');
 s=step(s,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});
 s=step(s,{type:'edge-wall',cell:6,direction:-5,operation:'window',material:2});
 // Actual independent daily conversations raise trust; no seeded friendship.
 for(let day=1;day<=2;day++){let h=12;for(const role of ['host','grower','smith']){
  const person=residentsAt(s.location).find(r=>r.role===role);
  s=clock(s,day*24+h++);s=step(s,{type:'social',id:person.id,verb:'talk'});
 }}
 return clock(s,84);
}
function act(s,kind){const v=homeVisit(s,home(s),kind);return {type:'home-visit',kind,town:addressKey(s.location),room:v.attraction?.room??'missing',resident:v.visitor.id,good:v.attraction?.good??'ration',revision:s.revision}}
let s=make('visits-model'),key=addressKey(s.location),base=s;
check(homeVisit(s,home(s),'guest').ready&&!homeVisit(s,home(s),'living').attraction,'purpose and actual bed');
check(homeVisit(s,home(s),'guest').visitor.name[0]==='ミナ','named actual local visitor');
const g=act(s,'guest');
const busy=clock(s,85);
check(!homeVisit(busy,home(busy),'guest').ready&&play(busy,act(busy,'guest'))===busy,'resident working');
check(play(s,{...g,town:'other'})===s&&play(s,{...g,resident:'fake'})===s&&play(s,{...g,good:'grain'})===s&&play(s,{...g,room:'0'})===s,'forged quote denied');
const missing={...s,goods:{...s.goods,ration:0}};
check(play(missing,g)===missing,'no materials no visit');
const sealed=step(s,{type:'edge-wall',cell:11,direction:-1,operation:'plain'});
check(!homeVisit(sealed,home(sealed),'guest').attraction&&play(sealed,g)===sealed,'actual door required');
const first=step(s,g);
check(first.goods.ration===s.goods.ration-1&&first.gold===s.gold&&first.time===s.time+1&&first.friends[g.resident].trust===s.friends[g.resident].trust+1&&standing(first,townAt(first.location).biome)===standing(s,townAt(s.location).biome)+1,'guest exact reward');
check(play(first,g)===first&&play(clock(first,108),act(clock(first,108),'guest')).revision===first.revision,'stale and later duplicates blocked');
s=clock(setRoom(first,'living','家族の食卓'),108);
check(home(s).visits.guest.roomName==='旅人の部屋'&&homeVisit(s,home(s),'living').ready,'past stamp survives material purpose change');
const chairless=step(s,{type:'plot',cell:13,piece:null});
check(!homeVisit(chairless,home(chairless),'living').attraction,'actual seat required');
const l=act(s,'living'),second=step(s,l);
check(second.goods.honey===s.goods.honey-1&&second.gold===s.gold&&second.friends[l.resident].trust===s.friends[l.resident].trust+1,'table exact stock and trust');
s=clock(setRoom(step(second,{type:'plot',cell:13,piece:null}),'workshop','薬の工房'),132);
check(!homeVisit(s,home(s),'workshop').attraction,'real activity required even with room');
s=step(s,{type:'craft',recipe:'tonic'});
check(s.facilityLedger[key].workshop.units>=1,'actual production ledger');
s=clock(s,156);
check(homeVisit(s,home(s),'workshop').ready,'real station and local production');
const w=act(s,'workshop'),third=step(s,w);
check(third.goods.tonic===s.goods.tonic-1&&third.gold===s.gold&&Object.keys(home(third).visits).length===3,'exact workshop and all stamps');
const removed=step(third,{type:'plot',cell:8,piece:null});
check(!homeVisit(removed,home(removed),'workshop').attraction&&home(removed).visits.workshop!==undefined,'old receipt survives renovation');
check(saveAdventure(removed,null)==='saved','save all');
const restored=loadAdventures().find(x=>x.id===removed.id);
check(Object.keys(home(restored).visits).length===3&&home(restored).visits.guest.roomName==='旅人の部屋','restored historical records');
check(!validHomeVisits({...home(restored).visits,guest:{...home(restored).visits.guest,time:restored.time+100}},restored.location,restored.time,restored),'future record rejected');
check(!validHomeVisits({...home(restored).visits,guest:{...home(restored).visits.guest,resident:'fake'}},restored.location,restored.time,restored),'wrong guest rejected');
check(!validHomeVisits({...home(restored).visits,guest:{...home(restored).visits.guest,good:'grain'}},restored.location,restored.time,restored),'wrong goods rejected');
const invalid=structuredClone(restored);invalid.friends[g.resident].trust=0;
check(saveAdventure(invalid,restored.revision)==='unavailable','record without friendship rejected');
const noProduction=structuredClone(restored);delete noProduction.facilityLedger[key].workshop;
check(saveAdventure(noProduction,restored.revision)==='unavailable','record without production rejected');
deleteAdventure(removed.id);
check(saveAdventure(base,null)==='saved'&&home(loadAdventures().find(x=>x.id===base.id)).visits===undefined,'legacy unchanged');deleteAdventure(base.id);
let current=make('visits-ui');
const root=createRoot(document.querySelector('main'));
function render(){root.render(<LifePanel state={current} t={v=>v[0]} send={a=>{const old=current;current=play(current,a);render();return old!==current}} lesson={()=>{}}/>)}
window.model=()=>({home:home(current),goods:current.goods,gold:current.gold});
window.living=()=>{current=clock(setRoom(current,'living','家族の食卓'),108);render()};
window.workshop=()=>{current=clock(setRoom(step(current,{type:'plot',cell:13,piece:null}),'workshop','薬の工房'),132);current=step(current,{type:'craft',recipe:'tonic'});current=clock(current,156);render()};
window.reload=()=>{const previous=loadAdventures().find(x=>x.id===current.id);check(saveAdventure(current,previous?.revision??null)==='saved','ui save');current=loadAdventures().find(x=>x.id===current.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
 return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.getByRole('button',{name:'住まい',exact:true}).tap();
 await p.locator('[data-home-visit-panel] summary').tap();
 await p.locator('[data-home-visit-invite="guest"]').waitFor();
 const portraits=await p.locator('[data-home-visit-panel] .sa-resident-portrait').evaluateAll(async els=>Promise.all(els.map(async el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.slice(5,-2);await img.decode();return [img.naturalWidth,el.getBoundingClientRect().width];})));
 assert.ok(portraits.every(([w,d])=>w>0&&d>0));
 const before=await p.evaluate(()=>window.model());
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-home-visit="guest"]').screenshot({path:process.env.SHOTS+'/visit-ready-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-home-visit-invite="guest"]').tap();
 await p.locator('[data-home-visit-complete="guest"]').waitFor();
 await p.evaluate(()=>window.living());await p.locator('[data-home-visit-invite="living"]').tap();await p.locator('[data-home-visit-complete="living"]').waitFor();
 await p.evaluate(()=>window.workshop());await p.locator('[data-home-visit-invite="workshop"]').tap();await p.locator('[data-home-visit-complete="workshop"]').waitFor();
 await p.evaluate(()=>window.reload());await p.locator('[data-home-visit-complete="workshop"]').waitFor();
 const after=await p.evaluate(()=>window.model());assert.equal(Object.keys(after.home.visits).length,3);assert.equal(after.gold,before.gold);
 if(process.env.SHOTS){await p.locator('[data-home-visit-panel]').screenshot({path:process.env.SHOTS+'/visit-album-'+width+'.jpg',type:'jpeg'});}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('Home visits '+width+'x'+height+' passed');
}}finally{await browser.close();}
