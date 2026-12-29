import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {LifePanel} from './Town';
import {CityPropertyPanel} from './CityPropertyPanel';
import {cityPeople} from './cityVenueModel';
import {cityLandPrice} from './cityProperty';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {ACADEMY_WORLD,addressKey,dayAt,hourAt,townAt} from './world';
import {roomKey,yardRooms} from './plot';
import {shopSpots} from './household';
import {shopAction,shopView,shopPrice,shopOffer,activeShopBuyer,validShop} from './homeShop';
import {GOODS} from './content';
const check=(x,m)=>{if(!x)throw Error(m)};const home=s=>s.workshop[addressKey(s.location)];
const go=(s,a)=>{const next=play(s,a);check(next!==s,'rejected '+JSON.stringify(a));return next};
function waitUntil(s,target){for(let i=0;i<120&&s.time<target;i++){
 const d=target-s.time;if(s.time-s.lastMealAt>=12){const eat=play(s,{type:'use',good:'ration'});if(eat!==s){s=eat;continue;}}
 s=go(s,d>=8?{type:'rest',rest:'home'}:d>=2?{type:'rest',rest:'bench',hours:d>=4?4:2}:{type:'craft',recipe:'ration'});
 }check(s.time===target,'actual time '+s.time+' '+target);return s;}
