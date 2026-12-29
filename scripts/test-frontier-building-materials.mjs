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
import {BUILD_MATERIALS,structurePiece,stairPiece,stairDirection,frameOf,shapeOf,materialOf,pieceFlipped,costOf,resourceOf,validPlot,validWalls,validRoomSettings,props,edgeId,yardRooms,roomKey,roomBlueprintPreview,canWalk} from './plot';
const fresh=()=>{const a=startAdventure({...defaultCharacter(),name:'Hana',portrait:'f1'},'materials');a.workshop[addressKey(a.location)]={level:1,planted:[]};a.goods.timber=a.goods.ore=a.goods.relic=200;a.gold=500;return a;};
let s=fresh(),locale=0;
const home=()=>s.workshop[addressKey(s.location)];
const check=(yes,label)=>{if(!yes)throw Error(label);};
const run=action=>{const n=play(s,action);check(n!==s,'action '+JSON.stringify(action));s=n;};
const place=(cell,piece)=>run({type:'plot',cell,piece});
const edge=(cell,direction,operation,material=0)=>run({type:'edge-wall',cell,direction,operation,material});
const snap=()=>JSON.stringify([home(),s.goods]);
const rejected=(a,label)=>{const before=snap();check(play(s,a)===s&&snap()===before,label);};
check(BUILD_MATERIALS.length===8,'exact material count');
const newIds=new Set();
for(const m of BUILD_MATERIALS){
 for(let k=0;k<3;k++)for(const flip of [false,true]){
  const piece=structurePiece(m,k,flip);
  check(materialOf(piece)===m&&shapeOf(piece)===k&&pieceFlipped(piece)===flip&&frameOf(piece)===m*4+k,'shape/finish/flip');
  if(m<4)check(piece===m*4+k+(flip?16:0),'legacy exact ID');
  else{check(piece>=1100&&piece<1140&&!props.some(p=>piece>=p.id&&piece<p.id+4),'new ID range');newIds.add(piece);}
  s=fresh();const g=resourceOf(piece),cost=costOf(piece),before=snap();place(12,piece);
  check(s.goods[g]===200-cost&&validPlot(home().plot),'actual place cost');
  run({type:'yard-undo',revision:s.revision});check(snap()===before,'undo exact');
  run({type:'yard-redo',revision:s.revision});place(12,null);check(s.goods[g]===200,'reclaim exact');
 }
 for(const direction of [-5,-1,5,1]){
  const piece=stairPiece(m,direction);
  check(shapeOf(piece)===3&&materialOf(piece)===m&&stairDirection(piece)===direction&&frameOf(piece)===m*4+3,'stair identity');
  if(m<4)check(piece===(direction===-5?m*4+3:direction===-1?m*4+19:1000+m*2+(direction===1?1:0)),'legacy exact stair');
  else newIds.add(piece);
  s=fresh();run({type:'terrain',cell:12+direction,radius:0,mode:'raise'});place(12,piece);check(canWalk(home().plot,12-direction,12,home().terrain,home().water)&&canWalk(home().plot,12,12+direction,home().terrain,home().water)&&!canWalk(home().plot,12,12+(Math.abs(direction)===5?1:5),home().terrain,home().water),'real ascent and sideways collision');const next=m===7?0:m+1;run({type:'yard-finish',target:{kind:'piece',cell:12,layer:0,expected:piece},material:next,revision:s.revision});
  check(stairDirection(home().plot[12][0])===direction&&materialOf(home().plot[12][0])===next,'refinish preserves ascent');
 }
}
check(newIds.size===40,'40 distinct new structure IDs');
s=fresh();place(12,structurePiece(0,1,true));place(12,structurePiece(6,1,true));
rejected({type:'plot',cell:12,piece:structurePiece(7,1,false)},'opposite wall facing blocked');
check(validPlot(home().plot),'legacy and new mirrored walls share alignment');
s=fresh();rejected({type:'plot',cell:0,piece:1140},'unallocated ID rejected');
for(const m of [4,5,6,7]){
 s=fresh();run({type:'yard-floor-area',from:0,to:6,material:m,revision:s.revision});const floor=structurePiece(m,0);
 check([0,1,5,6].every(c=>home().plot[c][0]===floor),'new floor brush');
 run({type:'yard-wall-perimeter',from:0,to:6,material:m,revision:s.revision});
 edge(1,1,'door');edge(1,1,'toggle');edge(1,-5,'window');const room=yardRooms(home())[0];
 check(room.material===m&&room.roofHeight!==null&&canWalk(home().plot,1,2,home().terrain,home().water,home().walls),'auto roof, physical door');
 run({type:'yard-room',room:roomKey(room),name:'New finish',purpose:'living',roof:m});
 const source=roomKey(room),cost=roomBlueprintPreview(home(),s.goods,source,3).cost;
 const goods={...s.goods};run({type:'yard-room-blueprint',source,target:3,revision:s.revision});
 check(Object.keys(cost).every(g=>s.goods[g]===goods[g]-cost[g])&&validWalls(home().walls,home())&&validRoomSettings(home().roomSettings,home())&&yardRooms(home()).length===2,'paid blueprint with new walls/floor/roof');
 const before=snap(),id=edgeId(4,-5);run({type:'yard-finish',target:{kind:'edge',edge:id,expected:m},material:m===7?0:m+1,revision:s.revision});
 check(home().walls[id].kind==='window','refinish preserves opening');
 run({type:'yard-undo',revision:s.revision});check(snap()===before,'undo preserves new finishes');
}
const saved=s;check(saveAdventure(s,null)==='saved','save new materials');s=loadAdventures()[0];check(JSON.stringify(s)===JSON.stringify(saved),'exact restored new materials');
const root=createRoot(document.querySelector('main'));
s=fresh();function render(){root.render(<PlotBuilder home={home()} s={s} t={v=>v[locale]??v[0]} send={send}/>);}
function send(a){const old=s;s=play(s,a);render();return old!==s;}
window.current=()=>({walls:home().walls,plot:home().plot,goods:s.goods,rooms:yardRooms(home()),roomSettings:home().roomSettings,history:yardHistoryStatus(s),revision:s.revision});
window.language=n=>{locale=n;render();};
window.reload=()=>{const old=loadAdventures()[0];const result=saveAdventure(s,old.revision);const text=JSON.stringify(s);s=loadAdventures()[0];render();return [result,text===JSON.stringify(s)];};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try {
 for(const [width,height,locale] of [[568,320,1],[390,844,0],[844,390,2],[1200,850,0]]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(45000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});return existsSync(path)?r.fulfill({path}):r.abort();});
 await p.goto('http://localhost/');for(const css of ['adventure','frontierLayout','frontierParameters'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 await p.locator('[data-yard-view]').waitFor();
 const tap=selector=>p.locator(selector).tap();const state=()=>p.evaluate(()=>window.current());
 await p.evaluate(n=>window.language(n),locale);
 await tap('[data-build-shape="0"]');
 for(const [m,cell] of [[4,0],[5,1],[6,5],[7,6]]){
  await tap('[data-build-material="'+m+'"]');await tap('[data-plot="'+cell+'"]');await p.locator('[data-yard-primary] button').first().tap();
  await p.waitForFunction(([m,cell])=>window.current().plot?.[cell]?.[0]===1100+(m-4)*10,[m,cell]);
 }
 await tap('[data-yard-perimeter-mode]');await tap('[data-plot="0"]');await tap('[data-perimeter-start]');await tap('[data-plot="6"]');await tap('[data-perimeter-material="5"]');await tap('[data-perimeter-apply]');
 await p.waitForFunction(()=>window.current().rooms.length===1);
 assert.equal((await state()).rooms[0].material,5);
 await tap('[data-edge-mode]');await tap('[data-plot="1"]');await tap('[data-edge-direction="1"]');await tap('[data-edge-operation="door"]');await tap('[data-edge-operation="toggle"]');
 await tap('[data-edge-direction="-5"]');await tap('[data-edge-operation="window"]');
 await tap('[data-yard-perimeter-mode]');await tap('[data-perimeter-cancel]');await tap('[data-yard-room-settings] summary');await p.locator('[data-room-roof]').selectOption('7');await tap('[data-room-save]');
 await p.waitForFunction(()=>window.current().roomSettings['0-1-5-6']?.roof===7);
 assert.equal(await p.locator('[data-yard-roof][data-roof-material="7"]').count(),1);
 // Show all textured materials on the actual board, plus a new mirrored wall and stairs.
 await tap('[data-yard-perimeter-mode]');await tap('[data-perimeter-cancel]');
 await tap('[data-build-shape="0"]');for(const [m,cell] of [[4,10],[5,11],[6,12],[7,13]]){await tap('[data-build-material="'+m+'"]');await tap('[data-plot="'+cell+'"]');await p.locator('[data-yard-primary] button').first().tap();await p.waitForFunction(([m,cell])=>window.current().plot[cell][0]===1100+(m-4)*10,[m,cell]);}
 await tap('[data-build-material="6"]');await tap('[data-build-shape="3"]');await tap('[data-plot="17"]');await p.locator('[data-yard-primary] button').first().tap();
 await p.waitForFunction(()=>window.current().plot[17][0]===1123);
 await tap('[data-build-material="4"]');await tap('[data-build-shape="1"]');await tap('[data-plot="20"]');await p.locator('[data-yard-primary] button').first().tap();
 await p.waitForFunction(()=>window.current().plot[20][0]===1101);
 const counts=await p.locator('[data-yard-view] pattern').evaluateAll(el=>Object.fromEntries(['plaster','slate','bamboo','mosaic'].map(m=>[m,el.filter(x=>x.id.includes('-'+m+'-')||x.id.endsWith('-roof-'+m)).length])));
 assert.deepEqual(counts,{plaster:4,slate:4,bamboo:4,mosaic:4});
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.getByRole('button',{name:locale===0?'プレビュー':locale===1?'Preview':'みほん',exact:true}).tap();await tap('[data-yard-roof-mode="hidden"]');await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/building-materials-'+width+'.jpg',type:'jpeg',quality:88});if(width===1200){await tap('[data-yard-roof-mode="solid"]');await p.locator('[data-yard-view]').screenshot({path:process.env.SHOTS+'/building-materials-roof.jpg',type:'jpeg',quality:88});}}
 const built=await state();await tap('[data-yard-undo]');await p.waitForFunction(()=>window.current().plot[20].length===0);await tap('[data-yard-redo]');await p.waitForFunction(()=>window.current().plot[20][0]===1101);assert.deepEqual((await state()).goods,built.goods);
 assert.deepEqual(await p.evaluate(()=>window.reload()),['saved',true]);assert.equal((await state()).history.undo,0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log('Eight construction materials / actual placement, roof, door, window, undo & save',width,height,locale,'passed');await p.close();
 }
}finally{await browser.close();}
