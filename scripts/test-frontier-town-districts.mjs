import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {TownOverview,PeoplePanel} from './Town';
import {townDistricts} from './TownDistrictView';
import {cityPeople} from './cityVenueModel';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {residentsAt,residentRoutine} from './world';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const clock=(s,time)=>({...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}});
let current=clock(startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'district-ui'),11),locale=0;
const addresses=[current.location,{world:'bellreach',x:1,y:0}];
for(const address of addresses)for(let h=0;h<24;h++){
 const s={...clock(current,h),location:address},all=townDistricts(s).flatMap(g=>g.people.map(p=>({...p,place:g.id})));
 check(all.length===6&&new Set(all.map(p=>p.resident.id)).size===6,'six unique');
 for(const p of all){
 const r=residentRoutine(p.resident,h);
 check(p.available===r.present,'availability exact');
 check(p.place===cityPeople(s).find(a=>a.resident.id===p.resident.id).place,'same actual city location');
 if(r.working&&p.resident.role==='host')check(p.place==='inn'&&r.activity[0]==='月灯りの宿','host works at inn');
 if(r.working&&p.resident.role==='broker')check(p.place==='market'&&r.activity[0]==='交易所','broker works at trading post');
 }
}
const host=residentsAt(current.location)[0];
check(townDistricts({...current,followers:[host.id]}).find(g=>g.id==='party').people[0].resident.id===host.id,'follower separated');
const root=createRoot(document.querySelector('main'));let view='town';
function render(){
 const t=v=>v[locale]??v[0],send=a=>{const old=current;current=play(current,a);render();return old!==current};
 root.render(<>{view==='town'?<TownOverview state={current} send={send} t={t} declare={()=>{}} showMap={()=>{}} showRoutes={()=>{}} showField={()=>{}} showResidents={()=>{view='people';render()}}/>:<PeoplePanel state={current} send={send} t={t} startDistricts/>}</>)
}
window.model=()=>({location:current.location,time:current.time,host:current.friends[host.id],revision:current.revision});
window.reload=()=>{const old=loadAdventures().find(x=>x.id===current.id);check(saveAdventure(current,old?.revision??null)==='saved','save');current=loadAdventures().find(x=>x.id===current.id);render()};
window.language=n=>{locale=n;render()};window.night=()=>{current=clock(current,3);render()};render();
`},bundle:true,write:false,loader:{'.css':'empty'},jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}button{padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main" data-town-view="true"></main></div>'});
 return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addStyleTag({path:dir+'/townPlaza.css'});await p.addStyleTag({path:dir+'/cityField.css'});await p.addScriptTag({content:outputFiles[0].text});

 await p.locator('[data-city-at-gate="0"]').waitFor();assert.equal(await p.locator('.sa-town-hub').count(),0);
 const stage=await p.locator('.sa-city-stage').boundingBox();
 const gate=await p.locator('[data-city-at-gate="0"]').boundingBox();
 assert(stage&&stage.height>120&&stage.width>120,'Real walkable city field is visible before the district transition');
 console.log('District entry geometry',width,height,JSON.stringify({gate,stage}));
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/town-gate-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-plaza-back]').tap();
 await p.locator('[data-town-visit]').tap();await p.locator('[data-town-districts]').waitFor();
 assert.equal(await p.locator('[data-district-resident]').count(),6);
 assert.equal(await p.locator('[data-town-district="inn"] [data-district-resident="host"]').count(),1);
 const before=await p.evaluate(()=>window.model());
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.screenshot({path:process.env.SHOTS+'/town-districts-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-district-resident="host"]').tap();await p.locator('[data-resident-talk]').waitFor();assert.deepEqual(await p.evaluate(()=>window.model()),before);
 await p.locator('[data-resident-talk]').tap();assert.equal((await p.evaluate(()=>window.model())).time,12);assert.ok((await p.evaluate(()=>window.model())).host.trust>=1);
 await p.getByRole('button',{name:'町の地区',exact:true}).tap();
 assert.equal(await p.locator('[data-town-district="dining"] [data-district-resident]').count(),5);assert.equal(await p.locator('[data-town-district="market"] [data-district-resident="broker"]').count(),1);
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/town-dining-'+width+'.jpg',type:'jpeg'});
 await p.evaluate(()=>window.reload());assert.equal(await p.locator('[data-town-district="dining"] [data-district-resident]').count(),5);assert.equal(await p.locator('[data-town-district="market"] [data-district-resident="broker"]').count(),1);
 await p.evaluate(()=>window.language(1));await p.getByRole('heading',{name:'Visit the town'}).waitFor();
 await p.evaluate(()=>window.language(2));await p.getByRole('heading',{name:'まちを たずねる'}).waitFor();
 await p.evaluate(()=>window.language(0));await p.evaluate(()=>window.night());
 assert.equal(await p.locator('[data-town-district="homes"] button:disabled').count(),6);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('Town districts '+width+'x'+height+' passed');
}}finally{await browser.close();}
