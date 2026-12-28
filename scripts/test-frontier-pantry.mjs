import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PlotBuilder} from './PlotBuilder';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures} from './save';
import {addressKey,atOffset} from './world';
import {pantryCapacity,validPantryStock} from './pantry';
import {carriedWeight,travelLoad} from './frontierState';
import {travelHours} from './life';
import {yardRooms,roomKey} from './plot';
const check=(v,m)=>{if(!v)throw Error(m)};
const home=s=>s.workshop[addressKey(s.location)];
const act=(s,mode,amount,good='grain')=>({type:'pantry',mode,good,amount,town:addressKey(s.location),revision:s.revision});
function make(id){
 let s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);
 s.time=12;s.lastMealAt=12;s.workshop[addressKey(s.location)]={level:2,planted:[]};s.gold=100;
 s.goods.timber=60;s.goods.ore=60;s.goods.grain=59;s.frontier.rules.weather=true;
 s=play(s,{type:'plot',cell:12,piece:10000032});
 check(pantryCapacity(home(s)).capacity===12,'cabinet actual');
 return s;
}
let s=make('pantry-model'),key=addressKey(s.location);
const before=carriedWeight(s),gold=s.gold,time=s.time;
const q=act(s,'deposit',12);
check(play(s,{...q,amount:13})===s&&play(s,{...q,amount:-1})===s&&play(s,{...q,amount:1.5})===s&&play(s,{...q,town:'bad'})===s,'invalid deposit');
const deposited=play(s,q);
check(deposited!==s&&deposited.goods.grain===47&&home(deposited).pantry.grain===12&&carriedWeight(deposited)===before-4&&deposited.time===time&&deposited.gold===gold,'actual transfer and load');
check(travelLoad(s)===1&&travelLoad(deposited)===0&&travelHours(s,atOffset(s.location,1))===travelHours(deposited,atOffset(s.location,1))+1,'actual road duration reduced by lighter load');
check(play(deposited,q)===deposited&&play(deposited,act(deposited,'deposit',1))===deposited,'stale/overflow');
check(saveAdventure(deposited,null)==='saved','deposit save');
s=loadAdventures().find(x=>x.id===deposited.id);check(home(s).pantry.grain===12&&s.goods.grain===47,'restore');
const traveler=play(s,{type:'travel',direction:1});check(traveler.time-s.time===travelHours(s,atOffset(s.location,1)),'actual travel duration');check(addressKey(traveler.location)!==key&&traveler.workshop[key].pantry.grain===12&&play(traveler,act(traveler,'withdraw',1))===traveler,'town isolation');
const removed=play(s,{type:'plot',cell:12,piece:null});check(pantryCapacity(home(removed)).capacity===0&&home(removed).pantry.grain===12&&play(removed,act(removed,'deposit',1))===removed,'removed furniture preserves stock');
const restored=play(removed,{type:'yard-undo',revision:removed.revision});check(restored!==removed&&pantryCapacity(home(restored)).capacity===12&&home(restored).pantry.grain===12,'undo furniture reclaim retains stored goods');
const withdrawn=play(removed,act(removed,'withdraw',12));check(withdrawn.goods.grain===59&&!home(withdrawn).pantry,'safe full withdrawal after removal');
check(!validPantryStock({grain:-1})&&!validPantryStock({invalid:1})&&!validPantryStock({grain:981})&&validPantryStock(undefined),'save malformed');
let room=make('pantry-room');
for(const [cell,direction] of [[12,-5],[13,-5],[14,-5],[12,-1],[14,1],[12,5],[13,5],[14,5]]){
 const next=play(room,{type:'edge-wall',cell,direction,operation:'place',material:2});check(next!==room,'room boundary');room=next;
}
const r=yardRooms(home(room))[0];check(roomKey(r)==='12-13-14','room');
room=play(room,{type:'yard-room',room:roomKey(r),name:'食料庫',purpose:'storage',roof:2});
check(pantryCapacity(home(room)).roomBonus===0,'unreachable room no bonus');
room=play(room,{type:'edge-wall',cell:14,direction:5,operation:'door',material:2});
check(pantryCapacity(home(room)).roomBonus===4&&pantryCapacity(home(room)).capacity===16,'real storage room');
let current=make('pantry-ui');const root=createRoot(document.querySelector('main'));
function render(){root.render(<PlotBuilder home={home(current)} s={current} t={v=>v[0]} send={a=>{const n=play(current,a);const changed=n!==current;current=n;render();return changed}}/>)}
window.model=()=>({grain:current.goods.grain,stored:home(current).pantry?.grain??0,weight:carriedWeight(current),capacity:pantryCapacity(home(current))});
window.showStorageRoom=()=>{current=room;render()};
window.reloadPantry=()=>{check(saveAdventure(current,null)==='saved','ui save');current=loadAdventures().find(x=>x.id===current.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
 if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
 return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-pantry-art]').evaluate(img=>img.decode());
 const before=await p.evaluate(()=>window.model());
 await p.locator('[data-pantry-deposit="2"]').tap();
 await p.locator('[data-pantry-capacity]').getByText('12/12',{exact:false}).waitFor();
 const filled=await p.evaluate(()=>window.model());assert.equal(filled.grain,before.grain-12);assert.equal(filled.weight,before.weight-4);
 await p.evaluate(()=>window.reloadPantry());await p.locator('[data-pantry-capacity]').getByText('12/12',{exact:false}).waitFor();
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-pantry]').screenshot({path:process.env.SHOTS+'/pantry-stock-'+width+'.jpg',type:'jpeg'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/pantry-yard-'+width+'.jpg',type:'jpeg'});}
 await p.locator('[data-pantry-withdraw="1"]').tap();
 await p.locator('[data-pantry-capacity]').getByText('7/12',{exact:false}).waitFor();assert.equal((await p.evaluate(()=>window.model())).stored,7);
 await p.locator('[data-pantry-withdraw="2"]').tap();
 await p.locator('[data-pantry-capacity]').getByText('0/12',{exact:false}).waitFor();assert.equal((await p.evaluate(()=>window.model())).grain,before.grain);
 if(width===1200&&process.env.SHOTS){await p.evaluate(()=>window.showStorageRoom());await p.locator('[data-pantry-capacity]').getByText('0/16',{exact:false}).waitFor();await p.locator('[data-pantry]').screenshot({path:process.env.SHOTS+'/pantry-room-bonus.jpg',type:'jpeg'});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/pantry-room-yard.jpg',type:'jpeg'});}
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 await p.close();console.log('Pantry '+width+'x'+height+' passed');
}}finally{await browser.close();}
