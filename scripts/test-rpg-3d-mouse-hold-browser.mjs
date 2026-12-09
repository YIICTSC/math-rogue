import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const dir=await mkdtemp('rpg-mouse-hold-fixture-');
let browser,server;
try{
  const fixture=join(dir,'entry.tsx');
  await writeFile(fixture,`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import WorldScene3D from '/src/rpg/WorldScene3D';
import {addPlayer,applyAction,createWorld} from '/src/rpg/engine';
import {openCreativeWorld} from '/src/rpg/creative';
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapQuality:'low',reducedMotion:true,lookControl:'drag'}));
const w=createWorld(72),id='qa';
addPlayer(w,id,'QA');w.started=true;w.hostId=id;
const player=w.players[id];openCreativeWorld(w,player);
player.x=18;player.y=17;player.position3D={x:18.5,y:50,z:17.5};
const events=[];
for(const name of ['pointerdown','mousedown','mouseup','mousemove'])window.addEventListener(name,e=>{
  events.push([name,e.target?.tagName,e.button,e.buttons,document.pointerLockElement?.tagName,e.pointerType,e.movementX,e.movementY]);
  if(events.length>40)events.shift();
},true);
const sent=[];let energyRequests=0;let invalidate=()=>{},modal=()=>{},unmount=()=>{},aimEast=()=>{};
const reset=(wall,energy=6)=>{
  const edits={};
  for(let x=12;x<=28;x++)for(let z=10;z<=25;z++)edits[[x,49,z].join(',')]='plank';
  for(const x of wall)for(const y of [50,51,52])edits[[x,y,17].join(',')]='stone';
  w.voxels={edits,revision:(w.voxels?.revision??0)+1,terrainVersion:2};
  player.life.energy=energy;
  player.lastMove=0;player.voxelAt=0;
  energyRequests=0;sent.length=0;
  w.revision++;invalidate();
};
reset([20,21,22]);
function Scene(){
  const [facing,setFacing]=useState(1),[dialog,setDialog]=useState(false),[visible,setVisible]=useState(true),[,draw]=useState(0);
  invalidate=()=>draw(n=>n+1);modal=(open)=>setDialog(open);unmount=()=>setVisible(false);aimEast=()=>setFacing(1);
  return <>{visible&&<WorldScene3D world={w} selfId={id} facing={facing} onFacing={setFacing} onTile={()=>{}} languageMode="JAPANESE"
    onVoxelAction={action=>{const t=Date.now();sent.push({action,accepted:applyAction(w,id,action,t),t});invalidate();}}
    onEnergyRequest={()=>energyRequests++} onUnavailable={()=>{throw Error('WebGL unavailable');}}/>}
    {dialog&&<section role="dialog" aria-label="fixture modal" style={{position:'absolute',inset:'0',zIndex:99}}>Pause</section>}</>;
}
createRoot(document.getElementById('root')).render(<Scene/>);
Object.assign(window,{qaHold:{reset,read:()=>({sent,energyRequests}),events,aimEast:()=>aimEast(),modal:(open)=>modal(open),unmount:()=>unmount()}});
`);
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:'tmp/vite-3d-mouse-hold',
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','peerjs','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'mouse-hold-fixture',configureServer(s){
      s.middlewares.use('/__mouse_hold',(_,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(`<!doctype html><style>body{margin:0}</style><script type="module" src="/${fixture}"></script><div id="root"></div>`);
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:{width:960,height:620}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__mouse_hold');
  const canvas=page.getByTestId('rpg-world-3d');
  await canvas.waitFor();
  const read=()=>page.evaluate(()=>window.qaHold.read());
  const reset=(wall,energy)=>page.evaluate(([wall,energy])=>window.qaHold.reset(wall,energy),[wall,energy]);
  const keyPress=()=>page.waitForFunction(()=>document.pointerLockElement?.dataset.testid==='rpg-world-3d');
  const aim=async()=>{
    await page.evaluate(()=>{
      window.qaHold.aimEast();
      document.querySelector('.rpg-camera-reset')?.click();
    });
    await page.waitForFunction(()=>{
      const canvas=document.querySelector('[data-testid="rpg-world-3d"]');
      return canvas?.dataset.facing==='1'&&canvas?.dataset.pitch==='0'&&!document.querySelector('.rpg-voxel-target')?.textContent.includes('照準');
    });
  };
  const lock=async()=>{
    await page.getByRole('button',{name:'マウス視点',exact:true}).click();
    await keyPress();
    // CDP's pointer-lock transition can emit an initial relative move.
    await page.mouse.move(480,310);
    await aim();
  };
  // Chromium's headless protocol emits synthetic relative mouse movements on
  // later CDP down commands. After the real lock and short click, send discrete
  // DOM button transitions to the locked canvas without rotating the camera.
  const buttonEvent=(type,button,buttons)=>page.evaluate(([type,button,buttons])=>
    document.pointerLockElement?.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,button,buttons})),
    [type,button,buttons]);
  const nativeHold=process.env.RPG_QA_NATIVE_HOLD==='1';
  const hold=async(button)=>{
    if(nativeHold){await page.mouse.down({button});await aim();}
    else {await aim();await buttonEvent('mousedown',button==='right'?2:0,button==='right'?2:1);}
  };
  const release=button=>nativeHold?page.mouse.up({button}):buttonEvent('mouseup',button==='right'?2:0,0);
  const unlock=async()=>{await page.evaluate(()=>document.exitPointerLock());await page.waitForFunction(()=>!document.pointerLockElement);};
  const waitCount=async n=>{
    // Software WebGL can throttle RAF during held native mouse input.
    for(let i=0;i<80;i++){
      if((await read()).sent.length>=n)return;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    const state=await page.evaluate(()=>({
      events:window.qaHold.events.slice(-16),read:window.qaHold.read(),
      facing:document.querySelector('canvas')?.dataset.facing,
      pitch:document.querySelector('canvas')?.dataset.pitch,
      lock:document.pointerLockElement?.tagName,
      target:document.querySelector('.rpg-voxel-target')?.textContent,
    }));
    assert.fail('Expected '+n+' voxel actions: '+JSON.stringify(state));
  };
  const assertStopped=async()=>{const before=await read();await page.waitForTimeout(620);assert.deepEqual(await read(),before);};

  // Unlocked ordinary drags only rotate the camera; they do not edit blocks.
  const before=await canvas.getAttribute('data-facing');
  await page.mouse.move(370,260);await page.mouse.down();await page.mouse.move(415,260,{steps:4});await page.mouse.up();
  await page.waitForFunction(before=>document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.facing!==before,before);
  assert.equal((await read()).sent.length,0);
  // Return to due east independently of the mouse drag movement and use first-person aim.
  await page.reload();await canvas.waitFor();
  await page.getByRole('button',{name:'カメラ切替',exact:true}).click();
  await page.getByRole('button',{name:'視点を水平に戻す',exact:true}).click();
  await lock();
  await page.waitForFunction(()=>document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.cameraMode==='first-person');

  await page.mouse.down({button:'left'});await page.mouse.up({button:'left'});
  await waitCount(1);await assertStopped();
  assert.equal((await read()).sent.length,1,'short click must fire once');
  assert.equal((await read()).sent[0].action.type,'voxel-break');
  assert.equal((await read()).sent[0].accepted,true);
  console.log('PASS: native short click and unlocked drag');
  // CDP may feed lock-entry movement long after the real short click. Keep
  // later aiming deterministic without intercepting down/up or DOM test events.
  await page.evaluate(()=>window.addEventListener('mousemove',e=>{
    if(e.isTrusted&&document.pointerLockElement)e.stopImmediatePropagation();
  },true));

  await reset([20,21,22]);
  await hold('left');await buttonEvent('mousemove',0,0);await waitCount(3);await release('left');
  const breakRows=(await read()).sent.slice(0,3);
  assert(breakRows.every(r=>r.action.type==='voxel-break'&&r.accepted),JSON.stringify(breakRows));
  assert.equal(new Set(breakRows.map(r=>[r.action.x,r.action.y,r.action.z].join(','))).size,3,'each break aims at the freshly exposed block');
  assert(breakRows.every((r,i)=>i===0||r.t-breakRows[i-1].t>=220));
  await assertStopped();
  console.log('PASS: held left accepted 3 distinct targets, then stopped');

  await reset([22]);
  await hold('right');await waitCount(2);await release('right');
  const placeRows=(await read()).sent.slice(0,2);
  assert(placeRows.every(r=>r.action.type==='voxel-place'&&r.accepted),JSON.stringify(placeRows));
  assert.notEqual(placeRows[0].action.x,placeRows[1].action.x,'each placement traces the new face');
  if(process.env.QA_OUTPUT){
    await mkdir(process.env.QA_OUTPUT,{recursive:true});
    await page.screenshot({path:join(process.env.QA_OUTPUT,'rpg-3d-held-place.png')});
  }
  await assertStopped();
  console.log('PASS: held right accepted 2 distinct targets, then stopped');

  await reset([20,21,22]);
  await hold('left');await waitCount(1);
  const chordBaseline=await page.evaluate(()=>{
    const before=window.qaHold.read().sent.map(row=>row.action.type);
    document.pointerLockElement.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,cancelable:true,button:2,buttons:3}));
    return before;
  });
  assert(chordBaseline.every(kind=>kind==='voxel-break'));
  await assertStopped();
  assert.deepEqual((await read()).sent.map(row=>row.action.type),chordBaseline,'no new edit after the chord, including at the second button down');
  await buttonEvent('mouseup',2,1);await assertStopped();await release('left');

  await reset([20,21,22],0);
  await hold('left');
  await page.waitForFunction(()=>window.qaHold.read().energyRequests===1);
  await assertStopped();await release('left');
  assert.deepEqual(await read(),{sent:[],energyRequests:1});

  for(const stop of ['modal','unlock','blur','unmount']){
    await reset([20,21,22]);
    if(!await page.evaluate(()=>!!document.pointerLockElement))await lock();
    await hold('left');await waitCount(1);
    if(stop==='modal')await page.evaluate(()=>window.qaHold.modal(true));
    if(stop==='unlock')await unlock();
    if(stop==='blur')await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
    if(stop==='unmount')await page.evaluate(()=>window.qaHold.unmount());
    await assertStopped();
    await release('left');
    if(stop==='modal')await page.evaluate(()=>window.qaHold.modal(false));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: real pointer lock and native short click; '+(nativeHold?'native CDP':'DOM')+' held left/right on real renderer, fresh authoritative targets and engine cooldown, short click, chord, unlocked drag, energy exhaustion, release/modal/unlock/blur/unmount.');
}finally{await browser?.close();await server?.close();await rm(dir,{recursive:true,force:true});}
