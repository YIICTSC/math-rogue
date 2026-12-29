import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {cityLayout,cityRoute} from './cityLayout';
import {cityLandPrice,cityHomeBuilt,CITY_HOME_ID} from './cityProperty';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,atOffset} from './world';
import {saveAdventure,loadAdventures} from './save';
import {yardRooms} from './plot';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
let state,key=0,lang=0;
const t=v=>v[lang]??v[0];
const check=(b,m)=>{if(!b)throw Error(m)};
function fresh(x=0,y=0){
 const s=startAdventure({...defaultCharacter(),name:'Land Maker',portrait:'f1',deathRule:'return-town'},'city-estate-proof');
 s.location={world:ACADEMY_WORLD,x,y};s.homeGate={...s.location};
 s.frontier.anchor={...s.location};s.knownTowns[addressKey(s.location)]={...s.location};
 s.time=9;s.lastMealAt=9;s.frontier.hydration=9;s.gold=500;
 s.goods.timber=90;s.goods.ore=90;s.goods.ration=10;
 const other=atOffset(s.location,1),old=addressKey(other);
 s.knownTowns[old]=other;s.workshop[old]={level:2,planted:[],plot:Array.from({length:25},(_,i)=>i===12?[0]:[])};
 return s;
}
const purchase=s=>({type:'city-land-buy',town:addressKey(s.location),quote:cityLandPrice(s),revision:s.revision});
function proof(){
 let s=fresh(),home=addressKey(s.location),cost=cityLandPrice(s),old=addressKey(atOffset(s.location,1));
 const initial=JSON.stringify(s.workshop[old]);
 const bad={...purchase(s),quote:0};check(play(s,bad)===s,'bad quote');
 check(play(s,{...purchase(s),town:old})===s,'wrong town');
 check(play(s,{...purchase(s),revision:s.revision+1})===s,'stale revision');
 const poor={...s,gold:cost-1};check(play(poor,purchase(poor))===poor,'insufficient funds');
 check(play(s,{type:'plot',cell:12,piece:0})===s,'no construction without rights');
 const paid=play(s,purchase(s));check(paid!==s&&paid.gold===s.gold-cost&&!cityHomeBuilt(paid),'single cost undeveloped lot');
 check(play(paid,purchase(paid))===paid&&play(paid,purchase(s))===paid,'duplicate');
 s=play(paid,{type:'yard-wall-perimeter',from:6,to:12,material:0,revision:paid.revision});
 check(s!==paid&&!cityHomeBuilt(s)&&yardRooms(s.workshop[home]).some(r=>r.roofHeight!==null),'roofed but inaccessible enclosure');
 s=play(s,{type:'edge-wall',cell:12,direction:5,operation:'door'});check(cityHomeBuilt(s),'roofed house with real entrance');
 const completed=JSON.stringify(s.workshop[home]),paidGold=s.gold;
 const neighbor=play(s,{type:'travel',direction:1});
 check(neighbor!==s&&addressKey(neighbor.location)===old&&cityHomeBuilt(neighbor),'pre-existing home retained');
 check(JSON.stringify(neighbor.workshop[old])===initial&&play(neighbor,purchase(neighbor))===neighbor,'legacy cannot repurchase');
 const returnHome=play(neighbor,{type:'travel',direction:3});check(returnHome!==neighbor&&addressKey(returnHome.location)===home,'travel return');
 check(JSON.stringify(returnHome.workshop[home])===completed&&returnHome.gold===paidGold,'house persists and no payment on revisit');
 const third=play(returnHome,{type:'travel',direction:2});check(third!==returnHome,'third town');
 const thirdPaid=play(third,purchase(third));check(thirdPaid!==third&&thirdPaid.gold===third.gold-cityLandPrice(third)&&!cityHomeBuilt(thirdPaid),'independent new parcel');
 check(JSON.stringify(thirdPaid.workshop[home])===completed&&JSON.stringify(thirdPaid.workshop[old])===initial,'all town properties isolated');
 return true;
}
function render(){root.render(<WorldMap key={key} state={state} t={t} send={send}/>);}
function send(a){const old=state;state=play(state,a);if(state===old)return false;if(saveAdventure(state,old.revision)!=='saved')throw Error('save failed');render();return true}
window.load=(x,y,l)=>{lang=l;localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY);state=fresh(x,y);key++;check(saveAdventure(state,null)==='saved','initialize');render()};
window.reopen=()=>{state=loadAdventures()[0];key++;render()};
window.data=()=>({location:addressKey(state.location),gold:state.gold,goods:state.goods,home:state.workshop[addressKey(state.location)],workshop:state.workshop,built:cityHomeBuilt(state),price:cityLandPrice(state)});
window.route=()=>cityRoute(cityLayout(state.location),{x:0,y:0},cityLayout(state.location).sites.find(s=>s.id===CITY_HOME_ID).door);
window.testModel=proof;
window.load(0,0,0);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y,locale] of [[390,844,-1,0,0],[844,390,1,0,2],[568,320,0,1,1],[1200,850,0,-1,0]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width!==1200,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure','frontierLayout','frontierCombat','frontierParameters','cityField'])await p.addStyleTag({path:dir+'/'+css+'.css'});
  await p.addScriptTag({content:outputFiles[0].text});
  assert(await p.evaluate(()=>window.testModel()));
  await p.evaluate(([x,y,l])=>window.load(x,y,l),[x,y,locale]);
  const data=()=>p.evaluate(()=>window.data()),shot=async name=>{if(shots)await p.screenshot({path:shots+'/city-estate-'+name+'-'+width+'.jpg',type:'jpeg',quality:85})};
  const tap=async selector=>width===1200?p.locator(selector).click():p.locator(selector).tap();
  const openLand=async()=>{
   await tap('[data-map-city]');await p.locator('[data-city-position="0,0"]').waitFor();
   const route=await p.evaluate(()=>window.route());assert(route.length>1);
   await p.locator('[data-city-guide]').selectOption('player-home');
   for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],dx=b.x-a.x,dy=b.y-a.y;
    const d=dy<0?0:dx>0?1:dy>0?2:3;
    if(width===1200)await p.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][d]);
    else await tap('[data-city-step="'+d+'"]');
    await p.locator('[data-city-position="'+b.x+','+b.y+'"]').waitFor();
   }
   assert.equal(await p.locator('[data-city-route]').getAttribute('data-city-route'),'0');
   await shot('street');await tap('[data-city-land-enter]');return route.at(-1);
  };
  const before=await data(),door=await openLand();
  assert.equal(await p.locator('[data-city-property]').getAttribute('data-city-property'),'available');
  assert.equal(await p.locator('[data-yard-view]').count(),0);
  await shot('purchase');await tap('[data-city-land-buy]');
  await p.locator('[data-city-property="owned"]').waitFor();
  assert.equal((await data()).gold,before.gold-before.price);
  assert.deepEqual((await data()).goods,before.goods);
  await p.locator('[data-yard-view]').waitFor();
  await tap('[data-yard-perimeter-mode]');await tap('[data-plot="6"]');await tap('[data-perimeter-start]');await tap('[data-plot="12"]');
  assert(await p.locator('[data-perimeter-apply]').isEnabled());await tap('[data-perimeter-apply]');
  assert.equal((await data()).built,false);
  await tap('[data-edge-mode]');await tap('[data-plot="12"]');await tap('[data-edge-direction="5"]');
  assert(await p.locator('[data-edge-operation="door"]').isEnabled());await tap('[data-edge-operation="door"]');
  await p.locator('[data-city-property="home"]').waitFor();
  await tap('[data-yard-perimeter-mode]');await tap('[data-perimeter-cancel]');
  await tap('[data-yard-room-settings] summary');await p.locator('[data-room-roof]').selectOption('7');await tap('[data-room-save]');
  const completed=await data();assert(completed.built);assert(Object.values(completed.home.roomSettings).some(room=>room.roof===7));assert.equal(completed.gold,before.gold-before.price);
  assert(Object.keys(completed.home.walls).length===8);assert(completed.goods.timber<before.goods.timber);
  await tap('[data-yard-roof-mode="solid"]');
  if(shots)await p.locator('[data-yard-view]').screenshot({path:shots+'/city-estate-roof-'+width+'.jpg',type:'jpeg',quality:85});
  await shot('home-built');await tap('[data-city-property-back]');
  await p.locator('[data-city-position="'+door.x+','+door.y+'"]').waitFor();
  assert(await p.locator('[data-city-building="player-home"]').count()>0,'real house marker in city');
  assert.equal(await p.locator('[data-city-building="player-home"]').first().getAttribute('data-city-wall'),'timber');
  assert.equal(await p.locator('[data-city-building="player-home"]').first().getAttribute('data-city-roof'),'mosaic');
  await shot('city-built');await p.evaluate(()=>window.reopen());
  const saved=await data();assert.deepEqual(saved.workshop,completed.workshop);assert.equal(saved.gold,completed.gold);
  await openLand();assert.equal(await p.locator('[data-city-property]').getAttribute('data-city-property'),'home');
  assert.equal(await p.locator('[data-city-land-buy]').count(),0);
  assert.deepEqual((await data()).workshop,completed.workshop);assert.deepEqual(errors,[]);
  console.log('PASS city rights purchase, walk, real room, town return and reload',width,height);await p.close();
 }
}finally{await browser.close();}
