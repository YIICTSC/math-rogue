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
await p.goto(server.resolvedUrls.local[0]+'qa-local');
await p.locator('.rc-title-actions .rc-primary').first().click();
for(const [width,height] of [[844,390],[1366,768],[390,844],[667,375]]){
 await p.setViewportSize({width,height});
 await p.waitForSelector(width>height?".rc-field[data-fullscreen]":".rc-field:not([data-fullscreen])");
 await p.locator('canvas[data-re-chronicle-player-x]').waitFor();
 const geo=await p.evaluate(()=>Object.fromEntries(['.rc-view canvas','.rc-illustrations','.rc-actions','.rc-interact','.rc-hud'].map(s=>{
 const el=document.querySelector(s);
 if(!el)return [s,null];
 const {x,y,width,height}=el.getBoundingClientRect();
 return [s,[x,y,width,height]];
 })));
 console.log(width,JSON.stringify(geo));
 await p.screenshot({path:'/tmp/rc-screen-'+width+'.jpg'});
 if(width>height){
   assert.deepEqual(geo['.rc-view canvas'],[0,0,width,height]);
   assert.deepEqual(geo['.rc-illustrations'],geo['.rc-view canvas']);
   const [x,y,w,h]=geo['.rc-interact'],[ax,ay,aw]=geo['.rc-actions'];
   assert(y+h<=ay&&x+w>ax&&x<ax+aw&&x+w<=width);
 }
}
}finally{await b.close();await server.close()}