function make(x,y,id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1',calling:'scout',deathRule:'return-town'},id);
 const loc={world:ACADEMY_WORLD,x,y};s.location=loc;s.knownTowns[addressKey(loc)]=loc;s.time=8;s.lastMealAt=8;s.frontier.hydration=8;s.gold=250;
 for(const g of Object.keys(s.goods))s.goods[g]=60;
 s=go(s,{type:'city-land-buy',town:addressKey(loc),quote:cityLandPrice(s),revision:s.revision});
 for(const cell of [6,7,8,11,12,13,16,17,18])s=go(s,{type:'plot',cell,piece:0});
 s=go(s,{type:'plot',cell:6,piece:10000204});
 for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=go(s,{type:'edge-wall',cell,direction,operation:'place',material:2});
 s=go(s,{type:'yard-room',room:roomKey(yardRooms(home(s))[0]),purpose:'shop',name:'地域の小店',roof:2});
 s=go(s,{type:'edge-wall',cell:11,direction:-1,operation:'door',material:2});s=go(s,{type:'edge-wall',cell:6,direction:-5,operation:'window',material:2});
 check(shopSpots(home(s)).length>0,'real store');
 return waitUntil(s,33);
}
const act=(s,op,...args)=>go(s,shopAction(s,home(s),op,...args));
window.model=()=>{let tests=0,regions=new Set(),products=new Set(),appointments=new Set(),offers=0;
 for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]]){
 let s=make(x,y,'shop-model-'+x+','+y);regions.add(townAt(s.location).biome);const key=addressKey(s.location),v=shopView(s,home(s)),item=v.offer.featured;
 check(v.canStock&&v.offer.at>s.time&&hourAt(s.time)===9,'morning shop ready');
 for(let d=0;d<7;d++){const a=shopOffer(s.location,s.time+d*24);appointments.add(a.buyer.role);for(const g of a.goods){products.add(g);const prices=['value','standard','premium'].map(t=>shopPrice(s.location,s.time+d*24,g,t));check(prices.every(p=>p.price>0)&&prices[0].demand>=prices[1].demand&&prices[1].demand>=prices[2].demand&&prices[0].price<=prices[1].price&&prices[1].price<=prices[2].price,'price and demand');offers++;}}
 check(saveAdventure(s,null)==='saved','old home accepts no record');check(home(loadAdventures().find(a=>a.id===s.id)).shop===undefined,'old optional');deleteAdventure(s.id);
 const a=shopAction(s,home(s),'stock',item,'standard',3);check(a,'stock allowed');const q=shopPrice(s.location,s.time,item,'standard');
 for(const bogus of [{town:'fake'},{customer:'fake'},{room:'0'},{counter:99},{opened:a.opened+1},{revision:a.revision-1},{quantity:4},{tier:'fake'},{good:'relic'},{operation:'other'}]){
  const z={...a,...bogus};
  if(bogus.good==='relic'&&v.offer.goods.includes('relic'))continue;
  check(play(s,z)===s,'forged action '+JSON.stringify(bogus));}
 const poor=structuredClone(s);poor.goods[item]=2;check(play(poor,a)===poor,'stock cost');
 const lost=go(s,{type:'plot',cell:a.counter,piece:null});check(!shopAction(lost,home(lost),'stock',item,'standard',3),'counter required');
 const closed=go(s,{type:'edge-wall',cell:11,direction:-1,operation:'plain',material:2});check(!shopAction(closed,home(closed),'stock',item,'standard',3),'no entry');
 const b=go(s,a),r=home(b).shop[0];check(b.goods[item]===s.goods[item]-3&&b.time===s.time+1&&b.gold===s.gold,'stock escrow');
 check(play(b,a)===b&&!shopView(b,home(b)).canStock&&play(b,shopAction(b,home(b),'serve'))===b,'duplicate and premature response');
 check(play(b,{type:'plot',cell:r.counter,piece:null})===b,'reserved display protected');
 check(play(b,{type:'yard-room',room:r.room,purpose:'living',name:'other',roof:2})===b,'room purpose protected');
 const walk=go(b,{type:'edge-wall',cell:11,direction:-1,operation:'toggle'});check(validShop(home(walk).shop,walk.location,walk.time,home(walk)),'door can open');
 check(saveAdventure(b,null)==='saved','stock save');const reload=loadAdventures().find(a=>a.id===b.id);deleteAdventure(b.id);check(JSON.stringify(home(reload).shop)===JSON.stringify(home(b).shop),'stock save restore');
 const cancel=act(reload,'cancel');check(cancel.goods[item]===s.goods[item]&&cancel.gold===s.gold&&home(cancel).shop[0].close.sold===0&&!shopView(cancel,home(cancel)).canStock,'cancel returns stock and no money');
 check(play(cancel,{type:'plot',cell:r.counter,piece:null})!==cancel,'free rebuild after cancellation');
 const appointment=v.offer.at;
 const late=waitUntil(reload,appointment+1);check(!activeShopBuyer(late,late.time)&&play(late,shopAction(late,home(late),'serve'))===late,'missed customer');const reclaimed=act(late,'cancel');check(reclaimed.goods[item]===late.goods[item]+3,'late stock refund');
 const ready=waitUntil(reload,appointment);
 check(activeShopBuyer(ready,ready.time)?.buyer.id===r.customer&&cityPeople(ready).find(z=>z.resident.id===r.customer)?.place==='home-shop','physical scheduled customer');
 check(play(ready,{type:'social',id:r.customer,verb:'talk'})===ready,'not in two places');
 const before=ready,paid=act(ready,'serve'),sold=Math.min(3,q.demand);
 check(paid.gold===before.gold+sold*q.price&&paid.goods[item]===before.goods[item]+3-sold&&paid.time===before.time+1&&home(paid).shop[0].close.sold===sold,'real customer sale and unsold return');
 check(paid.lifePractice?.merchant?.days===1&&shopView(paid,home(paid)).sales===sold,'merchant learning and ledger');
 check(!activeShopBuyer(paid,paid.time)&&play(paid,shopAction(before,home(before),'serve'))===paid,'no repeat');
 check(saveAdventure(paid,null)==='saved','paid save');const saved=loadAdventures().find(a=>a.id===paid.id);deleteAdventure(paid.id);check(JSON.stringify(home(saved).shop)===JSON.stringify(home(paid).shop),'paid restore');
 for(const mutate of [r=>r.customer='fake',r=>r.opened=99999,r=>r.close.at=r.opened,r=>r.close.sold=99,r=>r.quantity=4,r=>r.spot=90,r=>r.room='0',r=>r.tier='fake']){const bad=structuredClone(saved);mutate(home(bad).shop[0]);check(saveAdventure(bad,null)==='unavailable','forged record rejected')}
 const nextDay=waitUntil(saved,(dayAt(saved.time))*24+9);const next=act(nextDay,'stock',shopOffer(nextDay.location,nextDay.time).featured,'premium',2);
 check(home(next).shop.length===2&&saveAdventure(next,null)==='saved','next day separate record');deleteAdventure(next.id);
 const alt=v.offer.goods.find(g=>g!==item);const noSale=act(s,'stock',alt,'premium',1),noCustomer=waitUntil(noSale,appointment);check(shopView(noCustomer,home(noCustomer)).price.demand===0&&!shopView(noCustomer,home(noCustomer)).canServe,'premium no demand');
 tests++;
 }return {tests,regions:[...regions],products:products.size,appointments:[...appointments],offers};};
