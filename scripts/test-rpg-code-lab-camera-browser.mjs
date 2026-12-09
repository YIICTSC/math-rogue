import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const dir=await mkdtemp('codelab-camera-test-');
const output=process.env.RPG_CODE_LAB_QA;
const fixture=join(dir,'entry.tsx');
let browser,server;
try {
  await writeFile(fixture,`
import React from 'react';
import {createRoot} from 'react-dom/client';
import WorldScene3D from '/src/rpg/WorldScene3D';
import {addPlayer,createWorld} from '/src/rpg/engine';
import {openCreativeWorld} from '/src/rpg/creative';
localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapQuality:'low',reducedMotion:true}));
const world=createWorld(72);
addPlayer(world,'viewer','Viewer');
world.started=true;
const a=world.players.viewer;
openCreativeWorld(world,a);
a.x=70;a.y=70;a.creativeFlight=true;
a.profile={character:'WARRIOR',hp:75,maxHp:75,gold:0,image:'',deckSize:0};
a.position3D={x:70.5,y:60,z:70.5};
a.codeLabAgent={cell:{x:69,y:57,z:68},facing:1,pose:'idle',color:'jade',tool:true,selected:'stone',changedAt:Date.now()};
window.moveRobot=()=>{
  a.codeLabAgent={...a.codeLabAgent,cell:{x:73,y:48,z:71},pose:'walk',changedAt:Date.now()};
  world.revision++;
};
window.flyHigher=()=>{a.position3D.y+=8;world.revision++;};
createRoot(document.getElementById('root')).render(<WorldScene3D
  world={world} selfId="viewer" presentation={new URLSearchParams(location.search).has('preview')?'codeLab':undefined}
  facing={0} onFacing={()=>{}} onTile={()=>{}} onUnavailable={()=>{throw Error('WebGL unavailable');}}
/>);
`);
  server=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:'tmp/vite-code-lab-player-camera',
    optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','peerjs','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'player-camera',configureServer(s){
      s.middlewares.use('/__code_lab_camera',(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(`<!doctype html><style>body{margin:0}</style><div id="root"></div><script type="module" src="/${fixture}"></script>`);
      });
    }}]});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER||undefined,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const base='http://127.0.0.1:'+server.httpServer.address().port+'/__code_lab_camera';
  const errors=[];
  if(output) await mkdir(output,{recursive:true});
  for(const preview of [true,false]) {
    const page=await browser.newPage({viewport:{width:800,height:540},reducedMotion:'reduce'});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base+(preview?'?preview':''));
    const scene=page.getByTestId('rpg-world-3d');
    await scene.waitFor();
    await page.waitForFunction(()=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.cameraY);
    const read=()=>scene.evaluate(c=>({target:c.dataset.labCameraTarget,orbit:c.dataset.labCamera,altitude:Number(c.dataset.cameraY)}));
    await page.locator('canvas[data-testid="rpg-world-3d"][data-gakuroids="1"]').waitFor();
    const before=await read();
    assert(before.altitude>60,'camera starts above the player');
    if(preview) assert.equal(before.target,'player');
    await page.evaluate(async()=>{
      window.moveRobot();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    const moved=await read();
    assert.deepEqual(moved,before,'moving a Gakuroid must not change aim, orbit or camera altitude');
    await page.evaluate(()=>window.flyHigher());
    await page.waitForFunction(old=>Number(document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.cameraY)>old+6,before.altitude);
    if(preview) {
      assert.equal((await read()).target,'player');
      const rect=await scene.boundingBox();
      await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
      await page.mouse.down();
      await page.mouse.move(rect.x+rect.width/2+36,rect.y+rect.height/2+18,{steps:4});
      await page.mouse.up();
      await page.waitForFunction(old=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.labCamera!==old,before.orbit);
      const dragged=(await read()).orbit;
      await page.mouse.wheel(0,-130);
      await page.waitForFunction(old=>document.querySelector('canvas[data-testid="rpg-world-3d"]')?.dataset.labCamera!==old,dragged);
      assert.equal(await page.evaluate(()=>document.pointerLockElement),null);
    }
    if(output) await page.screenshot({path:join(output,preview?'preview-player-camera.png':'world-flight-camera.png')});
    await page.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: player camera in Code Lab preview and world, moving robot does not reframe, flight keeps player-relative view, drag and wheel still work.');
} finally {
  await browser?.close();await server?.close();await rm(dir,{recursive:true,force:true});
}
