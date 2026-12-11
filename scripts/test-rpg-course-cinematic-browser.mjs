import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'course-camera-'));
await mkdir(output,{recursive:true});
const fixture=`import React from 'react';
import {createRoot} from 'react-dom/client';
import WorldView from '/src/rpg/WorldView';
import {addPlayer,createWorld,WIDTH} from '/src/rpg/engine';
import {openCreativeWorld} from '/src/rpg/creative';
import {terrainHeight} from '/src/rpg/voxel';
import {rpgPreferences,updateRpgPreferences} from '/src/rpg/preferences';
import {courseFrame,courseCamera} from '/src/rpg/courseCinematic';
const query=new URLSearchParams(location.search);
updateRpgPreferences({mapView:query.has('normal3d')?'3D':'2D',mapQuality:'low',zoom:1.15});
if(query.has('noWebgl')){
 const getContext=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(type,...args){
   return type.startsWith('webgl')?null:getContext.call(this,type,...args);
 };
}
const world=createWorld(72),players={viewer:'MINATO',peer:'WARRIOR'};
for(const id of Object.keys(players))addPlayer(world,id,id);
openCreativeWorld(world,world.players.viewer);
for(let z=61;z<=85;z++)for(let x=57;x<=91;x++)world.tiles[z*WIDTH+x]='grass';
for(const [i,id] of Object.keys(players).entries()){
 const p=world.players[id];
 p.x=67;p.y=69;p.position3D={x:67.5+i*1.9,y:terrainHeight(world,67+i,69),z:69.5};
 p.profile={visualTheme:i?'high-school':'magic',magicProtagonistId:i?undefined:'MINATO',character:'WARRIOR',hp:75,maxHp:75,gold:0,image:'',deckSize:0};
}
const pos=(x,z)=>({x,y:terrainHeight(world,x,z),z});
const course={id:'camera-proof',owner:'viewer',title:'丘の競争',mode:'race',phase:'running',duration:60,endsAt:72000,
 targets:[{name:'木漏れ日',cell:pos(72,69)},{name:'丘の星',cell:pos(76,70)}],goal:pos(81,74),required:2,
 players:{viewer:{hits:[]},peer:{hits:[]}},openingAt:0,startsAt:12000};
world.voxels={edits:{},revision:1,terrainVersion:2};
for(let y=course.goal.y;y<course.goal.y+5;y++)world.voxels.edits['81,'+y+',75']='brick';
const root=createRoot(document.getElementById('root'));
const intro={course,viewer:'viewer'};
if(query.has('building')){
 course.targets=[];course.goal=undefined;course.building={origin:pos(72,71),width:5,depth:4,height:3};
}
const game={endsAt:72000,score:0,outcome:'',targets:course.targets,goal:course.goal,building:course.building};
let clock=0;Date.now=()=>clock;
window.setTime=(time,active=true)=>{clock=time;root.render(
 <main className="rpg-root" style={{position:'fixed',inset:0}}>
 <WorldView world={world} selfId="viewer" facing={1} onFacing={()=>{}} onTile={()=>{window.taps=(window.taps??0)+1}}
  courseCinematic={active?intro:undefined} inputBlocked={active} labGame={game} labDaylight/>
 </main>);};
window.readPrefs=rpgPreferences;
window.probe=()=>[0,2999,3000,6119,6120,8399,8400,10199,10200,11999,12000].map(now=>courseFrame(intro,now)?.shot??'normal');
window.fixedProbe=()=>[1000,4000,7200,9000,11400].map(now=>courseCamera(courseFrame(intro,now),intro,world.players.viewer.position3D,[],.65,true));
window.setTime(0,false);`;
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'course-camera-qa',
 configureServer(s){s.middlewares.use('/course-camera',(req,res)=>{res.setHeader('Content-Type','text/html');
   res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0} canvas.rpg-canvas, .rpg-world-3d{width:100%;height:100%;display:block}</style><div id="root"></div><script type="module" src="/__course_camera_fixture.tsx"></script>');});},
 resolveId(i){if(i==='/__course_camera_fixture.tsx')return i;},load(i){if(i==='/__course_camera_fixture.tsx')return fixture;}
 }]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const base='http://127.0.0.1:'+vite.httpServer.address().port+'/course-camera';
 if(process.env.QA_BUILDING==='1'){
  for(const fallback of [false,true]){
   const page=await browser.newPage({viewport:{width:800,height:540}});
   try{
    await page.goto(base+'?building'+(fallback?'&noWebgl':''));
    await page.waitForFunction(()=>window.setTime);
    await page.evaluate(()=>window.setTime(6800));
    const view=fallback?page.locator('canvas.rpg-canvas'):page.getByTestId('rpg-world-3d');
    await view.and(page.locator('[data-course-shot="targets"][data-course-building-guide="visible"]')).waitFor({timeout:60000});
    if(!fallback){
     const aim=(await view.getAttribute('data-course-camera-aim')).split(',').map(Number);
     assert.equal(aim[0],74.5);assert.equal(aim[2],70);
    }
    await page.screenshot({path:join(output,'building-guide-'+(fallback?'2d':'3d')+'.png')});
    await page.evaluate(()=>window.setTime(12000,false));
    await page.locator('canvas.rpg-canvas[data-course-building-guide="visible"]:not([data-course-shot])').waitFor();
    console.log('PASS',fallback?'2D':'3D','building bounds, opening focus and guide continuity');
   }finally{await page.close();}
  }
 }else
 for(const c of [{label:'desktop',width:1120,height:690,normal3d:true},{label:'portrait',width:390,height:844,touch:true},{label:'fallback',width:820,height:380,touch:true,reduce:true,noWebgl:true}]){
  if(process.env.QA_CASE&&process.env.QA_CASE!==c.label)continue;
  const page=await browser.newPage({viewport:{width:c.width,height:c.height},isMobile:!!c.touch,hasTouch:!!c.touch,reducedMotion:c.reduce?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const three=page.getByTestId('rpg-world-3d'), flat=page.locator('canvas.rpg-canvas'), during=c.noWebgl?flat:three;
  try{
   await page.goto(base+(c.normal3d?'?normal3d':c.noWebgl?'?noWebgl':''),{timeout:90000});
   await page.waitForFunction(()=>window.probe,undefined,{timeout:60000});
   assert.deepEqual(await page.evaluate(()=>window.probe()),['aerial','aerial','cast','cast','targets','targets','goal','goal','ready','ready','normal']);
   const fixed=await page.evaluate(()=>window.fixedProbe());assert(fixed.every(r=>JSON.stringify(r)===JSON.stringify(fixed[0])));
   const normal=c.normal3d?three:flat;
   await normal.waitFor({timeout:60000});
   if(c.normal3d)await page.locator('canvas[data-testid="rpg-world-3d"][data-camera-distance]').waitFor({timeout:60000});
   const before=c.normal3d?await three.evaluate(el=>({mode:el.dataset.cameraMode,y:Number(el.dataset.cameraY),facing:el.dataset.facing})):null;
   for(const [shot,t] of Object.entries({aerial:1000,cast:4500,targets:6700,goal:9150,ready:10900})){
    await page.evaluate(t=>window.setTime(t),t);
    await during.and(page.locator(`[data-course-shot="${shot}"]`)).waitFor({timeout:60000});
    if(shot==='cast'&&!c.noWebgl)await page.locator('canvas[data-protagonist-ready="true"][data-remote-protagonists="high-school-warrior"]').waitFor({timeout:30000});
    if(c.label==='desktop'||(c.label==='portrait'&&shot==='cast')||(c.noWebgl&&shot==='aerial'))
      await page.screenshot({path:join(output,c.label+'-'+shot+'.png'),timeout:75000});
   }
   // Expiry is independent of React props; removing the props additionally returns the saved mode.
   await page.evaluate(()=>window.setTime(12000));
   await page.locator('[data-course-shot]').waitFor({state:'detached',timeout:20000});
   await page.evaluate(()=>window.setTime(12000,false));
   await normal.waitFor({timeout:20000});
   if(before){
    const returned=await three.evaluate(el=>({mode:el.dataset.cameraMode,y:Number(el.dataset.cameraY),facing:el.dataset.facing}));
    assert.equal(returned.mode,before.mode);assert.equal(returned.facing,before.facing);assert(Math.abs(returned.y-before.y)<.8);
   }else{
    assert.equal(await three.count(),0);
    if(c.touch)await flat.tap({position:{x:170,y:160}});else await flat.click({position:{x:170,y:160}});
    assert.equal(await page.evaluate(()=>window.taps),1);
   }
   assert.equal(await page.evaluate(()=>window.readPrefs().mapView),c.normal3d?'3D':'2D');
   assert.deepEqual(errors,[]);
   console.log('PASS',c.label,'all world shots, model cast, preference and camera restored',output);
  }finally{await page.close();}
 }
}finally{await browser?.close();await vite.close();}
