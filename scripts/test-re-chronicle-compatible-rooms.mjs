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
  // Reproduce the observed Windows failure deterministically: accelerated
  // tile uploads can become blank after GL initialization fails, without a
  // thrown 2D error. Record the requested backing mode and suppress only
  // non-CPU tile uploads in this isolated no-WebGL test.
  const options=new WeakMap(),tileData=new WeakMap(),roomTiles=new Set();
  const get=HTMLCanvasElement.prototype.getContext,put=CanvasRenderingContext2D.prototype.putImageData,draw=CanvasRenderingContext2D.prototype.drawImage;
  let uploads=0,dropped=0,matched=0;
  HTMLCanvasElement.prototype.getContext=function(type,opts,...rest){
    const ctx=get.call(this,type,opts,...rest);
    if(type==='2d'&&ctx&&!options.has(this))options.set(this,opts??{});
    return ctx;
  };
  CanvasRenderingContext2D.prototype.putImageData=function(image,...args){
    if(new Error().stack?.includes('bakeLayer')){
      uploads++;tileData.set(this.canvas,image);roomTiles.add(this.canvas);
      if(options.get(this.canvas)?.willReadFrequently!==true){dropped++;return;}
    }
    return put.call(this,image,...args);
  };
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
    draw.call(this,src,...args);
    const image=tileData.get(src);
    if(!image||!this.canvas.classList.contains('rc-compatibility')||args.length!==2)return;
    const [dx,dy]=args,loX=Math.max(0,-dx),hiX=Math.min(image.width,this.canvas.width-dx),loY=Math.max(0,-dy),hiY=Math.min(image.height,this.canvas.height-dy);
    // Opaque baked pixels must physically reach the visible playfield.
    for(let y=loY;y<hiY;y++)for(let x=loX;x<hiX;x++){
      const i=(y*image.width+x)*4;if(image.data[i+3]!==255)continue;
      const pixel=this.getImageData(x+dx,y+dy,1,1).data;
      if([0,1,2,3].some(k=>Math.abs(pixel[k]-image.data[i+k])>1))
        throw Error('Baked static layer failed to reach actual canvas pixel');
      matched++;return;
    }
  };
  const art=await loadHeroSprites(),canvas=document.querySelector('#stage');
  canvas.width=VIEW_WIDTH;canvas.height=VIEW_HEIGHT;
  const school=openSchool(canvas,null,false,art,VIEW_WIDTH);
  const proofs=[];let restored=false;
  try{
   for(const room of ALL_ROOM_IDS){
    const progress={...newChronicleProgress(),room,cleared:true,leap:true,akariJoined:true,renJoined:true,hero:'ronin'};
    const game=createChronicle(progress,VIEW_WIDTH,false);
    const geometry=ROOMS[room],floor=geometry.floorSegments?.[0]??[0,geometry.width];
    game.camera=Math.max(0,Math.min(geometry.width-VIEW_WIDTH,floor[0]));
    game.cameraY=Math.max(0,Math.min((geometry.height??VIEW_HEIGHT)-VIEW_HEIGHT,geometry.floor-300));
    const previousMatched=matched,previousUploads=uploads;
    roomTiles.clear();school.draw(game,true);
    if(uploads<=previousUploads||matched<=previousMatched)throw Error(room+' no visible static tiles actually drawn');
    if(dropped)throw Error(room+' used GPU-backed static tiles after fallback');
    const layer=document.querySelector('.rc-compatibility');
    if(options.get(layer)?.willReadFrequently!==true)throw Error('Fallback output is not CPU-backed');
    if(room==='hall'){
      const ctx=layer.getContext('2d'),pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
      const anchors=[[260,254],[260,257],[395,166],[395,169],[400,300],[400,310]];
      const initial=anchors.map(([x,y])=>pixel(x,y));
      if(initial[0][0]<170||initial[2][0]<170||initial[4][0]<160||initial[5][0]>125)
        throw Error('First room two platforms/floor missing: '+JSON.stringify(initial));
      const touched=[...roomTiles];
      if(!touched.length)throw Error('No layer tiles recorded');
      for(const tile of touched)tile.getContext('2d').clearRect(0,0,tile.width,tile.height);
      touched[0].dispatchEvent(new Event('contextrestored'));
      school.draw(game,true);
      const next=anchors.map(([x,y])=>pixel(x,y));
      if(JSON.stringify(initial)!==JSON.stringify(next))throw Error('Static terrain not rebaked after 2D restoration');
      restored=true;
    }
    const ctx=layer.getContext('2d'),image=ctx.getImageData(0,0,layer.width,layer.height),colors=new Set();
    for(let i=0;i<image.data.length;i+=4*29)colors.add((image.data[i]<<16)|(image.data[i+1]<<8)|image.data[i+2]);
    if(colors.size<10)throw Error(room+' failed to present authored scenery');
    if(!document.querySelector('.rc-illustrations'))throw Error(room+' missing actual hero sheet overlay');
    proofs.push([room,colors.size,game.progress.room]); 
    if(room==='hall'||room==='cavern'||room==='gravityGallery'||room===ALL_ROOM_IDS.at(-1))document.body.dataset.lastRoom=room;
   }
   return {main:ROOM_IDS.length,all:ALL_ROOM_IDS.length,rooms:proofs,mode:canvas.dataset.rcRenderer,uploads,dropped,matched,restored};
  }finally{school.dispose();if(document.querySelector('.rc-compatibility')||document.querySelector('.rc-illustrations'))throw Error('compatibility renderer leaks its overlays');}
 });
 assert.equal(data.main,100);assert.equal(data.all,data.rooms.length);assert.equal(data.mode,'canvas2d');assert.deepEqual(errors,[]);
 assert(data.rooms.every(([room,colors,actual])=>room===actual&&colors>=10));assert.ok(data.restored);assert.equal(data.dropped,0);assert.ok(data.matched>=data.all);console.log('PASS same PixelCore bakes / actual hero layers / Canvas compatibility for all rooms',JSON.stringify(data));
}finally{await browser?.close();server.kill('SIGTERM');}
