import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {useLayoutEffect} from 'react';
import AdventurePlay from './Play';
import {GameMode} from '../../../types';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {cityLayout,cityRoute} from './cityLayout';
import {cityPeople} from './cityVenueModel';
import {cityLandPrice} from './cityProperty';
import {roomKey,yardRooms} from './plot';
import {shopSpots} from './household';
import {shopAction,shopView,shopPrice,shopOffer,activeShopBuyer,validShop} from './homeShop';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,hourAt} from './world';
import {GOOD_IDS} from './content';
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
const check=(x,m)=>{if(!x)throw Error(m)},home=s=>s.workshop[addressKey(s.location)];
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
function waitUntil(s,target){for(let i=0;i<120&&s.time<target;i++){
 const d=target-s.time;if(s.time-s.lastMealAt>=12){const eat=play(s,{type:'use',good:'ration'});if(eat!==s){s=eat;continue;}}
 s=go(s,d>=8?{type:'rest',rest:'home'}:{type:'town-wait-hour',revision:s.revision});
 }check(s.time===target,'actual time '+s.time+' '+target);return s;}
function make(i,id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1',calling:'scout',deathRule:'return-town'},id);const loc=places[i];
 s.location=loc;s.homeGate=loc;s.knownTowns[addressKey(loc)]=loc;s.time=8;s.lastMealAt=8;s.frontier.hydration=8;s.gold=250;s.frontier.rules.weather=false;
 for(const g of GOOD_IDS)s.goods[g]=60;
 s=go(s,{type:'city-land-buy',town:addressKey(loc),quote:cityLandPrice(s),revision:s.revision});
 for(const cell of [6,7,8,11,12,13,16,17,18])s=go(s,{type:'plot',cell,piece:0});
 s=go(s,{type:'plot',cell:6,piece:10000204});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=go(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 s=go(s,{type:'yard-room',room:roomKey(yardRooms(home(s))[0]),purpose:'shop',name:'地元の商店',roof:2});
 s=go(s,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});s=go(s,{type:'edge-wall',cell:6,direction:-5,operation:'window',material:2});
 check(shopSpots(home(s)).length>0,'real shop');return waitUntil(s,33);
}
const quote=(s,g,tier)=>shopPrice(s.location,s.time,g,tier,home(s).shop);
const act=(s,op,...args)=>go(s,shopAction(s,home(s),op,...args));
const desired=s=>{const offer=shopOffer(s.location,s.time);return offer.goods.find(g=>g!==shopOffer(s.location,s.time+24).featured)};
const modelRestore=s=>{check(saveAdventure(s,null)==='saved','save');const saved=loadAdventures().find(a=>a.id===s.id);deleteAdventure(s.id);check(JSON.stringify(saved)===JSON.stringify(s),'exact restore');return saved};
const badSave=(s,mutate)=>{const n=structuredClone(s);mutate(home(n).shop);check(saveAdventure(n,null)==='unavailable','invalid return record');};
window.models=()=>{let models=0,checks=0,regions=[],different=0;
 for(let i=0;i<6;i++){
  let a=make(i,'return-model-'+i),item=desired(a),v=shopView(a,home(a)),q=quote(a,item,'standard'),nextDay=dayAt(a.time)*24+9;
  regions.push(townAt(a.location).biome);check(v.canStock&&!v.offer.returning,'ordinary opening');check(!home(modelRestore(a)).shop,'old optional');
  let stocked=act(a,'stock',item,'standard',q.demand);check(stocked.goods[item]===a.goods[item]-q.demand&&stocked.gold===a.gold,'real escrow');
  check(!shopAction(stocked,home(stocked),'serve',undefined,undefined,undefined,true)&&play(stocked,{...shopAction(stocked,home(stocked),'serve'),invite:true})===stocked,'no early invite');checks++;
  badSave(stocked,r=>r[0].returnVisit=true);checks++;
  const ready=waitUntil(stocked,v.offer.at);check(shopView(ready,home(ready)).canInvite&&activeShopBuyer(ready,ready.time)?.buyer.id===v.offer.buyer.id,'actual customer can request');
  const plain=act(ready,'serve'),invited=act(ready,'serve',undefined,undefined,undefined,true);
  check(invited.gold===ready.gold+q.demand*q.price&&invited.gold===plain.gold&&invited.time===plain.time&&JSON.stringify(invited.goods)===JSON.stringify(plain.goods)&&JSON.stringify(invited.counters)===JSON.stringify(plain.counters),'same cost/revenue/time as normal service');
  check(home(invited).shop[0].returnVisit===true&&!home(plain).shop[0].returnVisit,'opt-in only');check(!activeShopBuyer(invited,invited.time)&&play(invited,{...shopAction(ready,home(ready),'serve',undefined,undefined,undefined,true),revision:invited.revision})===invited,'single sale');checks++;
  const e=shopAction(ready,home(ready),'serve',undefined,undefined,undefined,true);
  for(const forged of [{invite:false},{revision:e.revision-1},{customer:'fake'},{town:'fake'}]){check(play(ready,{...e,...forged})===ready,'forged invite');checks++}
  const sold=modelRestore(invited);const morning=waitUntil(sold,nextDay),regular=shopOffer(morning.location,morning.time),back=shopView(morning,home(morning)).offer;
  check(back.returning&&back.featured===item&&back.buyer.id===v.offer.buyer.id&&back.at===v.offer.at+24&&regular.featured!==item,'predictable returning preference');if(regular.buyer.id!==back.buyer.id)different++;
  check(quote(morning,item,'standard').demand===2&&shopPrice(morning.location,morning.time,item,'standard').demand===1&&quote(morning,item,'standard').price===shopPrice(morning.location,morning.time,item,'standard').price,'same price, bounded demand');
  const follower=structuredClone(morning);follower.followers=[back.buyer.id];check(!shopView(follower,home(follower)).canStock,'customer accompanying cannot book');checks++;
  const r=act(morning,'stock',item,'standard',2);check(home(r).shop.length===2&&home(r).shop[1].customer===back.buyer.id,'same resident booked');
  check(!shopView(r,home(r)).canInvite,'not yet at appointment');
  const late=waitUntil(r,back.at+1);check(!activeShopBuyer(late,late.time)&&play(late,shopAction(late,home(late),'serve'))===late,'missed return not free sale');checks++;
  const cancel=act(late,'cancel');check(cancel.gold===late.gold&&cancel.goods[item]===late.goods[item]+2,'missed return stock recovered');
  const at=waitUntil(modelRestore(r),back.at);
  check(activeShopBuyer(at,at.time)?.buyer.id===back.buyer.id&&cityPeople(at).find(p=>p.resident.id===back.buyer.id)?.place==='home-shop','real return to physical property');
  check(play(at,{type:'social',id:back.buyer.id,verb:'talk'})===at,'not duplicated elsewhere');checks++;
  check(!shopView(at,home(at)).canInvite&&play(at,{...shopAction(at,home(at),'serve'),invite:true})===at,'no chaining return');checks++;
  const paid=act(at,'serve');check(home(paid).shop[1].close.sold===2&&paid.gold===at.gold+2*quote(at,item,'standard').price&&paid.goods[item]===at.goods[item]&&shopView(paid,home(paid)).sales===q.demand+2,'actual second sale exact');
  check(shopView(paid,home(paid)).revenue===q.demand*q.price+2*quote(at,item,'standard').price,'ledger exact');
  modelRestore(paid);badSave(paid,r=>r[1].returnVisit=true);badSave(paid,r=>r[1].customer='fake');badSave(paid,r=>r[1].close.sold=1);badSave(paid,r=>delete r[0].returnVisit);checks+=4;
  const third=waitUntil(paid,nextDay+24);check(!shopView(third,home(third)).offer.returning,'third day standard offer');
  const expiry=waitUntil(sold,nextDay+24);check(!shopView(expiry,home(expiry)).offer.returning&&home(expiry).shop.length===1&&expiry.gold===sold.gold,'unused invitation expires, no free revenue');checks++;
  // Unsatisfied/premium/canceled sales cannot yield a return record.
  const favored=v.offer.featured,short=waitUntil(act(a,'stock',favored,'standard',1),v.offer.at);
  check(!shopView(short,home(short)).canInvite&&play(short,{...shopAction(short,home(short),'serve'),invite:true})===short,'understocked');checks++;
  const shortSold=act(short,'serve');badSave(shortSold,r=>r[0].returnVisit=true);checks++;
  const premium=waitUntil(act(a,'stock',favored,'premium',1),v.offer.at);check(!shopView(premium,home(premium)).canInvite&&play(premium,{...shopAction(premium,home(premium),'serve'),invite:true})===premium,'premium not eligible');checks++;
  const ps=act(premium,'serve');badSave(ps,r=>r[0].returnVisit=true);checks++;
  const canceled=act(stocked,'cancel');badSave(canceled,r=>r[0].returnVisit=true);checks++;
  models++;
 }return {models,regions,different,checks};};
