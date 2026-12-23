import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {chromium} from 'playwright';

const fixture=`
import React from 'react';
import {createRoot} from 'react-dom/client';
import Host from './src/study-progress/StudyProgressHostPanel';
import Learner from './src/study-progress/StudyProgressLearner';
const props={code:'abcdef0123456789abcdef0123456789',assignmentId:'demo-class'};
createRoot(document.querySelector('#root')).render(location.search.includes('learner')?
 <Learner invite={props} assignmentReady={true} percent={55}/>:
 <Host assignmentUrl={location.origin+'/?assignment=fictional'} allowedUnits={['分数のたし算','学習問題','オリジナル問題']} onClose={()=>{window.closedFromFixture=true;}}/>);
`;
const fake=`
export const MAX_STUDY_PROGRESS_PARTICIPANTS=40;
export const buildStudyProgressInvite=(href,code)=>href+'&studyProgress='+code;
export async function createStudyProgressHost({onUpdate,onStatus}){
  const rows=Array.from({length:40},(_,i)=>{
    const attendanceNumber=(i*17)%40+1;
    return {attendanceNumber,displayName:'そら組'+attendanceNumber,unit:i===4?'他の参加者に投影してはいけない値':'分数のたし算',correct:i%17,gameProgress:(i*13)%101,score:(i%17)*10+(i*13)%101,connected:i%9!==0};
  });
  onUpdate(rows);onStatus('connected');return {code:'abcdef0123456789abcdef0123456789',close(){onUpdate([]);}};
}
export function joinStudyProgressRoom(code,{displayName,attendanceNumber,onResume,onStatus}){
  window.nameSharedWithTeacher=displayName;window.selectedAttendance=attendanceNumber;
  setTimeout(()=>{onResume({attendanceNumber,correct:2,gameProgress:10});onStatus('connected');},0);
  return {report(value){window.sentToTeacher=value;return true;},close(){window.left=true;}};
}
`;
const {outputFiles}=await build({stdin:{contents:fixture,resolveDir:process.cwd(),loader:'tsx'},outfile:'fixture.js',bundle:true,write:false,platform:'browser',
 plugins:[{name:'classroom-fixture',setup(b){
   b.onLoad({filter:/progressRoom\.ts$/},()=>({contents:fake,loader:'ts'}));
 }}]});
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/'){res.setHeader('content-type','text/html; charset=utf-8');return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/fixture.css"><script src="/fixture.js"></script></html>');}
  const file=outputFiles.find(f=>f.path.endsWith(path));if(!file){res.statusCode=404;return res.end();}
  res.setHeader('content-type',path.endsWith('.css')?'text/css':'application/javascript');res.end(file.contents);
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[1366,768],[1024,600],[390,844],[320,568],[568,320]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000,reducedMotion:'reduce'});
  p.on('pageerror',e=>console.error(e));p.setDefaultTimeout(9000);await p.goto(base);await p.getByRole('button',{name:'進捗確認の部屋を作る',exact:true}).click();
  await p.getByText('そら組1',{exact:true}).waitFor();
  const expectedNumbers=Array.from({length:40},(_,i)=>(i+1)+'番');
  assert.deepEqual(await p.locator('.sp-seat-id').allTextContents(),expectedNumbers,'numeric attendance display order');
  assert.deepEqual(await p.locator('.sp-display-name').allTextContents(),Array.from({length:40},(_,i)=>'そら組'+(i+1)),'names follow attendance numbers, not arrival order');
  assert.equal(await p.getByText('席01',{exact:true}).count(),0);
  await p.getByRole('button',{name:'参加名を非表示',exact:true}).click();
  assert.equal(await p.locator('.sp-display-name').count(),0);
  await p.getByRole('button',{name:'参加名を表示',exact:true}).click();
  await p.getByRole('button',{name:'全体を映す',exact:true}).click();
  await p.locator('[data-study-progress-host][data-projection]').waitFor();
  assert.equal(await p.getByRole('listitem').count(),40);
  assert.equal(await p.locator('.sp-display-name').count(),0,'projection defaults to no names');
  const order=p.getByLabel('表示順',{exact:true});
  assert.equal(await order.inputValue(),'attendance');
  await order.selectOption('score');
  const scores=Array.from({length:40},(_,i)=>({number:(i*17)%40+1,value:(i%17)*10+(i*13)%101}));
  assert.deepEqual(await p.locator('.sp-seat-id').allTextContents(),scores.sort((a,b)=>b.value-a.value||a.number-b.number).map(r=>r.number+'番'));
  await p.getByRole('button',{name:'ライトモードに切り替える',exact:true}).click();
  assert.equal(await p.locator('[data-study-progress-host]').getAttribute('data-theme'),'light');
  await p.getByRole('button',{name:'参加名を表示',exact:true}).click();
  assert.equal(await p.locator('.sp-display-name').count(),40);
  assert.equal(await p.getByText('他の参加者に投影してはいけない値',{exact:true}).count(),0);
  assert.equal(await p.getByLabel('児童・生徒に配る課題URL').count(),0);
  const bounds=await p.locator('.study-progress-seat').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom,r.height,n.scrollHeight,n.clientHeight];}));
  const view=await p.evaluate(()=>[innerWidth,innerHeight]);
  for(const [x,y,r,b,h,scroll,client] of bounds)assert(x>=0&&y>=0&&r<=view[0]+1&&b<=view[1]+1&&h>=28&&scroll<=client+1,JSON.stringify({width,height,x,y,r,b,h,scroll,client,view}));
  assert(await p.getByRole('progressbar').count()===40);
  if(process.env.STUDY_SHOTS&&width===1366)await p.screenshot({path:process.env.STUDY_SHOTS+'/study-progress-40-light-names.png'});
  await p.getByRole('button',{name:'ダークモードに切り替える',exact:true}).click();
  await p.getByRole('button',{name:'投影を終了',exact:true}).click();
  assert.equal(await p.locator('.sp-display-name').count(),0,'exiting projection keeps names hidden');
  await p.getByRole('button',{name:'全体を映す',exact:true}).click();
  assert.equal(await p.locator('.sp-display-name').count(),0,'projection resets each time');
  if(process.env.STUDY_SHOTS&&width===1366)await p.screenshot({path:process.env.STUDY_SHOTS+'/study-progress-40-dark-hidden.png'});
  await p.getByRole('button',{name:'投影を終了',exact:true}).click();
  assert.match(await p.getByLabel('児童・生徒に配る課題URL').inputValue(),/assignment=fictional.*studyProgress/);
  await p.getByRole('button',{name:'部屋を終了',exact:true}).click();
  await p.getByRole('button',{name:'結果を消去して終了',exact:true}).click();
  assert(await p.evaluate(()=>window.closedFromFixture===true));await p.close();
 }
 const learner=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});learner.setDefaultTimeout(9000);await learner.goto(base+'?learner=1');
 assert.equal(await learner.evaluate(()=>window.sentToTeacher),undefined);
 assert(await learner.getByRole('button',{name:'参加する',exact:true}).isDisabled());
 await learner.getByRole('button',{name:'ライトモードに切り替える',exact:true}).click();
 const attendance=learner.getByLabel('出席番号',{exact:true});
 assert.equal(await attendance.inputValue(),'');
 assert.deepEqual(await attendance.locator('option').evaluateAll(options=>options.map(o=>o.value)),['',...Array.from({length:40},(_,i)=>String(i+1))]);
 await learner.getByLabel('参加名',{exact:true}).fill('  ほし組  ');
 assert(await learner.getByRole('button',{name:'参加する',exact:true}).isDisabled());
 await attendance.selectOption('3');
 await learner.getByRole('button',{name:'参加する',exact:true}).click();
 assert.equal(await learner.evaluate(()=>window.selectedAttendance),3);
 assert.equal(await learner.evaluate(()=>window.nameSharedWithTeacher),'ほし組');
 await learner.getByText('出席番号 3',{exact:true}).waitFor();
 await learner.waitForFunction(()=>window.sentToTeacher?.gameProgress===55);
 assert.equal(await learner.locator('.study-progress-grid').count(),0);
 assert.equal(await learner.evaluate(()=>window.sentToTeacher.correct),2);
 await learner.getByRole('button',{name:'進捗共有を確認'}).click();
 await learner.getByRole('button',{name:'共有を終了',exact:true}).click();
 await learner.getByRole('button',{name:'共有を終了する',exact:true}).click();
 assert(await learner.evaluate(()=>window.left));
 console.log('PASS classroom projection, 40 attendance/score sorted tiles in five screen sizes, allowlist, consent, display names, privacy defaults, both themes and leave');
}finally{await browser.close();server.close();}
