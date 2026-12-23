import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {PeerServer} from 'peer';
import {chromium} from 'playwright';

// Actual assignment-link creator, student overlay, progress storage and
// WebRTC run in the browser. Learning completion transitions use a controlled
// fixture instead of depending on random math questions or a school account.
const peers=new Set();
const signaling=await new Promise(resolve=>{
  const relay=PeerServer({host:'127.0.0.1',port:0,path:'/test-study',allow_discovery:false},resolve);
  relay.on('connection',client=>peers.add(client));
  relay.on('disconnect',client=>peers.delete(client));
});
let server,browser;
const fixture=`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Creator from './src/components/AssignmentCreateScreen';
import Learner from './src/study-progress/StudyProgressLearner';
import {getAssignmentFromUrl} from './src/utils/assignmentUtils';
import {readStudyProgressInvite} from './src/study-progress/progressInvite';
import {recordStudyProgressUnit} from './src/study-progress/progressTelemetry';
import {storageService} from './src/services/storageService';

function LearnerRoute({invite,assignment}){
  const [ready,setReady]=useState(!!assignment),[percent,setPercent]=useState(0);
  const [mode,setMode]=useState('MULTIPLICATION');
  const [safe,setSafe]=useState(()=>sessionStorage.getItem('studyFixtureSafe')==='yes');
  return <><Learner invite={invite} assignmentReady={ready} percent={percent} canStartTeacherLesson={safe}/>
    <button type="button" onClick={()=>{sessionStorage.setItem('studyFixtureSafe','yes');setSafe(true);}}>対戦終了の区切りに戻る</button>
    <button type="button" onClick={()=>recordStudyProgressUnit(mode)}>問題を開く</button>
    <button type="button" onClick={()=>recordStudyProgressUnit('MATH_G1_U01')}>算数の単元を開く</button>
    <button type="button" onClick={()=>{setMode('KOKUGO_G1_U01');recordStudyProgressUnit('KOKUGO_G1_U01');}}>国語へ切り替える</button>
    <button type="button" onClick={()=>{if(ready){setReady(false);setPercent(100);}}}>課題を達成する</button>
    <button type="button" onClick={()=>storageService.saveAssignmentAnswer({
      assignmentId:ready?invite.assignmentId??undefined:undefined,mode,correct:true,pointReceipt:crypto.randomUUID(),
      question:'private smoke question',correctAnswer:'private smoke answer',selectedAnswer:'private smoke answer',
      elapsedMs:0,answeredAt:new Date().toISOString()
    })}>テスト問題を正解する</button>
    <a href="/redirect">リダイレクトする</a></>;
}

const assignment=getAssignmentFromUrl();
const invite=readStudyProgressInvite(assignment);
createRoot(document.querySelector('#root')).render(invite?<LearnerRoute invite={invite} assignment={assignment}/>:
  location.pathname==='/returned'?<p>復帰対象なし</p>:<Creator languageMode="JAPANESE" onBack={()=>{}}/>);
`;
try{
  const {outputFiles}=await build({
    stdin:{contents:fixture,resolveDir:process.cwd(),loader:'tsx'},
    outfile:'fixture.js',bundle:true,write:false,platform:'browser',
    define:{'import.meta.env':JSON.stringify({BASE_URL:'/',VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:signaling.address().port,VITE_RPG_PEER_PATH:'/test-study/',VITE_RPG_PEER_SECURE:'false'})},
    loader:{'.png':'dataurl','.webp':'dataurl','.mp3':'empty','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},
  });
  server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/redirect'){res.writeHead(302,{Location:'/returned'});return res.end();}
    if(path==='/'||path==='/returned'){
      res.setHeader('content-type','text/html; charset=utf-8');
      return res.end('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><link rel="stylesheet" href="/fixture.css"><script src="/fixture.js"></script></html>');
    }
    const file=outputFiles.find(f=>f.path.endsWith(path));
    if(!file){res.statusCode=404;return res.end();}
    res.setHeader('content-type',path.endsWith('.css')?'text/css':'application/javascript');res.end(file.contents);
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port+'/';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns']});
  const loopbackOnly=()=>{const Connection=window.RTCPeerConnection;window.RTCPeerConnection=class extends Connection{constructor(config){super({...config,iceServers:[]});}};};
  const newPage=async(mobile=false)=>{
    const page=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1366,height:768}});
    await page.addInitScript(loopbackOnly);page.setDefaultTimeout(13000);return page;
  };
  const button=(p,n)=>p.getByRole('button',{name:n,exact:true});
  const makeRoom=async(hasUnit)=>{
    const p=await newPage();await p.goto(base);
    if(hasUnit){await p.locator('.assignment-create-unit-grid button').first().click();}
    else assert(await button(p,'URLコピー').isDisabled(),'ordinary assignment still requires a unit');
    await button(p,'学習進捗確認').click();
    await button(p,'進捗確認の部屋を作る').click();
    const input=p.getByLabel(hasUnit?'児童・生徒に配る課題URL':'児童・生徒に配る進捗確認URL');
    await input.waitFor();
    const link=await input.inputValue();
    assert.equal(new URL(link).searchParams.has('assignment'),hasUnit);
    assert.match(new URL(link).searchParams.get('studyHost')??'',/^[A-Za-z0-9_-]{87}$/);
    return {p,link};
  };
  const badge=(p,n)=>p.locator('.study-progress-learner-pill').getByText('出席番号 '+n,{exact:true});
  const admit=async(p,n,name)=>{
    await p.getByLabel('出席番号',{exact:true}).selectOption(String(n));
    await p.getByLabel('参加名',{exact:true}).fill(name);
    await button(p,'参加する').click();
    await badge(p,n).waitFor();
  };
  const room=await makeRoom(true),teacher=room.p;
  const row=(p,n)=>p.getByRole('listitem',{name:'出席番号 '+n,exact:true});
  const roster=p=>p.locator('.study-progress-seat[data-filled]').evaluateAll(nodes=>nodes.map(n=>Number(n.getAttribute('aria-label').split(' ').at(-1))));
  const score=async(p,n,value)=>await row(p,n).locator('[title="スコア"] b').filter({hasText:new RegExp('^'+value+'$')}).waitFor();
  const first=await newPage();await first.goto(room.link);await admit(first,37,'緑テスト');
  await row(teacher,37).getByText('緑テスト',{exact:true}).waitFor();
  await button(first,'問題を開く').click();
  await row(teacher,37).getByText('かけ算九九',{exact:true}).waitFor();
  await score(teacher,37,0);
  await button(first,'テスト問題を正解する').click();
  await button(first,'課題を達成する').click();
  await row(teacher,37).locator('[role="progressbar"][aria-valuenow="100"]').waitFor();
  await button(first,'テスト問題を正解する').click();
  await score(teacher,37,120);
  await button(first,'国語へ切り替える').click();
  await row(teacher,37).getByText('ひらがな',{exact:true}).waitFor();
  await score(teacher,37,120);
  await button(first,'テスト問題を正解する').click();
  await score(teacher,37,130);
  assert.match(await row(teacher,37).innerText(),/正解\s*3/);

  const second=await newPage(true);await second.goto(room.link);await admit(second,2,'青テスト');
  await row(teacher,2).getByText('青テスト',{exact:true}).waitFor();
  assert.deepEqual(await roster(teacher),[2,37]);
  const collision=await newPage(true);await collision.goto(room.link);
  await collision.getByLabel('出席番号',{exact:true}).selectOption('37');
  await collision.getByLabel('参加名',{exact:true}).fill('黄テスト');
  await button(collision,'参加する').click();
  await collision.getByRole('alert').filter({hasText:'この出席番号は使用中です'}).waitFor();
  assert.match(await row(teacher,37).innerText(),/緑テスト/);
  await admit(collision,40,'黄テスト');
  await row(teacher,40).getByText('黄テスト',{exact:true}).waitFor();
  await teacher.getByLabel('表示順',{exact:true}).selectOption('score');
  assert.deepEqual(await roster(teacher),[37,2,40],'score descending, attendance breaks ties');
  const allNumbers=await teacher.locator('.sp-seat-id').allTextContents();
  assert.deepEqual(allNumbers.slice(0,5),['37番','2番','40番','1番','3番'],'empty rows are below all participants');
  await button(collision,'テスト問題を正解する').click();
  await score(teacher,40,10);
  assert.deepEqual(await roster(teacher),[37,40,2],'score sorting updates immediately');
  for(const p of [first,second,collision]){
    assert(!/(緑テスト|青テスト|黄テスト|private smoke)/.test(await p.locator('body').innerText()));
    assert.equal(await p.locator('.study-progress-grid').count(),0);
  }

  await first.getByRole('link',{name:'リダイレクトする',exact:true}).click();
  await first.waitForURL(base+'returned');await badge(first,37).waitFor();
  await row(teacher,37).getByText('緑テスト',{exact:true}).waitFor();
  await row(teacher,37).getByText('ひらがな',{exact:true}).waitFor();
  await score(teacher,37,130);
  await first.reload();await badge(first,37).waitFor();await score(teacher,37,130);

  await button(teacher,'全体を映す').click();
  assert.equal(await teacher.locator('.sp-display-name').count(),0);
  assert.deepEqual(await roster(teacher),[37,40,2],'projector keeps selected score order');
  await button(teacher,'投影を終了').click();
  await teacher.getByLabel('表示順',{exact:true}).selectOption('attendance');
  assert.deepEqual(await roster(teacher),[2,37,40]);

  const open=await makeRoom(false);
  await first.goto(open.link);
  const newRoomNumber=first.getByLabel('出席番号',{exact:true});
  await newRoomNumber.waitFor();
  assert.equal(await newRoomNumber.inputValue(),'','new explicit room does not reuse previous consent');
  await admit(first,7,'別室テスト');
  await button(first,'算数の単元を開く').click();
  await row(open.p,7).getByText('かずとすうじ（10までの かず）',{exact:true}).waitFor();
  await score(open.p,7,0);
  await button(first,'テスト問題を正解する').click();await score(open.p,7,10);
  await button(first,'進捗共有を確認').click();
  await button(first,'共有を終了').click();
  await button(first,'共有を終了する').click();
  await first.goto(base+'redirect');await first.waitForURL(base+'returned');
  await first.getByText('復帰対象なし',{exact:true}).waitFor();

  await button(teacher,'部屋を終了').click();
  await button(teacher,'結果を消去して終了').click();
  await second.getByText('先生が部屋を終了しました。',{exact:true}).waitFor();
  await second.goto(base+'redirect');await second.waitForURL(base+'returned');
  await second.getByText('復帰対象なし',{exact:true}).waitFor();
  const classroom=await makeRoom(false),t=classroom.p,d1=await newPage(),d2=await newPage(true),old=await newPage(true);
  await d1.goto(classroom.link);await admit(d1,18,'一番目');
  await d2.goto(classroom.link);await admit(d2,3,'二番目');
  await old.addInitScript(code=>{
    if(sessionStorage.getItem('studyTestLegacy'))return;
    sessionStorage.setItem('studyTestLegacy','yes');
    sessionStorage.setItem('gakuro-study-progress-active:v1',JSON.stringify({invite:{code,assignmentId:null},displayName:'以前の参加者',attendanceNumber:9,snapshot:{unit:'未着手',correct:0,gameProgress:0}}));
  },new URL(classroom.link).searchParams.get('studyProgress'));
  await old.goto(classroom.link);await badge(old,9).waitFor();
  await row(t,9).getByText('以前の参加者',{exact:true}).waitFor();
  assert.equal(await button(t,'出席番号 9 の単元を変更').count(),0,'old progress-only consent stays read-only');
  const choose=async (target,id)=>{
    const label=target==='all'?'全体の単元を変更':'出席番号 '+target+' の単元を変更';
    await button(t,target==='all'?'全体の単元変更':label).click();
    const picker=t.getByRole('dialog',{name:label,exact:true});
    await picker.getByLabel('教科',{exact:true}).selectOption('MATH');
    await picker.getByLabel('単元',{exact:true}).selectOption(id);
    await button(picker,'適用する').click();
  };
  const lesson=p=>p.locator('[data-classroom-unit]');
  const question=p=>lesson(p).locator('.basic-challenge-question h3');
  const correct=async(p,product)=>{
    const text=await question(p).innerText(),n=text.match(/[0-9]+/g)?.map(Number);
    assert(n?.length===2&& (product?/[×x*]/:/[+＋]/).test(text),'actual question reflects the selected unit: '+text);
    await button(lesson(p),String(product?n[0]*n[1]:n[0]+n[1])).click();
  };
  await choose(18,'MATH:0:MULTIPLICATION');
  assert.equal(await row(t,18).getAttribute('data-unit-state'),'pending');
  assert.equal(await lesson(d1).count(),0,'wait for safe point');
  assert.equal(await lesson(d2).count(),0,'individual classroom command does not affect another attendee');
  await button(d1,'対戦終了の区切りに戻る').click();
  await question(d1).waitFor();
  await t.locator('.study-progress-seat[data-unit-state=opened][aria-label="出席番号 18"]').waitFor();
  const prior=await question(d1).innerText();assert.match(prior,/[×x*]/);
  await choose('all','MATH:0:ADDITION');
  await t.locator('.study-progress-seat[data-unit-state=pending][aria-label="出席番号 18"]').waitFor();
  assert.equal(await question(d1).innerText(),prior,'the open problem remains until answered');
  await correct(d1,true);
  await d1.locator('[data-classroom-unit="MATH:0:ADDITION"] .basic-challenge-question h3').waitFor();
  await score(t,18,10);
  await correct(d1,false);
  await t.locator('.study-progress-seat[data-unit-state=answered][aria-label="出席番号 18"]').waitFor();
  await score(t,18,20);
  assert.equal(await lesson(d2).count(),0);
  await button(d2,'対戦終了の区切りに戻る').click();
  await question(d2).waitFor();assert.match(await question(d2).innerText(),/[+＋]/);
  assert.equal(await lesson(old).count(),0);
  await d1.goto(base+'redirect');await d1.waitForURL(base+'returned');
  await d1.locator('[data-classroom-unit="MATH:0:ADDITION"] .basic-challenge-question h3').waitFor();
  await score(t,18,20);
  await button(t,'全体を映す').click();assert.equal(await t.locator('.sp-display-name').count(),0);
  assert.equal(await button(t,'全体の単元変更').count(),0);await button(t,'投影を終了').click();
  await button(d1,'進捗共有・退出').click();
  await button(d1,'共有を終了').click();await button(d1,'共有を終了する').click();
  assert.equal(await lesson(d1).count(),0,'share exit ends forced lesson');
  await score(t,18,20);
  await button(t,'部屋を終了').click();await button(t,'結果を消去して終了').click();
  await d2.locator('.study-progress-learner-pill').getByText('先生が部屋を終了しました。',{exact:true}).waitFor();
  assert.equal(await lesson(d2).count(),0);
  console.log('PASS real RTC, teacher/learner entry, consenting private+whole room, safe boundary, real arithmetic, totals, redirect, projection, exit');
}finally{
  await browser?.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  for(const client of peers)client.getSocket()?.terminate();
  await new Promise(resolve=>signaling.close(resolve));
}
// PeerServer retains housekeeping timers after the test-owned HTTP server closes.
process.exit(0);
