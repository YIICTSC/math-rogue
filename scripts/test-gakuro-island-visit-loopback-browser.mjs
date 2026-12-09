import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {mkdir} from 'node:fs/promises';
import {build} from 'esbuild';

const contents="export * from './src/mini-games/gakuro-island/islandVisitPreview';export * from './src/mini-games/gakuro-island/islandLocalVisitSession';export {getIsland} from './src/mini-games/gakuro-island/engine';";
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
const E=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

// QA fixture ONLY. Synthetic route labels are not authentication; never deploy this server.
function makeFixture(){
 const owner=Symbol(),world=E.getIsland('fixture-host-map'),preview=E.createIslandVisitPreview(world),seats=new Map();
 let session=null,now=100;
 assert(preview);
 return function dispatch(role,op){
  if(role==='host'){
   if(op==='open'&&!session){session=E.openIslandLocalVisit(owner,preview,2,now,now+60);return {status:'open'};}
   if(op==='close'&&session){session=E.closeIslandLocalVisit(session,owner,now);return {status:'closed'};}
   if(op==='advance'){now+=61;return {status:'advanced'};}
   return {status:'blocked'};
  }
  if(!['guest-a','guest-b','guest-c'].includes(role)||!session)return {status:'blocked'};
  let seat=seats.get(role);
  if(op==='join'&&!seat){
   const out=E.joinIslandLocalVisit(session,now);session=out.session;seat=out.seat;
   if(seat)seats.set(role,seat);
  }else if(op==='disconnect'&&seat){
   session=E.disconnectIslandLocalVisit(session,seat,now,10);
  }else if(op==='reconnect'&&seat){
   session=E.reconnectIslandLocalVisit(session,seat,now);
  }else if(!['view','join'].includes(op))return {status:'blocked'};
  const map=seat?E.readIslandLocalVisit(session,seat,now):null;
  return map?{status:'view-only',map}:{status:'blocked'};
 };
}
function verifyLogic(d){
 assert.deepEqual(d('guest-a','join'),{status:'blocked'});
 assert.equal(d('host','open').status,'open');
 const result=d('guest-a','join');
 assert.equal(result.status,'view-only');
 assert.deepEqual(Object.keys(result.map),['version','access','width','height','terrain']);
 assert.equal(result.map.terrain.length,result.map.width*result.map.height);
 assert.equal(d('guest-b','join').status,'view-only');
 assert.equal(d('guest-c','join').status,'blocked');
 assert.deepEqual(d('guest-a','disconnect'),{status:'blocked'});
 assert.deepEqual(d('guest-c','join'),{status:'blocked'});
 assert.deepEqual(d('guest-a','reconnect'),result);
 assert.deepEqual(d('guest-a','edit'),{status:'blocked'});
 assert(!JSON.stringify(result).includes('fixture-host-map'));
 assert.equal(d('host','close').status,'closed');
 assert.deepEqual(d('guest-a','view'),{status:'blocked'});
 assert.deepEqual(d('guest-a','reconnect'),{status:'blocked'});
 const expiry=makeFixture();expiry('host','open');expiry('guest-a','join');expiry('host','advance');
 assert.deepEqual(expiry('guest-a','view'),{status:'blocked'});
}
verifyLogic(makeFixture());
console.log('PASS loopback fixture transitions, projection, full, close and expiry');
if(process.env.ISLAND_VISIT_PURE_ONLY!=='1'){

 const d=makeFixture();
 const html=role=>`<!doctype html><html lang="ja"><meta charset="utf-8"><title>学ロアイランド・訪問ローカル試験</title>
 <style>body{font:16px system-ui;background:#edf5ea;color:#193528;max-width:720px;margin:32px auto;padding:0 16px} button{min-height:44px;margin:4px} canvas{max-width:100%;height:auto;image-rendering:pixelated;border:1px solid #375f48}</style>
 <h1>訪問・閲覧専用のローカル試験</h1><p>合成データ。公開版・招待・認証ではありません。</p>
 <h2>${role==='host'?'ホスト（合成）':'訪問者（合成）'}</h2>
 ${role==='host'?'<button data-op="open">地形を公開する（明示許可）</button><button data-op="close">公開を取り消す</button>':
 '<button data-op="join">閲覧で入る</button><button data-op="disconnect">接続を切る</button><button data-op="reconnect">同じ席へ復帰</button><button data-op="view">閲覧を更新</button><button id="return">自分のセーブに戻る</button>'}
 <p id="status" aria-live="polite" data-state="local">未接続</p><canvas hidden width="396" height="324" aria-label="閲覧専用の島の地形"></canvas>
 <script>
 const role=${JSON.stringify(role)},status=document.querySelector('#status'),canvas=document.querySelector('canvas');
 const colors={sea:'#69adba',sand:'#f0ce80',grass:'#7bb764',bridge:'#9b7c57',river:'#498faa',plaza:'#eca977',path:'#cfa264'};
 const show=(state,message,map)=>{status.dataset.state=state;status.textContent=message;canvas.hidden=!map;
  const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);
  if(!map)return;const unit=12;canvas.width=map.width*unit;canvas.height=map.height*unit;
  map.terrain.forEach((t,i)=>{c.fillStyle=colors[t];c.fillRect(i%map.width*unit,Math.floor(i/map.width)*unit,unit,unit);});};
 document.querySelectorAll('[data-op]').forEach(button=>button.onclick=async()=>{
  const response=await fetch('/fixture/'+role+'/'+button.dataset.op,{method:'POST'});
  const {status:state,map}=await response.json();
  show(state,({'open':'許可済み','closed':'取り消しました','view-only':'地形のみ閲覧できます','blocked':'閲覧できません'})[state],map);
 });
 const back=document.querySelector('#return');
 if(back){const key='island-visit-fixture-own-slot';if(localStorage.getItem(key)===null)localStorage.setItem(key,'synthetic-visitor-slot');back.onclick=()=>show('local','自分の島に戻りました: '+localStorage.getItem(key));}
 <\/script></html>`;
 const server=createServer((req,res)=>{
  const url=req.url??'';
  res.setHeader('cache-control','no-store');
  const page=/^\/(host|guest-a|guest-b|guest-c)$/.exec(url);
  if(req.method==='GET'&&page){res.setHeader('content-type','text/html; charset=UTF-8');return res.end(html(page[1]));}
  const action=/^\/fixture\/(host|guest-a|guest-b|guest-c)\/(open|close|view|join|disconnect|reconnect)$/.exec(url);
  if(req.method==='POST'&&action){res.setHeader('content-type','application/json');return res.end(JSON.stringify(d(action[1],action[2])));}
  res.statusCode=404;res.end();
 });
 let browser,base;
 try{
  await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
  base='http://127.0.0.1:'+server.address().port;
  if(process.env.ISLAND_VISIT_HTTP_ONLY==='1'){
   const post=(role,op)=>fetch(base+'/fixture/'+role+'/'+op,{method:'POST'}).then(x=>x.json());
   assert.equal((await fetch(base+'/host')).status,200);assert.equal((await fetch(base+'/guest-a')).status,200);
   assert.equal((await post('guest-a','join')).status,'blocked');
   assert.equal((await post('host','open')).status,'open');
   const received=await post('guest-a','join');
   assert.equal(received.status,'view-only');
   assert.deepEqual(Object.keys(received.map),['version','access','width','height','terrain']);
   assert.equal((await post('guest-b','join')).status,'view-only');assert.equal((await post('guest-c','join')).status,'blocked');
   assert.deepEqual(await post('guest-a','disconnect'),{status:'blocked'});
   assert.deepEqual(await post('guest-a','reconnect'),received);
   assert.equal((await post('host','close')).status,'closed');
   assert.deepEqual(await post('guest-a','view'),{status:'blocked'});
   assert.equal((await fetch(base+'/unknown')).status,404);
   console.log('PASS actual Node HTTP loopback with synthetic host/guest paths, read-only projection, close and deny');
  }else{
  const {chromium}=await import('playwright');
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  const errors=[],external=[];
  const page=async role=>{
   const c=await browser.newContext({viewport:{width:800,height:640}});const p=await c.newPage();
   await c.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():(external.push(r.request().url()),r.abort()));
   p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/'+role);return p;
  };
  const host=await page('host'),guest=await page('guest-a');
  const tap=(p,op)=>p.locator('[data-op='+op+']').click();
  const expect=(p,state)=>p.locator('#status[data-state='+state+']').waitFor();
  await tap(guest,'join');await expect(guest,'blocked');
  await tap(host,'open');await expect(host,'open');
  await tap(guest,'join');await expect(guest,'view-only');
  await guest.locator('canvas').waitFor();assert.equal(await guest.getByText(/編集|学習|持ち物/).count(),0);
  assert.equal(d('guest-b','join').status,'view-only');assert.equal(d('guest-c','join').status,'blocked');
  if(process.env.QA_OUTPUT){await mkdir(process.env.QA_OUTPUT,{recursive:true});await guest.screenshot({path:join(process.env.QA_OUTPUT,'visit-preview-loopback.png')});}
  await tap(guest,'disconnect');await expect(guest,'blocked');
  await guest.locator('canvas').waitFor({state:'hidden'});
  await tap(guest,'reconnect');await expect(guest,'view-only');
  await tap(host,'close');await expect(host,'closed');
  await tap(guest,'view');await expect(guest,'blocked');
  await tap(guest,'reconnect');await expect(guest,'blocked');
  await guest.locator('#return').click();await expect(guest,'local');
  assert.match(await guest.locator('#status').innerText(),/synthetic-visitor-slot/);
  assert.equal(await host.evaluate(()=>localStorage.getItem('island-visit-fixture-own-slot')),null);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('PASS two isolated Chromium contexts over loopback, synthetic third slot check, local save isolation');
  }
 }finally{await browser?.close();await new Promise(ok=>server.close(ok));}
}