const root=createRoot(document.querySelector('main'));let s,locale=0,screen='life';
function render(){const t=v=>v[locale]??v[0];root.render(screen==='property'?<CityPropertyPanel s={s} send={send} t={t} close={()=>{}}/>:<LifePanel state={s} send={send} t={t} destination='home' lesson={()=>{}}/>)}
function send(a){const prior=s;s=play(s,a);if(s===prior)return false;if(saveAdventure(s,prior.revision)!=='saved')throw Error('runtime save');render();return true;}
window.init=(x,y,l)=>{localStorage.clear();locale=l;screen='life';s=make(x,y,'shop-ui');check(saveAdventure(s,null)==='saved','start');render()};
window.setShopView=(place,l)=>{screen=place;locale=l;render()};
window.quoteAll=(good)=>Object.fromEntries(['value','standard','premium'].map(tier=>[tier,shopPrice(s.location,s.time,good,tier)]));
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);render()};
window.wait=()=>{const prior=s;s=waitUntil(s,shopView(s,home(s)).offer.at);check(saveAdventure(s,prior.revision)==='saved','time save');render()};
window.read=()=>{const v=shopView(s,home(s));return {revision:s.revision,time:s.time,gold:s.gold,goods:s.goods,shop:home(s).shop,pending:v.r,featured:v.offer.featured,at:v.offer.at,price:v.price,customer:v.offer.buyer.id,sales:v.sales,revenue:v.revenue}};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{for(const [width,height,x,y,lang,tier] of [[320,568,0,0,0,'value'],[568,320,0,0,1,'value'],[390,844,-1,0,0,'standard'],[844,390,1,0,2,'premium'],[1200,850,0,-1,0,'standard']].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});p.setDefaultTimeout(30000);
 await p.route('**/*',r=>{const file='public'+new URL(r.request().url()).pathname;return file==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh;overflow:auto;padding:8px;box-sizing:border-box;display:flex;flex-direction:column;min-height:0}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(file)?r.fulfill({path:file}):r.abort()});
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','townPlaza','frontierCombat','frontierParameters','cityField','cityInterior'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 if(width===568||process.env.WIDTH){const m=await p.evaluate(()=>window.model());assert.equal(m.tests,6);assert(m.products>=6);assert.equal(m.appointments.length>=2,true);console.log('PASS all six shop towns / price models',m)}
 await p.evaluate(args=>window.init(...args),[x,y,lang]);const click=async locator=>{await locator.scrollIntoViewIfNeeded();if(width===1200)await locator.click();else await locator.tap()};const read=()=>p.evaluate(()=>window.read());
 const shot=async(name)=>{if(shots)await p.screenshot({path:shots+'/home-shop-'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:86})};
 const panel=p.locator('[data-home-shop-panel]');
 // Verify the exact UI used in the W62 long-run residential lot and the
 // former LifePanel shortcut separately. The chosen locale, tier and
 // quantity are UI state only; no game resources change before stocking.
 const beforeLayout=await read(),tierIds=['value','standard','premium'];
 const labels=[['お買い得','標準','特上'],['Value','Standard','Premium'],['おかいどく','ふつう','とくじょう']];
 for(const surface of ['property','life'])for(const l of [0,1,2]){
  await p.evaluate(([surface,l])=>window.setShopView(surface,l),[surface,l]);
  if(surface==='property')await p.locator('[data-city-property="home"]').waitFor();
  else await p.locator('[data-city-property]').waitFor({state:'hidden'});
  if(!await panel.locator('[data-shop-tier-grid]').isVisible())await click(panel.locator('summary').first());
  await panel.locator('[data-shop-tier-label]').nth(1).getByText(labels[l][1],{exact:true}).waitFor();
  const selected=await panel.locator('[data-shop-good]').inputValue();const quote=await p.evaluate(g=>window.quoteAll(g),selected);
  await panel.locator('[data-shop-quantity]').selectOption('3');
  const grid=panel.locator('[data-shop-tier-grid]');await grid.scrollIntoViewIfNeeded();
  for(let i=0;i<3;i++){
   const button=grid.locator('[data-shop-tier="'+tierIds[i]+'"]');await click(button);assert.equal(await button.getAttribute('aria-pressed'),'true');
   assert.deepEqual(await grid.locator('[aria-pressed="true"]').evaluateAll(ns=>ns.map(n=>n.dataset.shopTier)),[tierIds[i]]);
   const text=await panel.locator('[data-shop-preview]').innerText(),q=quote[tierIds[i]],sales=Math.min(3,q.demand);
   assert(text.includes(sales*q.price+' G')&&text.endsWith(String(3-sales)),text);
  }
  const measured=await grid.evaluate(g=>{
   const rect=n=>n.getBoundingClientRect();const frame=rect(g);const buttons=[...g.querySelectorAll('button')];
   // A single painted line may contain several fallback-font fragments.
   // Group actual vertically overlapping runs, not DOM text-node count.
   const textBounds=n=>{const r=document.createRange();r.selectNodeContents(n);const lines=[];
    for(const x of [...r.getClientRects()].filter(x=>x.width>0&&x.height>0)){
     const line=lines.find(y=>Math.min(y.bottom,x.bottom)-Math.max(y.top,x.top)>=Math.min(y.bottom-y.top,x.height)*0.6);
     if(line){line.left=Math.min(line.left,x.left);line.right=Math.max(line.right,x.right);line.top=Math.min(line.top,x.top);line.bottom=Math.max(line.bottom,x.bottom);line.width=line.right-line.left}
     else lines.push({left:x.left,right:x.right,top:x.top,bottom:x.bottom,width:x.width});
    }return lines.sort((a,b)=>a.top-b.top);
   };
   return {horizontal:document.documentElement.scrollWidth>innerWidth+1,gridWidth:frame.width,buttons:buttons.map(b=>{
    const br=rect(b),label=b.querySelector('[data-shop-tier-label]'),quote=b.querySelector('[data-shop-tier-quote]'),lr=textBounds(label),qr=textBounds(quote);
    const contained=r=>r.left>=br.left-0.5&&r.right<=br.right+0.5&&r.top>=br.top-0.5&&r.bottom<=br.bottom+0.5;
    return {id:b.dataset.shopTier,label:label.textContent,quote:quote.textContent,width:br.width,height:br.height,left:br.left,right:br.right,
     labelWidth:lr[0]?.width,quoteWidth:qr[0]?.width,labelLines:lr.length,quoteLines:qr.length,contained:[...lr,...qr].every(contained),
     separated:lr.at(-1)?.bottom<=qr[0]?.top+0.5,overflow:b.scrollWidth>b.clientWidth+1,hit:b.contains(document.elementFromPoint(br.x+br.width/2,br.y+br.height/2))};
   })};
  });
  assert(!measured.horizontal,JSON.stringify(measured));for(let i=0;i<3;i++){
   const b=measured.buttons[i],q=quote[tierIds[i]];assert.equal(b.id,tierIds[i]);assert.equal(b.label,labels[l][i]);assert.equal(b.quote,q.price+' G ×'+q.demand);
   assert(b.width>=42&&b.height>=44&&b.labelLines===1&&b.quoteLines===1&&b.contained&&b.separated&&!b.overflow&&b.hit,JSON.stringify({width,height,l,surface,b}));
   if(i)assert(measured.buttons[i-1].right<=b.left+0.5,JSON.stringify(measured));
  }
  assert.deepEqual(await read(),beforeLayout,'price choices cannot mutate saved stock, gold or time');
  if(shots&&surface==='property'){await grid.screenshot({path:shots+'/tier-grid-'+width+'-'+l+'.png'});if(l===1)await p.screenshot({path:shots+'/property-pricing-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});}
  console.log('PASS price-tier single lines and three tap targets',JSON.stringify({width,height,l,surface,...measured}));
 }
 await p.evaluate(l=>window.setShopView('life',l),lang);
 if(!await panel.locator('[data-shop-tier-grid]').isVisible())await click(panel.locator('summary').first());
 const first=await read();await p.locator('[data-shop-good]').selectOption(first.featured);await p.locator('[data-shop-quantity]').selectOption('3');await click(p.locator('[data-shop-tier="'+tier+'"]'));
 const stock=p.locator('[data-shop-stock-action]');assert(await stock.isEnabled());await stock.scrollIntoViewIfNeeded();await shot('pricing');await click(stock);await p.waitForFunction(()=>window.read().shop?.length===1);
 const stored=await read();assert.equal(stored.goods[first.featured],first.goods[first.featured]-3);assert.equal(stored.gold,first.gold);assert.equal(stored.pending.tier,tier);await p.locator('[data-shop-stock="3"]').waitFor();const yard=p.locator('[data-yard-view]');await yard.scrollIntoViewIfNeeded();await shot('stocked-yard');const serve=p.locator('[data-shop-serve]');assert(await serve.isDisabled());await serve.scrollIntoViewIfNeeded();await shot('stocked');
 await p.evaluate(()=>window.restore());assert.deepEqual(await read(),stored);assert(await serve.isDisabled());
 await p.evaluate(()=>window.wait());await p.locator('[data-shop-status="customer"]').waitFor();assert(await serve.isEnabled());const before=await read();const actor=p.locator('[data-shop-buyer]');await actor.waitFor();await actor.locator('image').evaluateAll(els=>Promise.all(els.map(e=>{const i=new Image();i.src=e.href.baseVal;return i.decode()})));assert.equal(await actor.getAttribute('data-shop-buyer'),stored.customer);
 await yard.scrollIntoViewIfNeeded();await shot('customer-yard');await serve.scrollIntoViewIfNeeded();await shot('customer');await click(serve);await p.waitForFunction(()=>window.read().shop[0]?.close?.kind==='sold');
 const paid=await read(),sold=Math.min(before.price.demand,3);assert.equal(paid.gold,before.gold+sold*before.price.price);assert.equal(paid.goods[first.featured],before.goods[first.featured]+3-sold);assert.equal(paid.sales,sold);assert.equal(await actor.count(),0);assert.equal(await p.locator('[data-shop-stock="3"]').count(),0);
 await p.evaluate(()=>window.restore());assert.deepEqual(await read(),paid);await click(p.locator('[data-shop-history] summary'));assert.equal(await p.locator('[data-shop-receipt="sold"]').count(),1);await p.locator('[data-shop-receipt="sold"]').scrollIntoViewIfNeeded();await shot('complete');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 console.log('PASS real shop stock, actual scheduled buyer, sale and recovery',width,height,tier,sold);
 // Same saved fixture through the physical property entry's real component.
 // All stock/serve clicks are actual UI; use the existing test's identical
 // legal rest/clock procedure, then compare the two surfaces' exact saves.
 await p.evaluate(([x,y,lang])=>{window.init(x,y,lang);window.setShopView('property',lang)},[x,y,lang]);
 await p.locator('[data-city-property="home"]').waitFor();assert.deepEqual(await read(),first);const physical=p.locator('[data-city-property] [data-home-shop-panel]');
 await click(physical.locator('summary').first());
 await physical.locator('[data-shop-good]').selectOption(first.featured);await physical.locator('[data-shop-quantity]').selectOption('3');await click(physical.locator('[data-shop-tier="'+tier+'"]'));
 await click(physical.locator('[data-shop-stock-action]'));await p.waitForFunction(()=>window.read().shop?.length===1);assert.deepEqual(await read(),stored);
 await p.evaluate(()=>window.restore());assert.deepEqual(await read(),stored);
 await p.evaluate(()=>window.wait());await physical.locator('[data-shop-status="customer"]').waitFor();assert.deepEqual(await read(),before);
 await p.locator('[data-city-property] [data-shop-buyer]').waitFor();const physicalServe=physical.locator('[data-shop-serve]');assert(await physicalServe.isEnabled());await click(physicalServe);await p.waitForFunction(()=>window.read().shop[0]?.close?.kind==='sold');assert.deepEqual(await read(),paid);
 await p.evaluate(()=>window.restore());assert.deepEqual(await read(),paid);await click(physical.locator('[data-shop-history] summary'));assert.equal(await physical.locator('[data-shop-receipt="sold"]').count(),1);
 await physical.locator('[data-shop-receipt="sold"]').scrollIntoViewIfNeeded();await shot('property-complete');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);console.log('PASS physical property sale exactly equals LifePanel',width,height,tier,sold,paid.revenue);await p.close();
}}finally{await browser.close();}
