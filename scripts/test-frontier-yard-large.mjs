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
import {addressKey} from './world';
import {copyFor} from './ui';
import {yardHistoryStatus} from './yardHistory';
import {cellAt,cellXY,yardSide,yardNeighbor,yardEdgeCount,edgeId,edgeGeometry,edgeSupport,EDGE_DIRECTIONS,LARGE_YARD_COST,canWalk,owner,footprint,validPlot,validTerrain,validWater,validWalls,validRoomSettings,yardRooms,roomKey} from './plot';
import {validFurnitureOffsets} from './furnitureOffset';
const check=(ok,label)=>{if(!ok)throw Error(label)};
const home=s=>s.workshop[addressKey(s.location)];
const step=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
const edge=(s,cell,direction,operation='place')=>step(s,{type:'edge-wall',cell,direction,operation,material:2});
const put=(s,cell,piece)=>step(s,{type:'plot',cell,piece});
const xy=(x,y)=>cellAt(x,y,9);
const expand=s=>({type:'yard-expand-large',revision:s.revision});
function fresh(id){
 let s=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},id);s.workshop[addressKey(s.location)]={level:2,planted:[]};
 s.gold=500;s.goods.timber=s.goods.ore=s.goods.relic=180;return s;
}
function legacy(id){
 let s=fresh(id);
 // 5×5 room, retaining wall and pond then the original first purchase.
 for(const c of [3,4])s=put(s,c,0);
 s=put(s,3,32);
 for(const [c,d] of [[3,-5],[4,-5],[3,-1],[4,1],[3,5],[4,5]])s=edge(s,c,d);
 s=edge(s,4,1,'door');s=edge(s,4,1,'toggle');
 s=step(s,{type:'yard-room',room:'3-4',name:'古い工房',purpose:'workshop',roof:3});
 for(let i=0;i<2;i++)s=step(s,{type:'terrain',cell:24,radius:0,mode:'raise'});
 s=edge(s,24,5);
 s=step(s,{type:'water',cell:20,radius:0,mode:'fill'});s=put(s,20,0);
 s=step(s,{type:'yard-expand'});
 // 7×7 room crosses no seam and borders the next annex.
 for(const c of [xy(5,0),xy(6,0)])s=put(s,c,0);
 const a=xy(5,0),b=xy(6,0);
 for(const [c,d] of [[a,-5],[b,-5],[b,1],[a,5],[b,5]])s=edge(s,c,d);
 // Door to the east appears at the actual seam when enlarged.
 s=edge(s,b,1,'door');s=edge(s,b,1,'toggle');
 const room=yardRooms(home(s)).find(r=>r.cells.includes(a));check(room&&room.roofHeight!==null,'second roof');
 s=step(s,{type:'yard-room',room:roomKey(room),name:'新しい客室',purpose:'guest',roof:1});
 const elevated=xy(6,6);
 for(let i=0;i<2;i++)s=step(s,{type:'terrain',cell:elevated,radius:0,mode:'raise'});
 s=edge(s,elevated,1);
 const bed=xy(2,6);s=put(s,bed,10000184);
 s=step(s,{type:'yard-offset',anchor:bed,piece:10000184,x:1,y:-1,revision:s.revision});
 const pooled=xy(5,5);s=step(s,{type:'water',cell:pooled,radius:0,mode:'fill'});
 return s;
}
const oldCoords=Array.from({length:49},(_,i)=>({x:i%7,y:Math.floor(i/7)})).sort((a,b)=>Number(a.x>=5||a.y>=5)-Number(b.x>=5||b.y>=5)||a.y-b.y||a.x-b.x);
const oldEdgePositions=[];for(const side of [5,7])for(let axis=0;axis<2;axis++)for(let i=0;i<side*(side+1);i++){const horizontal=axis===0,x=horizontal?i%side:Math.floor(i/side),y=horizontal?Math.floor(i/side):i%side;if(!oldEdgePositions.some(e=>e.x===x&&e.y===y&&e.horizontal===horizontal))oldEdgePositions.push({x,y,horizontal});}
const oldVertex=(x,y)=>x<6&&y<6?y*6+x:36+y*8+x;
for(let i=0;i<49;i++){const pos=oldCoords[i];check(JSON.stringify(cellXY(i))===JSON.stringify(pos)&&cellAt(pos.x,pos.y,7)===i&&cellAt(pos.x,pos.y,9)===i,'exact legacy cell '+i);}
for(let i=0;i<112;i++){const {x,y,horizontal}=oldEdgePositions[i],g=edgeGeometry(i,9);check(g.x===x&&g.y===y&&g.horizontal===horizontal&&String(g.vertices)===String(horizontal?[oldVertex(x,y),oldVertex(x+1,y)]:[oldVertex(x,y),oldVertex(x,y+1)]),'exact legacy edge/vertex '+i);}
const allEdges=new Set(),vertices=new Map();
for(let i=0;i<81;i++){const {x,y}=cellXY(i);check(cellAt(x,y,9)===i,'cell inverse');for(const d of EDGE_DIRECTIONS){const e=edgeId(i,d,9),next=yardNeighbor(i,d,9),g=edgeGeometry(e,9);allEdges.add(e);check(g!==null,'valid edge');if(next>=0)check(edgeId(next,-d,9)===e&&yardNeighbor(next,-d,9)===i,'canonical seam');const endpoints=g.horizontal?[[g.x,g.y],[g.x+1,g.y]]:[[g.x,g.y],[g.x,g.y+1]];g.vertices.forEach((v,j)=>{const p=endpoints[j].join(',');check(!vertices.has(v)||vertices.get(v)===p,'unique vertex ID');vertices.set(v,p);});}}
check(allEdges.size===180&&yardEdgeCount(9)===180&&vertices.size===100,'81 cells/180 edges/100 vertices');
let s=legacy('large-model');const old=s,oldHome=structuredClone(home(s)),before=JSON.stringify(s);
check(saveAdventure(s,null)==='saved'&&JSON.stringify(loadAdventures().find(x=>x.id===s.id))===before,'7×7 original roundtrip');
check(play(fresh('small'),{type:'yard-expand-large',revision:0}).workshop[addressKey(s.location)]?.plot===undefined,'cannot skip first purchase');
for(const resource of ['gold','timber','ore']){const poor=structuredClone(s);if(resource==='gold')poor.gold=LARGE_YARD_COST.gold-1;else poor.goods[resource]=LARGE_YARD_COST[resource]-1;check(play(poor,expand(poor))===poor,'cost '+resource);}
check(play(s,{...expand(s),revision:s.revision-1})===s,'stale permit');
const bad=structuredClone(s);bad.workshop[addressKey(s.location)].furnitureOffsets[999]=[1,1];check(play(bad,expand(bad))===bad,'invalid legacy furniture offset rejected');
const action=expand(s);s=step(s,action);let h=home(s);
check(yardSide(h.plot)===9&&h.plot.length===81,'large purchase');
for(const k of ['plot','terrain','water'])check(JSON.stringify(h[k].slice(0,49))===JSON.stringify(oldHome[k]),'old prefix '+k);
for(const k of ['walls','roomSettings','furnitureOffsets'])check(JSON.stringify(h[k])===JSON.stringify(oldHome[k]),'old records '+k);
check(h.plot.slice(49).every(a=>!a.length)&&h.terrain.slice(49).every(n=>!n)&&h.water.slice(49).every(n=>!n),'new plots empty');
check(s.gold===old.gold-LARGE_YARD_COST.gold&&s.goods.timber===old.goods.timber-LARGE_YARD_COST.timber&&s.goods.ore===old.goods.ore-LARGE_YARD_COST.ore,'exact debit');
check(play(s,action)===s&&play(s,expand(s))===s&&yardHistoryStatus(s).undo===0&&play(s,{type:'yard-undo',revision:s.revision})===s,'purchase irreversible and no repeat');
for(const c of [24,xy(6,6)]){const d=c===24?5:1,e=edgeId(c,d,9);check(edgeSupport(h,e)===edgeSupport(oldHome,e),'retaining support unchanged');}
const oldDoor=xy(6,0),newDoor=xy(7,0);
check(canWalk(h.plot,oldDoor,newDoor,h.terrain,h.water,h.walls),'open seam walk');s=edge(s,newDoor,-1,'toggle');h=home(s);check(!canWalk(h.plot,oldDoor,newDoor,h.terrain,h.water,h.walls),'closed seam blocks');s=edge(s,oldDoor,1,'toggle');
const anchor=xy(6,3),overhang=xy(7,3);s=put(s,anchor,10000020);check(owner(home(s).plot,overhang)===anchor&&footprint(anchor,10000020,9).includes(overhang),'cross seam prop');s=put(s,overhang,null);
const annex=xy(7,7),final=xy(8,8);s=step(s,{type:'yard-floor-area',from:annex,to:final,material:2,revision:s.revision});check(home(s).plot[final][0]===8,'area floor in annex');
s=step(s,{type:'yard-undo',revision:s.revision});check(yardSide(home(s).plot)===9&&!home(s).plot[final].length,'area undo no land refund');s=step(s,{type:'yard-redo',revision:s.revision});
for(const d of EDGE_DIRECTIONS)s=edge(s,final,d);
let room=yardRooms(home(s)).find(r=>r.cells.includes(final));check(room&&room.roofHeight!==null,'actual new room');
s=step(s,{type:'yard-room',room:roomKey(room),name:'東の工房',purpose:'workshop',roof:2});
const w=xy(8,5);s=step(s,{type:'water',cell:w,radius:0,mode:'fill'});s=put(s,w,0);
h=home(s);check(validPlot(h.plot)&&validWater(h.water,h.plot)&&validTerrain(h.terrain,h.plot)&&validWalls(h.walls,h)&&validRoomSettings(h.roomSettings,h)&&validFurnitureOffsets(h.furnitureOffsets,h.plot),'all large layers valid');
check(saveAdventure(s,old.revision)==='saved'&&JSON.stringify(loadAdventures().find(x=>x.id===s.id))===JSON.stringify(s),'9×9 full save exact');
const root=createRoot(document.querySelector('main')),t=copyFor(window.language);let current=legacy('large-ui');
function render(){root.render(<PlotBuilder home={home(current)} s={current} t={t} send={a=>{const old=current;current=play(current,a);render();return old!==current}}/>)}
window.model=()=>({length:home(current).plot?.length,gold:current.gold,timber:current.goods.timber,ore:current.goods.ore,history:yardHistoryStatus(current),plot:home(current).plot});
window.save=()=>{const success=saveAdventure(current,null),again=loadAdventures().find(x=>x.id===current.id);return [success,JSON.stringify(current)===JSON.stringify(again)];};
window.xy=xy;render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [width,height,locale] of [[568,320,'ENGLISH'],[390,844,'JAPANESE'],[844,390,'HIRAGANA'],[1200,850,'JAPANESE']]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await p.addInitScript(v=>window.language=v,locale);
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html; charset=utf-8',body:'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const css of ['adventure','frontierLayout','frontierParameters'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-yard-expand-large]').tap();await p.locator('[data-yard-large-price]').waitFor();
 if(process.env.SHOTS&&[390,1200].includes(width)){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-expand-large-confirm]').screenshot({path:process.env.SHOTS+'/large-price-'+width+'.png'});}
 const initial=await p.evaluate(()=>window.model());
 await p.locator('[data-yard-expand-large-cancel]').tap();assert.equal((await p.evaluate(()=>window.model())).length,49);
 await p.locator('[data-yard-expand-large]').tap();await p.locator('[data-yard-expand-large-buy]').tap();
 await p.waitForFunction(()=>window.model().length===81&&document.querySelectorAll('[data-plot]').length===81);
 const bought=await p.evaluate(()=>window.model());assert.equal(bought.gold,initial.gold-180);assert.equal(bought.timber,initial.timber-12);assert.equal(bought.ore,initial.ore-8);
 assert.equal(await p.locator('[data-yard-expand-large]').count(),0);
 await p.locator('[data-yard-area-mode]').tap();
 const a=await p.evaluate(()=>window.xy(7,7)),b=await p.evaluate(()=>window.xy(8,8));
 await p.locator('[data-plot="'+a+'"]').tap();await p.locator('[data-area-start]').tap();await p.locator('[data-plot="'+b+'"]').tap();
 await p.waitForFunction(()=>document.querySelectorAll('[data-area-preview="valid"]').length===4);
 await p.locator('[data-area-apply]').tap();await p.waitForFunction(i=>window.model().plot[i].length===1,b);
 if(process.env.SHOTS){
  mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/large-yard-'+width+'.png'});
 }
 await p.locator('[data-yard-undo]').tap();await p.waitForFunction(i=>window.model().plot[i].length===0,b);
 assert.equal((await p.evaluate(()=>window.model())).length,81);await p.locator('[data-yard-redo]').tap();await p.waitForFunction(i=>window.model().plot[i].length===1,b);
 const full=await p.locator('[data-plot="'+b+'"]').boundingBox();
 await p.locator('[data-yard-zoom]').tap();await p.waitForFunction(()=>{const c=document.querySelector('[data-yard-scroll]');return c.scrollWidth>c.clientWidth;});
 const zoom=await p.locator('[data-plot="'+b+'"]').boundingBox();
 assert.ok(zoom.width>=96&&zoom.height>=48&&zoom.width>full.width,'precise touch target');
 const centered=await p.locator('[data-yard-scroll]').evaluate((el,cell)=>{const a=el.getBoundingClientRect(),b=el.querySelector('[data-plot="'+cell+'"]').getBoundingClientRect();return b.left>=a.left-1&&b.right<=a.right+1&&b.top>=a.top-1&&b.bottom<=a.bottom+1;},b);
 assert.ok(centered,'selected plot remains visible in zoom');
 if(process.env.SHOTS&&[390,1200].includes(width))await p.locator('[data-yard-board-pane]').screenshot({path:process.env.SHOTS+'/large-zoom-'+width+'.png'});
 assert.ok(await p.locator('[data-yard-view]').evaluate(e=>e.clientWidth>=960));await p.locator('[data-yard-zoom]').tap();
 console.log('Touch diamond fit/zoom',width,height,full.width.toFixed(1),full.height.toFixed(1),zoom.width.toFixed(1),zoom.height.toFixed(1));
 assert.deepEqual(await p.evaluate(()=>window.save()),['saved',true]);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log('9×9 extension, stable old IDs, real purchase + annex building + zoom + save',width,height,locale,'passed');await p.close();
}}finally{await browser.close();}
