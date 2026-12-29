import './frontier-webp.mjs';
import {isSourceAsset} from './source-asset-exclusions.mjs';
async function walkRoom(p){
 const room=p.locator('[data-room]');
 await room.waitFor();
 if(await room.locator('defs pattern').count()<4)throw Error('facility materials not rendered');
 for(const i of [18,17]){
  await room.locator('[data-floor="'+i+'"]').tap();
  await p.locator('[data-room][data-position="'+i+'"]').waitFor();
 }
}
async function reportRoom(p,name){
 const room=p.locator('[data-room="'+name+'"]');
 await room.waitFor();
 await room.evaluate(el=>Promise.all(Array.from(el.querySelectorAll('image'),node=>{
   const img=new Image();img.src=node.href.baseVal;return img.decode();
 })));
 await reportView(name,room);
}
async function reportView(name,element){
 if(process.env.GITHUB_ACTIONS!=='true')return;
 const jpg=await element.screenshot({type:'jpeg',quality:82});
 for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-'+name+' '+chunk);
}
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {mealEffect} from './provisions';
import {saveAdventure,loadAdventures} from './save';
import {addressKey,dayAt,townAt,residentsAt,residentRoutine} from './world';
import {fieldCamera,fieldPoint,landscape,neighbors,worldCell} from './landscape';
for(const region of Object.keys(trails))for(const [x,y] of [[0,0],[3,-7],[-9,4],[11,12],...Array.from({length:32},(_,x)=>[x,0])]){
 const {cells,trees,pond,path,available}=landscape(region,x,y);
 for(const i of cells)for(const w of [480,740,1210]){
  const h=w*.61,p=fieldPoint(i),c=fieldCamera(i,w,h);
  if(!(Math.abs(p.x-c.x)<=w/2-159&&p.y-c.y>=91-h/2&&p.y-c.y<=h/2-37))throw Error('camera cropped hero');
 }
 if(new Set(cells).size!==625||new Set([...trees,...pond]).size!==trees.length+pond.length)throw Error('invalid field');
 for(const [gx,gy] of [[2,-10],[14,2],[-10,2],[2,14]]){
  const gate=worldCell(gx,gy),route=path(12,gate);
  if(route.at(-1)!==gate)throw Error('gate unreachable '+region);
  let prev=12;
  for(const i of route){
   if(!available(i)||!neighbors(prev).includes(i))throw Error('impassable step');
   prev=i;
  }
 }
}
import {trails,beside,trailRoute} from './trails';
for(const [region,{trees,pond,road}] of Object.entries(trails)){
 const blocked=new Set([...trees,...pond]);
 const reached=new Set([12]);
 for(const i of reached)for(let j=0;j<25;j++)if(!blocked.has(j)&&beside(i,j))reached.add(j);
 for(const start of reached)for(let goal=0;goal<25;goal++){
  const route=trailRoute(region,start,goal);
  let at=start;
  for(const next of route){
   if(blocked.has(next)||!beside(at,next))throw Error('invalid route');
   at=next;
  }
  if(blocked.has(goal)?route.length:at!==goal)throw Error('bad destination');
 }
 if(blocked.has(12)||reached.size+blocked.size!==25||!reached.has(2)||!pond.some(i=>beside(2,i))||
   !road.every((v,i)=>reached.has(v)&&(!i||beside(v,road[i-1]))))throw Error('unreachable trail');
}
import {stallMarket,dailyBundle,supplyOrder,marketPrice} from './life';
import {PlotBuilder} from './PlotBuilder';
import {canWalk,props,validPlot,footprint,owner} from './plot';
import {WorldMap} from './Town';
import DelveView from './Delve.tsx';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {plannedWalk} from './frontierWorld';
import {ruinLayout,circuitAt} from './ruinSystems';
import {fieldFloor} from './frontierWorld';
import {project} from './quarter';
const root=createRoot(document.querySelector('main'));
const noop=()=>{};
let s=play(startAdventure({...defaultCharacter(),name:'Aoi',portrait:'f1'},'test-adventure'),{type:'enter'});
const home=s.delve.cell;
const next=plannedWalk(s)[0];
window.next=next;window.delta=next-home;
window.points=[next,home].map(i=>project(i));
function send(action){
 if(action)s=play(s,action);
 window.cell=s.delve?.cell;
 if(s.delve){
  window.mode=circuitAt(s)?.mode;
  window.shortcutOpen=fieldFloor(s).open.has(ruinLayout(s.location,s.delve.floor).shortcut);
 }
 root.render(s.delve?<DelveView state={s} t={v=>v[0]} send={send} modalOpen={false}
  onCampViewChange={noop} declare={noop} showStats={noop}/>:<div>Returned</div>);
}
window.buildCheck=()=>{
 let a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'test-build');
 const key=addressKey(a.location);
 a.workshop[key]={level:1,planted:[]};
 a.goods.timber=10;a.goods.ore=10;
 const edit=(cell,piece)=>{a=play(a,{type:'plot',cell,piece})};
 edit(7,2);
 const pass=()=>canWalk(a.workshop[key].plot,12,7);
 if(pass())throw Error('cliff');
 edit(12,3);
 if(!pass()||!canWalk(a.workshop[key].plot,7,12))throw Error('stairs');
 edit(7,1);
 if(pass())throw Error('wall');
 edit(7,null);edit(12,null);edit(7,null);
 if(new Set(props.map(p=>p.id)).size!==props.length)throw Error('duplicate');
 for(const p of props)for(let d=0;d<4;d++){
   const cells=footprint(7,p.id+d);
   if(cells.length>1){
     edit(24,p.id+d);
     if(a.workshop[key].plot[24].length)throw Error('boundary');
     edit(7,0);edit(7,p.id+d);
     if(a.workshop[key].plot[7].length!==1)throw Error('uneven');
     edit(7,null);
   }
   for(const i of cells)edit(i,0);
   edit(7,p.id+d);
   const plot=JSON.parse(JSON.stringify(a.workshop[key].plot));
   if(plot[7][1]!==p.id+d||!validPlot(plot)||pass())throw Error('placement');
   for(const i of cells){
     if(owner(plot,i)!==7||canWalk(plot,i,i+5))throw Error('collision');
     edit(i,1);
     if(owner(a.workshop[key].plot,i)!==7)throw Error('overlay');
   }
   edit(cells.at(-1),null);
   for(const i of cells)edit(i,null);
 }
 const balance=a.goods.timber;
 if(window.innerWidth>=1000){
   a.goods.timber+=20;edit(0,10000100);edit(3,10000116);edit(15,10000048);edit(19,10000140);edit(22,10000144);a.goods.timber=balance;
 }
 root.render(<PlotBuilder home={a.workshop[key]} s={a} t={v=>v[0]} send={noop}/>);
 return balance;
};
window.gardenTrip=()=>{
 let a=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'garden-trip');
 const key=addressKey(a.location);
 a.workshop[key]={level:1,planted:[]};
 a.goods.seed=2;a.goods.grain=0;a.goods.timber=20;
 const send=action=>{a=play(a,action);render();return true};
 const render=()=>root.render(<PlotBuilder key="farm" home={a.workshop[key]} s={a} t={v=>v[0]} send={send}/>);
 window.ledger=()=>[a.goods.grain,a.gold,marketPrice(a,'grain',true),a.goods.timber];
 window.farmShift=()=>{
  a.time+=(14-a.time%24+24)%24;
  a.workshop[key].planted=[a.time,a.time+5];
  a.gold=5;
  const resident=residentsAt(a.location).find(r=>residentRoutine(r,a.time).working);
  a.friends[resident.id]={resident,trust:4,offeredDay:0,visitedDay:0};
  const job={type:'build',mode:'harvest',worker:resident.id};
  const poor={...a,gold:0};
  if(play(poor,job)!==poor)throw Error('free harvest');
  const {good}=supplyOrder(a);
  a.exploredLandmarks[key]=true;
  a.goods[good]++;
  const delivery={type:'trade',supply:true,sell:true,good,courier:resident.id};
  const shipped=play(a,delivery);
  if(shipped===a||play(shipped,job)!==shipped)throw Error('double shift');
  window.workshopShift=()=>{
   const craft={type:'craft',recipe:'seed',worker:resident.id};
   const free={...a,time:a.time+24};
   if(play(free,craft)!==free)throw Error('missing tools');
   for(const [cell,piece] of [[0,10000025],[4,10000030],[10,10000020],[19,10000195],[8,10000058]])send({type:'plot',cell,piece});
   if(play(a,craft)!==a)throw Error('craft after harvest');
   a.time+=24;
   a.goods.thread=2;a.goods.fish=2;a.goods.herb=3;
   for(const recipe of ['seed','tonic','lantern','ration']){
    const made=play(a,{...craft,recipe});
    const manual=play(a,{type:'craft',recipe});
    if(made===a||made.gold!==a.gold-1||made.time!==a.time||made.xp!==a.xp||made.goods[recipe]!==manual.goods[recipe]||made.goods[recipe]<=a.goods[recipe])throw Error('workshop '+recipe);
   }
   const empty={...a,goods:{...a.goods,grain:0}};
   if(play(empty,craft)!==empty)throw Error('missing grain');
   if(play(a,job)===a)throw Error('expected ripe crop');
   window.stallFixture=()=>{
    const {id,featured}=stallMarket(a);
    const sale={type:'trade',good:featured,sell:true,stallOrder:id};
    a.goods[featured]=2;
    if(play(a,sale)!==a)throw Error('missing stall');
    send({type:'plot',cell:15,piece:10000041});
    const base=marketPrice(a,featured,true);
    window.stallReceipt=()=>[a.gold,a.goods[featured],a.counters.trades,a.time];
    window.stallCheck=()=>{
     if(play(a,sale)!==a)throw Error('repeat bonus');
     const tomorrow={...a,time:a.time+24};
     if(stallMarket(tomorrow).featured===featured||play(tomorrow,sale)!==tomorrow)throw Error('stale order');

    };
    return [a.gold,base,a.counters.trades,a.time];
   };
   window.craftDone=()=>{
    if(play(a,job)!==a||play(a,craft)!==a)throw Error('craft shift reused');
    return [a.time,a.xp,a.gold,a.goods.grain,a.goods.seed,a.counters.crafted];
   };
   render();
   return [a.time,a.xp,a.gold-1,a.goods.grain-1,a.goods.seed+1,a.counters.crafted+1];
  };
  const before=[a.time,a.xp,a.goods.grain+3,4,1];
  window.farmDone=()=>{
   if(play(a,delivery)!==a)throw Error('second job');
   return [a.time,a.xp,a.goods.grain,a.gold,a.workshop[key].planted.length];
  };
  render();return before;
 };
 window.ripen=()=>{a.time=a.workshop[key].planted[0];render()};
 window.reclaim=cell=>send({type:'plot',cell,piece:null});
 for(const [cell,piece] of [[0,10000041],[8,10000058],[15,10000059],[22,10000221],[4,10000276],[19,10000292]])a=play(a,{type:'plot',cell,piece});
 render();
};
window.travelMap=()=>{
 const main=document.querySelector('main');
 delete main.dataset.delve;
 main.dataset.townView='map';
 const render=()=>root.render(<WorldMap state={s} t={v=>v[0]} send={a=>{
   s=play(s,a);
   window.travelled=s.location.x!==start.x||s.location.y!==start.y;
   render();
   return true;
 }}/>);
 window.coastalTrip=(region="coast")=>{
   s=startAdventure({...defaultCharacter(),name:'Kai',portrait:'f1'},'coastal-test');
   for(let x=0;x<500&&townAt(s.location).biome!==region;x++)s.location={...s.location,x};
   if(townAt(s.location).biome!==region)throw Error('no coast');
   s.knownTowns[addressKey(s.location)]=s.location;
   s.gold=100;
   window.editStall=place=>{
     const key=addressKey(s.location);
     if(place){s.workshop[key]={level:1,planted:[]};s.goods.timber=5}
     s=play(s,{type:'plot',cell:place?0:6,piece:place?10000041:null});
     render();
     return s.goods.timber;
   };
   window.setupFriend=()=>{
     s.time+=(14-s.time%24+24)%24;
     const resident=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
     const {good}=supplyOrder(s);
     const action={type:'trade',supply:true,sell:true,good,courier:resident.id};
     s.goods[good]=2;
     s.friends[resident.id]={resident,trust:3,visitedDay:0,offeredDay:0};
     if(play(s,action)!==s)throw Error('low trust');
     s.friends[resident.id].trust=4;
     s.followers.push(resident.id);
     if(play(s,action)!==s)throw Error('follower dispatched');
     s.followers.pop();
     const lunch={...s,time:s.time-s.time%24+12};
     if(play(lunch,action)!==lunch)throw Error('lunch dispatch');
     window.verifyDay=()=>{
       if(saveAdventure(s,null)!=='saved')throw Error('dispatch save failed');
       const copy=loadAdventures().find(slot=>slot.id===s.id);
       if(!copy)throw Error('dispatch load failed');
       if(play(copy,action)!==copy)throw Error('repeat delivery');
       copy.time+=24;
       if(play(copy,action)===copy)throw Error('next day blocked');
       const b=dailyBundle(copy);
       copy.goods[b.good]=copy.goods[b.extra]=2;
       const parcel={...action,bundleId:b.id};
       const out=play(copy,parcel);
       if(out.time!==copy.time||out.gold!==copy.gold+b.price-1||out.goods[b.good]!==1||out.goods[b.extra]!==1||!dailyBundle(out).claimed)throw Error('courier bundle');
       if(play(out,action)!==out||play(out,{...parcel,courier:undefined})!==out)throw Error('dispatch or bundle reused');
     };
     render();
   };
   window.stockBundle=()=>{
     s.time+=(9-s.time%24+24)%24;
     const {id,good,extra,price,hours}=dailyBundle(s);
     if(extra===good)throw Error('duplicated bundle material');
     const action={type:'trade',good,supply:true,sell:true,bundleId:id};
     s.goods[good]=2;s.goods[extra]=0;
     if(play(s,action)!==s)throw Error('missing second item');
     s.goods[extra]=2;
     if(play(s,{...action,bundleId:'wrong'})!==s)throw Error('wrong order');
     window.bundleReceipt=()=>[s.gold,s.time,s.goods[good],s.goods[extra],dailyBundle(s).claimed];
     window.checkBundle=()=>{
       if(play(s,action)!==s)throw Error('repeat bundle');
       if(region==='academy'){
         const slot={...s,id:'bundle-test'};
         if(saveAdventure(slot,null)!=='saved')throw Error('bundle save');
         const restored=loadAdventures().find(v=>v.id===slot.id);
         if(!restored||play(restored,action)!==restored)throw Error('repeat after restore');
         const origin=restored.location;
         let other={...origin};
         do{other.x++}while(other.x<1000&&townAt(other).biome!==region);
         if(townAt(other).biome!==region)throw Error('second town');
         restored.location=other;
         restored.knownTowns[addressKey(other)]=other;
         restored.exploredLandmarks[addressKey(other)]=true;
         const b=dailyBundle(restored);
         restored.goods[b.extra]=3;restored.goods[b.good]=3;
         const next=play(restored,{...action,bundleId:b.id});
         if(next===restored)throw Error('other town blocked');
         next.location=origin;
         if(play(next,action)!==next)throw Error('first town reset');
       }
       s.time+=24;
       const tomorrow=dailyBundle(s);
       if(tomorrow.extra===extra||tomorrow.claimed)throw Error('daily rotation');
       s.goods[tomorrow.extra]=1;
       if(play(s,action)!==s)throw Error('stale order');
       render();
     };
     render();
     return [s.gold,s.time,price,hours];
   };
   window.stockOrder=()=>{
     s.exploredLandmarks[addressKey(s.location)]=true;
     const {good}=supplyOrder(s);
     s.goods[good]=1;
     window.invoice=()=>[s.gold,s.time,s.goods[good]];
     render();
   };
   window.wallet=()=>[s.gold,s.goods.grain,s.time];
   s.goods.fish=0;s.goods.grain=1;s.lastMealAt=s.time-8;
   window.catchState=()=>[s.goods.fish,s.goods.grain,s.journey.meals['tide-rice']??0,mealEffect(s,'travel'),mealEffect(s,'finesse')];
   render();
 };
 window.beforeNorthTrip=()=>{
   s=play(s,{type:'field',operation:{kind:'mark',place:s.location,label:'Base'}});
   // First nearby tile is north. Pick a departure day, then use real travel.
   const n=s.location;
   while((n.x+2*(n.y-1)+dayAt(s.time))%3!==0)s.time+=24;
   render();
 };
 const start=s.location;
 render();
};
window.visitFixture=which=>{
 const layout=ruinLayout(s.location,s.delve.floor);
 s={...s,delve:{...s.delve,cell:layout[which]}};
 send();
 return layout.savedMoves;
};
send();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  // Keep the same visibility/action assertions while allowing slow shared runners to settle.
  p.setDefaultTimeout(10000);
  const retiredRequests=[];
  p.on('request',r=>{if(/\/buildkit\.(?:png|webp)$/.test(new URL(r.url()).pathname))retiredRequests.push(r.url())});
  p.on('pageerror',e=>console.error(e.message));
  await p.route('**/*',r=>{
   const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main" data-delve="true"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');
  for(const name of ['adventure','frontierLayout','frontierCombat','workshopCatalog','townPlaza'])await p.addStyleTag({path:dir+'/'+name+'.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  const field=p.getByRole('img',{name:'探索経路'});
  await field.waitFor();
  const home=await p.evaluate(()=>window.cell);
  const initial=await field.getAttribute('viewBox');
  for(const name of ['拡大','縮小']){
   await p.getByRole('button',{name,exact:true}).tap();
   await p.waitForFunction(([v,reset])=>(document.querySelector('svg[aria-label="探索経路"]').getAttribute('viewBox')===v)===reset,[initial,name==='縮小'],{timeout:2500});
   assert.equal(await p.evaluate(()=>window.cell),home);
  }
  for(const i of [0,1]){
   if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/delve-'+width+'-'+i+'.png'});
   const point=await field.evaluate((el,index)=>{
    const {x,y}=window.points[index];
    const pt=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());
    return [pt.x,pt.y];
   },i);
   await p.touchscreen.tap(...point);
   await p.getByRole('button',{name:'一歩進む'}).tap();
   assert.equal(await p.evaluate(()=>window.cell)===home,i===1);
  }
  const delta=await p.evaluate(()=>window.delta);
  const [label,key]=new Map([[1,["右","ArrowLeft"]],[-1,["左","ArrowRight"]],[9,["下","ArrowUp"]],[-9,["上","ArrowDown"]]]).get(delta);
  await p.getByRole("button",{name:label+"へ移動",exact:true}).tap();
  assert.equal(await p.evaluate(()=>window.cell),home+delta);
  await p.keyboard.press(key);
  assert.equal(await p.evaluate(()=>window.cell),home);
  await p.getByRole("button",{name:"一人称",exact:true}).tap();
  await p.getByRole("button",{name:"左を向く",exact:true}).tap();
  assert.equal(await p.evaluate(()=>window.cell),home);
  await p.getByRole('button',{name:'地上へ戻る'}).tap();
  await p.getByText('Returned').waitFor();
  assert.equal(await p.evaluate(()=>window.buildCheck()),10);
  for(const id of [32,36,40]){
   await p.locator('[data-object="'+id+'"]').tap();
   for(let d=0;d<4;d++){
    const frame=p.locator('[data-frame="'+(id+d)+'"][opacity="0.55"]');
    await frame.waitFor();
    assert.equal(await frame.getAttribute('viewBox'),[d%2,Math.floor(d/2),1,1].join(' '));
    if(!d)await frame.locator('image').evaluate(async el=>{
     const img=new Image();img.src=el.href.baseVal;await img.decode();
     if(img.width!==img.height||img.width%2)throw Error('bad sheet');
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=64;
     const ctx=canvas.getContext('2d');
     const seen=new Set();
     const half=img.width/2;
     for(let k=0;k<4;k++){
      ctx.clearRect(0,0,64,64);
      ctx.drawImage(img,k%2*half,Math.floor(k/2)*half,half,half,0,0,64,64);
      const pixels=ctx.getImageData(0,0,64,64).data;
      if(pixels[3]>32||pixels[(32*64+32)*4+3]<128)throw Error('bad alpha');
      seen.add(canvas.toDataURL());
     }
     if(seen.size!==4)throw Error('duplicate view');
    });
    await p.locator('[data-turn]').tap();
   }
  }
  await p.locator('.sa-build-yard select').selectOption('10000028');
  await p.locator('[data-frame="10000028"]').waitFor();
  await p.locator('[data-turn]').tap();
  await p.locator('[data-frame="10000029"]').waitFor();
  await p.evaluate(()=>Promise.all([...document.querySelectorAll('.sa-build-yard image')].map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(width===1200)await reportView('yard',p.locator('[data-yard-view]').first());
  await p.evaluate(()=>window.gardenTrip());
  await p.locator('[data-sow]').tap();
  assert.ok(await p.locator('[data-reap]').isDisabled());
  await p.evaluate(()=>window.ripen());
  await p.locator('[data-reap]').tap();
  await p.locator('[data-sell-grain]:enabled').waitFor();
  const [crop,cash,price]=await p.evaluate(()=>window.ledger());
  assert.equal(crop,3);
  if(width===1200)await reportView('farm',p.locator('.sa-build-yard'));
  await p.locator('[data-sell-grain]').tap();
  assert.deepEqual((await p.evaluate(()=>window.ledger())).slice(0,2),[2,cash+price]);
  const expectedFarm=await p.evaluate(()=>window.farmShift());
  await p.locator('[data-harvest-jobs] summary').tap();
  if(width===1200)await reportView('farm-shift',p.locator('.sa-build-yard'));
  await p.locator('[data-harvest-worker]:enabled').tap();
  await p.locator('[data-harvest-jobs]').waitFor({state:'detached'});
  assert.deepEqual(await p.evaluate(()=>window.farmDone()),expectedFarm);
  await p.evaluate(()=>{window.reclaim(6);window.reclaim(8);window.reclaim(15);window.reclaim(22);window.reclaim(4);window.reclaim(19)});
  await p.locator('[data-garden-services]').waitFor({state:'detached'});
  assert.equal((await p.evaluate(()=>window.ledger()))[3],20);
  const workshopExpected=await p.evaluate(()=>window.workshopShift());
  const tools=p.locator('[data-work-order="seed"]');
  await tools.locator('summary').tap();
  if(width===1200)await reportView('workshop-shift',p.locator('.sa-build-yard'));
  await tools.locator('[data-craft-worker]:enabled').tap();
  await tools.locator('[data-craft-worker]:disabled').waitFor();
  assert.deepEqual(await p.evaluate(()=>window.craftDone()),workshopExpected);
  await tools.locator('summary').tap();
  const [till,baseSale,tradeCount,shopTime]=await p.evaluate(()=>window.stallFixture());
  await p.locator('[data-shop] summary').tap();
  assert.equal(await p.locator('[data-stall-good]').count(),4);
  const special=p.locator('[data-special="4"]');
  const product=await special.getAttribute('data-stall-good');
  if(width===1200)await reportView('market-day',p.locator('.sa-build-yard'));
  await special.tap();
  await special.waitFor({state:'detached'});
  assert.deepEqual(await p.evaluate(()=>window.stallReceipt()),[till+baseSale+4,1,tradeCount+1,shopTime]);
  await p.evaluate(()=>window.stallCheck());
  const regular=p.locator('[data-stall-good="'+product+'"]');
  await regular.tap();
  await p.locator('[data-stall-good="'+product+'"]:disabled').waitFor();
  assert.deepEqual(await p.evaluate(()=>window.stallReceipt()),[till+baseSale*2+4,0,tradeCount+2,shopTime]);
  await p.evaluate(()=>window.travelMap());
  await p.locator('[data-enter-trail]').tap();
  await p.locator('[data-trail="12"]').waitFor();
  await p.locator('[data-overview]').tap();
  assert.equal(await p.locator('[data-step]').count(),625);
  if(width===1200)await reportView('overview',p.locator('[data-trail]'));
  await p.locator('[data-overview]').tap();
  await p.locator('[data-step="2"]').tap();
  await p.locator('[data-trail="2"]').waitFor();
  await p.keyboard.press('ArrowDown');
  await p.locator('[data-trail="7"]').waitFor();
  if(width===1200){
   await p.keyboard.press('Tab');
   await p.locator('[data-step="12"]').focus();
   await p.keyboard.press('Enter');
   await p.locator('[data-trail="12"]').waitFor();
   assert.equal(await p.locator('[data-step="12"]').evaluate(node=>
    document.activeElement===node&&node.style.stroke!==''&&
    !node.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true,cancelable:true}))),true);
  }else await p.locator('[data-step="12"]').tap();
  await p.locator('[data-trail="12"]').waitFor();
  await p.locator('[data-step="7"]').tap();
  await p.locator('[data-task="forage"]').waitFor();
  await p.locator('[data-step="2"]').tap();
  await p.locator('[data-task="fish"]').waitFor();
  if(width===1200){
   await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-trail] image')].map(el=>{
    const img=new Image();img.src=el.href.baseVal;return img.decode().catch(e=>{throw Error("Failed image "+img.src+": "+e.message)});
   })));
   await reportView('trail',p.locator('[data-trail]'));
  }
  await p.locator('[data-task="fish"]').tap();
  await p.locator('[data-task="fish"]:disabled').waitFor();
  await p.locator('[data-loot]').waitFor();
  assert.match(await p.locator('[data-trail-info]').innerText(),/次の採集.*:00/);
  await p.locator('[data-visit-kitchen]').tap();
  await p.locator('[data-trail-kitchen] summary').tap();
  await p.locator('[data-trail-kitchen] details[open]').waitFor();
  if(width===1200)await reportView('kitchen',p.locator('[data-trail-kitchen]'));
  await p.locator('[data-back-trail]').tap();
  await p.locator('[data-trail="2"]').waitFor();
  await p.locator('[data-trail-rest]').tap();
  await p.locator('[data-task="fish"]:disabled').waitFor();
  await p.locator('[data-trail-rest]').tap();
  await p.locator('[data-task="fish"]:enabled').waitFor();
  await p.locator('[data-leave-trail]').tap();
  await p.evaluate(()=>window.beforeNorthTrip());
  const pieces=p.locator('.sa-town-piece');
  await pieces.first().waitFor();
  assert.equal(await pieces.count(),5);
  await pieces.first().locator('img').evaluate(img=>img.decode());
  await p.getByRole('button',{name:'広域地図'}).tap();
  assert.equal(await p.locator('.sa-map-tile').count(),25);
  await p.locator('[data-world-scale="5"]').tap();
  assert.equal(await p.locator('.sa-map-tile').count(),225);
  assert.equal(await p.locator('.sa-map-tile > span[aria-hidden="true"]').first().evaluate(el=>getComputedStyle(el).backgroundSize),'300% 300%');
  if(width===1200)await reportView('atlas',p.locator('.sa-atlas'));
  await p.locator('[data-world-scale="15"]').tap();
  await p.getByRole('button',{name:'周辺の町'}).tap();
  // Every world-map town has a real touch target, never an underlying element
  // whose center is intercepted by the corner movement or action HUD.
  const pinProof=[];
  for(const piece of await pieces.all()){
   assert(await piece.evaluate(el=>{
    const b=el.getBoundingClientRect();
    const hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    return b.width>=30&&b.height>=30&&!!hit&&el.contains(hit);
   }), 'nearby town center is physically tappable: '+await piece.getAttribute('aria-label'));
   const model=await piece.locator('.sa-town-model').boundingBox();
   assert(model&&Math.abs(model.width-model.height)<1,'town atlas art remains square inside its larger touch target');
   await piece.tap();
   assert.equal(await piece.getAttribute('aria-pressed'),'true');
   pinProof.push({label:await piece.getAttribute('aria-label'),rect:await piece.boundingBox()});
  }
  console.log('PASS all five nearby town touch centers',width,height,JSON.stringify(pinProof));
  if(process.env.PIN_SHOTS){mkdirSync(process.env.PIN_SHOTS,{recursive:true});await p.screenshot({path:process.env.PIN_SHOTS+'/nearby-pins-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});}
  await pieces.first().tap();
  await p.getByRole('button',{name:/ここへ向かう/}).tap();
  await p.waitForFunction(()=>window.travelled);
  await p.getByText('旅の途中で水辺を発見').waitFor();
  await p.locator('[data-task="fish"]').tap();
  await p.locator('[data-loot]').waitFor();
  if(width===1200)await reportView('pool',p.locator('[data-trail]').locator('..'));
  await p.locator('[data-leave-trail]').tap();
  await pieces.first().waitFor();
  await p.getByRole('button',{name:'街道と目印'}).tap();
  await p.locator('[data-pin-list]').selectOption({index:1});
  await p.locator('[data-next-stop]').waitFor();
  if(width===1200)await reportView('guide',p.locator('.sa-travel-screen'));
  await p.locator('[data-follow-pin="1"]').tap();
  await p.waitForFunction(()=>window.travelled===false);
  if(await p.locator('[data-leave-trail]').count())await p.locator('[data-leave-trail]').tap();
  await pieces.first().waitFor();
  if(width===1200)for(const region of ['academy','alpine','grove','coast','sky','ember']){
   await p.evaluate(region=>window.coastalTrip(region),region);
   await p.locator('[data-enter-trail]').tap();
   await p.locator('[data-trail="12"]').waitFor();
   await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-trail] image')].map(el=>{
    const img=new Image();img.src=el.href.baseVal;return img.decode().catch(e=>{throw Error("Failed image "+img.src+": "+e.message)});
   })));
   await reportView('field-'+region,p.locator('[data-trail]'));
   const target=await p.locator('[data-site-route]').getAttribute('data-site-route');
   await p.locator('[data-site-route]').tap();
   // The river detour may exceed 32 steps at 110 ms per tile.
   await p.locator('[data-trail="'+target+'"]').waitFor({timeout:20000});
   if(region==='grove')await reportView('survey',p.locator('[data-trail]').locator('..'));
   const before=await p.evaluate(()=>window.wallet()[2]);
   await p.locator('[data-site-survey]').tap();
   await p.waitForFunction(t=>window.wallet()[2]>t,before);
   await p.evaluate(()=>window.stockOrder());
   const ship=p.locator('[data-supply]:enabled');
   await ship.waitFor();
   const [cash,clock]=await p.evaluate(()=>window.invoice());
   const pay=Number(await ship.getAttribute('data-pay'));
   await p.locator('[data-courier]').evaluate(async node=>{
    const img=new Image();img.src=node.href.baseVal;await img.decode();
    if(!img.naturalWidth)throw Error('missing courier');
   });
   await reportView('post-'+region,p.locator('[data-trail]').locator('..'));
   await ship.tap();
   await p.locator('[data-supply]:disabled').waitFor();
   assert.deepEqual(await p.evaluate(()=>window.invoice()),[cash+pay,clock+2,0]);
   if(region==='grove')for(const place of [true,false]){
    assert.equal(await p.evaluate(v=>window.editStall(v),place),place?0:5);
    await p.evaluate(()=>window.stockOrder());
    await ship.waitFor();
    const [gold,time]=await p.evaluate(()=>window.invoice());
    const value=Number(await ship.getAttribute('data-pay'));
    await ship.tap();
    await p.locator('[data-supply]:disabled').waitFor();
    assert.deepEqual(await p.evaluate(()=>window.invoice()),[gold+value,time+(place?1:2),0]);
    if(place){
     await p.evaluate(()=>window.setupFriend());
     await p.locator('[data-dispatch] summary').tap();
     const worker=p.locator('[data-worker]');
     await worker.waitFor();
     const [balance,now]=await p.evaluate(()=>window.invoice());
     const gross=Number(await ship.getAttribute('data-pay'));
     await reportView('dispatch',p.locator('[data-trail]').locator('..'));
     await worker.tap();
     await worker.waitFor({state:'detached'});
     assert.deepEqual(await p.evaluate(()=>window.invoice()),[balance+gross-1,now,1]);
     await p.locator('[data-next-shift]').waitFor();
     await p.evaluate(()=>window.verifyDay());
    }
   }
   const [balance,start,amount,hours]=await p.evaluate(()=>window.stockBundle());
   await p.locator('[data-bundle] summary').tap();
   const daily=p.locator('[data-daily-order]');
   assert.equal(Number(await daily.getAttribute('data-daily-order')),amount);
   if(region==='sky')await reportView('daily',p.locator('[data-trail]').locator('..'));
   await daily.tap();
   await daily.waitFor({state:'detached'});
   assert.deepEqual(await p.evaluate(()=>window.bundleReceipt()),[balance+amount,start+hours,1,1,true]);
   await p.evaluate(()=>window.checkBundle());
   await p.locator('[data-daily-order]:enabled').waitFor();
   await p.locator('[data-center-trail]').tap();
   await p.locator('[data-trail="12"]').waitFor({timeout:20000});
   await p.locator('[data-leave-trail]').tap();
  }
  await p.evaluate(()=>window.coastalTrip());
  await p.locator('[data-enter-trail]').tap();
  for(const i of [7,2]){
   await p.locator('[data-step="'+i+'"]').tap();
   await p.locator('[data-trail="'+i+'"]').waitFor();
  }
  await p.locator('[data-task="fish"]').tap();
  await p.locator('[data-loot]').waitFor();
  const [fish]=await p.evaluate(()=>window.catchState());
  assert.ok(fish>0);
  // The cookhouse is a real world-space prop. The narrow portrait camera
  // follows the fisherman away from it; scrolling an SVG cannot reveal a
  // clipped world coordinate. Use the player's Overview control only when
  // the prop is not a physical touch target, not a forced/hidden DOM click.
  const cookhouse=p.locator('[data-stall]'),trail=p.locator('[data-trail]');
  await cookhouse.waitFor({state:'attached'});
  await cookhouse.evaluate(async el=>{const art=new Image();art.src=el.href.baseVal;await art.decode();if(!art.naturalWidth)throw Error('missing cookhouse art')});
  const cookhouseTouch=()=>{
    const el=document.querySelector('[data-stall]');if(!el)return null;
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
    const hit=document.elementFromPoint(x,y);
    return hit&&el.contains(hit)?[x,y]:null;
  };
  const revealedWithOverview=!(await p.evaluate(cookhouseTouch));
  if(revealedWithOverview){
   assert.equal(await trail.getAttribute('data-scale'),'1','natural trail camera before revealing cookhouse');
   await p.locator('[data-overview]').tap();
   await p.locator('[data-trail][data-scale="3"]').waitFor();
  }
  const cookhousePoint=await (await p.waitForFunction(cookhouseTouch)).jsonValue();
  if(process.env.PIN_SHOTS)await p.screenshot({path:process.env.PIN_SHOTS+'/cookhouse-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});
  await p.touchscreen.tap(...cookhousePoint);
  await p.locator('[data-trail-kitchen]').waitFor();
  await p.locator('[data-trail-kitchen] summary').tap();
  const rice=p.locator('[data-dish="tide-rice"]');
  await rice.getByRole('button',{name:/作る/}).tap();
  assert.deepEqual(await p.evaluate(()=>window.catchState()),[fish-1,0,1,0,0]);
  await rice.getByRole('button',{name:'食べる'}).tap();
  assert.deepEqual(await p.evaluate(()=>window.catchState()),[fish-1,0,0,1,1]);
  await p.locator('[data-back-trail]').tap();
  await p.locator('[data-trail="2"]').waitFor();
  if(revealedWithOverview){
   await p.locator('[data-trail][data-scale="3"]').waitFor();
   await p.locator('[data-overview]').tap();
   await p.locator('[data-trail][data-scale="1"]').waitFor();
  }
  assert.match(await p.locator('[data-trail-meal]').innerText(),/20h/);
  if(width===1200)await reportView('meal',p.locator('[data-trail]').locator('..'));
  await p.locator('[data-visit-plaza]').tap();
  await p.locator('[data-plaza="square"]').waitFor();
  await p.evaluate(()=>Promise.all([...document.querySelectorAll('[data-plaza] image')].map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(width===1200||width===568)await reportView('plaza'+width,p.locator('[data-plaza]'));
  const [money,,time]=await p.evaluate(()=>window.wallet());
  if(width===1200)await p.emulateMedia({reducedMotion:'no-preference'});
  for(const selector of ['[data-market-stall]','[data-inn]']){
    assert(await p.locator(selector).evaluate(el=>{
       const b=el.getBoundingClientRect(),hit=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
       return !!hit&&el.contains(hit);
    }),'plaza entrance center is a real touch target: '+selector);
  }
  if(process.env.PIN_SHOTS)await p.screenshot({path:process.env.PIN_SHOTS+'/plaza-entrances-'+width+'x'+height+'.jpg',type:'jpeg',quality:86});
  await p.locator('[data-market-stall]').tap();
  await walkRoom(p);
  if(width===1200)await reportRoom(p,'market');
  const grain=p.locator('[data-good="grain"]');
  await grain.getByRole('button',{name:/買う/}).tap();
  const [spent,qty]=await p.evaluate(()=>window.wallet());
  assert.ok(spent<money&&qty===1);
  await grain.getByRole('button',{name:/売る/}).tap();
  const [paid,left]=await p.evaluate(()=>window.wallet());
  assert.ok(paid>spent&&paid<=money&&left===0);
  const back=p.locator('[data-plaza-back]');
  await back.tap();
  await p.locator('[data-walker="195"]').waitFor();
  if(width===1200)await reportView('walk',p.locator('[data-plaza]'));
  await p.locator('[data-inn]').tap();
  await walkRoom(p);
  if(width===1200)await reportRoom(p,'inn');
  await p.locator('[data-sleep]').tap();
  assert.deepEqual(await p.evaluate(()=>window.wallet()),[paid-7,0,time+8]);
  await back.tap();
  await p.locator('[data-walker="285"]').waitFor();
  await back.tap();
  await p.locator('[data-trail="2"]').waitFor();
  assert.match(await p.locator('[data-trail-meal]').innerText(),/12h/);
  const departure=await p.evaluate(()=>window.wallet()[2]);
  await p.locator('[data-exit-road="0"]').tap();
  await p.waitForFunction(t=>window.wallet()[2]>t,departure);
  await p.locator('[data-leave-trail]').tap();
  // Place the player at fixtures; use real UI and transition logic for each interaction.
  await p.reload();
  for(const name of ['adventure','frontierLayout','frontierCombat','workshopCatalog','townPlaza'])await p.addStyleTag({path:dir+'/'+name+'.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  const tap=async name=>p.getByRole('button',{name}).first().tap();
  await p.evaluate(()=>window.visitFixture('inscription'));
  await tap('刻印を見る');
  await tap(/^刻印を読む/);
  await p.getByRole('button',{name:/記録済み/}).waitFor();
  const saving=await p.evaluate(()=>window.visitFixture('device'));
  await tap('仕掛けを見る');
  await tap('配線を調べる');
  if(saving>0)await p.locator('[data-shortcut-saving="'+saving+'"]').waitFor();
  await tap('土地の記録を使う');
  await p.waitForFunction(()=>window.mode==='channel');
  assert.equal(await p.evaluate(()=>window.shortcutOpen),saving>0);
  await p.getByRole('group',{name:'仕掛けの設定'}).getByRole('button').nth(1).tap();
  await tap(/^切り替える/);
  await p.waitForFunction(()=>window.mode==='isolate');
  assert.equal(await p.evaluate(()=>window.shortcutOpen),false);
  assert.deepEqual(retiredRequests,[],'retired building sheet never requested');
  assert(isSourceAsset('sprites/frontier-quarter/buildkit.png'));
  assert(isSourceAsset('sprites/frontier-quarter/codex/webp/buildkit.webp'));
  assert(!isSourceAsset('sprites/frontier-quarter/codex/webp/masonry.webp'));
  await p.close();
  console.log('PASS delve round trip',width,height,'without retired building sheet');
 }
}finally{await browser.close()}
