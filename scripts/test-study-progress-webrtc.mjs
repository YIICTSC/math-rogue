import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import {PeerServer} from 'peer';
import {chromium} from 'playwright';

// Use an isolated signaling server and real browser WebRTC data channels, not
// a remote class or an impersonation of real learners.
const peers=new Set();
const signaling=await new Promise(resolve=>{
  const relay=PeerServer({host:'127.0.0.1',port:0,path:'/test-study',allow_discovery:false},resolve);
  relay.on('connection',client=>peers.add(client));
  relay.on('disconnect',client=>peers.delete(client));
});
const peerPort=signaling.address().port;
let server,browser;
const fixture=`
import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Host from './src/study-progress/StudyProgressHostPanel';
import Learner from './src/study-progress/StudyProgressLearner';
import {readStudyProgressInvite} from './src/study-progress/progressInvite';
import {recordStudyProgressAnswer} from './src/study-progress/progressTelemetry';

function LearnerRoute({invite}){
  const [percent,setPercent]=useState(12);
  return <><Learner invite={invite} assignmentReady={true} percent={percent}/>
    <button type="button" onClick={()=>{
      recordStudyProgressAnswer({assignmentId:'class-test',mode:'ASSIGNMENT_CUSTOM',correct:true,problemId:'smoke',pointReceipt:'r1'});
      setPercent(73);
    }}>テスト問題を正解する</button></>;
}

const invite=readStudyProgressInvite({id:'class-test'});
createRoot(document.querySelector('#root')).render(invite?<LearnerRoute invite={invite}/>:
  <Host assignmentUrl={location.origin+'/?assignment=synthetic-class'} allowedUnits={['オリジナル問題']} onClose={()=>{}}/>);
`;
try{
  const {outputFiles}=await build({
    stdin:{contents:fixture,resolveDir:process.cwd(),loader:'tsx'},
    outfile:'fixture.js',bundle:true,write:false,platform:'browser',
    define:{'import.meta.env':JSON.stringify({VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:peerPort,VITE_RPG_PEER_PATH:'/test-study/',VITE_RPG_PEER_SECURE:'false'})},
  });
  server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/'){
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
  const teacher=await browser.newPage({viewport:{width:1366,height:768}});
  const loopbackOnly=()=>{const Connection=window.RTCPeerConnection;window.RTCPeerConnection=class extends Connection{constructor(config){super({...config,iceServers:[]});}};};
  await teacher.addInitScript(loopbackOnly);
  teacher.setDefaultTimeout(16000);
  await teacher.goto(base);
  await teacher.getByRole('button',{name:'進捗確認の部屋を作る',exact:true}).click();
  const href=teacher.getByLabel('児童・生徒に配る課題URL');
  await href.waitFor();
  const link=await href.inputValue();
  assert.equal(new URL(link).searchParams.get('assignment'),'synthetic-class');
  const row=n=>teacher.getByRole('listitem',{name:'出席番号 '+n,exact:true});
  const admit=async(p,n,name)=>{
    await p.getByLabel('出席番号',{exact:true}).selectOption(String(n));
    await p.getByLabel('参加名',{exact:true}).fill(name);
    await p.getByRole('button',{name:'参加する',exact:true}).click();
  };
  const student=async({mobile=false}={})=>{
    const page=await browser.newPage(mobile?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{});
    await page.addInitScript(loopbackOnly);page.setDefaultTimeout(16000);await page.goto(link);return page;
  };
  const first=await student();
  await admit(first,37,'緑テスト');
  await first.getByText('出席番号 37',{exact:true}).waitFor();
  await row(37).getByText('緑テスト',{exact:true}).waitFor();
  await first.getByRole('button',{name:'テスト問題を正解する',exact:true}).click();
  await row(37).locator('[role="progressbar"][aria-valuenow="73"]').waitFor();
  assert.match(await row(37).innerText(),/正解\s*1/);
  const second=await student({mobile:true});
  await admit(second,2,'青テスト');
  await second.getByText('出席番号 2',{exact:true}).waitFor();
  await row(2).getByText('青テスト',{exact:true}).waitFor();
  assert.deepEqual(await teacher.locator('.study-progress-seat[data-filled]').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('aria-label'))),['出席番号 2','出席番号 37']);
  const collision=await student({mobile:true});
  await admit(collision,37,'黄テスト');
  await collision.getByRole('alert').filter({hasText:'この出席番号は使用中です'}).waitFor();
  assert.match(await row(37).innerText(),/緑テスト/);
  assert(!await teacher.getByText('黄テスト',{exact:true}).count());
  await admit(collision,40,'黄テスト');
  await collision.getByText('出席番号 40',{exact:true}).waitFor();
  await row(40).getByText('黄テスト',{exact:true}).waitFor();
  for(const p of [first,second,collision]){
    const body=await p.locator('body').innerText();
    assert(!body.includes('緑テスト')&&!body.includes('青テスト')&&!body.includes('黄テスト'),'guest never receives a roster');
    assert.equal(await p.locator('.study-progress-grid').count(),0);
  }
  await first.reload();
  assert.equal(await first.getByLabel('出席番号',{exact:true}).inputValue(),'37','selected number persisted only for this room/tab');
  await first.getByLabel('参加名',{exact:true}).fill('緑テスト');
  await first.getByRole('button',{name:'参加する',exact:true}).click();
  await first.getByText('出席番号 37',{exact:true}).waitFor();
  await row(37).locator('[role="progressbar"][aria-valuenow="73"]').waitFor();
  assert.match(await row(37).innerText(),/正解\s*1/);
  await teacher.getByRole('button',{name:'全体を映す',exact:true}).click();
  assert.equal(await teacher.locator('.sp-display-name').count(),0);
  assert.deepEqual(await teacher.locator('.study-progress-seat[data-filled]').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('aria-label'))),['出席番号 2','出席番号 37','出席番号 40']);
  console.log('PASS actual teacher invite + PeerJS/WebRTC, numeric order (37→2→40), duplicate correction, mobile, same-tab reload/counters and projection');
}finally{
  await browser?.close();
  if(server)await new Promise(resolve=>server.close(resolve));
  for(const client of peers)client.getSocket()?.terminate();
  await new Promise(resolve=>signaling.close(resolve));
}


// PeerServer retains housekeeping timers after the test-owned HTTP server closes.
process.exit(0);
