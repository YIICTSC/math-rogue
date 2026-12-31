import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1',D='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {defaultCharacter,startAdventure} from './${D}/state';
import {adventureTransition as play} from './${D}/engine';

import {regionalReaderVenue,storyReader,regionalStoryDeskAvailable} from './${D}/regionalStories';
import {exchangePair,exchangeCaption,exchangeTargets} from './${D}/regionalExchange';
import {cityInteriorLayout,INTERIOR_ENTRY,interiorRoute,interiorNeighbor} from './${D}/cityVenueModel';
import {outpostTile} from './${D}/roadsideOutposts';
import {saveAdventure,loadAdventures} from './${D}/save';
import {cityLayout,cityRoute} from './${D}/cityLayout';
import {ACADEMY_WORLD,addressKey,atOffset,dayAt,townAt} from './${D}/world';
const assert={equal:(a,b)=>{if(a!==b)throw Error('fixture assertion '+JSON.stringify([a,b]));}};
const check=(v,m)=>{if(!v)throw Error(m)};

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const step=(s,a)=>{const n=play(s,a);check(n!==s,'accepted '+JSON.stringify(a)+' at '+s.time);return n};
function desk(s){const venue=regionalReaderVenue(s),room=cityInteriorLayout(s,venue),resident=storyReader(s.location).id,actor=room.actors.find(a=>a.staff&&a.resident.id===resident);check(actor,'staff at '+s.time);const cell=[0,1,2,3].map(d=>interiorNeighbor(actor.cell,d)).find(c=>interiorRoute(room,INTERIOR_ENTRY,c).length);check(cell!==undefined,'reader cell');check(regionalStoryDeskAvailable(s,resident,venue,cell),'physical staffed desk');return {venue,resident,cell,revision:s.revision}}
function wait(s,t){while(s.time<t){if(s.time-s.lastMealAt>=10){const food=play(s,{type:'use',good:'ration'});if(food!==s){s=food;continue}}const diff=t-s.time;s=step(s,diff>=8?{type:'rest',rest:'bench',hours:8}:{type:'town-wait-hour',revision:s.revision});}check(s.time===t,'exact time '+s.time+' '+t);return s}
const at16=s=>wait(s,(Math.floor(s.time/24)+(s.time%24>16?1:0))*24+16);
function completeStory(s,choice){s=at16(s);const action=(o,x={})=>({type:'regional-story',operation:o,revision:s.revision,...x});const room=(o,x={})=>({type:'road-outpost',operation:o,revision:s.revision,...x});
 s=step(s,action('start',desk(s)));s=step(s,room('enter',{cell:outpostTile(s.location),event:false}));s=step(s,room('step',{direction:0}));s=step(s,room('step',{direction:0}));s=step(s,action('choose',{choice}));s=step(s,room('step',{direction:2}));s=step(s,room('step',{direction:2}));s=step(s,room('exit'));s=step(s,room('leave'));s=wait(s,dayAt(s.time)*24+16);return step(s,action('finish',desk(s)));
}
function prepare(place,direction,id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',deathRule:'return-town'},id,false);
 s.location=place;s.homeGate=place;s.knownTowns[addressKey(place)]=place;s.time=16;s.lastMealAt=16;s.frontier.hydration=16;s.frontier.rules.weather=false;s.gold=120;for(const g of Object.keys(s.goods))s.goods[g]=30;
 s=completeStory(s,'archive');s=step(s,{type:'travel',direction});s=completeStory(s,'practice');s=step(s,{type:'travel',direction:(direction+2)%4});s=at16(s);
 assert.equal(addressKey(s.location),addressKey(place));assert.equal(s.defeats,0);assert.equal(s.fieldwork.regionalExchanges,undefined);return s;
}

window.prepare=(i,direction)=>{const place={world:ACADEMY_WORLD,x:i,y:0},s=prepare(place,direction,'regional-exchange-ui');check(saveAdventure(s,null)==='saved','valid old compatible prepared slot');check(same(loadAdventures()[0],s),'old save exact');return s};
window.info=s=>({venue:regionalReaderVenue(s),resident:storyReader(s.location).id,target:exchangeTargets(s)[0]});
window.path=(s,x,y,id)=>{const map=cityLayout(s.location);return cityRoute(map,{x,y},map.sites.find(v=>v.id===id).door)};
window.pair=(a,b)=>exchangePair(a,b);
window.caption=(s,r,p)=>exchangeCaption(s,r,p);
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get('lang')??'ENGLISH'} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}','process.env.NODE_ENV':'"production"',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
const csp="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const server=createServer((req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':path==='/'?'no-store':'public, max-age=3600','Content-Security-Policy':csp});res.end(body)};
 if(path==='/')return send('text/html;charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test.js"></script><script>window.mount()</script>');
 if(path==='/test.js')return send('application/javascript;charset=utf-8',js);
 if(path==='/test.css')return send('text/css;charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'},type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size,'Cache-Control':'public, max-age=3600'});createReadStream(file).pipe(res);return;}
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
const address=s=>{const p=s.location??s;return JSON.stringify([p.world,p.x,p.y])},day=s=>Math.floor(s.time/24)+1;
const sum=rows=>rows.reduce((a,r)=>[a[0]+r.received,a[1]+r.spent,a[2]+r.entries],[0,0,0]);

