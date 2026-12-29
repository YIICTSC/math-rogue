import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const source='public/sprites/frontier-quarter/codex/cx-000008.png',derived='public/sprites/frontier-quarter/codex/webp/codex/cx-000008.webp';
const sourceBytes=await readFile(source);
assert.equal(createHash('sha256').update(sourceBytes).digest('hex'),'5a4ed2d54414657babdcffbe6376c14710aa95e6e0abe0a28da46ea14e9a4789');
const atlas=await sharp(sourceBytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([atlas.info.width,atlas.info.height],[1448,1086]);
const rendered=await sharp(derived).ensureAlpha().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([rendered.info.width,rendered.info.height],[1448,1086]);
for(let k=0;k<atlas.data.length;k+=4)assert(atlas.data[k+3]===rendered.data[k+3]&&(!atlas.data[k+3]||atlas.data.readUInt32LE(k)===rendered.data.readUInt32LE(k)));
const rows=[0,345,660,1086],unique=new Set();
for(let r=0;r<3;r++)for(let c=0;c<4;c++){
 const {data,info}=await sharp(sourceBytes).extract({left:c*362,top:rows[r],width:362,height:rows[r+1]-rows[r]}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 let pixels=0,border=0;
 for(let y=0;y<info.height;y++)for(let x=0;x<362;x++){const a=data[(y*362+x)*4+3];if(a>1)pixels++;if((x===0||x===361||y===0||y===info.height-1)&&a>1)border++;}
 assert(pixels>1000&&border===0,'nonempty unclipped stage '+r+'/'+c);
 unique.add(createHash('sha256').update(data).digest('hex'));
}
assert.equal(unique.size,12);
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures} from './save';
import {addressKey,dayAt,residentsAt,residentRoutine,hash} from './world';
import {marketPrice,stallMarket} from './life';
import {cropFacilities,cropCanSow,cropHours,cropPlan,cropCells,cropStage,cropYield,validCrops} from './crops';
import {mealArt,mealEffect} from './provisions';
import {SCHOOL_ADVENTURE_SAVE_KEY as KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
function check(v,message){if(!v)throw Error(message)}
const home=s=>s.workshop[addressKey(s.location)];
const act=(s,mode,kind,cropId,worker)=>({type:'crop',mode,town:addressKey(s.location),revision:s.revision,kind,cropId,worker});
function fixture(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 const key=addressKey(s.location);s.time=14;s.lastMealAt=14;
 s.workshop[key]={level:2,planted:[s.time]};s.gold=70;
 for(const good of Object.keys(s.goods))s.goods[good]=100;
 s.goods.vegetable=0;s.goods.berry=0;
 for(const [cell,piece] of [[0,10000040],[7,10000140],[8,10000140],[9,10000140],[12,10000076],[14,10000060],[17,10000068],[19,10000052],[10,10000056]]){
  const a=play(s,{type:'plot',cell,piece});check(a!==s,'fixture placement '+piece);s=a;
 }
 s.exploredLandmarks[key]=true;
 const person=residentsAt(s.location).find(r=>residentRoutine(r,s.time).working);
 check(person,'resident on duty');s.friends[person.id]={resident:person,trust:4,offeredDay:0,visitedDay:0};
 return {s,key,worker:person.id};
}
const {s:original,key,worker}=fixture('crop-model');
const old=structuredClone(original);delete old.goods.vegetable;delete old.goods.berry;const slots=[old];
localStorage.setItem(KEY,JSON.stringify({schema:'school-adventure',serial:1,checksum:hash(JSON.stringify(slots)),slots}));
let s=loadAdventures().find(x=>x.id===old.id);
check(s.goods.vegetable===0&&s.goods.berry===0&&s.goods.honey===old.goods.honey&&JSON.stringify(s.workshop)===JSON.stringify(old.workshop),'true old save migration');
check(cropFacilities(home(s)).capacity===4&&cropFacilities(home(s)).irrigation&&cropFacilities(home(s)).compost,'actual facilities');
check(cropHours('grain',0)===22&&cropHours('grain',168)===20&&cropHours('grain',336)===24&&cropHours('grain',504)===32,'season time');
check(cropPlan(s,home(s),'berry').bonus===2&&cropPlan(s,home(s),'grain').bonus===1,'compost and ladder bonus');
const herbal={...s,frontier:{...s.frontier,skills:{...s.frontier.skills,herbalism:true}}};
check(cropPlan(herbal,home(herbal),'herb').bonus===2,'existing herbalism skill');
const noSeeds={...s,goods:{...s.goods,seed:0}};check(play(noSeeds,act(noSeeds,'sow','grain'))===noSeeds,'seed cost');
check(play(s,{...act(s,'sow','grain'),town:'wrong'})===s&&play(s,act(s,'sow','grain',undefined,worker))===s,'wrong town and invalid sow delegation');
let before=s;
for(const kind of ['grain','herb','vegetable','berry']){const q=act(s,'sow',kind),next=play(s,q);check(next!==s&&play(next,q)===next,'sow / stale revision');s=next;}
check(s.goods.seed===before.goods.seed-4&&s.time===before.time+4&&home(s).crops.length===4&&home(s).planted.length===1,'separate legacy tray');
check(play(s,act(s,'sow','grain'))===s&&play(s,act(s,'sow','berry'))===s&&cropCells(home(s)).size===4,'actual beds capacity');
const herb=home(s).crops[1],vegetable=home(s).crops[2],berry=home(s).crops[3];
check(cropStage(herb,s.time)===0&&cropStage(herb,herb.started+Math.ceil((herb.ready-herb.started)/2))===1&&cropStage(herb,herb.ready)===2,'three stages');
const noWater=play(s,{type:'plot',cell:14,piece:null});check(play(noWater,act(noWater,'water','vegetable',vegetable.started))===noWater,'cannot water without source');
check(play(s,act(s,'harvest','herb',herb.started))===s,'not ripe');
const water=act(s,'water','vegetable',vegetable.started);s=play(s,water);
check(home(s).crops[2].watered&&cropYield(home(s).crops[2])===cropYield(vegetable)+1&&play(s,act(s,'water','vegetable',vegetable.started))===s,'once only watering');
check(saveAdventure(s,before.revision)==='saved','crop save');
s=loadAdventures().find(x=>x.id===old.id);check(home(s).crops[2].watered&&validCrops(home(s).crops,s.time),'save reload');
let bad=structuredClone(s);home(bad).crops[0].ready++;
check(saveAdventure(bad,s.revision)==='unavailable','malformed dates rejected');
const trip=play(s,{type:'travel',direction:1});check(addressKey(trip.location)!==key&&trip.workshop[key].crops.length===4&&play(trip,act(s,'harvest','grain',home(s).crops[0].started))===trip,'travel saved crop / wrong town');
let dug=play(s,{type:'plot',cell:12,piece:null});check(home(dug).crops.length===4&&cropCells(home(dug)).size===3,'removed berry bush preserves crop');
const late=Math.max(...home(dug).crops.map(c=>c.ready))+120;
dug={...dug,time:late,lastMealAt:late,frontier:{...dug.frontier,hydration:late}};
check(play(dug,act(dug,'harvest','berry',berry.started))===dug,'no bush blocks collection without loss');
s=play(dug,{type:'plot',cell:12,piece:10000076});check(cropCells(home(s)).size===4&&cropStage(home(s).crops[3],s.time)===2,'restoration resumes ripe crop');
s={...s,time:s.time+(14-s.time%24+24)%24,lastMealAt:s.time};
const busy=play(s,{type:'build',mode:'harvest',worker});
check(busy!==s&&play(busy,act(busy,'harvest','vegetable',vegetable.started,worker))===busy,'legacy harvest uses same shift');
const delegated=act(s,'harvest','vegetable',vegetable.started,worker);
let harvested=play(s,delegated);check(harvested!==s&&harvested.goods.vegetable===cropYield(home(s).crops[2])&&harvested.time===s.time&&harvested.xp===s.xp&&harvested.gold===s.gold-1&&play(harvested,delegated)===harvested,'delegation true stock, replay blocked');
check(harvested.facilityLedger[key].crops.units===harvested.goods.vegetable&&harvested.facilityLedger[key].crops.fees===1,'actual ledger');
const manual=play(harvested,act(harvested,'harvest','berry',berry.started));check(manual.goods.berry===cropYield(berry)&&manual.xp===harvested.xp+3&&manual.time===harvested.time+1,'manual harvest time XP');
const price=marketPrice(manual,'berry',true),sold=play(manual,{type:'trade',good:'berry',sell:true,stallSale:true,stallQuote:stallMarket(manual).id,stallPrice:price});
check(sold.goods.berry===manual.goods.berry-1&&sold.gold===manual.gold+price,'crop sold via stall');
const cooked=play(sold,{type:'cook-dish',id:'garden-root-stew'});
check(cooked.goods.vegetable===sold.goods.vegetable-1&&cooked.journey.meals['garden-root-stew']>0&&mealArt('garden-root-stew')==='root-broth','vegetable recipe real stock/matching art');
const porridge=play(cooked,{type:'cook-dish',id:'garden-berry-porridge'});
check(porridge.goods.berry===cooked.goods.berry-1&&mealArt('garden-berry-porridge')==='red-porridge','fruit recipe real stock/matching art');
const eaten=play({...porridge,lastMealAt:0},{type:'eat-dish',id:'garden-berry-porridge'});
check(mealEffect(eaten,'recovery')===2&&mealEffect(eaten,'presence')===1,'real meal effect');
localStorage.removeItem(KEY);
let current=fixture('crop-ui').s;
const send=action=>{current=play(current,action);render()};
function render(){root.render(<PlotBuilder home={home(current)} s={current} t={v=>v[0]} send={send}/>)}
window.model=()=>({crops:home(current).crops??[],time:current.time,stock:current.goods.berry,ledger:current.facilityLedger,seed:current.goods.seed});
window.mid=()=>{const t=Math.max(...home(current).crops.map(c=>c.started+Math.ceil((c.ready-c.started)/2)));current={...current,time:t};render()};
window.wait=()=>{const t=Math.max(...home(current).crops.map(c=>c.ready));current={...current,time:t,lastMealAt:t,frontier:{...current.frontier,hydration:t}};render()};
window.saveReload=()=>{const code=saveAdventure(current,null);check(code==='saved','UI save');current=loadAdventures().find(x=>x.id===current.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',error=>{errors.push(error.message);console.error(error.message)});
 const downloads=[];p.on('response',r=>{if(r.url().includes('cx-000008.webp'))downloads.push(r.status())});
 await p.route('**/*',r=>{
  const path='public'+new URL(r.request().url()).pathname;
  if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
  return existsSync(path)?r.fulfill({path}):r.abort();
 });
 await p.goto('http://localhost/');
 await p.addStyleTag({path:dir+'/adventure.css'});
 await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-crop-panel] > summary').tap({timeout:15000});
 const before=await p.evaluate(()=>window.model());
 if(process.env.SHOTS&&width===390){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-crop-panel]').screenshot({path:process.env.SHOTS+'/crops-choose-390.jpg',type:'jpeg'});}
 for(const kind of ['grain','herb','vegetable','berry'])await p.locator('[data-crop-sow="'+kind+'"]').tap();
 assert.equal((await p.evaluate(()=>window.model())).seed,before.seed-4);
 assert.equal(await p.locator('[data-crop-marker][data-crop-stage="0"]').count(),4);
 const veg=(await p.evaluate(()=>window.model())).crops[2];
 await p.locator('[data-crop-water="'+veg.started+'"]').tap();assert.equal(await p.locator('[data-crop-water="'+veg.started+'"]').isDisabled(),true);
 await p.evaluate(()=>window.saveReload());
 await p.evaluate(()=>window.mid());
 assert.equal(await p.locator('[data-crop-marker][data-crop-stage="1"]').count(),3);
 assert.equal(await p.locator('[data-crop-marker][data-crop-stage="2"]').count(),1);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/crops-growing-'+width+'.jpg',type:'jpeg'});}
 await p.evaluate(()=>window.wait());
 assert.equal(await p.locator('[data-crop-marker][data-crop-stage="2"]').count(),4);
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-crop-panel]').screenshot({path:process.env.SHOTS+'/crops-ready-'+width+'.jpg',type:'jpeg'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/crops-yard-'+width+'.jpg',type:'jpeg'});if(width===390)await p.locator('[data-crop-record]').nth(2).screenshot({path:process.env.SHOTS+'/crops-ready-card-390.jpg',type:'jpeg'});}
 const berry=(await p.evaluate(()=>window.model())).crops[3];
 await p.locator('[data-crop-harvest="'+berry.started+'"]').tap();
 assert.equal((await p.evaluate(()=>window.model())).stock,4);
 await p.locator('[data-sell-crop="berry"]').tap();
 assert.equal((await p.evaluate(()=>window.model())).stock,3);
 await p.locator('[data-facility-ledger] > summary').tap();
 assert.equal(await p.locator('[data-ledger-facility=crops]').count(),1);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 assert(downloads.includes(200),'actual atlas image loaded');
 await p.close();console.log('crops '+width+'x'+height+' passed');
 }
}finally{await browser.close()}
