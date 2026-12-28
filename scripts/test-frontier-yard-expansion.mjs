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
import {EDGE_DIRECTIONS,YARD_EXPANSION_PRICE,cellAt,cellXY,yardSide,yardNeighbor,yardEdgeCount,edgeId,edgeGeometry,edgeSupport,terrainBrush,waterBank,footprint,stairPiece,canWalk,canStand,owner,validPlot,validTerrain,validWater,validWalls,validRoomSettings,yardRooms,roomKey,costOf} from './plot';
const root=createRoot(document.querySelector('main'));
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'yard-expand');
 a.workshop[addressKey(a.location)]={level:1,planted:[]};
 a.gold=200;a.goods.timber=100;a.goods.ore=100;a.goods.relic=100;return a;
};
let s=fresh();
const key=addressKey(s.location);
const current=()=>s.workshop[key];
const confirm=action=>{const next=play(s,action);if(next===s)throw Error('rejected '+JSON.stringify(action));s=next;};
const xy=(x,y)=>cellAt(x,y,7);
const edge=(cell,direction,operation='place',material=0)=>confirm({type:'edge-wall',cell,direction,operation,material});
const put=(cell,piece)=>confirm({type:'plot',cell,piece});
const grade=(cell,mode='raise')=>confirm({type:'terrain',cell,radius:0,mode});
const liquid=(cell,mode='fill')=>confirm({type:'water',cell,radius:0,mode});
function ok(condition,message){if(!condition)throw Error(message);}
function check(h){
 ok(validPlot(h.plot)&&validTerrain(h.terrain,h.plot)&&validWater(h.water,h.plot)&&validWalls(h.walls,h)&&validRoomSettings(h.roomSettings,h),'all yard layers valid');
}
function legacy(){
 s=fresh();
 // A named 2-cell room ends at the old eastern border. Its open door
 // becomes the actual interior seam, retaining the original wall IDs.
 put(3,0);put(4,0);put(3,32);
 for(const [cell,d] of [[3,-5],[4,-5],[3,-1],[4,1],[3,5],[4,5]])edge(cell,d,'place',2);
 edge(4,1,'door');edge(4,1,'toggle');
 confirm({type:'yard-room',room:'3-4',name:'古い工房',purpose:'workshop',roof:3});
 // A raised southern edge, deep water with supported bridge, a broad
 // prop, and empty walking land survive without relocating or refund.
 grade(24);grade(24);edge(24,5,'place',1);
 liquid(20);liquid(20);liquid(20);put(20,2);
 put(6,10000020);
}
for(let i=0;i<25;i++){
 const x=i%5,y=Math.floor(i/5);
 ok(cellAt(x,y,5)===i&&cellAt(x,y,7)===i&&cellXY(i).x===x&&cellXY(i).y===y,'old coordinates stable');
 for(const d of EDGE_DIRECTIONS){
  const expected=d===-5?y*5+x:d===5?(y+1)*5+x:d===-1?30+x*5+y:30+(x+1)*5+y;
  ok(edgeId(i,d)===expected&&edgeId(i,d,7)===expected,'all old edge identities stable');
  const g=edgeGeometry(expected),n=edgeGeometry(expected,7);
  ok(g.x===n.x&&g.y===n.y&&g.horizontal===n.horizontal&&String(g.vertices)===String(n.vertices),'old edge geometry stable');
 }
}
const edges=new Set();
for(let i=0;i<49;i++){
 const {x,y}=cellXY(i);ok(cellAt(x,y,7)===i,'all coordinates invert');
 for(const d of EDGE_DIRECTIONS){const e=edgeId(i,d,7),n=yardNeighbor(i,d,7);edges.add(e);
  ok(edgeGeometry(e,7)!==null&&e>=0,'all edges valid');
  if(n>=0)ok(edgeId(n,-d,7)===e&&yardNeighbor(n,-d,7)===i,'shared edge canonical');
 }
}
ok(edges.size===yardEdgeCount(7)&&edges.size===112,'112 unique edges');
ok(cellAt(5,0)===-1&&yardNeighbor(4,1)===-1&&footprint(4,10000020).length===0,'old limit intact');
ok(yardNeighbor(4,1,7)===xy(5,0)&&yardNeighbor(24,5,7)===xy(4,5),'two real contiguous seams');
ok(terrainBrush(24,1,7).length===9&&terrainBrush(24,1).length===4,'brush geometry across seam');
legacy();
const previous=s,old=structuredClone(current()),gold=s.gold,materials=JSON.stringify(s.goods),boundary=edgeId(24,5),support=edgeSupport(old,boundary);
ok(saveAdventure(s,null)==='saved'&&JSON.stringify(loadAdventures()[0])===JSON.stringify(s),'exact legacy save accepted unchanged');
ok(play(s,{type:'plot',cell:25,piece:0})===s&&play(s,{type:'terrain',cell:25,radius:0,mode:'raise'})===s&&play(s,{type:'edge-wall',cell:25,direction:1,operation:'place',material:0})===s,'cannot build before purchase');
const poor=structuredClone(s);poor.gold=YARD_EXPANSION_PRICE-1;
ok(play(poor,{type:'yard-expand'})===poor&&yardSide(poor.workshop[key].plot)===5,'unaffordable purchase rejected');
confirm({type:'yard-expand'});
ok(yardSide(current().plot)===7&&current().plot.length===49&&current().terrain.length===49&&current().water.length===49,'paid 49 actual plots');
ok(JSON.stringify(current().plot.slice(0,25))===JSON.stringify(old.plot)&&JSON.stringify(current().terrain.slice(0,25))===JSON.stringify(old.terrain)&&JSON.stringify(current().water.slice(0,25))===JSON.stringify(old.water)&&JSON.stringify(current().walls)===JSON.stringify(old.walls)&&JSON.stringify(current().roomSettings)===JSON.stringify(old.roomSettings),'old occupied layers exactly preserved');
ok(yardRooms(current()).some(r=>roomKey(r)==='3-4')&&edgeSupport(current(),boundary)===support,'named enclosure and elevated boundary preserved');
ok(s.gold===gold-YARD_EXPANSION_PRICE&&JSON.stringify(s.goods)===materials,'exact purchase cost, no free materials');
ok(play(s,{type:'yard-expand'})===s&&yardHistoryStatus(s).undo===0&&play(s,{type:'yard-undo',revision:s.revision})===s,'repeat purchase and history refund blocked');
ok(current().plot.slice(25).every(row=>!row.length)&&current().terrain.slice(25).every(v=>v===0)&&current().water.slice(25).every(v=>v===0),'new land genuinely empty');
ok(canWalk(current().plot,4,xy(5,0),current().terrain,current().water,current().walls),'actual open seam door allows walking');
edge(4,1,'toggle');
ok(!canWalk(current().plot,4,xy(5,0),current().terrain,current().water,current().walls),'closed seam door blocks');
edge(xy(5,0),-1,'toggle');
ok(canWalk(current().plot,4,xy(5,0),current().terrain,current().water,current().walls),'canonical door toggle from annex');
grade(xy(5,3));
ok(play(s,{type:'edge-wall',cell:19,direction:1,operation:'place',material:0})===s,'new unsupported seam wall rejected');
const wide=10000020,anchor=14,neighbor=xy(5,2);
ok(footprint(anchor,wide,7).includes(neighbor),'two-cell footprint crosses seam');
const timber=s.goods.timber;put(anchor,wide);ok(owner(current().plot,neighbor)===anchor,'multi-cell prop ownership across seam');
put(neighbor,null);ok(s.goods.timber===timber&&!current().plot[anchor].length,'reclaim from annex refunds once');
for(let i=0;i<4;i++){
 const dirs=[-5,-1,5,1],d=dirs[i],base=xy(2,5),high=yardNeighbor(base,d,7),low=yardNeighbor(base,-d,7);
 grade(high);put(base,stairPiece(i,d));
 ok(canWalk(current().plot,low,base,current().terrain,current().water,current().walls)&&canWalk(current().plot,base,high,current().terrain,current().water,current().walls),'all four stair orientations outside original grid');
 put(base,null);grade(high,'lower');
}
const pool=xy(5,4),shallow=xy(6,4);liquid(pool);liquid(shallow);
ok(!waterBank(current().terrain,current().water,pool,1,7)&&!canStand(current().plot,pool,current().water),'annex connected shore and blocked water');
put(pool,0);ok(canStand(current().plot,pool,current().water),'annex boardwalk supports crossing');
const newRoom=xy(6,6);
for(const d of EDGE_DIRECTIONS)edge(newRoom,d,'place',0);
confirm({type:'yard-room',room:String(newRoom),name:'新しい庭',purpose:'garden',roof:1});
check(current());ok(yardRooms(current()).some(r=>roomKey(r)===String(newRoom)),'new enclosure genuinely exists');
const saved=JSON.stringify(s),oldRev=previous.revision;
ok(saveAdventure(s,oldRev)==='saved'&&JSON.stringify(loadAdventures()[0])===saved,'expanded save roundtrip exact');
const invalid=structuredClone(current());invalid.water.pop();ok(!validWater(invalid.water,invalid.plot),'partial save rejected');
ok(!validPlot(Array(49))&&!validWalls({112:{kind:'wall',material:0}},current()),'sparse plot and unknown edge rejected');
// Confirm history restores only annex edits, never the purchase.
legacy();confirm({type:'yard-expand'});const afterBuy=s.gold;put(48,2);s=play(s,{type:'yard-undo',revision:s.revision});
ok(yardSide(current().plot)===7&&current().plot[48].length===0&&s.gold===afterBuy,'annex undo preserves paid land');
s=play(s,{type:'yard-redo',revision:s.revision});ok(current().plot[48][0]===2,'annex redo works');
legacy();
function render(){root.render(<React.StrictMode><PlotBuilder home={current()} s={s} t={v=>v[0]} send={send}/></React.StrictMode>);}
function send(action){const old=s;s=play(s,action);render();return s!==old;}
window.state=()=>({home:current(),gold:s.gold,goods:s.goods,history:yardHistoryStatus(s)});
window.saveHere=()=>{const old=loadAdventures()[0];const before=JSON.stringify(s);const result=saveAdventure(s,old.revision);s=loadAdventures()[0];render();return [result,before===JSON.stringify(s)];};
window.annexLayout=()=>{
 // Actual reducer-driven garden design, terrace, pool & bridge, garden room,
 // and decorative placements; never bypass placement or change game data.
 for(const [x,y] of [[5,2],[6,2],[5,3],[6,3]])put(xy(x,y),0);
 for(const [x,y,d] of [[5,2,-5],[6,2,-5],[5,2,-1],[5,3,-1],[6,2,1],[6,3,1],[5,3,5],[6,3,5]])edge(xy(x,y),d,'place',0);
 edge(xy(5,3),5,'door');edge(xy(5,3),5,'toggle');
 const room=yardRooms(current()).find(r=>r.cells.includes(xy(5,2)));
 confirm({type:'yard-room',room:roomKey(room),name:'新しい宿',purpose:'guest',roof:2});
 for(const x of [1,2,3])for(const y of [5,6])liquid(xy(x,y));
 for(const x of [1,2,3])put(xy(x,5),0);
 put(xy(0,6),32);put(xy(4,6),40);put(xy(5,5),36);
 // A real raised terrace with a stair from the low approach.
 grade(xy(5,6));grade(xy(6,6));put(xy(6,6),0);put(xy(6,5),stairPiece(1,5));
 render();
};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try {
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;width:min(100%,850px);margin:auto}button{margin:3px;padding:8px}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();
  });
  await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-yard-view]').waitFor();
  const read=()=>p.evaluate(()=>window.state());
  assert.equal(await p.locator('[data-plot]').count(),25);
  const before=await read();
  await p.locator('[data-yard-expand]').tap();
  assert.equal(await p.locator('[data-plot]').count(),25);
  await p.getByRole('button',{name:'やめる',exact:true}).tap();
  assert.equal((await read()).gold,before.gold);
  await p.locator('[data-yard-expand]').tap();await p.locator('[data-yard-expand-buy]').tap();
  await p.waitForFunction(()=>window.state().home.plot.length===49);
  assert.equal(await p.locator('[data-plot]').count(),49);
  assert.equal((await read()).gold,before.gold-60);
  assert.deepEqual((await read()).home.plot.slice(0,25),before.home.plot);
  assert.equal(await p.locator('[data-yard-expand]').count(),0);
  // Traverse actual legacy seam with the open wall door in the model.
  await p.locator('[data-plot="4"]').tap();await p.getByRole('button',{name:'ここから試し歩き',exact:true}).tap();
  await p.locator('[data-yard-walk="1"]').tap();
  assert.equal(await p.locator('[data-ground-cell="25"] image').count(),1);
  await p.getByRole('button',{name:'建築に戻る',exact:true}).tap();
  // Build from actual controls on a newly purchased far plot; undo and redo.
  await p.locator('[data-plot="48"]').tap();await p.getByRole('button',{name:'床',exact:true}).tap();
  await p.getByRole('button',{name:/^設置/}).tap();
  await p.waitForFunction(()=>window.state().home.plot[48][0]===0);
  await p.locator('[data-yard-undo]').tap();await p.waitForFunction(()=>window.state().home.plot[48].length===0);
  await p.locator('[data-yard-redo]').tap();await p.waitForFunction(()=>window.state().home.plot[48][0]===0);
  await p.getByRole('button',{name:'最上段を回収',exact:true}).tap();
  await p.waitForFunction(()=>window.state().home.plot[48].length===0);
  await p.locator('[data-edge-mode]').tap();assert.equal(await p.locator('[data-edge-hit]').count(),112);
  await p.getByRole('button',{name:'建築',exact:true}).tap();
  await p.evaluate(()=>window.annexLayout());
  await p.locator('[data-yard-roof-mode="solid"]').tap();
  assert.equal(await p.locator('[data-yard-roof]').count(),2);
  await p.locator('[data-yard-view] image').evaluateAll(imgs=>Promise.all(imgs.map(el=>{const img=new Image();img.src=el.href.baseVal;return img.decode()})));
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/expanded-'+width+'.png'});}
  await p.locator('[data-yard-zoom]').tap();
  const scale=await p.locator('[data-yard-scroll]').evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));
  if(width<740)assert.ok(scale.scroll>scale.client,'zoom pans within board container');
  // A keyboard-selectable target stays independently selectable when zoomed.
  await p.locator('[data-plot="48"]').focus();await p.keyboard.press('Enter');
  assert.ok((await p.locator('.sa-build-yard h3').textContent()).includes('7,7'));
  await p.locator('[data-yard-zoom]').tap();
  const [result,equal]=await p.evaluate(()=>window.saveHere());assert.equal(result,'saved');assert.equal(equal,true);
  // Reload updates the saved model synchronously, but StrictMode can commit
  // the new DOM after evaluate() has resolved on a slower browser/runner.
  const loaded=await read();assert.equal(loaded.home.plot.length,49);
  assert.equal(loaded.history.undo,0);assert.equal(loaded.history.redo,0);
  await p.waitForFunction(()=>document.querySelectorAll('[data-plot]').length===49&&
    document.querySelector('[data-yard-undo]')?.disabled===true&&document.querySelector('[data-yard-redo]')?.disabled===true);
  assert.equal(await p.locator('[data-plot]').count(),49);
  assert.equal(await p.locator('[data-yard-undo]').isDisabled(),true);
  assert.equal(await p.locator('[data-yard-redo]').isDisabled(),true);
  assert.deepEqual(errors,[]);
  console.log('Expanded yard paid, preserved, editable, walkable and reloadable',width,height,'passed');
  await p.close();
 }
}finally{await browser.close();}
