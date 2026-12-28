import './frontier-webp.mjs';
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
import {startAdventure,defaultCharacter} from './state';
import {addressKey} from './world';
import {saveAdventure,loadAdventures} from './save';
import {yardHistoryStatus} from './yardHistory';
import {props,costOf,resourceOf,spanOf} from './plot';
import {CURATED_FURNITURE,FURNITURE_CATEGORIES,furnitureCategory,filterFurniture} from './furnitureIndex';
import {canStand,cellAt,owner,edgeId,yardRooms,roomKey,validPlot,validTerrain,validWater,validWalls,validRoomSettings,furnitureMovePreview} from './plot';
import {henFacilities,NEST_PROP,FEED_PROP} from './livestock';
const root=createRoot(document.querySelector('main'));
const WIDE=10000020;
function fresh(id='move-yard'){
 const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},id);
 a.workshop[addressKey(a.location)]={level:2,planted:[]};a.gold=200;
 for(const good of Object.keys(a.goods))a.goods[good]=100;
 return a;
}
const home=s=>s.workshop[addressKey(s.location)];
function ok(v,msg){if(!v)throw Error(msg);}
function step(s,action){const next=play(s,action);ok(next!==s,'rejected '+JSON.stringify(action));return next;}
const put=(s,cell,piece)=>step(s,{type:'plot',cell,piece});
const e=(s,cell,direction,operation='place',material=2)=>step(s,{type:'edge-wall',cell,direction,operation,material});
const grade=(s,cell)=>step(s,{type:'terrain',cell,radius:0,mode:'raise'});
const pour=(s,cell)=>step(s,{type:'water',cell,radius:0,mode:'fill'});
const move=(s,source,target,direction,piece)=>({type:'yard-move',source,target,direction,piece,revision:s.revision});
const snap=s=>JSON.stringify({home:home(s),goods:s.goods,gold:s.gold,time:s.time});
function verify(s){const h=home(s);ok(validPlot(h.plot)&&validTerrain(h.terrain,h.plot)&&validWater(h.water,h.plot)&&validWalls(h.walls,h)&&validRoomSettings(h.roomSettings,h),'all layers still valid');}
function fixture(){
 let s=fresh();for(const c of [6,7,8,11])s=put(s,c,0);
 s=put(s,6,WIDE);s=put(s,14,32);s=put(s,20,40);
 return s;
}
let s=fixture();
const all=filterFurniture('all','');ok(all.length===props.length&&props.length>=80,'registered catalog entirety');
ok([...CURATED_FURNITURE.keys()].every(id=>props.some(p=>p.id===id))&&CURATED_FURNITURE.size>=100,'curated 100 or more exact IDs');
let total=0;const ids=new Set();for(const c of FURNITURE_CATEGORIES){const items=filterFurniture(c,'');total+=items.length;for(const p of items){ok(!ids.has(p.id),'unique categorization');ids.add(p.id);ok(furnitureCategory(p)===c,'categorized');}}
ok(total===props.length&&ids.size===props.length,'all categories cover all IDs');
for(const p of props){const english=p.name[1];ok(filterFurniture('all',english).some(v=>v.id===p.id),'English search '+p.id);ok(filterFurniture('all',p.name[0]).some(v=>v.id===p.id),'Japanese search '+p.id);if(p.name[2])ok(filterFurniture('all',p.name[2]).some(v=>v.id===p.id),'Kana search '+p.id);}
ok(filterFurniture('living','ベッド').some(p=>p.id===10000184),'katakana folded');
ok(filterFurniture('all','ZZ-絶対なし').length===0,'empty query result');
ok(filterFurniture('work','bed').length===0,'category filter intersects');
ok(spanOf(WIDE).join('x')==='2x1'&&spanOf(WIDE+1).join('x')==='1x2'&&resourceOf(WIDE)==='timber'&&costOf(WIDE)===3,'actual cost span rotation');
window.categories=FURNITURE_CATEGORIES.map(c=>[c,filterFurniture(c,'').map(p=>p.id)]);window.registry=props.map(p=>({id:p.id,file:p.file,cost:costOf(p.id),span:spanOf(p.id)}));
// Actual UI starts using ordinary controls and the real reducer.
s=fixture();
function render(){root.render(<React.StrictMode><PlotBuilder home={home(s)} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.actual=()=>({home:home(s),goods:s.goods,gold:s.gold,history:yardHistoryStatus(s),revision:s.revision,ownerAnnex:owner(home(s).plot,cellAt(5,4,7))});
window.saveHere=()=>{const old=loadAdventures()[0];const before=JSON.stringify(s);const result=saveAdventure(s,old.revision);s=loadAdventures()[0];render();return [result,before===JSON.stringify(s)];};
window.externalEdit=()=>send({type:'goal',text:'新しい目標'});
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.setDefaultTimeout(60000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;width:min(100%,850px);margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addStyleTag({path:dir+'/frontierLayout.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-view]').waitFor();
  const actual=()=>p.evaluate(()=>window.actual());
  const tile=cell=>p.locator('[data-plot="'+cell+'"]');
  const begin=()=>p.locator('[data-yard-move-start]').tap();
  const panel=p.locator('[data-yard-move-panel]');
  const apply=p.locator('[data-yard-move-apply]');
  const turn=()=>p.locator('[data-yard-move-turn]').tap();
  const undo=p.locator('[data-yard-undo]'),redo=p.locator('[data-yard-redo]');
  const button=async(selector,disabled)=>{await p.waitForFunction(({selector,disabled})=>document.querySelector(selector)?.disabled===disabled,{selector,disabled});assert.equal(await p.locator(selector).isDisabled(),disabled);};
  const board=()=>p.locator('[data-yard-view]');
  const decode=()=>board().locator('image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  const before=await actual();
  await tile(12).tap();
  await p.locator('[data-open-furniture-catalog]').tap();
  const catalog=p.locator('[data-furniture-catalog]');await catalog.waitFor();
  const registry=await p.evaluate(()=>window.registry);
  assert.equal(Number(await catalog.locator('[data-furniture-match-count]').getAttribute('data-furniture-match-count')),registry.length);
  const seen=new Set();
  for(let page=1;;page++){
    for(const card of await catalog.locator('[data-catalog-prop]').all()){
      const id=Number(await card.getAttribute('data-catalog-prop'));seen.add(id);
      const entry=registry.find(item=>item.id===id);assert.equal(Number(await card.getAttribute('data-catalog-cost')),entry.cost);assert.equal(await card.getAttribute('data-catalog-span'),entry.span.join('x'));
    }
    await catalog.locator('[data-furniture-list] image').evaluateAll(imgs=>Promise.all(imgs.map(async el=>{if(!el.href.baseVal.includes('/codex/webp/catalog/'))throw Error('full atlas used for tiny preview');const img=new Image();img.src=el.href.baseVal;await img.decode();if(Math.max(img.naturalWidth,img.naturalHeight)>384)throw Error('oversized preview');})));
    const next=catalog.locator('[data-furniture-page="next"]');if(!await next.count()||await next.isDisabled())break;
    await next.tap();await catalog.locator('[data-furniture-page-value="'+(page+1)+'"]').waitFor();
  }
  assert.equal(seen.size,registry.length);
  for(const [category,items] of await p.evaluate(()=>window.categories)){
    const categoryButton=catalog.locator('[data-furniture-category="'+category+'"]');
    await categoryButton.tap();await p.waitForFunction(c=>document.querySelector('[data-furniture-category='+c+']')?.getAttribute('aria-pressed')==='true',category);
    assert.equal(Number(await catalog.locator('[data-furniture-match-count]').getAttribute('data-furniture-match-count')),items.length);
    assert.ok((await catalog.locator('[data-catalog-prop]').evaluateAll(els=>els.map(el=>Number(el.dataset.catalogProp)))).every(id=>items.includes(id)));
  }
  await catalog.locator('[data-furniture-category="all"]').tap();await p.waitForFunction(()=>document.querySelector('[data-furniture-category=all]')?.getAttribute('aria-pressed')==='true');
  assert.equal(await p.evaluate(()=>{const d=document.querySelector('dialog[open]');return d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().height<=innerHeight&&d.getBoundingClientRect().width<=innerWidth;}),true);
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('dialog[open]').screenshot({path:process.env.SHOTS+'/catalog-all-'+width+'.png'});}
  await catalog.locator('[data-furniture-search]').fill('不存在');
  await catalog.locator('[data-furniture-match-count="0"]').waitFor();
  await catalog.locator('[data-furniture-search]').fill('workbench');
  const card=catalog.locator('[data-catalog-prop="10000020"]');await card.waitFor();
  await catalog.locator('[data-furniture-catalog-turn]').tap();assert.equal(await card.getAttribute('data-catalog-span'),'1x2');
  if(process.env.SHOTS)await p.locator('dialog[open]').screenshot({path:process.env.SHOTS+'/catalog-search-'+width+'.png'});
  await card.tap();await catalog.waitFor({state:'detached'});
  await p.locator('[data-selected-furniture="10000020"]').waitFor();
  assert.equal(await p.locator('[data-turn]').getAttribute('data-turn'),'1');
  await p.getByRole('button',{name:/^設置 ·/}).tap();
  await p.waitForFunction(()=>window.actual().home.plot[12].at(-1)===10000021);
  assert.equal((await actual()).goods.timber,before.goods.timber-3);
  // Offset and rotation controls remain attached to a real selected furnishing.
  await p.locator('[data-furniture-alignment] summary').tap();
  await p.locator('[data-furniture-offset-choice="-1,1"]').tap();
  assert.equal((await actual()).home.furnitureOffsets[12].join(','),'-1,1');
  await undo.tap();await p.waitForFunction(()=>!window.actual().home.furnitureOffsets);
  await undo.tap();await p.waitForFunction(()=>window.actual().home.plot[12].length===0);
  await p.locator('[data-open-furniture-catalog]').tap();
  await p.locator('dialog[open] [data-gamepad-back]').tap();await catalog.waitFor({state:'detached'});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.deepEqual(errors,[]);console.log('Furniture catalog categories, all registered images, search, placement and undo',width,height,'passed');await p.close();
 }
}finally{await browser.close();}
