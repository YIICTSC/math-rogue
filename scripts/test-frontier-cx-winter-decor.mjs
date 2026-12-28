import './frontier-webp.mjs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';import {createRoot} from 'react-dom/client';import {PlotBuilder} from './PlotBuilder';import {adventureTransition as play} from './engine';import {defaultCharacter,startAdventure} from './state';import {addressKey} from './world';import {props,footprint,owner,costOf,resourceOf,validPlot} from './plot';import {saveAdventure,loadAdventures} from './save';import {cropFacilities} from './crops';
const root=createRoot(document.querySelector('main'));const ids=[20000152,20000156,20000160,20000164,20000168];const check=(v,m)=>{if(!v)throw Error(m)};
function fresh(id){const s=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},id);s.workshop[addressKey(s.location)]={level:1,planted:[]};s.goods.timber=100;s.goods.ore=100;s.gold=100;return s;}
const home=s=>s.workshop[addressKey(s.location)];
let cases=0;
for(const id of ids)for(let dir=0;dir<4;dir++)for(const expanded of [false,true]){
 let s=fresh('art-model-'+id+'-'+dir+'-'+expanded);if(expanded)s=play(s,{type:'yard-expand'});const piece=id+dir,rs=resourceOf(piece),total=s.goods[rs],cells=footprint(6,piece,expanded?7:5);check(cells.length===1,'footprint');
 const old=s; s=play(s,{type:'plot',cell:6,piece});check(s!==old&&s.goods[rs]===total-costOf(piece)&&validPlot(home(s).plot),'placement and exact cost');
 for(const n of cells)check(owner(home(s).plot,n)===6,'actual ownership');check(play(s,{type:'plot',cell:6,piece})===s,'cannot stack same prop');
 s=play(s,{type:'plot',cell:cells.at(-1),piece:null});check(s.goods[rs]===total&&owner(home(s).plot,6)===-1,'reclaim exact refund');cases++;
}
check(new Set(props.map(p=>p.id)).size===props.length,'unique save ids');
let farm=fresh('winter-farm');farm=play(farm,{type:'plot',cell:6,piece:20000160});farm=play(farm,{type:'plot',cell:7,piece:20000168});const facilities=cropFacilities(home(farm));check(facilities.beds.includes(6)&&facilities.irrigation,'usable cold-frame and water jar');
let s=fresh('cx-decor');s=play(s,{type:'yard-expand'});
function draw(){root.render(<PlotBuilder home={home(s)} s={s} t={v=>v[0]} send={send}/>)};
function send(a){const next=play(s,a);const changed=next!==s;s=next;draw();return changed};
window.decor=()=>({cases,plot:home(s).plot,goods:s.goods,ids});window.saveHere=()=>{const raw=JSON.stringify(s);const result=saveAdventure(s,null);s=loadAdventures().find(k=>k.id===s.id);draw();return [result,JSON.stringify(s)===raw]};draw();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(60000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{const f='public'+new URL(r.request().url()).pathname;if(f==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white}main{padding:8px;width:min(100%,850px);margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(f)?r.fulfill({path:f}):r.abort()});
 await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:outputFiles[0].text});
 const board=p.locator('[data-yard-view]');await board.waitFor();assert.equal((await p.evaluate(()=>window.decor())).cases,40);
 const turn=p.locator('[data-turn]'),pick=p.getByRole('combobox',{name:'家具と装飾'});
 for(const [id,cell,desired,file] of [[20000152,1,0,'000053'],[20000156,8,0,'000054'],[20000160,22,0,'000055'],[20000164,32,0,'000056'],[20000168,39,0,'000057']]){
  await pick.selectOption(String(id));await p.locator('[data-plot="'+cell+'"]').tap();
  for(let n=0;n<4;n++){const d=Number(await turn.getAttribute('data-turn'));const marker=p.locator('[data-frame="'+(id+d)+'"]');await marker.waitFor();const img=marker.locator('image');assert.ok((await img.getAttribute('href')).endsWith('cx-'+file+'.webp'));await img.evaluate(el=>{const i=new Image();i.src=el.href.baseVal;return i.decode()});await turn.tap();}
  for(let i=0;Number(await turn.getAttribute('data-turn'))!==desired&&i<4;i++)await turn.tap();assert.equal(Number(await turn.getAttribute('data-turn')),desired);
  const before=await p.evaluate(()=>window.decor());await p.getByRole('button',{name:/^設置/}).tap();await p.waitForFunction(([c,n])=>window.decor().plot[c].at(-1)===n,[cell,id+desired]);
  const real=p.locator('[data-ground-cell="'+cell+'"] [data-frame="'+(id+desired)+'"][opacity="1"]');await real.waitFor();const after=await p.evaluate(()=>window.decor());const resource=id===20000156||id===20000164||id===20000168?'ore':'timber';assert.equal((before.goods[resource]-after.goods[resource]),id===20000152?2:3);
 }
 await board.locator('image').evaluateAll(nodes=>Promise.all(nodes.map(el=>{const i=new Image();i.src=el.href.baseVal;return i.decode()})));
 if(process.env.SHOTS&&[390,1200].includes(width)){mkdirSync(process.env.SHOTS,{recursive:true});await board.screenshot({path:process.env.SHOTS+'/cx-decor-winter-'+width+'.jpg',type:'jpeg',quality:90});}
 const [saved,same]=await p.evaluate(()=>window.saveHere());assert.equal(saved,'saved');assert.equal(same,true);await p.waitForFunction(()=>document.querySelector('[data-yard-undo]')?.disabled&&document.querySelectorAll('[data-frame][opacity="1"]').length>=5);
 assert.equal((await p.evaluate(()=>window.decor())).plot[8].at(-1),20000156);assert.deepEqual(errors,[]);await p.close();console.log('PASS five new winter and civic props, costs, placement, save',width,height);
}}finally{await browser.close()}
