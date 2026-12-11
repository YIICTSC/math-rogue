import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'code-lab-course-opening-'));
await mkdir(output,{recursive:true});
const fixture=`import React from 'react';
import {createRoot} from 'react-dom/client';
import CourseHud from '/src/rpg/codeLab/CourseHud.tsx';
const root=createRoot(document.getElementById('root')), query=new URLSearchParams(location.search);
const ids=Array.from({length:Number(query.get('count')||3)},(_,i)=>'p'+i);
const players=Object.fromEntries(ids.map((id,i)=>[id,{id,position3D:{x:0,y:0,z:0},name:i===2?'朝霧 蓮・長い名前も表示':i===0?'白石 湊':i===1?'星宮あかり':'参加者 '+(i+1),
 profile:i===0?{character:'WARRIOR',visualTheme:'magic',magicProtagonistId:'MINATO'}:i===1?{character:'WARRIOR',visualTheme:'magic',image:'https://should-not-load.invalid/a.png'}:i===2?{character:'WARRIOR',visualTheme:'magic',magicProtagonistId:'REN'}:undefined}]));
const world={players,codeLabClass:undefined}, player=query.has('watch')?{id:'watcher'}:players.p0;
window.draw=(shift=0)=>{
 const now=Date.now(), openingAt=now-shift, startsAt=openingAt+12000;
 const course={id:'qa',owner:'p0',title:'海辺の宝探し',mode:'race',phase:'running',duration:60,
 openingAt,startsAt,endsAt:startsAt+60000,required:query.has('noTargets')?0:2,
 players:Object.fromEntries(ids.map(id=>[id,{hits:[]}])),
 targets:query.has('noTargets')?[]:[{name:'風のしるし',cell:{x:12,y:2,z:8}},{name:'海のしるし',cell:{x:16,y:2,z:8}}],
 goal:query.has('noGoal')?undefined:{x:22,y:4,z:12}};
 root.render(<><main aria-label="QA playfield" style={{position:'fixed',inset:0,overflow:'hidden',background:'#526b54'}}>
 <svg preserveAspectRatio="xMidYMid slice" aria-hidden="true" viewBox="0 0 900 500" width="100%" height="100%">
  <rect width="900" height="500" fill="#526b54"/><path d="M12 0h380l90 196L302 500H0z" fill="#3783a0"/>
  <path d="M593 0L580 116l-43 126L769 500H637L431 258 502 111 491 0z" fill="#c8b299"/>
  <path d="M543 0l-5 115-58 135 225 250" stroke="#fff6ba" strokeWidth="3" strokeDasharray="14 10" fill="none"/>
  <circle cx="650" cy="156" r="36" fill="#7a9745"/><circle cx="730" cy="220" r="31" fill="#6c9134"/>
  <circle cx="647" cy="340" r="31" fill="#6c9134"/><circle cx="760" cy="110" r="34" fill="#7a9745"/>
 </svg>
 <button id="under" style={{position:'absolute',left:'33%',top:'66%',width:95,opacity:.8}} onClick={()=>window.bad=true}>QA input</button>
 </main>
 <CourseHud course={course} world={world} player={player} now={now} t={(ja)=>ja} send={()=>{}}/></>);
};
window.draw(Number(query.get('shift')||0));`;
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'course-opening-qa',
 configureServer(s){s.middlewares.use('/course-opening',async(req,res)=>{res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/course-opening','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/__course_opening_fixture.tsx"></script>'));});},
 resolveId(i){if(i==='/__course_opening_fixture.tsx')return i;},load(i){if(i==='/__course_opening_fixture.tsx')return fixture;}
 }]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+vite.httpServer.address().port+'/course-opening';
 for(const c of [{label:'desktop',width:1130,height:755,count:3},{label:'portrait',width:390,height:844,count:40},
                 {label:'landscape',width:844,height:390,count:40}]){
  const reduced=c.label==='landscape';
  const page=await browser.newPage({viewport:{width:c.width,height:c.height},isMobile:c.label!=='desktop',hasTouch:c.label!=='desktop',
   reducedMotion:reduced?'reduce':'no-preference'});
  const errors=[],requests=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('request',r=>requests.push(r.url()));
  try{
   await page.goto(base+'?count='+c.count);
   const overlay=page.locator('.code-lab-opening');
   const shot=name=>overlay.and(page.locator('[data-course-opening='+name+']'));
   const hud=page.locator('.rpg-code-lab-course');
   await shot('aerial').getByText('海辺の宝探し').waitFor();
   assert.equal(await page.locator('dialog[open]').count(),0);
   assert.equal(await hud.count(),0);
   const clickInput=async()=>{
    const box=await page.locator('#under').boundingBox();
    if(c.label==='desktop')await page.mouse.click(box.x+box.width/2,box.y+box.height/2);
    else await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
   };
   await clickInput();
   assert.equal(await page.evaluate(()=>!!window.bad),false,'opening intercepts pointer inputs');
   await page.evaluate(()=>window.draw(3700));
   await shot('cast').getByText(c.count+' 人').waitFor();
   assert.equal(await shot('cast').locator('[data-opening-player]').count(),3);
   if(c.count===40)await shot('cast').getByText('+37',{exact:true}).waitFor();
   assert.equal(await shot('cast').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
   assert.equal(await shot('cast').locator('.code-lab-opening-bottom').evaluate(el=>el.clientHeight<55),true);
   await page.waitForTimeout(245);
   await page.screenshot({path:join(output,'course-broadcast-'+c.label+'-cast.png')});
   await page.evaluate(()=>window.draw(6500));
   await shot('targets').getByText('風のしるし').waitFor();
   await page.evaluate(()=>window.draw(9000));
   await shot('goal').getByText('X 22 · Y -12 · Z 4').waitFor();
   if(c.label==='desktop'){await page.waitForTimeout(245);await page.screenshot({path:join(output,'course-broadcast-desktop-goal.png')});}
   await page.evaluate(()=>window.draw(10850));
   await shot('ready').getByText('READY').waitFor();
   if(reduced)assert.equal(await shot('ready').locator('[role=status]').evaluate(el=>getComputedStyle(el).animationName),'none');
   if(c.label==='desktop'){await page.waitForTimeout(260);await page.screenshot({path:join(output,'course-broadcast-desktop-ready.png')});}
   await shot('go').getByText('GO!').waitFor();
   assert.match(await hud.locator("summary").innerText(),/60 s/);
   assert.equal(await shot('go').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
   await clickInput();
   assert.equal(await page.evaluate(()=>!!window.bad),true,'GO allows input immediately');
   if(c.label==='desktop')await page.screenshot({path:join(output,'course-broadcast-desktop-go.png')});
   await overlay.waitFor({state:'detached',timeout:1500});
   await page.goto(base+'?shift=8900&noGoal=1');
   await shot('goal').getByText('必要な目標物を集めればクリア').waitFor();
   await page.goto(base+'?shift=6600&noTargets=1');
   await shot('targets').getByText('目標物なし').waitFor();
   await page.goto(base+'?watch=1');
   await hud.waitFor();assert.equal(await overlay.count(),0);
   assert(!requests.some(u=>u.includes('should-not-load.invalid')));
   assert.deepEqual(errors,[]);
   console.log('PASS:',c.label,c.count,'broadcast shots, pointer lock then GO, timer, accessibility, missing targets/goal, safe compact labels');
  }finally{await page.close();}
 }
}finally{await browser?.close();await vite.close();}
