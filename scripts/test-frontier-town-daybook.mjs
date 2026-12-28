import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {LifePanel,PeoplePanel,WorldMap} from './Town';
import {townDaybook,actualNextRoutine,daybookWhen} from './townDaybook';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {addressKey,residentsAt,residentRoutine,dayAt} from './world';
import {roomKey,yardRooms} from './plot';
import {HOUSEHOLD_BED} from './household';
import {WORKSTATIONS} from './artisanOrders';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const here={world:'bellreach',x:0,y:0},far={world:'bellreach',x:1,y:0};
const home=s=>s.workshop[addressKey(s.location)];
const person=(s,role)=>townDaybook(s,s.location).residents.find(p=>p.resident.role===role);
function step(s,a){const n=play(s,a);check(n!==s,'step '+JSON.stringify(a));return n}
const clock=(s,time)=>({...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}});
function make(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);s.location=here;s.knownTowns[addressKey(here)]=here;s.knownTowns[addressKey(far)]=far;
 s=clock(s,8);s.workshop[addressKey(here)]={level:2,planted:[]};
 for(const good of Object.keys(s.goods))s.goods[good]=80;
 for(const cell of [6,7,8,11,12,13,16,17,18])s=step(s,{type:'plot',cell,piece:0});
 for(const [cell,piece] of [[6,HOUSEHOLD_BED],[8,WORKSTATIONS.ration]])s=step(s,{type:'plot',cell,piece});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=step(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 s=step(s,{type:'yard-room',room:roomKey(yardRooms(home(s))[0]),name:'旅人の部屋',purpose:'guest',roof:2});
 s=step(s,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});
 s=step(s,{type:'edge-wall',cell:6,direction:-5,operation:'window',material:2});
 const host=residentsAt(here)[0];for(let day=1;day<=4;day++){s=clock(s,day*24+8);s=step(s,{type:'social',id:host.id,verb:'talk'});}
 s=step(s,{type:'resident-wish',id:host.id,operation:'promise',revision:s.revision});s.goods.ration=0;
 return s;
}
const original=make('daybook-model');
const r=person(original,'host');
check(r.wish==='pending'&&r.missing.length===1&&r.action.type==='life'&&r.action.target==='craft','real missing material routes craft');
for(const address of [here,far])for(const resident of residentsAt(address))for(let h=0;h<24;h++){
 const n=actualNextRoutine(resident,h);
 const signature=t=>{const r=residentRoutine(resident,t);return JSON.stringify([r.working,r.present,r.activity])};
 check(n>h&&n<=h+24&&signature(n)!==signature(h)&&Array.from({length:n-h-1},(_,i)=>h+i+1).every(t=>signature(t)===signature(h)),'next phase reflects actual routine');
}
const reader=residentsAt(here).find(r=>r.role==='reader');
check(actualNextRoutine(reader,18)===19&&actualNextRoutine(reader,19)===20&&actualNextRoutine(reader,23)===25,'reader meal and midnight');
check(daybookWhen(23,24)[1]==='Tomorrow 00:00','day boundary copy');
let s=step(original,{type:'craft',recipe:'ration'});s=step(s,{type:'craft',recipe:'ration'});s=step(s,{type:'craft',recipe:'ration'});
check(person(s,'host').priority==='deliver'&&person(s,'host').action.target==='wish','ready quote links actual wish');
const host=residentsAt(here)[0];s=step(s,{type:'resident-wish',id:host.id,operation:'deliver',revision:s.revision});
s=clock(s,132);
const model=t=>townDaybook(t,t.location);
check(model(s).fulfilled===1&&model(s).ledger.units>=2&&person(s,'host').priority==='tour','actual worksheet and visitor readiness');
const remote=townDaybook(s,far);check(!remote.local&&remote.fulfilled===0&&remote.residents[0].resident.id!==host.id&&remote.ledger.units===0,'separate remote data');
check(saveAdventure(s,null)==='saved','save');const restored=loadAdventures().find(x=>x.id===s.id);
check(model(restored).fulfilled===1&&person(restored,'host').priority==='tour','restored exact guide');deleteAdventure(s.id);
let current=make('daybook-ui'),view='people',destination,mapDestination,locale=0;
const root=createRoot(document.querySelector('main'));
function render(){
 const t=v=>v[locale]??v[0];
 const send=a=>{const old=current;current=play(current,a);render();return old!==current};
 root.render(<><button id="return-guide" onClick={()=>{view='people';render()}}>Guide</button>
 {view==='people'?<PeoplePanel state={current} send={send} t={t} startGuide showLife={d=>{destination=d;view='life';render()}} showMap={a=>{mapDestination=a;view='map';render()}}/>:
 view==='life'?<LifePanel state={current} send={send} t={t} destination={destination} lesson={()=>{}}/>:
 <WorldMap state={current} send={send} t={t} destination={mapDestination}/>}</>);
}
window.model=()=>({location:current.location,goods:current.goods,guide:townDaybook(current,here),time:current.time});
window.setMeal=()=>{current=clock(current,132);render()};
window.language=n=>{locale=n;render()};
window.reload=()=>{const prev=loadAdventures().find(x=>x.id===current.id);check(saveAdventure(current,prev?.revision??null)==='saved','ui save');current=loadAdventures().find(x=>x.id===current.id);render()};
window.field=()=>{current=step(current,{type:'enter'});render()};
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
 await p.locator('[data-town-daybook]').waitFor();
 const portraits=await p.locator('[data-town-daybook] .sa-resident-portrait').evaluateAll(async els=>Promise.all(els.map(async el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.slice(5,-2);await img.decode();return [img.naturalWidth,el.getBoundingClientRect().width];})));
 assert.equal(portraits.length,7);assert.ok(portraits.every(([w,d])=>w>0&&d>0));
 assert.equal(await p.locator('[data-daybook-person="host"]').getAttribute('data-daybook-priority'),'prepare');
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('#return-guide').evaluate(el=>{el.style.display='none'});await p.screenshot({path:process.env.SHOTS+'/daybook-'+width+'.jpg',type:'jpeg'});await p.locator('[data-daybook-detail]').screenshot({path:process.env.SHOTS+'/daybook-detail-'+width+'.jpg',type:'jpeg'});await p.locator('#return-guide').evaluate(el=>{el.style.display=''});}
 await p.locator('[data-daybook-person="reader"]').tap();await p.locator('[data-daybook-detail="reader"]').waitFor();
 await p.locator('[data-daybook-person="host"]').tap();await p.locator('[data-daybook-route="host"]').tap();
 await p.getByRole('button',{name:'弁当を作る',exact:false}).tap();
 await p.getByRole('button',{name:'弁当を作る',exact:false}).tap();
 await p.getByRole('button',{name:'弁当を作る',exact:false}).tap();
 await p.locator('#return-guide').tap();
 assert.equal(await p.locator('[data-daybook-person="host"]').getAttribute('data-daybook-priority'),'deliver');
 await p.locator('[data-daybook-route="host"]').tap();
 await p.locator('[data-wish-deliver]').waitFor();
 await p.locator('[data-wish-deliver]').tap();await p.locator('[data-wish-complete]').waitFor();
 await p.getByRole('button',{name:'町の手帳',exact:true}).tap();
 await p.evaluate(()=>window.setMeal());
 await p.locator('[data-daybook-person="host"][data-daybook-priority="tour"]').waitFor();
 await p.locator('[data-daybook-route="host"]').tap();
 await p.locator('[data-home-visit-panel][open]').waitFor();
 await p.locator('[data-home-visit-invite="guest"]').tap();await p.locator('[data-home-visit-complete="guest"]').waitFor();
 await p.locator('#return-guide').tap();
 await p.locator('[data-daybook-ledger]').tap();await p.locator('[data-facility-ledger][open]').waitFor();
 assert.ok(await p.locator('[data-ledger-facility="workshop"]').count());
 await p.locator('#return-guide').tap();await p.evaluate(()=>window.reload());
 assert.equal(await p.locator('[data-daybook-visits]').innerText(),'1/3');
 await p.evaluate(()=>window.language(1));await p.getByRole('heading',{name:'Town daybook'}).waitFor();
 await p.evaluate(()=>window.language(2));await p.getByRole('heading',{name:'まちの てちょう'}).waitFor();
 await p.evaluate(()=>window.language(0));
 const before=(await p.evaluate(()=>window.model())).location;
 await p.locator('[data-daybook-town]').selectOption(JSON.stringify(['bellreach',1,0]));
 await p.locator('[data-daybook-remote]').waitFor();assert.equal(await p.locator('[data-daybook-route]').count(),0);
 assert.equal(await p.locator('[data-daybook-wishes]').innerText(),'0/6');
 await p.locator('[data-daybook-map]').tap();await p.locator('.sa-travel-screen').waitFor();
 assert.match(await p.locator('.sa-atlas-visit').innerText(),/水鏡港/);
 assert.deepEqual((await p.evaluate(()=>window.model())).location,before);
 await p.locator('#return-guide').tap();await p.evaluate(()=>window.field());await p.locator('[data-daybook-remote]').waitFor();
 assert.equal(await p.locator('[data-daybook-route]').count(),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('Town daybook '+width+'x'+height+' passed');
}}finally{await browser.close();}