const host=document.querySelector('#game'),root=createRoot(host);let s,lang=0,key=0;
function Commit({generation,revision,locale,children}){useLayoutEffect(()=>{host.dataset.committed=[generation,revision,locale].join(':')},[generation,revision,locale]);return children}
function render(){const t=v=>v[lang]??v[0];root.render(<Commit key={key} generation={key} revision={s.revision} locale={lang}><AdventurePlay state={s} t={t} language={['JAPANESE','ENGLISH','HIRAGANA'][lang]} mode={GameMode.ADDITION} send={send} onMusicScene={()=>{}} back={()=>{}} saveResult="saved" retrySave={()=>{}} /></Commit>)}
window.expected=()=>[key,s.revision,lang].join(':');
function send(a){const next=play(s,a);if(next===s)return false;check(saveAdventure(next,s.revision)==='saved','real save');s=next;render();return true}
window.start=(i,l)=>{localStorage.clear();s=make(i,'return-ui');lang=l;key++;check(saveAdventure(s,null)==='saved','fixture save');render();return window.expected()};
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);key++;render();return window.expected()};
window.read=()=>structuredClone(s);
window.info=()=>({offer:shopView(s,home(s)).offer,quote:quote(s,desired(s),'standard'),item:desired(s),normalTomorrow:shopOffer(s.location,s.time+24),ledger:shopView(s,home(s))});
window.price=(g,tier,normal=false)=>shopPrice(s.location,s.time,g,tier,normal?undefined:home(s).shop);
window.path=(from,id)=>{const m=cityLayout(s.location);return cityRoute(m,from,m.sites.find(v=>v.id===id).door)};
window.lang=l=>{lang=l;render();return window.expected()};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const bundle=outputFiles.find(x=>x.path.endsWith('.js'))?.text??outputFiles[0].text,css=['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css','frontierCombat.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css'].map(x=>readFileSync(dir+'/'+x,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="game" class="sa-app sa-playing" style="height:100dvh;display:flex;flex-direction:column;min-height:0"></div><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript; charset=utf-8',bundle);
 const file='public'+path,mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)];
 if(mime&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':mime,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [width,height,i,lang] of [[320,568,0,0],[390,844,1,1],[568,320,2,2],[844,390,3,0],[1200,850,5,1]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction(()=>typeof window.models==='function');
 if(width===320||process.env.WIDTH){const m=await p.evaluate(()=>window.models());assert.equal(m.models,6);assert.equal(new Set(m.regions).size,6);console.log('PASS real return visits in all region models',m)}
 const mounted=async(expected)=>p.waitForFunction(v=>document.querySelector('#game')?.dataset.committed===(v??window.expected()),expected??null);
 await mounted(await p.evaluate(([i,l])=>window.start(i,l),[i,lang]));const read=()=>p.evaluate(()=>window.read()),info=()=>p.evaluate(()=>window.info()),first=await info(),item=first.item;
 const tap=async locator=>{const x=typeof locator==='string'?p.locator(locator):locator;await mounted();await x.scrollIntoViewIfNeeded();width<1200?await x.tap():await x.click();await mounted()};
 const nav=async n=>tap(p.locator('.sa-nav button').nth(n));
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:84})};
 const restore=async(expected)=>{const old=await p.getAttribute('#game','data-committed'),next=await p.evaluate(()=>window.restore());assert.notEqual(old,next);await mounted(next);assert.deepEqual(await read(),expected)};
 const shop=p.locator('[data-city-property] [data-home-shop-panel]'),yard=p.locator('[data-yard-view]');
 const enter=async()=>{
  await nav(0);await p.locator('[data-city-field]').waitFor();const [x,y]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number),path=await p.evaluate(([x,y])=>window.path({x,y},'player-home'),[x,y]);assert(path?.length);
  await p.locator('[data-city-guide]').selectOption('player-home');
  for(let j=1;j<path.length;j++){const a=path[j-1],n=path[j],d=n.y<a.y?0:n.x>a.x?1:n.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+n.x+','+n.y+'"]').waitFor()}
  await tap('[data-city-land-enter]');await p.locator('[data-city-property="home"]').waitFor();await shop.waitFor();await tap(shop.locator('summary').first());
 };
 const stock=async(qty)=>{
  await shop.locator('[data-shop-good]').selectOption(item);await shop.locator('[data-shop-quantity]').selectOption(String(qty));await tap(shop.locator('[data-shop-tier="standard"]'));
  const before=await read();await tap(shop.locator('[data-shop-stock-action]'));const after=await read();assert.equal(after.goods[item],before.goods[item]-qty);assert.equal(after.gold,before.gold);assert.equal(after.time,before.time+1);return after;
 };
 const waitCustomer=async(at)=>{
  for(let j=0;j<16&&(await read()).time<at;j++){const a=await read();await tap(shop.locator('[data-shop-wait-hour]'));const b=await read();assert.equal(b.time,a.time+1);assert.equal(b.gold,a.gold);assert.deepEqual(b.goods,a.goods)}
  assert.equal((await read()).time,at);await shop.locator('[data-shop-status="customer"]').waitFor();
 };
 await enter();const original=await read(),day2=(Math.floor(original.time/24)+1)*24+9;assert.equal(first.offer.returning,false);
 const stocked=await stock(first.quote.demand);assert.equal(await shop.locator('[data-shop-invite]').count(),0);
 await waitCustomer(first.offer.at);await p.locator('[data-shop-buyer]').waitFor();assert.equal(await p.locator('[data-shop-buyer]').getAttribute('data-shop-buyer'),first.offer.buyer.id);await yard.scrollIntoViewIfNeeded();await shot('ordinary-customer');
 const invite=shop.locator('[data-shop-invite]');assert(await invite.isEnabled());await invite.scrollIntoViewIfNeeded();await shot('invite');
 const before=await read();await tap(invite);const paid=await read();assert.equal(paid.gold,before.gold+first.quote.demand*first.quote.price);assert.equal(paid.goods[item],before.goods[item]);assert.equal(paid.time,before.time+1);assert.equal(Object.values(paid.workshop).find(h=>h.shop).shop[0].returnVisit,true);
 await shop.locator('[data-shop-return-tomorrow]').waitFor();await shot('tomorrow');await restore(paid);await enter();await shop.locator('[data-shop-return-tomorrow]').waitFor();
 const property=p.locator('[data-city-property]'),sleep=property.getByRole('button',{name:['家で眠る','Sleep at home','いえで ねむる'][lang],exact:true});
 while((await read()).time+8<=day2)await tap(sleep);
 while((await read()).time<day2)await tap(property.locator('[data-town-wait-hour]'));
 const morning=await read(),returning=(await info()).offer;assert.equal(morning.time,day2);assert.equal(returning.returning,true);assert.equal(returning.at,first.offer.at+24);assert.equal(returning.buyer.id,first.offer.buyer.id);assert.equal(returning.featured,item);
 const q=await p.evaluate(g=>window.price(g,'standard'),item),oldQ=await p.evaluate(g=>window.price(g,'standard',true),item);
 assert.equal(q.demand,2);assert.equal(oldQ.demand,1);assert.equal(q.price,oldQ.price);
 for(let l=0;l<3;l++){await mounted(await p.evaluate(l=>window.lang(l),l));const marker=shop.locator('[data-shop-return-today]');await marker.waitFor();await marker.scrollIntoViewIfNeeded();const m=await marker.evaluate(e=>{const r=e.getBoundingClientRect();return {w:r.width,left:r.left,right:r.right}});assert(m.w>0&&m.left>=0&&m.right<=width+1);await shot('return-locale-'+l)}
 await mounted(await p.evaluate(l=>window.lang(l),lang));await stock(2);await waitCustomer(returning.at);await p.locator('[data-shop-buyer]').waitFor();assert.equal(await p.locator('[data-shop-buyer]').getAttribute('data-shop-buyer'),first.offer.buyer.id);assert.equal(await shop.locator('[data-shop-invite]').count(),0);await yard.scrollIntoViewIfNeeded();await shot('return-customer');
 const pre=await read();await tap(shop.locator('[data-shop-serve]'));const done=await read();assert.equal(done.gold,pre.gold+2*q.price);assert.equal(done.goods[item],pre.goods[item]);assert.equal(done.time,pre.time+1);
 const record=Object.values(done.workshop).find(h=>h.shop).shop;assert.equal(record.length,2);assert.equal(record[1].customer,record[0].customer);assert.equal(record[1].close.sold,2);assert(!record[1].returnVisit);assert.equal((await info()).ledger.revenue,first.quote.demand*first.quote.price+2*q.price);
 await restore(done);await enter();await tap(shop.locator('[data-shop-history] summary'));assert.equal(await shop.locator('[data-shop-receipt="sold"]').count(),2);await shop.locator('[data-shop-receipt="sold"]').first().scrollIntoViewIfNeeded();await shot('return-ledger');assert.deepEqual(errors,[]);
 console.log('PASS two days physical shop, repeat resident and exact sale/restore',width,height,returning.buyer.id,item,first.quote.demand,2,done.gold,done.time);await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
