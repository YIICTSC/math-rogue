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
 const now=Date.now(), openingAt=now-shift, startsAt=openingAt+6600;
 const course={id:'qa',owner:'p0',title:'海辺の宝探し',mode:'race',phase:'running',duration:60,
 openingAt,startsAt,endsAt:startsAt+60000,required:query.has('noTargets')?0:2,
 players:Object.fromEntries(ids.map(id=>[id,{hits:[]}])),
 targets:query.has('noTargets')?[]:[{name:'風のしるし',cell:{x:12,y:2,z:8}},{name:'海のしるし',cell:{x:16,y:2,z:8}}],
 goal:query.has('noGoal')?undefined:{x:22,y:4,z:12}};
 root.render(<><button id="under" onClick={()=>window.bad=true}>Behind</button>
 <CourseHud course={course} world={world} player={player} now={now} t={(ja)=>ja} send={()=>{}}/></>);
};
window.draw(Number(query.get('shift')||0));`;
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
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
                 {label:'landscape',width:844,height:390,count:40},{label:'portrait-six',width:390,height:844,count:6},
                 {label:'landscape-six',width:844,height:390,count:6}]){
  const page=await browser.newPage({viewport:{width:c.width,height:c.height},reducedMotion:c.label.startsWith('landscape')?'reduce':'no-preference'});
  const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
  try{
   const dialog=page.locator('dialog[open]');
   await page.goto(base+'?count='+c.count);
   await dialog.and(page.locator('[data-course-opening=cast]')).waitFor();
   await page.locator('[data-opening-count="'+c.count+'"]').waitFor();
   assert.equal(await page.locator('[data-opening-player]').count(),c.count);
   const fit=await dialog.evaluate(el=>[el.scrollHeight<=el.clientHeight+1,innerWidth>=el.getBoundingClientRect().right]);
   assert.deepEqual(fit,[true,true],c.label+' all participants fit');
   assert.equal(await page.locator('.rpg-code-lab-course').count(),0);
   assert.equal(await dialog.evaluate(el=>el.matches(':modal')),true);
   await page.keyboard.press('Escape');assert.equal(await dialog.count(),1);
   if(c.label.startsWith('landscape'))assert.equal(await dialog.locator('section').evaluate(el=>getComputedStyle(el).animationName),'none');
   await page.waitForFunction(()=>Number(getComputedStyle(document.querySelector('dialog section')).opacity)===1);
   if(c.count<=6){
    const portrait=dialog.locator('.code-lab-opening-portrait').first();
    assert((await portrait.boundingBox()).height>=72,c.label+' features a large portrait');
    await dialog.locator('li:nth-child(3) img').evaluate(img=>img.decode());
    assert.equal(await dialog.locator('li').first().evaluate(el=>getComputedStyle(el).animationName),
      c.label.startsWith('landscape')?'none':'code-lab-opening-card');
    await page.waitForFunction(()=>document.getAnimations().every(a=>a.playState!=='running'));
   }
   await page.screenshot({path:join(output,'course-opening-'+c.label+'-cast.png')});
   await page.evaluate(()=>window.draw(3150));
   await dialog.and(page.locator('[data-course-opening=targets]')).getByText('風のしるし').waitFor();
   if(c.label==='desktop'){await page.waitForTimeout(280);await page.screenshot({path:join(output,'course-opening-desktop-targets.png')});}
   await page.evaluate(()=>window.draw(5000));
   await dialog.and(page.locator('[data-course-opening=goal]')).getByText('X 22 · Y -12 · Z 4').waitFor();
   const flag=dialog.locator('.code-lab-opening-finish-flag svg');
   assert((await flag.boundingBox()).height>=38,c.label+' features a large flag');
   if(c.label==='desktop'){await page.waitForTimeout(400);await page.screenshot({path:join(output,'course-opening-desktop-goal.png')});}
   await page.evaluate(()=>window.draw(6500));
   await page.locator('.rpg-code-lab-course').waitFor();assert.equal(await dialog.count(),0);
   await page.goto(base+'?shift=5000&noGoal=1');
   await dialog.getByText('必要な数の目標物を集めたらクリア！').waitFor();
   await page.goto(base+'?shift=3150&noTargets=1');
   await dialog.getByText('このコースには集める目標物がありません。').waitFor();
   await page.goto(base+'?watch=1');
   await page.locator('.rpg-code-lab-course').waitFor();assert.equal(await dialog.count(),0);
   assert(!requests.some(u=>u.includes('should-not-load.invalid')));
   assert.deepEqual(errors,[]);
   console.log('PASS:',c.label,c.count,'participants, timer, accessibility, no-target/goal variants, no arbitrary image URL');
  }finally{await page.close();}
 }
}finally{await browser?.close();await vite.close();}
