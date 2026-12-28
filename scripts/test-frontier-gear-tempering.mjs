import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {GearPanel} from './Play';
import {startAdventure,defaultCharacter,armor,maxHp,maxFocus} from './state';
import {adventureTransition as play} from './engine';
import {saveAdventure,loadAdventures} from './save';
import {temperCost} from './gearTempering';
import {gearName,gearType} from './inventory';
const root=createRoot(document.querySelector('main'));
let s,language=1;
const t=v=>v[language]??v[0];
const render=()=>root.render(<GearPanel s={s} send={send} t={t}/>);
const send=a=>{const before=s;s=play(s,a);if(s!==before){if(saveAdventure(s,before.revision)!=='saved')throw Error('save failed');render();}return s!==before};
function fresh(){let a=startAdventure({...defaultCharacter(),calling:'scout',name:'Aoi',deathRule:'return-town'},'gear-proof');a.gear.push({id:'fine-coat',slot:'coat',power:3,rarity:'fine',affix:'vigor',found:1},{id:'fine-charm',slot:'charm',power:3,rarity:'fine',affix:'focus',found:1});for(const key of ['ore','timber','thread','relic'])a.goods[key]=20;a.equipment.coat='fine-coat';a.equipment.charm='fine-charm';return a;}
window.reset=()=>{localStorage.clear();s=fresh();if(saveAdventure(s,null)!=='saved')throw Error('legacy save');render()};
window.getState=()=>({revision:s.revision,goods:s.goods,gear:s.gear,time:s.time,armor:armor(s),hp:maxHp(s),focus:maxFocus(s),currentHp:s.hp});
window.reload=()=>{s=loadAdventures()[0];if(!s)throw Error('load failed');render()};
window.lang=n=>{language=n;render()};
window.model=()=>{
 let a=fresh();const gear=a.gear.find(g=>g.id==='fine-coat'), revision=a.revision;
 const act={type:'temper-gear',id:gear.id,choice:'reinforce',revision};
 const original=JSON.stringify(a), oldArmor=armor(a),oldHp=maxHp(a), oldTime=a.time;
 let b=play(a,act);
 if(JSON.stringify(a)!==original||armor(b)!==oldArmor+1||maxHp(b)!==oldHp||b.time!==oldTime+2||b.goods.ore!==15||b.goods.thread!==17)throw Error('reinforce');
 if(play(b,{...act,revision:b.revision})!==b||play(b,{...act,choice:'focus',revision:b.revision})!==b)throw Error('duplicate');
 b=play(a,{...act,choice:'sturdy'});
 if(armor(b)!==oldArmor+1||maxHp(b)!==oldHp-4||b.gear.find(g=>g.id===gear.id).power!==3||b.goods.relic!==19||b.goods.ore!==17||b.hp>maxHp(b))throw Error('refit');
 if(play(a,{...act,choice:'vigor'})!==a||play(a,{...act,choice:'bad'})!==a||play(a,{...act,revision:revision+1})!==a)throw Error('invalid option');
 const poor=structuredClone(a);poor.goods.ore=4;if(play(poor,act)!==poor)throw Error('resource gate');
 const loaned=structuredClone(a);loaned.frontier.lent['fixture']=gear.id;if(play(loaned,act)!==loaned)throw Error('loan gate');
 const blocked=play(a,{type:'enter'});if(!blocked.delve||play(blocked,{...act,revision:blocked.revision})!==blocked)throw Error('dungeon gate');
 const charm=play(a,{type:'temper-gear',id:'fine-charm',choice:'reinforce',revision});if(maxFocus(charm)!==maxFocus(a)+1)throw Error('charm cap');
 return true;
};window.reset();
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try {
for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<style>body{margin:0}main{height:100dvh}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}));
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','frontierParameters','gearTempering'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 assert(await p.evaluate(()=>window.model()));
 const coat=p.locator('[data-id="fine-coat"]');
 await coat.getByText('Adjust at the workshop').tap();
 if(process.env.SHOTS&&(width===390||width===1200)){await p.evaluate(()=>window.lang(0));await coat.scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/gear-tempering-'+width+'.jpg',type:'jpeg',quality:82});}
 assert(await coat.evaluate(el=>el.scrollWidth<=el.clientWidth+2));
 const before=await p.evaluate(()=>window.getState());
 await coat.locator('[data-temper-choice="sturdy"]').tap();await coat.locator('[data-tempered="refitted"]').waitFor();
 let after=await p.evaluate(()=>window.getState());assert.equal(after.armor,before.armor+1);assert.equal(after.hp,before.hp-4);assert.equal(after.goods.ore,before.goods.ore-3);assert.equal(after.gear.find(g=>g.id==='fine-coat').power,3);
 await p.evaluate(()=>window.reload());await coat.locator('[data-tempered="refitted"]').waitFor();assert.deepEqual(await p.evaluate(()=>window.getState()),after);
 const charm=p.locator('[data-id="fine-charm"]');await charm.locator('summary').tap();await charm.locator('[data-temper-choice="reinforce"]').tap();await charm.locator('[data-tempered="reinforced"]').waitFor();
 assert.equal((await p.evaluate(()=>window.getState())).focus,after.focus+1);
 assert.deepEqual(errors,[]);console.log('PASS permanent mutually exclusive gear upgrades, budget, old/new save, caps and real UI',width,height);await p.close();
}
}finally{await browser.close();}
