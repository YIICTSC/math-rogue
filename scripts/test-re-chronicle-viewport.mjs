import {CHRONICLE_SAVE_KEY,newChronicleProgress} from '../src/mini-games/re-chronicle/save.ts';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const server=await createServer({configFile:false,
css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},cacheDir:'/tmp/rc-join-vite',optimizeDeps:{noDiscovery:true,include:['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom','react-dom/client','lucide-react']},server:{host:'127.0.0.1',port:5257,hmr:false}});
await server.listen();
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:844,height:390},hasTouch:true});p.setDefaultTimeout(100000);
p.on('pageerror',e=>console.error(e.message));
await p.route('**/qa-local',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><style>*{box-sizing:border-box}html,body,#root{height:100%;margin:0}h1,h2,p{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/re-chronicle-belfry.tsx"></script>'}));
await p.addInitScript(([key,save])=>localStorage.setItem(key,JSON.stringify(save)),
 [CHRONICLE_SAVE_KEY,{...newChronicleProgress(),version:2,room:"basement",cleared:true,leap:true,akariJoined:true}]);
await p.goto(server.resolvedUrls.local[0]+'qa-local');
await p.locator('.rc-title-actions .rc-primary').first().click();
for(const [width,height] of [[844,390],[1366,768],[390,844],[667,375]]){
 await p.setViewportSize({width,height});
 await p.waitForSelector(width>height?".rc-field[data-fullscreen]":".rc-field:not([data-fullscreen])");
 await p.locator('canvas[data-re-chronicle-player-x]').waitFor();
 await p.locator('.rc-illustrations').waitFor();
 await p.locator('.rc-switch').waitFor();
 const geo=await p.evaluate(()=>Object.fromEntries(['.rc-view canvas','.rc-illustrations','.rc-actions','.rc-interact','.rc-hud','.rc-switch','.rc-emblem--cast'].map(s=>{
 const el=document.querySelector(s);
 if(!el)return [s,null];
 const {x,y,width,height}=el.getBoundingClientRect();
 return [s,[x,y,width,height]];
 })));
 console.log(width,JSON.stringify(geo));
 if(process.env.RC_VIEWPORT_SCREENSHOTS) await p.screenshot({path:'/tmp/rc-screen-'+width+'.jpg'});
 if(width>height){
   const [sx,sy,sw]=geo['.rc-switch'],[tx,ty]=geo['.rc-emblem--cast'];
   assert(sx+sw<=tx && tx-sx-sw<20 && Math.abs(sy-ty)<15);
   assert.equal(await p.locator('.rc-actions .rc-switch + .rc-emblem--cast').innerText(),'術・技');
   assert.equal(await p.locator('.rc-switch').innerText(),'交代');
   assert.deepEqual(geo['.rc-view canvas'],[0,0,width,height]);
   assert.deepEqual(geo['.rc-illustrations'],geo['.rc-view canvas']);
   // The portrait walk deliberately ended outside the checkpoint.
   if(width!==667) assert.ok(geo['.rc-interact']);
   if(geo['.rc-interact']){
     const [x,y,w,h]=geo['.rc-interact'],[ax,ay,aw]=geo['.rc-actions'];
     assert(y+h<=ay&&x+w>ax&&x<ax+aw&&x+w<=width);
   }
   if(width===844){
     const session=await p.context().newCDPSession(p);
     const touch=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
     const attack=await p.locator('.rc-emblem--attack').boundingBox();
     const finger={x:attack.x+attack.width/2,y:attack.y+attack.height/2,id:1};
     await touch('touchStart',[finger]);
     await touch('touchStart',[finger,{x:sx+sw/2,y:sy+22,id:2}]);
     await touch('touchEnd',[]);
     await p.locator('[data-re-chronicle-hero="akari"]').waitFor();
     await touch('touchStart',[finger]);
     await touch('touchCancel',[]);
   }
   await p.locator('.rc-switch').tap();
   await p.locator('[data-re-chronicle-hero="'+(width===1366?'akari':'ronin')+'"]').waitFor();
 }else{
   // Leave the actual checkpoint so the interaction buttons unmount in the game, not just in CSS.
   const pads=p.locator('.rc-context .rc-interact');
   assert.equal(await pads.count(),1);
   {
     await p.keyboard.down('ArrowRight');
     try{await pads.waitFor({state:'detached',timeout:60000});}finally{await p.keyboard.up('ArrowRight');}
     const moved=await p.locator('.rc-view canvas').first().boundingBox();
     assert.deepEqual([moved.x,moved.y,moved.width,moved.height],geo['.rc-view canvas']);
     console.log('portrait: real action disappeared, canvas unchanged',moved);
   }
   const context=p.locator('.rc-context');
   await context.evaluate(el=>el.style.display='none');
   const after=await p.locator('.rc-view canvas').first().boundingBox();
   assert.deepEqual([after.x,after.y,after.width,after.height],geo['.rc-view canvas']);
   await context.evaluate(el=>el.style.removeProperty('display'));
 }
}
// On a mirrored pad the cast button also needs a dedicated, on-screen neighbour.
await p.locator('[data-rc-open-controls]').click();
await p.locator('select[data-rc-pref="hand"]').selectOption('left');
await p.getByRole('dialog').getByRole('button',{name:'閉じる',exact:true}).click();
const swap=await p.locator('.rc-actions .rc-switch').boundingBox(), cast=await p.locator('.rc-emblem--cast').boundingBox();
const directions=await p.locator('.rc-directions').boundingBox();
assert(swap.x>=0 && swap.x+swap.width<=cast.x && cast.x-swap.x-swap.width<20 && Math.abs(swap.y-cast.y)<15);
assert(cast.x+cast.width<directions.x);
console.log('left-handed',JSON.stringify({swap,cast,directions}));
}finally{await b.close();await server.close()}
