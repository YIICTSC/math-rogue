import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {TownOverview,LifePanel} from './Town';
import {cityLayout,cityRoute,cityEntryGate,cityUtilitySites,cityUtilityNear} from './cityLayout';
import {cityPeople,cityVenueState,cityFacilityService,cityFacilityKind,cityFacilityName,cityVenueTitle,cityInteriorLayout,interiorNeighbor,interiorRoute,INTERIOR_ENTRY} from './cityVenueModel';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {ACADEMY_WORLD,townAt,addressKey,residentsAt,dayAt} from './world';
import {BIOMES} from './content';
import {workshopYield} from './life';
import {saveAdventure,loadAdventures} from './save';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
const towns=[[0,0],[-1,0],[1,0],[0,1],[0,-1],[1,-1]],ids=['inn','market','dining','site-0','site-1','site-2','site-3'];
function fresh(x,y,h){const s=startAdventure({...defaultCharacter(),name:'City service liaison',portrait:'f1'},'service-fixture');s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};s.time=h;s.lastMealAt=h;s.frontier.hydration=h-1;s.gold=160;s.goods.herb=6;s.goods.grain=3;s.goods.ore=4;s.goods.ration=4;s.goods.timber=4;return s}
let s,lang=1,key=0,old=false,lessonCalls=0;const t=v=>v[lang]??v[0];
const lesson=()=>{lessonCalls++;render()};
function render(){root.render(old?<LifePanel key={key} state={s} t={t} send={send} lesson={lesson}/>:<TownOverview key={key} state={s} t={t} send={send} lesson={lesson} declare={()=>{}} showMap={()=>{}} showRoutes={()=>{}} showField={()=>{}}/>)}
function send(a){const p=s;s=play(s,a);if(s===p)return false;if(saveAdventure(s,p.revision)!=='saved')throw Error('save failed');render();return true}
window.reset=(x,y,h,l,civic=false)=>{localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY);s=fresh(x,y,h);if(civic){const person=role=>residentsAt(s.location).find(r=>r.role===role);s.communityCoops={[addressKey(s.location)]:{days:3,lastSupport:3,members:[person('host').id,person('broker').id],issued:3,redeemed:0,publicProject:{kind:'pantry',stages:[{at:58,resident:person('broker').id},{at:82,resident:person('grower').id},{at:106,resident:person('host').id}],openedAt:132}}}}lang=l;key++;old=false;lessonCalls=0;saveAdventure(s,null);render()};
window.data=()=>structuredClone(s);window.lessonCalls=()=>lessonCalls;window.reopen=()=>{s=loadAdventures()[0];key++;render()};window.legacy=()=>{old=true;key++;render()};
window.route=(from,id)=>{const map=cityLayout(s.location);return cityRoute(map,from,[...map.sites,...cityUtilitySites()].find(v=>v.id===id).door)};
window.civicModel=()=>{const rows=[];const oracle={academy:[3,0,1,2],grove:[0,3,2,1],coast:[1,0,3,2],alpine:[1,0,3,2],ember:[2,3,1,0],sky:[3,0,2,1]};const titles={academy:['紅茶の工房','時計広場の依頼所','青灯書庫','放課後の温室'],grove:['樹冠の工房','森番の依頼所','木橋の学舎','雨音の薬園'],coast:['浮き市の工房','白帆の旅支度所','岬の灯台研究所','窓辺の仕事処'],alpine:['雪棚の鍛冶場','稜線の遠征受付','山岳観測所','冬囲いの仕事所'],ember:['赤銅の炉','巡礼の旅支度所','水時計研究所','夕映えの仕事所'],sky:['月糸工房','空橋の遠征受付','真鍮の気象台','雲海の仕事処']};const serviceNames=[['工房','Workshop','こうぼう'],['依頼・旅支度','Commissions & supplies','いらい・たびじたく'],['学習・研究','Study & research','がくしゅう・けんきゅう'],['仕事受付','Work desk','しごと うけつけ']];for(const [x,y] of towns){const a=fresh(x,y,12),map=cityLayout(a.location),town=townAt(a.location);for(const [n,role] of ['smith','keeper','reader','grower'].entries()){const id='site-'+oracle[town.biome][n];const title=cityVenueTitle(a,id),service=cityFacilityName(a,id);if(cityFacilityKind(a,id)!==role||residentsAt(a.location).find(r=>r.role===role).site[0]!==BIOMES[town.biome].sites[oracle[town.biome][n]][0]||title[0]!==titles[town.biome][n]||title.length!==3||!title[1]||!title[2]||JSON.stringify(service)!==JSON.stringify(serviceNames[n]))throw Error('wrong named venue '+town.biome+role)}for(const u of cityUtilitySites()){if(map.can(u.point)||!map.can(u.door)||!cityUtilityNear(u.door,u.id))throw Error('wrong utility geometry '+u.id);for(let d=0;d<4;d++)if(!cityRoute(map,cityEntryGate(d),u.door).length)throw Error('unreachable utility '+u.id);rows.push({town:town.name[0],biome:town.biome,id:u.id,door:u.door,point:u.point});}}return rows};
window.venue=role=>ids.find(id=>cityFacilityService(s,id)===role);
window.staff=id=>cityVenueState(s,id).staff[0];
window.yield=()=>workshopYield(s,'tonic');
window.civicGuide=()=>cityPeople(s).find(r=>r.resident.role==='broker')?.place;
window.model=()=>{
 let count=0;const biomes=new Set();
 for(const [x,y] of towns){const seen=new Set(),a=fresh(x,y,0);biomes.add(townAt(a.location).biome);
  for(let h=0;h<24;h++)for(const id of ids){
   a.time=h;const q=cityVenueState(a,id),service=cityFacilityService(a,id),room=cityInteriorLayout(a,id),map=cityLayout(a.location);
   if(!cityFacilityKind(a,id)||service&&service!==cityFacilityKind(a,id)||Boolean(service)!==q.open||!cityRoute(map,cityEntryGate(0),map.sites.find(v=>v.id===id).door).length)throw Error(JSON.stringify([x,y,h,id,service,q.open]));
   if(service){seen.add(service);if(id.startsWith('site-')&&!q.staff.some(r=>r.role===service))throw Error('wrong workplace');if(!room.actors.filter(r=>r.staff).every(r=>[0,1,2,3].some(d=>interiorRoute(room,INTERIOR_ENTRY,interiorNeighbor(r.cell,d)).length)))throw Error('unreachable staff')}
   count++;
  }
  if(seen.size!==7)throw Error('missing service'+JSON.stringify([x,y,[...seen]]));
  const role='smith',id=ids.find(id=>cityFacilityService({...a,time:9},id)===role),smith=residentsAt(a.location).find(r=>r.role===role);
  a.time=9;a.followers=[smith.id];if(cityFacilityService(a,id)!==undefined||cityVenueState(a,id).open)throw Error('absent staff should close');
 }
 return {count,biomes:[...biomes]};
};
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}})
const bundle=outputFiles[0].text;
const css=['adventure.css','frontierLayout.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css','townPlaza.css','frontierCombat.css','frontierParameters.css'].map(f=>readFileSync(dir+'/'+f,'utf8')).join('\n');
const server=createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),path=url.pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public, max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html','<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript',bundle);
 const file='public'+path;if(existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Cache-Control':'public,max-age=3600','Content-Length':statSync(file).size});createReadStream(file).pipe(res);return}res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});

try{
 for(const [width,height,x,y,lang] of [[1200,850,0,0,0],[390,844,-1,0,0],[844,390,1,0,2],[568,320,0,1,1],[320,568,0,-1,0],[1200,850,1,-1,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.evaluate(args=>window.reset(...args),[x,y,12,lang]);
 const read=()=>p.evaluate(()=>window.data());const tap=async sel=>{const b=p.locator(sel);await b.scrollIntoViewIfNeeded();if(width<1200)await b.tap();else await b.click()};
 const pos=()=>p.locator('[data-city-position]').getAttribute('data-city-position');
 const screen=async n=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(shots)await p.screenshot({type:'jpeg',quality:86,path:shots+'/'+n+'-'+x+'_'+y+'-'+width+'.jpg'})};
 await p.locator('[data-city-position="0,12"]').waitFor();assert.equal(await p.locator('[data-city-utility-open]').count(),0);
 if(x===0&&y===0){const rows=await p.evaluate(()=>window.civicModel());assert.equal(rows.length,36);console.log('PASS 24 role-matched names,72 localized functional labels,144 gate routes +36 collision/door',JSON.stringify(rows))}
 const visit=async(id)=>{const b=await read(),[cx,cy]=(await pos()).split(',').map(Number),path=await p.evaluate(([x,y,id])=>window.route({x,y},id),[cx,cy,id]);assert(path.length);await p.locator('[data-city-guide]').selectOption(id);assert.deepEqual(await read(),b);
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor()}
 await p.locator('[data-city-utility-open="'+id+'"]').waitFor();if(id==='well'&&width>=390)await screen('well-arrival');await tap('[data-city-utility-open="'+id+'"]');};
 const close=async()=>{await tap('.sa-screen-dialog > .sa-screen-dialog-frame > header button');await p.locator('.sa-screen-dialog').waitFor({state:'hidden'})};
 await visit('well');await screen('well');let b=await read();assert(await p.locator('[data-city-well-drink]').isEnabled());await tap('[data-city-well-drink]');let a=await read();assert.equal(a.gold,b.gold);assert.ok(a.frontier.hydration>b.frontier.hydration);b=await read();await tap('[data-city-well-fill]');a=await read();assert.equal(a.gold,b.gold-2);assert.equal(a.frontier.liquids.water,b.frontier.liquids.water+1);await close();
 await visit('bench');b=await read();await tap('[data-town-wait-hour]');a=await read();assert.equal(a.time,b.time+1);assert.equal(a.gold,b.gold);await screen('bench');await close();
 for(const [id,action] of [['garden','gather'],['fishing','fish'],['landmark','survey'],['ruins',null]]){
 await visit(id);const sel=id==='landmark'?'[data-city-landmark-survey]':id==='ruins'?'[data-city-ruins-entry]':'[data-city-civic-action="'+action+'"]';assert(await p.locator(sel).count());if(x===0&&y===0&&id!=='ruins'&&await p.locator(sel).isEnabled()){b=await read();await tap(sel);a=await read();assert(a.time>b.time)}if(x===0&&y===0||id==='fishing')await screen(id);await close();
 }
 const saved=await read();await p.evaluate(()=>window.reopen());await p.locator('[data-city-position="0,12"]').waitFor();assert.deepEqual(await read(),saved);assert.deepEqual(errors,[]);await p.close();console.log('PASS physical utilities all six and save',width,height,x,y,lang);
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
