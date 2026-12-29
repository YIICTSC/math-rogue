import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync,existsSync } from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {GearPanel} from './Play';
import {CombatProtection} from './CombatProtection';
import {startAdventure,defaultCharacter,armor,maxHp,maxFocus,equipped} from './state';
import {adventureTransition as play} from './engine';
import {saveAdventure,loadAdventures} from './save';
import {serviceMaterials,serviceFee,servicedWeaponDamage,servicedCoatDamage,servicedFocusCost,serviceOutcomesForRevision,validServiceOutcome} from './gearService';
import {dailySurface} from './outdoor';
import {FOES} from './content';
import {addressKey} from './world';
const root=createRoot(document.querySelector('main'));
let s,language=1;
const t=v=>v[language]??v[0];
const render=()=>root.render(<GearPanel s={s} send={send} t={t}/>);
const send=a=>{const before=s;s=play(s,a);if(s!==before){if(saveAdventure(s,before.revision)!=='saved')throw Error('save failed');render();}return s!==before};
function fresh(){let a=startAdventure({...defaultCharacter(),calling:'scout',name:'Aoi',deathRule:'return-town'},'service-proof');a.gear.push({id:'fine-coat',slot:'coat',power:3,rarity:'fine',affix:'vigor',found:1},{id:'fine-charm',slot:'charm',power:3,rarity:'fine',affix:'focus',found:1});for(const key of ['ore','timber','thread','herb','relic'])a.goods[key]=20;a.equipment.coat='fine-coat';a.equipment.charm='fine-charm';return a;}
window.reset=()=>{localStorage.clear();s=fresh();if(saveAdventure(s,null)!=='saved')throw Error('legacy save');render()};
window.getState=()=>({revision:s.revision,goods:s.goods,gear:s.gear,time:s.time,gold:s.gold,armor:armor(s),hp:maxHp(s),focus:maxFocus(s)});
window.reload=()=>{s=loadAdventures()[0];if(!s)throw Error('load failed');render()};
window.lang=n=>{language=n;render()};
window.ordinary=()=>{localStorage.clear();s=startAdventure({...defaultCharacter(),name:'Akira',calling:'artisan'},'ordinary-gear');if(saveAdventure(s,null)!=='saved')throw Error('save');render()};
window.encounter=()=>{const hunt=dailySurface(s);const next=play(s,{type:'surface-encounter',cell:hunt.cell,event:false});if(next===s)throw Error('encounter');s=next;root.render(<CombatProtection s={s} t={t}/>);return Boolean(s.delve?.encounter)};
const check=(ok,label)=>{if(!ok)throw Error(label)};
const prep=(a,id)=>play(a,{type:'service-gear',id,revision:a.revision});
window.model=()=>{
 let a=fresh();const old=JSON.stringify(a),weapon=equipped(a,'weapon'),coat=equipped(a,'coat'),charm=equipped(a,'charm');
 check(serviceMaterials(weapon).ore===1&&serviceMaterials({...weapon,weapon:'wand'}).thread===1&&serviceMaterials({...weapon,weapon:'staff'}).thread===1,'material specs');
 check(serviceFee(a)===3,'fee');const civic=structuredClone(a);civic.communityCoops={[addressKey(civic.location)]:{publicProject:{kind:'workshop',openedAt:civic.time}}};check(serviceFee(civic)===1,'local discount');civic.location.x++;check(serviceFee(civic)===3,'not remote discount');
 let b=prep(a,weapon.id);check(b!==a&&b.goods.ore===a.goods.ore-1&&b.goods.timber===a.goods.timber-1&&b.gold===a.gold-3&&b.time===a.time+1&&equipped(b,'weapon').serviced&&JSON.stringify(a)===old,'real payment');
 check(prep(b,weapon.id)===b,'duplicate');
 check(play(a,{type:'service-gear',id:weapon.id,revision:a.revision+1})===a,'stale');
 const poor=structuredClone(a);poor.goods.ore=0;check(prep(poor,weapon.id)===poor,'material');
 const penniless=structuredClone(a);penniless.gold=2;check(prep(penniless,weapon.id)===penniless,'gold');
 const loaned=structuredClone(a);loaned.frontier.lent['fixture']=weapon.id;check(prep(loaned,weapon.id)===loaned,'loan');
 const noWear=structuredClone(a);delete noWear.equipment.weapon;check(prep(noWear,weapon.id)===noWear,'unequipped');
 b=prep(prep(b,coat.id),charm.id);check(equipped(b,'coat').serviced&&equipped(b,'charm').serviced&&armor(b)===armor(a)&&maxHp(b)===maxHp(a)&&maxFocus(b)===maxFocus(a),'all 3 paid/base stats');
 check(servicedWeaponDamage(b,5,5)===5&&equipped(b,'weapon').serviced,'overkill preserves');
 check(servicedCoatDamage(b,1)===1&&equipped(b,'coat').serviced,'minimum preserves');
 check(servicedFocusCost(b,1)===1&&equipped(b,'charm').serviced,'cheap preserves');
 const one=structuredClone(b);check(servicedWeaponDamage(one,4,5)===5&&one.journal[0].serviceOutcome.amount===1,'exact capped outgoing bonus');
 const oneCoat=structuredClone(b);oneCoat.hp=4;check(servicedCoatDamage(oneCoat,5)===3&&oneCoat.journal[0].serviceOutcome.amount===1,'exact HP saved vs lethal excess');
 check(validServiceOutcome(undefined)&&validServiceOutcome({slot:'coat',amount:2})&&validServiceOutcome({slot:'charm',amount:1})&&!validServiceOutcome({slot:'charm',amount:2})&&!validServiceOutcome({slot:'weapon',amount:0})&&!validServiceOutcome({slot:'other',amount:1})&&!validServiceOutcome({slot:'coat',amount:1,extra:1}),'strict optional receipt validation');
 const trial=structuredClone(b);
 check(servicedWeaponDamage(trial,4,90)===6&&!equipped(trial,'weapon').serviced&&servicedWeaponDamage(trial,4,90)===4,'weapon one use');
 check(servicedCoatDamage(trial,8)===6&&!equipped(trial,'coat').serviced&&servicedCoatDamage(trial,8)===8,'coat one use');
 check(servicedFocusCost(trial,2)===1&&!equipped(trial,'charm').serviced&&servicedFocusCost(trial,2)===2,'charm one use');
 // Fixture to isolate damage in the real combat reducer, not the UI state.
 const hunt=dailySurface(b);b.frontier.rules.tactical=false;
 const battle=play(b,{type:'surface-encounter',cell:hunt.cell,event:false});
 check(battle.delve?.encounter,'actual generated encounter');
 check(prep(battle,weapon.id)===battle,'combat service forbidden');
 let combatProof=false;
 const enemy=battle.delve.encounter.enemies[0];
 const template=FOES.findIndex(f=>f.pattern.includes('strike'));
 enemy.template=template;enemy.pattern=FOES[template].pattern.indexOf('strike');enemy.power=12;enemy.hp=90;enemy.max=90;enemy.known=false;
 for(let seed=1;seed<100&& !combatProof;seed++){
  const charged=structuredClone(battle);charged.rng=seed;
  const plain=structuredClone(charged);for(const g of plain.gear)delete g.serviced;
  const move={type:'combat',move:'heavy',target:0};
  const result=play(charged,move),base=play(plain,move);
  if(result===charged||base===plain||!result.delve?.encounter||!base.delve?.encounter)continue;
  if(!equipped(result,'coat').serviced){
   check(base.hp+2===result.hp,'real incoming damage reduction');
   check(base.delve.encounter.enemies[0].hp-result.delve.encounter.enemies[0].hp===2,'real outgoing damage addition');
   check(result.focus===base.focus+1,'real focus return');
   check(!equipped(result,'weapon').serviced&&!equipped(result,'charm').serviced,'consumed three charges');
   const receipts=serviceOutcomesForRevision(result);check(receipts.length===3&&receipts.find(v=>v.slot==='coat').amount===2&&receipts.find(v=>v.slot==='weapon').amount===2&&receipts.find(v=>v.slot==='charm').amount===1,'precise current action receipts');
   check(!serviceOutcomesForRevision({...result,revision:result.revision+1}).length,'no stale receipt');combatProof=true;
  }
 }
 check(combatProof,'actual reducer combat proof');return true;
};window.reset();
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
for(const [width,height,locale] of [[568,320,2],[390,844,0],[844,390,1],[1200,850,1]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path!=='public/'&&existsSync(path))return r.fulfill({path});return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});});
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','frontierParameters','gearInventory','gearTempering','gearSalvage','frontierCombat'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 assert(await p.evaluate(()=>window.model()));
 await p.evaluate(n=>window.lang(n),locale);
 const start=await p.evaluate(()=>window.getState());
 for(const kind of ['weapon','coat','charm']){
  const panel=p.locator('[data-service-panel="'+kind+'"]');await panel.locator('[data-service-toggle]').tap();
  await panel.locator('[data-gear-service-art] image').evaluate(async el=>{const i=new Image();i.src=el.href.baseVal;if(!i.src.endsWith('catalog/codex/cx-000060.webp'))throw Error(i.src);await i.decode();});
  assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
  const button=panel.locator('[data-service-apply]');assert(await button.isEnabled());if(process.env.SHOTS&&kind==='weapon'&&width===390){await button.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/gear-service-quote-390.jpg',type:'jpeg',quality:82});}await button.tap();await panel.locator('[data-service-ready]').waitFor();
  assert.equal((await p.evaluate(()=>window.getState())).gear.find(g=>g.slot===kind).serviced,true);
 }
 const after=await p.evaluate(()=>window.getState());
 assert.equal(after.gold,start.gold-9);assert.equal(after.time,start.time+3);
 for(const [good,n] of Object.entries({ore:1,timber:1,thread:1,herb:2,relic:1}))assert.equal(after.goods[good],start.goods[good]-n,good);
 assert.equal(after.armor,start.armor);assert.equal(after.hp,start.hp);assert.equal(after.focus,start.focus);
 const panel=p.locator('[data-service-panel="coat"]');if(!await panel.locator('[data-service-ready]').isVisible())await panel.locator('[data-service-toggle]').tap();await panel.scrollIntoViewIfNeeded();
 if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/gear-service-'+width+'x'+height+'.jpg',type:'jpeg',quality:82});
 await p.evaluate(()=>window.reload());assert.deepEqual(await p.evaluate(()=>window.getState()),after);
 assert(await p.evaluate(()=>window.encounter()));await p.locator('[data-combat-protection="service-weapon"]').waitFor();assert.equal(await p.locator('[data-combat-protection^="service-"]').count(),3);
 await p.evaluate(()=>window.ordinary());const ordinary=await p.evaluate(()=>window.getState());assert.equal(ordinary.revision,0);assert.equal(ordinary.gear.length,1);const ready=p.locator('[data-service-panel="weapon"]');await ready.locator('[data-service-toggle]').tap();await ready.locator('[data-service-apply]').tap();await ready.locator('[data-service-ready]').waitFor();const prepared=await p.evaluate(()=>window.getState());assert.equal(prepared.gold,ordinary.gold-3);assert.equal(prepared.goods.ore,ordinary.goods.ore-1);assert.equal(prepared.goods.timber,ordinary.goods.timber-1);assert.equal(prepared.time,ordinary.time+1);assert.equal(prepared.gear[0].power,ordinary.gear[0].power);
 if(process.env.SHOTS&&width===390){await ready.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/gear-service-ordinary-390.jpg',type:'jpeg',quality:82});}
 assert.deepEqual(errors,[]);
 console.log('PASS three paid gear services, actual damage/focus, once-use safeguards, exact save, responsive locale',width,height,locale);await p.close();
}
}finally{await browser.close();}
