import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdirSync,existsSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {GearPanel} from './Play';
import {WorkshopCatalog} from './WorkshopCatalog';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {saveAdventure,loadAdventures} from './save';
import {recoveryQuote,quickSalvageOre,canRecoverGear} from './gearSalvage';
import {gearValue} from './inventory';
import {GOODS} from './content';
import {residentsAt} from './world';
const root=createRoot(document.querySelector('main'));
let s,language=1,mode='gear',epoch=0;
const t=v=>v[language]??v[0];
const render=()=>root.render(<><span hidden data-proof-epoch={epoch} data-proof-language={language} data-proof-mode={mode}/>{mode==='gear'?<GearPanel key={epoch} s={s} send={send} t={t}/>:<WorkshopCatalog state={s} send={send} t={t}/>}</>);
const send=a=>{const old=s;s=play(s,a);if(s!==old){if(saveAdventure(s,old.revision)!=='saved')throw Error('save failed');render()}return s!==old};
const check=(a,name)=>{if(!a)throw Error(name)};
function fresh(){
 let a=startAdventure({...defaultCharacter(),calling:'scout',name:'Aoi',deathRule:'return-town'},'recovery-proof');
 a.gear.push({id:'old-coat',slot:'coat',power:4,rarity:'rare',affix:'vigor',found:1},
 {id:'old-charm',slot:'charm',power:7,rarity:'relic',affix:'focus',found:1},
 {id:'old-knife',slot:'weapon',weapon:'knife',power:4,rarity:'fine',found:1},
 {id:'unique-coat',slot:'coat',power:2,rarity:'fine',masterwork:'groveVest',found:1},
 {id:'loaned-charm',slot:'charm',power:2,rarity:'fine',affix:'focus',found:1});
 const resident=residentsAt(a.location)[0];a.friends[resident.id]={resident,trust:8,visitedDay:1,offeredDay:0};a.followers.push(resident.id);a.frontier.lent[resident.id]='loaned-charm';
 a.gold=120;a.goods.ore=12;a.goods.timber=6;a.goods.thread=6;a.goods.relic=6;
 return a;
}
window.reset=()=>{localStorage.clear();s=fresh();if(saveAdventure(s,null)!=='saved')throw Error('initial save');render()};
window.state=()=>({revision:s.revision,gear:s.gear,goods:s.goods,gold:s.gold,time:s.time,xp:s.xp,equipment:s.equipment,frontier:s.frontier});
window.quote=id=>recoveryQuote(s.gear.find(g=>g.id===id));
window.reload=()=>{s=loadAdventures()[0];if(!s)throw Error('missing save');epoch++;mode='gear';render();return epoch};
window.lang=n=>{language=n;render()};
window.mode=n=>{mode=n;render()};
window.model=()=>{
 let count=0,base=fresh();
 // Core quote and reducer are checked separately: no client-supplied amounts,
 // no extra price value versus legacy salvage or resale, no duplicate/stale actions.
 for(const slot of ['weapon','coat','charm'])for(const rarity of ['common','fine','rare','relic'])for(const power of [1,2,3,4,5,6,7,8,9,10,12,20,36]){
  const a=structuredClone(base),g={id:'model-gear',slot,rarity,power,found:1,...(slot==='weapon'?{weapon:'knife'}:{})};a.gear.push(g);
  const q=recoveryQuote(g),value=q.ore*GOODS.ore.price+q.amount*GOODS[q.material].price-q.fee;
  check(value<=quickSalvageOre(g)*GOODS.ore.price&&value<=gearValue(g),'base-price value');check(q.ore>=0&&q.amount===(rarity==='relic'?2:1)&&q.fee>=2,'bounded quote');
  const original=JSON.stringify(a),action={type:'recover-gear',id:g.id,revision:a.revision},b=play(a,action);
  check(JSON.stringify(a)===original,'mutated input');check(b!==a&&!b.gear.some(x=>x.id===g.id),'remove');
  check(b.goods.ore===a.goods.ore+q.ore&&b.goods[q.material]===a.goods[q.material]+q.amount&&b.time===a.time+1&&b.gold===a.gold-q.fee&&b.xp===a.xp,'quote vs state');
  check(play(b,{...action,revision:b.revision})===b&&play(a,{...action,revision:a.revision+1})===a,'duplicate or stale');
  const poor=structuredClone(a);poor.gold=q.fee-1;check(play(poor,{...action,revision:poor.revision})===poor,'money');
  count++;
 }
 let a=fresh();for(const id of ['starter-weapon','unique-coat','loaned-charm','missing']){
   const action={type:'recover-gear',id,revision:a.revision};
   if(id==='starter-weapon')action.id=a.equipment.weapon;
   check(play(a,action)===a,'protected '+id);
 }
 for(const g of a.gear.filter(g=>g.id==='old-coat'||g.id==='old-knife')){
  const equipped=structuredClone(a);equipped.equipment[g.slot]=g.id;
  check(play(equipped,{type:'recover-gear',id:g.id,revision:equipped.revision})===equipped,'equipped');
 }
 const paired=structuredClone(a);paired.frontier.offhand='old-knife';check(play(paired,{type:'recover-gear',id:'old-knife',revision:paired.revision})===paired,'offhand');
 const underground=play(a,{type:'enter'});check(underground.delve&&play(underground,{type:'recover-gear',id:'old-knife',revision:underground.revision})===underground,'dungeon');
 const old=play(a,{type:'salvage',id:'old-knife'});check(old.goods.ore===a.goods.ore+2&&old.time===a.time&&old.gold===a.gold,'legacy salvage');
 return count;
};window.reset();
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]].filter(([w])=>!process.env.RECOVERY_WIDTH||Number(process.env.RECOVERY_WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});const errors=[];p.setDefaultTimeout(60000);p.on('pageerror',e=>{errors.push(e.message);console.error('page',width,height,e.message)});console.log('Starting',width,height);
  await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;return f==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(f)?r.fulfill({path:f}):r.abort()});
  await p.goto('http://local.test/');console.log('Page ready',width);for(const css of ['adventure','frontierLayout','frontierParameters','gearTempering','gearInventory','gearSalvage','workshopCatalog'])await p.addStyleTag({path:dir+'/'+css+'.css'});console.log('CSS ready',width);await p.addScriptTag({content:outputFiles[0].text});console.log('Bundle ready',width);
  try{await p.locator('[data-gear-search]').waitFor();}catch(error){console.error('Initial render',await p.evaluate(()=>({body:document.body.innerText.slice(0,300),root:document.querySelector('main')?.innerHTML.slice(0,200),api:typeof window.state})));if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/recovery-initial-error-'+width+'.jpg',type:'jpeg'});throw error;}
  if(width===568){console.log("Checking 156 reducer models…");assert.equal(await p.evaluate(()=>window.model()),156);console.log("PASS 156 reducer models");}
  assert.equal(await p.locator('[data-id="unique-coat"] [data-recovery-panel], [data-id="loaned-charm"] [data-recovery-panel]').count(),0);
  await p.locator('[data-gear-search]').fill('old-coat');const coat=p.locator('[data-id="old-coat"]');
  const details=coat.locator('[data-recovery-panel]');
  const initial=await p.evaluate(()=>window.state());
  await details.locator('summary').tap();assert(await details.locator('[data-recovery-confirm]').isVisible());
  assert.deepEqual(await p.evaluate(()=>window.state()),initial,'opening preview must be side-effect free');
  const q=await p.evaluate(()=>window.quote('old-coat'));
  assert.equal(await details.locator('[data-recovery-good="thread"]').innerText(),'Moonthread ×'+q.amount);
  assert.match(await details.locator('[data-recovery-fee]').innerText(),new RegExp(q.fee+' G'));
  await p.evaluate(()=>window.lang(2));await p.locator('[data-proof-language="2"]').waitFor({state:'attached'});assert.match(await details.locator('[data-recovery-good="thread"]').innerText(),/まいと/);
  await p.evaluate(()=>window.lang(0));await p.locator('[data-proof-language="0"]').waitFor({state:'attached'});await details.locator('[data-recovery-confirm]').scrollIntoViewIfNeeded();
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/gear-recovery-'+width+'.jpg',type:'jpeg',quality:85});
  await details.locator('[data-recovery-confirm]').tap();await coat.waitFor({state:'detached'});
  const after=await p.evaluate(()=>window.state());assert.equal(after.goods.thread,initial.goods.thread+q.amount);assert.equal(after.goods.ore,initial.goods.ore+q.ore);assert.equal(after.gold,initial.gold-q.fee);assert.equal(after.time,initial.time+1);
  // Actual workshop craft consumes real materials, creates a new item. Return to the bag
  // and recover that newly forged item through the same user-facing operation.
  await p.evaluate(()=>window.lang(1));await p.evaluate(()=>window.mode('workshop'));await p.locator('[data-proof-mode="workshop"]').waitFor({state:'attached'});
  await p.locator('[data-recipe-id="random-coat"] [data-recipe-craft]').tap();
  await p.waitForFunction(()=>window.state().gear.some(g=>g.id.startsWith('gear-')));
  const crafted=await p.evaluate(()=>window.state()),newItem=crafted.gear.find(g=>g.id.startsWith('gear-'));
  assert.equal(crafted.goods.thread,after.goods.thread-2);assert.equal(crafted.time,after.time+3);
  await p.evaluate(()=>window.mode('gear'));await p.locator('[data-proof-mode="gear"]').waitFor({state:'attached'});
  await p.locator('[data-gear-search]').fill(newItem.id);
  const item=p.locator('[data-id="'+newItem.id+'"]');await item.locator('[data-recovery-panel] summary').tap();
  const newQ=await p.evaluate(id=>window.quote(id),newItem.id);
  await item.locator('[data-recovery-confirm]').tap();await item.waitFor({state:'detached'});
  const recovered=await p.evaluate(()=>window.state());assert.equal(recovered.goods.thread,crafted.goods.thread+newQ.amount);assert.equal(recovered.gold,crafted.gold-newQ.fee);
  const epoch=await p.evaluate(()=>window.reload());await p.locator('[data-proof-epoch="'+epoch+'"]').waitFor({state:'attached'});
  assert.deepEqual(await p.evaluate(()=>window.state()),recovered);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
  console.log('PASS actual craft → careful dismantle, materials, fee, time, protected gear, reload',width,height);await p.close();
 }
}finally{await browser.close();}
