import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {isKnownSoftwareWebGL} from '../src/mini-games/re-chronicle/renderCompatibility.js';
for(const id of ['ANGLE (Google, Vulkan 1.3 (SwiftShader Device (Subzero)))','llvmpipe (LLVM 17.0)','softpipe','Microsoft Basic Render Driver','Microsoft Direct3D WARP Adapter','Apple Software Renderer','Software Rasterizer'])assert(isKnownSoftwareWebGL(id),id);
for(const id of ['ANGLE (NVIDIA, GeForce RTX 3060 Direct3D11)','ANGLE (Intel, UHD Graphics Direct3D11)','AMD Radeon RX 6700','Apple M3','Adreno (TM) 740','Mali-G78','WebKit WebGL','ANGLE','Unknown',''])assert(!isKnownSoftwareWebGL(id),id);
console.log('PASS CPU adapter detection: 7 software, 10 hardware or unknown identities');
const port=4499,root='http://127.0.0.1:'+port+'/';
const server=spawn(process.execPath,['./node_modules/vite/bin/vite.js','--host','127.0.0.1','--port',String(port),'--strictPort'],{stdio:['ignore','inherit','inherit']});
const out='tmp/re-chronicle-room-proof';await mkdir(out,{recursive:true});let browser;
try{
 for(let i=0;i<160;i++){if((await fetch(root).catch(()=>null))?.ok)break;if(i===159)throw Error('vite unavailable');await new Promise(r=>setTimeout(r,250));}
 browser=await chromium.launch({headless:true,args:['--disable-webgl','--disable-gpu']});
 const page=await browser.newPage({viewport:{width:1280,height:800}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(root).origin&&!/\.(?:mp3|ogg|opus|wav|flac|m4a|mid|midi)$/i.test(new URL(r.request().url()).pathname)?r.continue():r.abort());
 // Standalone test surface, not a changed user save or debug entrance: use
 // the exact product renderer, authored maps, sprites and simulation APIs.
 await page.route(root+'compatibility-test',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><div style="position:relative;width:640px;height:360px"><canvas id="stage"></canvas></div><style>canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}</style>'}));
 await page.goto(root+'compatibility-test');
 const data=await page.evaluate(async()=>{
  const {openSchool}=await import('/src/mini-games/re-chronicle/renderSchool.js');
  const {loadHeroSprites}=await import('/src/mini-games/re-chronicle/renderHeroes.js');
  const {createChronicle,ROOMS,VIEW_HEIGHT,VIEW_WIDTH,stepChronicle,neutralInput}=await import('/src/mini-games/re-chronicle/simulation.ts');
  const {newChronicleProgress,ROOM_IDS,ALL_ROOM_IDS}=await import('/src/mini-games/re-chronicle/save.ts');
  const art=await loadHeroSprites(),canvas=document.querySelector('#stage');
  canvas.width=VIEW_WIDTH;canvas.height=VIEW_HEIGHT;
  const school=openSchool(canvas,null,false,art,VIEW_WIDTH);
  const proofs=[];
  try{
   for(const room of ALL_ROOM_IDS){
    const progress={...newChronicleProgress(),room,cleared:true,leap:true,akariJoined:true,renJoined:true,hero:'ronin'};
    const game=createChronicle(progress,VIEW_WIDTH,false);
    school.draw(game,true);
    const layer=document.querySelector('.rc-compatibility'),ctx=layer.getContext('2d'),image=ctx.getImageData(0,0,layer.width,layer.height),colors=new Set();
    for(let i=0;i<image.data.length;i+=4*29)colors.add((image.data[i]<<16)|(image.data[i+1]<<8)|image.data[i+2]);
    if(colors.size<10)throw Error(room+' failed to present authored scenery');
    if(!document.querySelector('.rc-illustrations'))throw Error(room+' missing actual hero sheet overlay');
    proofs.push([room,colors.size,game.progress.room]); 
    if(room==='hall'||room==='cavern'||room==='gravityGallery'||room===ALL_ROOM_IDS.at(-1))document.body.dataset.lastRoom=room;
   }
   return {main:ROOM_IDS.length,all:ALL_ROOM_IDS.length,rooms:proofs,mode:canvas.dataset.rcRenderer};
  }finally{school.dispose();if(document.querySelector('.rc-compatibility')||document.querySelector('.rc-illustrations'))throw Error('compatibility renderer leaks its overlays');}
 });
 assert.equal(data.main,100);assert.equal(data.all,data.rooms.length);assert.equal(data.mode,'canvas2d');assert.deepEqual(errors,[]);
 assert(data.rooms.every(([room,colors,actual])=>room===actual&&colors>=10));console.log('PASS same PixelCore bakes / actual hero layers / Canvas compatibility for all rooms',JSON.stringify(data));
}finally{await browser?.close();server.kill('SIGTERM');}
