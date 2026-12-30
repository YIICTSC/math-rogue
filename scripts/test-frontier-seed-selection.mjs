import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const shared=`
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures} from './save';
import {startOneBlock,saveOneBlock,loadOneBlock,oneBlockTransition,ONE_BLOCK_KEY} from './oneBlockState';
import {addressKey} from './world';
import {roomKey,yardRooms} from './plot';
import {greenhouseBeds} from './household';
import {marketPrice,stallMarket} from './life';
import {CROP_TYPES,CROP_SPEC,SEED_TRAITS,SEED_SELECTION_COST,cropPlan,cropYield,validCrops,validSeedBank} from './crops';
import {SCHOOL_ADVENTURE_SAVE_KEY as KEY} from '../schoolTrpgSave';
const check=(v,m)=>{if(!v)throw Error(m)},same=(a,b,m)=>check(JSON.stringify(a)===JSON.stringify(b),m);
const home=s=>s.workshop[addressKey(s.location)];
const act=(s,mode,kind,cropId,selection,worker)=>({type:'crop',mode,kind,town:addressKey(s.location),revision:s.revision,cropId,selection,worker});
const step=(s,a)=>{const n=play(s,a);check(n!==s,'legal '+JSON.stringify(a));return n};
function fixture(id,season=0){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 s.time=14+168*season;s.lastMealAt=s.time;s.frontier.hydration=s.time;
 s.workshop[addressKey(s.location)]={level:2,planted:[]};s.gold=70;
 for(const g of Object.keys(s.goods))s.goods[g]=40;
 for(const kind of CROP_TYPES)s.goods[CROP_SPEC[kind].good]=0;
 for(const [cell,piece] of [[0,10000040],[7,10000140],[8,10000140],[12,10000076],[14,10000060],[17,10000068],[19,10000052],[10,10000056]])s=step(s,{type:'plot',cell,piece});
 return s;
}
function advanceTo(s,target,apply=step){
 while(s.time<target){
  if(s.time-s.lastMealAt>=16)s=apply(s,{type:'use',good:'ration'});
  const a=target-s.time>=8?{type:'rest',rest:'home'}:{type:'town-wait-hour',revision:s.revision};
  s=apply(s,a);check(s.hp>0,'food and rest kept farmer alive');
 }
 return s;
}
const currentCrop=(s,kind)=>home(s).crops?.find(c=>c.kind===kind);
function models(){
 let count=0,cycles=0;
 for(const kind of CROP_TYPES)for(let season=0;season<4;season++)for(const trait of SEED_TRAITS){
  localStorage.clear();let s=fixture('seed-'+kind+'-'+season+'-'+trait,season),key=addressKey(s.location),good=CROP_SPEC[kind].good;
  if(kind==='berry')s.goods.grain=1;
  if(season>0)s.lifePractice={farmer:{days:3,lastDay:3}};
  const island=startOneBlock({...defaultCharacter(),name:'Mina',portrait:'f1'},'independent-island');check(island&&saveOneBlock(island,null)==='saved','independent One Block');
  const islandRaw=localStorage.getItem(ONE_BLOCK_KEY);
  check(saveAdventure(s,null)==='saved','original old-format save');
  const old=loadAdventures()[0];check(!home(old).seedBank&&!home(old).crops,'no new state on untouched old save');same(old,s,'old save exact');
  check(play(s,act(s,'sow',kind,undefined,trait))===s,'no free selected seed');
  const origin=s,basePlan=cropPlan(s,home(s),kind);s=step(s,act(s,'sow',kind));
  let crop=currentCrop(s,kind);same(crop,basePlan,'ordinary plan unchanged');
  check(s.goods.seed===origin.goods.seed-1&&s.time===origin.time+1,'normal seed cost');
  check(play(s,act(s,'harvest',kind,crop.started,trait))===s,'unripe selection rejected');
  check(play(s,act(s,'water',kind,crop.started,trait))===s,'no trait on water');
  const removed=step(s,{type:'plot',cell:14,piece:null});check(play(removed,act(removed,'water',kind,crop.started))===removed,'irrigation required');
  s=step(s,act(s,'water',kind,crop.started));crop=currentCrop(s,kind);check(crop.watered,'watered source');
  check(play(s,act(s,'water',kind,crop.started))===s,'once-only water');
  s=advanceTo(s,crop.ready);
  const dry={...s,workshop:{...s.workshop,[key]:{...home(s),crops:[{...crop,watered:false}]}}};
  check(play(dry,act(dry,'harvest',kind,crop.started,trait))===dry,'dry crop cannot yield chosen seed');
  check(play(s,act(s,'harvest',kind,crop.started,trait,'other'))===s,'delegation cannot select');
  check(play(s,act(s,'harvest',kind,crop.started,'fake'))===s,'invalid trait rejected');
  const ordinary=step(s,act(s,'harvest',kind,crop.started)),q=act(s,'harvest',kind,crop.started,trait),picked=step(s,q);
  check(picked.goods[good]===ordinary.goods[good]-SEED_SELECTION_COST&&picked.gold===ordinary.gold&&picked.time===ordinary.time&&picked.xp===ordinary.xp&&picked.goods.seed===ordinary.goods.seed,'selection exact cost, no new cash or experience');
  same(picked.lifePractice,ordinary.lifePractice,'farmer daily practice not duplicated');
  check(picked.facilityLedger[key].crops.units===ordinary.facilityLedger[key].crops.units-SEED_SELECTION_COST,'ledger actual net output');
  same(home(picked).seedBank[kind],{trait,source:crop.started,selected:s.time},'one local lot, correct origin');
  check(play(picked,q)===picked&&play(picked,act(picked,'harvest',kind,crop.started,trait))===picked,'no repeated harvest');
  check(saveAdventure(picked,origin.revision)==='saved','save selected lot');s=loadAdventures()[0];same(s,picked,'selected lot exact reload');
  const bad=structuredClone(s);home(bad).seedBank[kind].selected=bad.time;
  check(saveAdventure(bad,s.revision)==='unavailable','future seed rejected');
  const wrong=structuredClone(s);home(wrong).seedBank.bogus={trait,source:crop.started,selected:s.time-1};
  check(!validSeedBank(home(wrong).seedBank,s.time),'unknown crop key rejected');
  check(play(s,act(s,'sow',kind,undefined,trait==='early'?'abundant':'early'))===s,'wrong selected trait');
  const other=step(s,{type:'travel',direction:1});check(addressKey(other.location)!==key&&play(other,act(other,'sow',kind,undefined,trait))===other,'not portable between towns');
  same(other.workshop[key].seedBank,home(s).seedBank,'other town leaves lot intact');
  const normalSecond=step(s,act(s,'sow',kind));same(home(normalSecond).seedBank,home(s).seedBank,'normal choice preserves the lot');
  const noBed=structuredClone(s);if(kind==='berry')noBed.workshop[key].plot[12]=[];else for(const cell of [7,8])noBed.workshop[key].plot[cell]=[];
  check(play(noBed,act(noBed,'sow',kind,undefined,trait))===noBed,'selected seed requires actual bed');
  const sow=act(s,'sow',kind,undefined,trait),expected=cropPlan(s,home(s),kind);
  const young=step(s,sow);crop=currentCrop(young,kind);
  check(young.goods.seed===s.goods.seed&&!home(young).seedBank&&play(young,sow)===young&&play(young,act(young,'sow',kind,undefined,trait))===young,'one seed consumed exactly');
  check(crop.ready===expected.ready-(trait==='early'?4:0)&&cropYield(crop)===cropYield(expected)+(trait==='abundant'?1:0)&&crop.bonus===expected.bonus&&crop.protected===expected.protected,'selected trait only one bounded modifier');
  check(validCrops(home(young).crops,young.time),'growing selection valid');
  const malformed=structuredClone(young);home(malformed).crops[0].ready--;
  check(saveAdventure(malformed,s.revision)==='unavailable','invalid shortened timer rejected');
  check(saveAdventure(young,s.revision)==='saved','save in growth');s=loadAdventures()[0];same(s,young,'growing exact reload');
  s=step(s,act(s,'water',kind,crop.started));s=advanceTo(s,crop.ready);
  const nextOrdinary=step(s,act(s,'harvest',kind,crop.started)),nextPick=step(s,act(s,'harvest',kind,crop.started,trait));
  check(nextPick.goods[good]===nextOrdinary.goods[good]-2&&Object.keys(home(nextPick).seedBank).length===1,'only one next-generation seed with same cost');
  const thirdPlan=cropPlan(nextPick,home(nextPick),kind,home(nextPick).seedBank[kind]),unselected=cropPlan(nextPick,home(nextPick),kind);
  check(thirdPlan.ready-unselected.ready===(trait==='early'?-4:0)&&cropYield(thirdPlan)-cropYield(unselected)===(trait==='abundant'?1:0),'no cumulative quality');
  const stocked=nextPick;const sameCrop=step(stocked,act(stocked,'sow',kind));const nextCrop=currentCrop(sameCrop,kind);
  let duplicate=step(sameCrop,act(sameCrop,'water',kind,nextCrop.started));duplicate=advanceTo(duplicate,nextCrop.ready);
  check(play(duplicate,act(duplicate,'harvest',kind,nextCrop.started,trait))===duplicate,'bank cap, no second seed');
  const market=marketPrice(nextOrdinary,good,true),sold=step(nextOrdinary,{type:'trade',good,sell:true,stallSale:true,stallQuote:stallMarket(nextOrdinary).id,stallPrice:market});
  check(sold.goods[good]===nextOrdinary.goods[good]-1&&sold.gold===nextOrdinary.gold+market,'real market stock and price unchanged');
  if(kind==='vegetable'||kind==='berry'){
   const meal=kind==='vegetable'?'garden-root-stew':'garden-berry-porridge',cooked=step(nextOrdinary,{type:'cook-dish',id:meal});
   check(cooked.goods[good]===nextOrdinary.goods[good]-1&&cooked.journey.meals[meal]>0,'selected produce is usable in genuine cooking');
  }
  check(localStorage.getItem(ONE_BLOCK_KEY)===islandRaw,'normal cultivation leaves One Block bytes unchanged');
  same(loadOneBlock(),island,'independent One Block reload');
  const normalBytes=localStorage.getItem(KEY),gathered=oneBlockTransition(island,{type:'gather'});
  check(gathered!==island&&saveOneBlock(gathered,island.revision)==='saved','real independent island action');
  check(localStorage.getItem(KEY)===normalBytes,'island progression leaves normal save bytes untouched');same(loadOneBlock(),gathered,'island progression reload');count++;cycles+=3;
 }
 let greenhouse=0;
 for(const kind of ['grain','herb','vegetable'])for(const trait of SEED_TRAITS){
  localStorage.clear();let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'greenhouse-seed-'+kind+'-'+trait);
  s.time=516;s.lastMealAt=516;s.frontier.hydration=516;s.workshop[addressKey(s.location)]={level:2,planted:[]};s.gold=100;
  for(const g of Object.keys(s.goods))s.goods[g]=40;
  s=step(s,{type:'yard-floor-area',from:6,to:18,material:0,revision:s.revision});
  for(const [cell,piece] of [[8,10000140],[16,10000060],[19,10000140]])s=step(s,{type:'plot',cell,piece});
  const edge=(s,cell,direction,operation)=>step(s,{type:'edge-wall',cell,direction,operation,material:2});
  for(const [cell,direction] of [[6,-5],[7,-5],[8,-5],[6,-1],[11,-1],[16,-1],[8,1],[13,1],[18,1],[16,5],[17,5],[18,5]])s=edge(s,cell,direction,'place');
  s=edge(s,11,-1,'door');s=edge(s,7,-5,'window');
  s=step(s,{type:'yard-room',room:roomKey(yardRooms(home(s))[0]),name:'霜の温室',purpose:'greenhouse',roof:2});
  check(greenhouseBeds(home(s)).has(8),'built winter greenhouse');
  s=step(s,act(s,'sow',kind));let crop=currentCrop(s,kind);check(crop.protected,'protected parent');
  s=step(s,act(s,'water',kind,crop.started));s=advanceTo(s,crop.ready);s=step(s,act(s,'harvest',kind,crop.started,trait));
  const normal=cropPlan(s,home(s),kind);check(normal.protected,'protected next-generation plan');
  const open=edge(s,11,-1,'toggle');check(!cropPlan(open,home(open),kind,home(open).seedBank[kind]).protected,'opening greenhouse removes only its bonus');
  s=step(s,act(s,'sow',kind,undefined,trait));crop=currentCrop(s,kind);
  check(crop.protected&&crop.ready===normal.ready-(trait==='early'?4:0)&&cropYield(crop)===cropYield(normal)+(trait==='abundant'?1:0),'winter and selected seed benefits independent');
  check(validCrops(home(s).crops,s.time)&&saveAdventure(s,null)==='saved','winter-selected save');same(loadAdventures()[0],s,'winter-selected exact reload');greenhouse++;
 }
 localStorage.clear();return {count,cycles,greenhouse};
}
`;
const config={resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}};
const modelBundle=await build({...config,platform:'node',format:'esm',stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:shared+`
const memory=new Map();globalThis.window=globalThis;globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k),clear:()=>memory.clear()};
console.log('PASS selection model',JSON.stringify(models()));
`}});
try{await import('data:text/javascript;base64,'+Buffer.from(modelBundle.outputFiles[0].text).toString('base64'))}catch(error){console.error('Model failed:',error.message);process.exit(1)}
if(process.env.MODEL_ONLY)process.exit(0);
const {outputFiles}=await build({...config,stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:shared+`
import {createRoot} from 'react-dom/client';
import {useLayoutEffect} from 'react';
import {PlotBuilder} from './PlotBuilder';
const host=document.querySelector('#game'),root=createRoot(host);
let s,lang=0,generation=0;
window.expected=()=>[generation,s.revision,lang].join(':');
function Commit({generation,revision,locale}){useLayoutEffect(()=>{host.dataset.committed=[generation,revision,locale].join(':')},[generation,revision,locale]);return <div className="sa-main"><section className="sa-panel"><PlotBuilder home={home(s)} s={s} t={v=>v[lang]??v[0]} send={send}/></section></div>}
function render(){root.render(<Commit key={generation} generation={generation} revision={s.revision} locale={lang}/>)}
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','UI save');s=n;render();return true}
window.start=l=>{localStorage.clear();s=fixture('crop-ui');lang=l;generation++;check(saveAdventure(s,null)==='saved','fixture save');render();return window.expected()};
window.lang=l=>{lang=l;render();return window.expected()};
window.restore=()=>{s=loadAdventures()[0];generation++;render();return window.expected()};
window.read=()=>({s,saved:loadAdventures()[0],home:home(s)});
window.to=target=>{s=advanceTo(s,target,(current,a)=>{const n=step(current,a);check(saveAdventure(n,current.revision)==='saved','time advance save');return n});render();return window.expected()};
window.crop=kind=>currentCrop(s,kind);
window.plan=kind=>cropPlan(s,home(s),kind);
` }});
const js=outputFiles[0].text,css=['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css','frontierCombat.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css'].map(f=>readFileSync(dir+'/'+f,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600'});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><main id="game" class="sa-app sa-playing"></main><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript; charset=utf-8',js);
 const file='public'+path,mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)];
 if(mime&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':mime,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}res.writeHead(404);res.end();
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [width,height,locale] of [[320,568,0],[390,844,1],[568,320,2],[844,390,0],[1200,850,1]].filter(([w])=>!process.env.WIDTH||process.env.WIDTH.split(',').includes(String(w)))){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
 await p.goto(url);await p.waitForFunction(()=>typeof window.start==='function');
 const ready=async expected=>p.waitForFunction(v=>document.querySelector('#game')?.dataset.committed===(v??window.expected()),expected??null);
 const tap=async(selector)=>{const e=typeof selector==='string'?p.locator(selector):selector;await ready();await e.scrollIntoViewIfNeeded();assert(await e.isEnabled());const b=await e.boundingBox();assert(b&&await e.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}),'real button visible');width<1200?await e.tap():await e.click();await ready()};
 const read=()=>p.evaluate(()=>window.read()),open=async()=>{if(!await p.locator('[data-crop-panel]').getAttribute('open')){if(!await p.locator('[data-crop-panel]').evaluate(e=>e.open))await tap('[data-crop-panel] > summary')}};
 const shot=async(name,selector)=>{if(shots){await p.locator(selector).scrollIntoViewIfNeeded();await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:84})}};
 await ready(await p.evaluate(l=>window.start(l),locale));await open();
 const initial=await read();await tap('[data-crop-sow=vegetable]');await tap('[data-crop-sow=berry]');
 const a=await p.evaluate(()=>window.crop('vegetable')),b=await p.evaluate(()=>window.crop('berry'));
 assert.equal((await read()).s.goods.seed,initial.s.goods.seed-2);assert.equal(await p.locator('[data-crop-marker][data-crop-stage="0"]').count(),2);
 await tap('[data-crop-water="'+a.started+'"]');await tap('[data-crop-water="'+b.started+'"]');
 await ready(await p.evaluate(t=>window.to(t),Math.max(a.ready,b.ready)));
 assert.equal(await p.locator('[data-crop-marker][data-crop-stage="2"]').count(),2);await shot('ripe-yard','[data-yard-view]');
 await shot('select-source','[data-seed-harvest="'+a.started+'"]');
 const before=await read();
 await tap('[data-crop-selection-id="'+a.started+'"][data-crop-select=early]');
 await tap('[data-crop-selection-id="'+b.started+'"][data-crop-select=abundant]');
 const picked=await read();assert.equal(picked.home.seedBank.vegetable.trait,'early');assert.equal(picked.home.seedBank.berry.trait,'abundant');
 assert(picked.s.goods.vegetable>0&&picked.s.goods.berry>0&&picked.s.goods.seed===before.s.goods.seed);
 assert.equal(picked.home.crops.length,0);assert.deepEqual(picked.s,picked.saved);
 await shot('bank','[data-seed-bank]');
 await ready(await p.evaluate(()=>window.restore()));await open();assert.deepEqual(await read(),picked);
 for(const lang of [0,1,2]){await ready(await p.evaluate(l=>window.lang(l),lang));const pinfo=await p.locator('[data-seed-bank]').evaluate(el=>({wide:el.scrollWidth>el.clientWidth+1,windowWide:document.documentElement.scrollWidth>innerWidth+1||document.querySelector('.sa-main').scrollWidth>document.querySelector('.sa-main').clientWidth+1,labels:[...el.querySelectorAll('button')].map(b=>({h:b.getBoundingClientRect().height,wide:b.scrollWidth>b.clientWidth+1}))}));assert(!pinfo.wide&&!pinfo.windowWide&&pinfo.labels.every(b=>b.h>=40&&!b.wide),'seed bank layout all languages')}
 await ready(await p.evaluate(l=>window.lang(l),locale));
 const planEarly=await p.evaluate(()=>window.plan('vegetable'));await tap('[data-crop-selected-sow=vegetable]');const newA=await p.evaluate(()=>window.crop('vegetable'));
 assert.equal(newA.ready,planEarly.ready-4);const planYield=await p.evaluate(()=>window.plan('berry'));await tap('[data-crop-selected-sow=berry]');const newB=await p.evaluate(()=>window.crop('berry'));
 assert.equal(newB.ready,planYield.ready);assert.equal(newB.selection.trait,'abundant');assert.equal(newA.selection.trait,'early');
 const planted=await read();assert.equal(planted.s.goods.seed,picked.s.goods.seed);assert.equal(planted.home.seedBank,undefined);
 assert.equal(await p.locator('[data-crop-trait]').count(),2);await shot('selected-growing','[data-crop-record="'+newA.started+'"]');
 await tap('[data-crop-water="'+newA.started+'"]');await tap('[data-crop-water="'+newB.started+'"]');
 await ready(await p.evaluate(t=>window.to(t),Math.max(newA.ready,newB.ready)));
 const grown=await read();await tap('[data-crop-harvest="'+newA.started+'"]');await tap('[data-crop-harvest="'+newB.started+'"]');
 const harvested=await read();assert(harvested.s.goods.vegetable>grown.s.goods.vegetable&&harvested.s.goods.berry>grown.s.goods.berry);
 await tap('[data-sell-crop=berry]');assert.equal((await read()).s.goods.berry,harvested.s.goods.berry-1);
 assert((await read()).s.gold>harvested.s.gold);assert((await read()).s.time-initial.s.time>=48);
 const completed=await read();await ready(await p.evaluate(()=>window.restore()));await open();
 assert.deepEqual(await read(),completed);assert.deepEqual(errors,[]);await p.close();
 console.log('PASS real two generations, irrigation, both choices, market/save, 3 languages',width,height,'days',Math.floor(initial.s.time/24)+1,'→',Math.floor(completed.s.time/24)+1);
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
