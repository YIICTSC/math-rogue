import { build } from 'esbuild';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { existsSync,mkdirSync } from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {LifePanel} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {festivalOffer,festivalAvailable,validFestivalHistory} from './festival';
import {addressKey,townAt} from './world';
import {standing} from './factions';
import {saveAdventure,loadAdventures} from './save';
const check=(v,m)=>{if(!v)throw Error(m)};
const make=(id)=>{const s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);s.time=12;s.lastMealAt=12;for(const key of Object.keys(s.goods))s.goods[key]=12;return s};
const act=(s,mode)=>({type:'festival',mode,town:addressKey(s.location),week:festivalOffer(s.location,s.time).week,revision:s.revision});
const regions=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:'bellreach',x,y}));
check(new Set(regions.map(a=>festivalOffer(a,0).name[0])).size===6,'six distinct markets');
for(const a of regions){const f=festivalOffer(a,0);check(f.open&&festivalOffer(a,47).open&&!festivalOffer(a,48).open&&festivalOffer(a,168).open,'weekly timing');
  check(f.host.id.startsWith(addressKey(a))&&f.produce!==f.craft,'real local host');}
let s=make('fair-model'),f=festivalOffer(s.location,s.time),k=addressKey(s.location),quote=act(s,'sale');
check(play(s,{...quote,town:'other'})===s&&play(s,{...quote,week:2})===s,'invalid quote');
const missing={...s,goods:{...s.goods,[f.produce]:1}};check(play(missing,act(missing,'sale'))===missing,'missing goods');
const sold=play(s,quote);check(sold!==s&&sold.gold===s.gold+f.price&&sold.goods[f.produce]===s.goods[f.produce]-2&&sold.goods[f.craft]===s.goods[f.craft]-1&&sold.friends[f.host.id].trust===1,'sale exact');
check(sold.facilityLedger[k].festival.units===3&&sold.facilityLedger[k].festival.gross===f.price,'ledger');
check(play(sold,act(sold,'share'))===sold&&play(sold,quote)===sold,'once each week');
check(saveAdventure(sold,null)==='saved','save sale');s=loadAdventures().find(a=>a.id===sold.id);check(s.festivalHistory[k].mode==='sale'&&s.facilityLedger[k].festival.gross===f.price,'restore sale');
const closed={...s,time:48};check(play(closed,act(closed,'share'))===closed,'closed day');
const next={...s,time:168,lastMealAt:168};const shared=play(next,act(next,'share'));
check(shared!==next&&shared.gold===next.gold&&shared.friends[f.host.id].trust===3&&standing(shared,townAt(shared.location).biome)===standing(next,townAt(next.location).biome)+1,'sharing choice');
check(!validFestivalHistory({[k]:{week:99,mode:'sale'}},shared.knownTowns,shared.time),'invalid future save');
let current=make('fair-ui');const root=createRoot(document.querySelector('main'));
const send=a=>{current=play(current,a);render()};
function render(){root.render(<LifePanel state={current} send={send} t={v=>v[0]} lesson={()=>{}}/>)}
window.model=()=>({offer:festivalAvailable(current),gold:current.gold,history:current.festivalHistory,goods:current.goods});
window.reloadFair=()=>{check(saveAdventure(current,null)==='saved','ui save');current=loadAdventures().find(x=>x.id===current.id);render()};
window.nextWeek=()=>{current={...current,time:168,lastMealAt:168};render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
 return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');
 await p.addStyleTag({path:dir+'/adventure.css'});
 await p.addScriptTag({content:outputFiles[0].text});
 await p.getByRole('button',{name:'市場',exact:true}).tap();
 await p.locator('[data-festival] img').evaluate(img=>img.decode());
 const before=await p.evaluate(()=>window.model());
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-festival]').screenshot({path:process.env.SHOTS+'/festival-open-'+width+'.jpg',type:'jpeg'});if(width===1200||width===390)await p.screenshot({path:process.env.SHOTS+'/festival-market-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-festival-sale]').tap();
 await p.locator('[data-festival-complete]').waitFor();
 const sold=await p.evaluate(()=>window.model());assert.equal(sold.gold,before.gold+before.offer.price);
 assert.equal(await p.locator('[data-festival-share]').isDisabled(),true);
 await p.evaluate(()=>window.reloadFair());
 await p.locator('[data-festival-complete]').waitFor();
 assert.equal(await p.locator('[data-festival-sale]').isDisabled(),true);
 await p.evaluate(()=>window.nextWeek());
 await p.locator('[data-festival-share]').tap();
 await p.locator('[data-festival-complete]').waitFor();
 assert.equal((await p.evaluate(()=>window.model())).gold,sold.gold);
 if(process.env.SHOTS)await p.locator('[data-festival]').screenshot({path:process.env.SHOTS+'/festival-shared-'+width+'.jpg',type:'jpeg'});
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('Festival '+width+'x'+height+' passed');
 }
}finally{await browser.close()}