try{
for(const [width,height,x,direction,agenda,locale] of [[1200,850,0,0,'compare','JAPANESE'],[390,844,-1,1,'apply','HIRAGANA']].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').map(Number).includes(w))){
 const context=await browser.newContext({viewport:{width,height},isMobile:width<1200,hasTouch:width<1200,reducedMotion:'reduce'}),p=await context.newPage();
 p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const save=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)).slots[0],KEY);
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}),tap=async locator=>{const b=typeof locator==='string'?p.locator(locator):locator;await b.scrollIntoViewIfNeeded();assert(await b.isEnabled());width<1200?await b.tap():await b.click()};
 const nav=name=>tap(p.locator('.sa-nav').getByRole('button',{name,exact:true}));
 const life=async panel=>{await nav('Town life');await tap(p.locator('.sa-panel-navigation').getByRole('button',{name:panel,exact:true}))};
 const restore=async(before,lang='ENGLISH')=>{await tap(p.locator('.sa-status > button').first());await p.locator('.sa-frontier-title').waitFor();await p.goto(url+'?lang='+lang);await tap(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await save(),before);restores++};
 const shot=async name=>{assert.equal(await p.evaluate(()=>document.querySelector('.sa-app')?.scrollWidth>innerWidth+1),false,name+' horizontal overflow');if(shots)await p.screenshot({path:shots+'/exchange-'+width+'-'+name+'.jpg',type:'jpeg',quality:86})};
 const dialog=p.locator('[data-exchange-dialog]');
 const modal=async name=>{await dialog.waitFor();const bounds=await dialog.evaluate(d=>{const r=d.getBoundingClientRect(),x=d.querySelector('[data-exchange-close]'),a=x.getBoundingClientRect();return [r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,d.scrollWidth<=d.clientWidth+1,x.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2))]});assert.deepEqual(bounds,[true,true,true]);await shot(name)};
 let restores=0,citySteps=0,roads=0,operations=0;
 await p.goto(url);await p.locator('.sa-frontier-title').waitFor();const fixture=await p.evaluate(([x,d])=>window.prepare(x,d),[x,direction]);assert.equal(fixture.fieldwork.regionalExchanges,undefined);await p.reload();await tap(p.locator('.sa-frontier-journeys > button.sa-primary').first());await p.locator('[data-frontier-screen=play]').waitFor();assert.deepEqual(await save(),fixture);
 const from=fixture.location,to=(await p.evaluate(s=>window.info(s),fixture)).target,key=await p.evaluate(([a,b])=>window.pair(a,b),[from,to]);assert.notEqual(address(from),address(to));
 const moveCity=async id=>{const xy=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number),path=await p.evaluate(([s,x,y,id])=>window.path(s,x,y,id),[await save(),...xy,id]);assert(path?.length);await p.locator('[data-city-guide]').selectOption(id);for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=b.y<a.y?0:b.x>a.x?1:b.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();citySteps++}};
 const meet=async()=>{await nav('Explore');await p.locator('[data-city-field]').waitFor();const s=await save(),info=await p.evaluate(s=>window.info(s),s);await moveCity(info.venue);await tap('[data-city-enter]');const room=p.locator('[data-city-interior="'+info.venue+'"]');await room.waitFor();assert.equal(await p.locator('[data-exchange-open]').count(),0,'door has no consultation');const entry=await room.getAttribute('data-interior-position');await tap('[data-interior-guide]');await p.locator('[data-exchange-open]').waitFor();assert.notEqual(await room.getAttribute('data-interior-position'),entry,'walked to reader');await tap('[data-exchange-open]');await dialog.waitFor()};
 const exit=async()=>{await tap('[data-exchange-close]');await tap('[data-interior-exit]');await p.locator('[data-city-field]').waitFor()};
 const wait=async t=>{let atHome=false;while((await save()).time<t){const s=await save();if(s.time-s.lastMealAt>=10){await life('Meals');await tap(btn(/^Eat a packed meal/));atHome=false;continue}if(!atHome){await life('Home');atHome=true}const diff=t-s.time;if(diff>=8)await tap(btn('Wait eight hours'));else if(diff>=2)await tap(btn(/^Rest on a bench/));else await tap(p.locator('[data-town-wait-hour]').first())}assert.equal((await save()).time,t)};
 const road=async d=>{const before=await save();await nav('Map');if(await p.locator('[data-leave-trail]').isVisible())await tap('[data-leave-trail]');await tap('[data-road-step="'+d+'"]');await p.waitForFunction(({key,r})=>JSON.parse(localStorage.getItem(key)).slots[0].revision>r,{key:KEY,r:before.revision});if(await p.locator('[data-leave-trail]').isVisible())await tap('[data-leave-trail]');assert.notEqual(address(await save()),address(before));roads++};
 const atNextDesk=async after=>{const now=(await save()).time;await wait(Math.max(day({time:after})*24+16,(Math.floor(now/24)+(now%24>16?1:0))*24+16))};
 const economic=s=>[s.goods,s.gold,s.experience,s.friends,s.fieldwork.regionalStories,s.fieldwork.standing,s.facilityLedger,s.marketJournal,s.businessAccounts];
 const perform=async(selector,field)=>{const b=await save();await tap(selector);await p.waitForFunction(({key,r})=>JSON.parse(localStorage.getItem(key)).slots[0].revision===r+1,{key:KEY,r:b.revision});const a=await save();assert.equal(a.time,b.time+1);assert.equal(a.revision,b.revision+1);assert.equal(a.fieldwork.regionalExchanges[key][field],b.time);assert.deepEqual(economic(a),economic(b));operations++;return a};
 await nav('Journal');await tap(btn('Survey'));const introJournal=p.locator('[data-exchange-journal]');await tap(introJournal.locator('summary'));assert.equal(await introJournal.locator('[data-exchange-origin]').count(),2);await shot('discover');const origins=introJournal.locator('[data-exchange-origin]'),oi=(await origins.evaluateAll(es=>es.map(e=>e.getAttribute('data-exchange-origin')))).indexOf(address(from));assert(oi>=0);await tap(origins.nth(oi));assert.deepEqual(await save(),fixture);
 await meet();await modal('proposal');await dialog.locator('[data-exchange-target]').selectOption(address(to));const proposed=await perform(dialog.locator('[data-exchange-propose="'+agenda+'"]'),'proposedAt');assert.equal(proposed.fieldwork.regionalExchanges[key].agenda,agenda);assert.equal(await dialog.locator('[data-exchange-propose]').count(),0);assert.equal(await dialog.locator('[data-exchange-action]').count(),0);await exit();await restore(proposed);
 // Pending journey is shown in the ordinary journal; route selection itself does not change saved state.
 await nav('Journal');await tap(btn('Survey'));const journal=p.locator('[data-exchange-journal]');await tap(journal.locator('summary'));await journal.getByText('Proposed',{exact:false}).first().waitFor();await shot('journal-pending');await tap(journal.locator('[data-exchange-guide]').first());assert.deepEqual(await save(),proposed);
 await road(direction);assert.deepEqual((await save()).location,to);await atNextDesk(proposed.fieldwork.regionalExchanges[key].proposedAt);await meet();await modal('partner-review');assert.equal(await dialog.locator('[data-exchange-action=publish]').count(),0);const reviewed=await perform(dialog.locator('[data-exchange-action=review]'),'reviewedAt');assert.equal(await dialog.locator('[data-exchange-action=review]').count(),0);await exit();await restore(reviewed);
 await road((direction+2)%4);assert.deepEqual((await save()).location,from);await atNextDesk(reviewed.fieldwork.regionalExchanges[key].reviewedAt);await meet();await modal('publish');const published=await perform(dialog.locator('[data-exchange-action=publish]'),'publishedAt');assert.equal(await dialog.locator('[data-exchange-action=visit]').count(),0,'wait until tomorrow');await exit();await restore(published);
 await atNextDesk(published.fieldwork.regionalExchanges[key].publishedAt);await meet();const first=await perform(dialog.locator('[data-exchange-action=visit]'),'sourceSeenAt');assert.equal(await dialog.locator('[data-exchange-reaction=source] p').textContent(),(await p.evaluate(([s,k])=>window.caption(s,s.fieldwork.regionalExchanges[k],s.location),[first,key]))[1]);assert.equal(await dialog.locator('[data-exchange-action=visit]').count(),0);await modal('source-response');await exit();await restore(first);
 await road(direction);assert.deepEqual((await save()).location,to);await atNextDesk(published.fieldwork.regionalExchanges[key].publishedAt);await meet();const last=await perform(dialog.locator('[data-exchange-action=visit]'),'destinationSeenAt');assert.equal(await dialog.locator('[data-exchange-reaction=destination] p').textContent(),(await p.evaluate(([s,k])=>window.caption(s,s.fieldwork.regionalExchanges[k],s.location),[last,key]))[1]);assert.equal(await dialog.locator('[data-exchange-action=visit]').count(),0);await modal('destination-response');await exit();await restore(last);
 assert.equal(last.defeats,fixture.defeats);assert.equal(operations,5);assert.equal(roads,3);assert.equal(Object.keys(last.fieldwork.regionalExchanges).length,1);assert(citySteps>=10);
 await restore(last,locale);await nav(locale==='HIRAGANA'?'たびにっし':'旅日誌');await tap(btn(locale==='HIRAGANA'?'ちょうさろく':'調査録'));const finalJournal=p.locator('[data-exchange-journal]');await tap(finalJournal.locator('summary'));assert.equal(await finalJournal.locator('[data-exchange-reaction]').count(),2);await finalJournal.locator('[data-exchange-reaction=destination]').scrollIntoViewIfNeeded();await shot('local-journal');assert.deepEqual(await save(),last);
 assert.deepEqual(errors,[]);console.log('PASS regional exchange UI',width,height,agenda,'city steps',citySteps,'roads',roads,'consultations',operations,'restores',restores,'JS0',JSON.stringify(last.fieldwork.regionalExchanges[key]));await context.close();
}
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
