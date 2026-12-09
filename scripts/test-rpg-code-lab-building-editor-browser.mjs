import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output=process.env.RPG_CODE_LAB_QA??await mkdtemp(join(tmpdir(),'course-building-editor-'));
await mkdir(output,{recursive:true});
const fixture=`import React,{useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import CodeLab from '/src/rpg/codeLab/CodeLab';
import {createLabLessonWorld,LabSimulation} from '/src/rpg/codeLab/simulation';
function Fixture(){
 const sim=useMemo(()=>new LabSimulation(createLabLessonWorld('qa','テスト','flat'),'qa'),[]);
 const [report,setReport]=useState();
 useEffect(()=>{const timer=setInterval(()=>{sim.tick();setReport(sim.report);},55);return ()=>clearInterval(timer);},[sim]);
 const send=action=>{window.lastAction=action;sim.send(action);setReport(sim.report);};
 useEffect(()=>{window.closeCourse=()=>send({type:'code-lab',command:'course-close',course:sim.world.codeLabCourse?.id});},[sim]);
 useEffect(()=>{window.report=report;},[report]);
 return <CodeLab languageMode="JAPANESE" world={sim.world} selfId="qa" peerRoom={false} roomAcceptsSubmissions={false}
  report={report} send={send} onClose={()=>{}} renderWorld={()=> <div style={{padding:20}}>QA playfield</div>}/>;
}
createRoot(document.querySelector('#root')).render(<Fixture/>);`;
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',publicDir:false,
 optimizeDeps:{exclude:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','blockly/core','blockly/msg/ja','blockly/msg/en']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'course-building-editor-fixture',configureServer(s){
  s.middlewares.use('/building-editor',async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');
   res.end(await s.transformIndexHtml('/building-editor','<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/__building_editor_fixture.tsx"></script>'));});
 },resolveId(id){if(id==='/__building_editor_fixture.tsx')return id;},load(id){if(id==='/__building_editor_fixture.tsx')return fixture;}}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER,args:['--no-sandbox','--disable-dev-shm-usage']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/building-editor';
 for(const mobile of [false,true]){
  const page=await browser.newPage({viewport:mobile?{width:430,height:900}:{width:1200,height:800},hasTouch:mobile,isMobile:mobile});
  try{
   const errors=[];page.on('pageerror',err=>{errors.push(err.message);console.error(err.message);});
   // Some CI Chromium builds omit the MP3 decoder. Blockly audio is not under test here.
   const silence=Buffer.alloc(60);
   silence.write('RIFF');silence.writeUInt32LE(52,4);silence.write('WAVEfmt ',8);
   silence.writeUInt32LE(16,16);silence.writeUInt16LE(1,20);silence.writeUInt16LE(1,22);
   silence.writeUInt32LE(8000,24);silence.writeUInt32LE(16000,28);silence.writeUInt16LE(2,32);
   silence.writeUInt16LE(16,34);silence.write('data',36);silence.writeUInt32LE(16,40);
   await page.route(/\/blockly\/[^?]+\.mp3(?:\?.*)?$/,route=>route.fulfill({contentType:'audio/wav',body:silence}));
   const btn=name=>page.getByRole('button',{name,exact:true});
   const run=async(code)=>{
    await btn('JavaScript').click();
    await page.getByLabel('JavaScript',{exact:true}).fill(code);
    await btn('実行').click();
   };
   await page.goto(url);
   await btn('共同ゲーム').click();
   assert(await btn('ルームで公開').isDisabled());
   await btn('閉じる').click();
   await btn('ワールド').click();
   await run('lab.gameStart(45);\nlab.gameBuild(lab.worldXYZ(31, -28, 0), 1, 3, 3);');
   await page.waitForFunction(()=>window.report?.error?.code==='limit');
   await btn('共同ゲーム').click();
   assert(await btn('ルームで公開').isDisabled(),'invalid dimensions cannot publish');
   await btn('閉じる').click();
   await run('lab.gameStart(45);\nlab.gameBuild(lab.worldXYZ(31, -28, 0), 4, 5, 3);');
   await page.waitForFunction(()=>window.report?.game?.building?.depth===5);
   assert.deepEqual(await page.evaluate(()=>window.report.game.building),{origin:{x:31,y:0,z:28},width:4,depth:5,height:3});
   await btn('ブロックに変換').click();
   for(const name of ['指定サイズの建物をたてよう','南西下の角','横（東）','奥行（北）','高さ（上）'])
    await page.getByTestId('code-lab-workspace').getByText(name,{exact:true}).first().waitFor();
   if(!mobile){
    await btn('整列').click();
    await page.screenshot({path:join(output,'course-building-block-desktop.png')});
   }
   await btn('共同ゲーム').click();
   await page.getByRole('dialog',{name:'共同ゲーム'}).getByText('4 × 5 × 3',{exact:false}).waitFor();
   const mode=page.getByLabel('遊び方');
   assert.equal(await mode.inputValue(),'coop');assert(await mode.isDisabled());
   assert(await btn('ルームで公開').isEnabled(),'building only may be published');
   const materials=page.getByRole('combobox',{name:'建築素材',exact:true});
   assert.equal(await materials.inputValue(),'gather');
   await materials.selectOption('infinite');
   await page.screenshot({path:join(output,'course-building-publish-'+(mobile?'portrait':'desktop')+'.png')});
   await btn('ルームで公開').click();
   assert.deepEqual(await page.evaluate(()=>[window.lastAction.command,window.lastAction.mode,window.lastAction.materials]),['course-publish','coop','infinite']);
   await page.evaluate(()=>window.closeCourse());
   await btn('閉じる').click();
   await run('lab.gameStart(45);\nlab.goal(lab.worldXYZ(31, -28, 0));');
   await page.waitForFunction(()=>window.report?.game?.goal&&!window.report?.game?.building);
   await btn('共同ゲーム').click();
   assert.equal(await mode.inputValue(),'race');assert(await mode.isEnabled());assert(await btn('ルームで公開').isEnabled());
   assert.deepEqual(errors,[]);
   console.log('PASS:',mobile?'portrait':'desktop','building opcode, mapped corner, dimension bounds, Blockly, co-op-only publish and classic race');
  }finally{await page.close();}
 }
}finally{await browser?.close();await vite.close();}
