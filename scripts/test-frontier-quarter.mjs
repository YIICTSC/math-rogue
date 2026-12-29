async function reportView(name,element){
 if(process.env.GITHUB_ACTIONS!=='true')return;
 const jpg=await element.screenshot({type:'jpeg',quality:82});
 for(const chunk of jpg.toString('base64').match(/.{1,3000}/g))console.log('FrontierView-'+name+' '+chunk);
}
import {readdirSync} from 'node:fs';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const dir='./src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import QuarterSurvey, {quarterPortraits,walkers} from '${dir}/QuarterSurvey';
import {project,unproject,survey,surfaceLinks,wallEdges} from '${dir}/quarter';
import {walkRoute} from '${dir}/frontierWorld';
const seen=[20,21,22,29,31,32,38,39,40,41,42,49,51,58,59,60];
const floor={open:new Set([...seen,19,23,0]),features:{21:'cache',32:'pack',38:'sanctum',59:'vein',60:'stairs',49:'trap'}};
const plan=(target,cleared=[],cell=40,previous=null,pass=()=>true)=>walkRoute(floor,{cell,previous},{seen,cleared},target,pass);
window.test=()=>({
 portraits:quarterPortraits, walkers:[...walkers],
 joins:[[8,9],[0,10],[0,1,9],[0,1,9,10]].map(ids=>surfaceLinks(ids).split('M').length-1),
 edges:wallEdges(new Set([0,1]),new Set([0,1,2])),
 valid:[-1,0,1,2].every(h=>Array.from({length:81},(_,i)=>project(i,h)).every(({x,y},i)=>unproject(x,y,h)===i)),
 path:plan(58,[60]),
 cleared:plan(58,[49]),
 blocked:plan(58),
 unknown:plan(19),
 retreat:plan(40,[],49,40),
 hazard:plan(41,[],40,null,i=>i!==41),
 hidden:survey(seen,40).cells.includes(0)
});
const root=createRoot(document.querySelector('main'));
const surfaces=['puddle','ice','heat','steam','moss','wire','fire','resin','oil'];
window.renderScene=(direction,cell=40,cleared=[],scouted,portrait="m20",biome="grove",circuit="channel")=>root.render(<QuarterSurvey circuit={circuit} landmarksAt={i=>({19:'device',42:'inscription',58:circuit==='channel'?'shortcut':undefined,0:'device'})[i]} biome={biome} forecast={()=>'ぬれ · 4h'} scouted={scouted} terrain={i=>seen.includes(i)?surfaces[seen.indexOf(i)]||'floor':'wire'} field={direction===undefined?undefined:{portrait,direction,step:i=>window.stepped=i,exit:()=>window.exited=true}} floor={floor} cell={cell} seen={seen} cleared={cleared} plan={plan} walk={i=>window.destination=i} t={v=>v[0]}/>);
window.renderScene();
`},bundle:true,write:false,define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
const p=await browser.newPage({hasTouch:true,isMobile:true});
await p.route('**/*',r=>{
 const file=new URL(r.request().url()).pathname;
 if(file==='/sprites/school-adventure/future.webp')return r.fulfill({path:'public/sprites/school-adventure/f20.webp',contentType:'image/webp'});
 if(file==='/sprites/frontier-quarter/codex/webp/joins.webp'||file==='/sprites/frontier-quarter/codex/webp/masonry.webp')return r.fulfill({path:'public'+file,contentType:'image/webp'});
 if(/^\/sprites\/(frontier-quarter|school-adventure)\/\w+\.webp$/.test(file))
   return r.fulfill({path:'public'+file,contentType:'image/webp'});
 return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width"><main style="max-width:720px;margin:auto"></main>'});
});
await p.goto('http://localhost/');
await p.addScriptTag({content:outputFiles[0].text});
const v=await p.evaluate(()=>window.test());
assert(v.valid&&!v.hidden);
assert.deepEqual(v.joins,[0,0,2,5]);
assert.deepEqual(v.edges.map(e=>e.key),["0:0","0:2","0:3","1:0","1:2"]);
assert.deepEqual(v.edges.map(e=>[e.x,e.y,e.mirror]),[[24,-12,false],[-24,12,false],[-24,-12,true],[72,12,false],[24,36,false]]);
assert.deepEqual(v.blocked,[]);
assert.deepEqual(v.unknown,[]);
assert.deepEqual(v.retreat,[40]);
assert.deepEqual(v.hazard,[]);
assert.deepEqual(v.path,[41,42,51,60,59,58]);
assert.deepEqual(v.cleared,[49,58]);
const client=await p.context().newCDPSession(p);
const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
for(const [width,height] of [[390,844],[844,390],[1200,850]]){
 await p.setViewportSize({width,height});
 const svg=p.getByRole('img',{name:'探索経路'});
 await svg.waitFor();
 await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
 const point=await svg.evaluate(el=>{const p=new DOMPoint(48,216).matrixTransform(el.getScreenCTM());return [p.x,p.y]});
 await p.touchscreen.tap(...point);
 await p.getByText(/1歩/).waitFor({timeout:2500});
 assert.equal(await p.evaluate(()=>window.destination),undefined);
 await p.getByRole('button',{name:'移動',exact:true}).tap();
 assert.equal(await p.evaluate(()=>window.destination),41);
 await p.evaluate(()=>delete window.destination);
 await p.getByRole('button',{name:'拡大'}).tap();
 await p.getByRole('button',{name:'現在地'}).tap();
 await p.getByText(/現在地。/).waitFor();
 const initial=await svg.getAttribute('viewBox');
 const box=await svg.boundingBox();
 const x=box.x+box.width/2, y=box.y+box.height/2;
 await touch('touchStart',{x:x-25,y,id:1},{x:x+25,y,id:2});
 await touch('touchMove',{x:x-45,y,id:1},{x:x+45,y,id:2});
 await touch('touchEnd');
 await p.waitForFunction(initial=>document.querySelector('svg').getAttribute('viewBox')!==initial,initial,{timeout:2500});
 const scaled=await svg.getAttribute('viewBox');
 assert(Number(scaled.split(' ')[2])<Number(initial.split(' ')[2]));
 await touch('touchStart',{x,y,id:1});
 await touch('touchMove',{x:x+34,y,id:1});
 await touch('touchEnd');
 await p.waitForFunction(old=>document.querySelector('svg').getAttribute('viewBox')!==old,scaled,{timeout:2500});
 assert.equal(await p.getByRole('button',{name:'移動',exact:true}).count(),0);
 await p.waitForTimeout(300);
 await p.getByRole('button',{name:'現在地'}).tap();
 await p.waitForFunction(home=>document.querySelector("svg").getAttribute("viewBox")===home,initial,{timeout:2500});
 assert.equal(await svg.getAttribute('viewBox'),initial);
 if(process.env.SHOTS)await p.waitForTimeout(350);
 if(process.env.SHOTS)await svg.screenshot({path:process.env.SHOTS+'/quarter-'+width+'.png'});
}
assert.equal(await p.locator('[data-ground]').count(),9);
assert.equal(await p.locator('[data-ground=wire]').count(),1);
// Keep the first walk sheet pending across a real one-cell move.
const delayed='**/f2_walk.webp';
let releaseWalk;
const gate=new Promise(resolve=>{releaseWalk=resolve});
await p.route(delayed,async route=>{await gate;await route.fallback()});
const pending=p.waitForRequest(delayed);
await p.evaluate(()=>window.renderScene(1,40,[],undefined,'f2'));
await pending;
await p.evaluate(()=>window.renderScene(1,41,[],undefined,'f2'));
async function checkIdleDuringStep(id){
await p.waitForFunction(()=>document.querySelector('svg > g').getAnimations().length>0,undefined,{timeout:2000});
assert.deepEqual(await p.evaluate(id=>[id,id+'_walk'].map(name=>{
 const img=document.querySelector('image[href$="/'+name+'.webp"]');
 return [getComputedStyle(img).opacity,img.getAnimations().length];
}),id),[['1',0],['0',0]]);
 }
await checkIdleDuringStep('f2');
const loaded=p.waitForResponse(delayed);
releaseWalk();
await loaded;
await p.unroute(delayed);
// A missing sheet should still allow the character to cross the tile.
const missing='**/m5_walk.webp';
await p.route(missing,route=>route.fulfill({status:404,body:''}));
const failed=p.waitForResponse(missing);
await p.evaluate(()=>window.renderScene(3,41,[],undefined,'m5'));
assert.equal((await failed).status(),404);
await p.evaluate(()=>window.renderScene(3,40,[],undefined,'m5'));
await p.locator('image[href$="/m5.webp"]').waitFor({state:'attached'});
await checkIdleDuringStep('m5');
await p.unroute(missing);
await p.evaluate(()=>window.renderScene(0,20,[],19));
await p.waitForFunction(()=>document.querySelectorAll('[data-ground=wire]').length===2);
await p.getByText(/水たまり/).waitFor({timeout:2000});
await p.getByText('ぬれ · 4h',{exact:true}).waitFor({timeout:2000});
for(const direction of [0,1,2,3]){
 await p.evaluate(d=>window.renderScene(d),direction);
 const frame=[direction%2*256,Math.floor(direction/2)*256,256,256].join(' ');
 await p.locator('svg[viewBox="'+frame+'"] > image[href$="m20.webp"]').waitFor({state:'attached'});
}
const field=p.getByRole('img',{name:'探索経路'});
// One adjacent device, two known markers and no duplicate device behind fog.
assert.deepEqual(await field.locator('[data-landmark]').evaluateAll(nodes=>nodes.map(n=>n.dataset.landmark).sort()),
 ['device','inscription','shortcut']);
for(const [mode,label] of [[null,'仕掛け・調査済'],['isolate','仕掛け・遮断'],['channel','仕掛け・通電']]){
 await p.evaluate(m=>window.renderScene(3,40,[],undefined,'m20','grove',m),mode);
 await p.waitForFunction(text=>document.querySelector('[data-landmark="device"] title')?.textContent===text,label);
 assert.equal(await field.locator('[data-landmark="shortcut"]').count(),Number(mode==='channel'));
}
await p.evaluate(async()=>{
 const img=new Image();
 img.src=document.querySelector('#frontier-regions').href.baseVal;
 await img.decode();
 const canvas=document.createElement('canvas');
 canvas.width=768; canvas.height=256;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,0,0);
 for(let i=0;i<6;i++){
  const alpha=(x,y)=>ctx.getImageData(i%3*256+x,Math.floor(i/3)*128+y,1,1).data[3];
  if(alpha(128,64)<250 || alpha(1,1)||alpha(254,1)||alpha(1,126)||alpha(254,126))
   throw Error('Incorrect regional tile mask '+i);
 }
});
for(const biome of ["academy","coast","alpine","ember","sky","grove"]){
 await p.evaluate(b=>window.renderScene(3,40,[],undefined,"m20",b),biome);
 await field.locator("[data-region="+biome+"]").first().waitFor({state:"attached"});
 await field.locator('[data-wall] [data-masonry="'+biome+'"]').first().waitFor({state:'attached'});
 assert.equal(await field.locator('[data-join=snow]').count(),biome==='alpine'?1:0);
 assert.equal(await field.locator('[data-gate]').count(),1);
 assert.equal(await field.locator('[data-gate]').getAttribute('data-masonry'),biome);
 if(biome==='alpine')await reportView('alpine',field);
 if(process.env.REGION_SHOTS)await field.screenshot({path:process.env.REGION_SHOTS+"/floor-"+biome+".png"});
}
await p.evaluate(()=>window.renderScene(3,40,[60]));
await p.waitForFunction(()=>!document.querySelector('[data-gate]'));
await p.evaluate(()=>window.renderScene(3));
await field.locator('[data-gate]').waitFor({state:'attached'});
// A trap cannot be reached by auto-walk. Explicitly confirm a single step.
const trapPoint=await field.evaluate(el=>{
 const pt=new DOMPoint(-48,216).matrixTransform(el.getScreenCTM());
 return [pt.x,pt.y];
});
await p.touchscreen.tap(...trapPoint);
await p.getByRole('button',{name:'一歩進む'}).tap({timeout:3000});
assert.equal(await p.evaluate(()=>window.stepped),49);
await p.getByRole('button',{name:'現在地'}).tap();
await field.evaluate(el=>el.dispatchEvent(new WheelEvent('wheel',{deltaY:-100})));
await p.waitForFunction(()=>document.querySelector('svg').viewBox.baseVal.width<231);
const zoomWidth=await field.evaluate(el=>el.viewBox.baseVal.width);
const walk=p.locator('image[href$="m20_walk.webp"]');
await walk.evaluate(async el=>{
 const img=new Image();
 img.src=el.href.baseVal;
 await img.decode();
 if(img.width!==512 || img.height!==512)throw Error('Invalid walk atlas');
});
await p.evaluate(()=>window.renderScene(2,49));
await p.waitForFunction(()=>document.querySelector('image[href$="m20_walk.webp"]').getAnimations().length>0);
assert.deepEqual(await walk.evaluate(el=>{
 const animation=el.getAnimations()[0];
 const offsets=[10,60,110,160].map(ms=>{
   animation.currentTime=ms;
   return new DOMMatrix(getComputedStyle(el).transform).m41;
 });
 animation.finish();
 return [...offsets,getComputedStyle(el).opacity];
}),[0,-128,-256,-384,'0']);
await p.getByText('床の仕掛け').waitFor({timeout:3000});
const [cx,cy,w]=await field.evaluate(el=>{
 const b=el.viewBox.baseVal;
 return [b.x+b.width/2,b.y+b.height/2,b.width];
});
assert.equal(w,zoomWidth);
assert(Math.abs(cx+48)<0.01 && Math.abs(cy-196)<0.01);
assert.equal(await p.getByRole('button',{name:/移動/}).count(),0);
await p.evaluate(()=>window.renderScene(2,49,[49]));
await p.getByText('床の仕掛け').waitFor({state:'detached',timeout:3000});
await p.evaluate(()=>window.renderScene(0,40,[],undefined,'f1'));
await p.locator('image[href$="f1.webp"]').waitFor({state:'attached'});
await p.waitForFunction(()=>document.querySelector('svg > g').getAnimations().length>0,{timeout:1500});
await field.evaluate(svg=>Promise.all(svg.getAnimations({subtree:true}).map(a=>a.finished)));
await p.emulateMedia({reducedMotion:'reduce'});
await p.evaluate(()=>window.renderScene(1,41,[],undefined,'f1'));
await p.locator('svg[viewBox="256 0 256 256"] > image[href$="f1.webp"]').waitFor({state:'attached'});
assert.equal(await field.evaluate(svg=>svg.getAnimations({subtree:true}).length),0);
if(process.env.SHOTS)await field.screenshot({path:process.env.SHOTS+'/f1-field.png'});
assert.equal(new Set(v.portraits).size,v.portraits.length);
for(const id of v.portraits){
 const src='/sprites/frontier-quarter/'+id+'.webp';
 assert.deepEqual(await p.evaluate(async url=>{
   const img=new Image();
   img.src=url;
   await img.decode();
   const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
   ctx.canvas.width=ctx.canvas.height=256;
   for(let frame=0;frame<4;frame++){
     ctx.clearRect(0,0,256,256);
     ctx.drawImage(img,frame%2*256,Math.floor(frame/2)*256,256,256,0,0,256,256);
     const data=ctx.getImageData(0,0,256,256).data;
     let count=0, bottom=0;
     for(let i=0;i<65536;i++){
       if(data[i*4+3]<128)continue;
       count++;
       bottom=Math.floor(i/256);
     }
     if(count<8000 || count>40000 || bottom<216 || bottom>251)
       throw Error(url+' frame '+frame+' opaque pixels '+count+' baseline '+bottom);
   }
   return [img.naturalWidth,img.naturalHeight];
 },src),[512,512],id);
 for(const dir of [0,1,2,3]){
   await p.evaluate(([dir,id])=>window.renderScene(dir,41,[],undefined,id),[dir,id]);
   const box=[dir%2*256,Math.floor(dir/2)*256,256,256].join(' ');
   await p.locator('svg[viewBox="'+box+'"] > image[href$="'+src+'"]').waitFor({state:'attached',timeout:2000});
 }
 if(process.env.SHOTS)await field.screenshot({path:process.env.SHOTS+'/actor-'+id+'.png'});
}
await p.emulateMedia({reducedMotion:'no-preference'});
assert.deepEqual(v.walkers,v.portraits);
const sheets=readdirSync('public/sprites/frontier-quarter')
 .filter(name=>name.endsWith('_walk.webp')).map(name=>name.split('_')[0]);
assert.deepEqual([...v.walkers].sort(),sheets.sort());
for(const id of v.walkers){
 assert.ok(v.portraits.includes(id),id);
 await p.evaluate(id=>window.renderScene(0,41,[],undefined,id),id);
 const sprite=p.locator('image[href$="'+id+'_walk.webp"]');
 await sprite.evaluate(async el=>{
   const img=new Image();
   img.src=el.href.baseVal;
   await img.decode();
   if(img.width!==512 || img.height!==512)throw Error(img.src);
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=128;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   for(let frame=0;frame<16;frame++){
     ctx.clearRect(0,0,128,128);
     ctx.drawImage(img,frame%4*128,Math.floor(frame/4)*128,128,128,0,0,128,128);
     const pixels=ctx.getImageData(0,0,128,128).data;
     let opaque=0,foot=-1;
     for(let i=3;i<pixels.length;i+=4){
       if(pixels[i]>128){opaque++;foot=Math.floor(i/512)}
     }
     if(opaque<1800 || opaque>12500 || Math.abs(foot-119)>2)
       throw Error([img.src,frame,opaque,foot].join(' '));
   }
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 });
 // Circle a square, turning before the previous stride ends.
 for(const [direction,cell] of [[3,40],[0,31],[1,32],[2,41]]){
   await p.evaluate(([d,c,id])=>window.renderScene(d,c,[],undefined,id),[direction,cell,id]);
   await p.waitForFunction(([id,row])=>{
     const image=document.querySelector('image[href$="/'+id+'_walk.webp"]');
     return image?.ownerSVGElement.viewBox.baseVal.y===row && image.getAnimations().length===1;
   },[id,direction*128],{timeout:2000});
   if(process.env.SHOTS && process.env.WALK_SHOTS?.split(',').includes(id)){
     await field.evaluate(svg=>{
       for(const animation of svg.getAnimations({subtree:true})){
         animation.pause();
         animation.currentTime=110;
       }
     });
     await field.screenshot({path:process.env.SHOTS+'/stride-'+id+'-'+direction+'.png'});
     if(direction===1)for(const ms of [20,70,120,165]){
       await field.evaluate((svg,t)=>svg.getAnimations({subtree:true}).forEach(a=>{a.currentTime=t}),ms);
       await field.screenshot({path:process.env.SHOTS+'/cycle-'+id+'-'+ms+'.png'});
     }
   }
 }
 await p.evaluate(()=>window.renderScene(3,41,[],undefined,'future'));
 await p.locator('image[href$="future.webp"]').waitFor({state:'attached'});
 assert.equal(await sprite.count(),0);
 assert.equal(await field.evaluate(svg=>svg.getAnimations({subtree:true}).length),0);
}
await p.evaluate(()=>window.renderScene(1,41,[],undefined,'future'));
await p.locator('image[href$="school-adventure/future.webp"]').waitFor({state:'attached',timeout:2000});
await p.getByRole('button',{name:'一人称'}).click();
assert.equal(await p.evaluate(()=>window.exited),true);
console.log('Projection, fog, trap routing, touch selection, zoom/reset passed');
}finally{await browser.close()}
