import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdir,mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {setTimeout as delay} from 'node:timers/promises';

const serverScript=fileURLToPath(new URL('./fixtures/island-gift-ui/server.mjs',import.meta.url));
const dir=await mkdtemp(join(tmpdir(),'island-gift-lab-')),ledger=join(dir,'ledger.json');
const out=process.env.QA_OUTPUT;
if(out)await mkdir(out,{recursive:true});
const secret={host:randomBytes(16).toString('hex').toUpperCase(),guest:randomBytes(16).toString('hex').toUpperCase()};
const issue=[];
let proc,browser,origin,port=0,starts=0;
const trustedHostState='safe-host-original',trustedGuestState='safe-guest-original';
const guardKey='gakuro-island-save-v1';
const pendingKey='island-gift-lab:operation:v1';
async function start(fault=false){
 const child=spawn(process.execPath,[serverScript,dir,String(port)],{stdio:['ignore','pipe','pipe'],env:{...process.env,
  ISLAND_GIFT_BROWSER_ENABLE:'1',ISLAND_GIFT_BROWSER_HOST:secret.host,ISLAND_GIFT_BROWSER_GUEST:secret.guest,
  ISLAND_GIFT_BROWSER_LOSE_ONE_ACCEPT:fault?'1':'0'}});
 const done=new Promise(ok=>child.once('exit',(code,signal)=>ok({code,signal})));
 const lines=createInterface({input:child.stdout});
 proc={child,done,lines};
 const started=await Promise.race([
  new Promise(ok=>lines.once('line',line=>ok(JSON.parse(line)))),
  done.then(x=>{throw Error('Browser gift lab start failed: '+x.code);}),
  delay(7000,undefined,{ref:false}).then(()=>{throw Error('Browser gift lab startup timeout');}),
 ]);
 origin=started.origin;const addr=new URL(origin);assert.equal(addr.hostname,'127.0.0.1');
 if(port)assert.equal(Number(addr.port),port);else port=Number(addr.port);
 starts++;
}
async function stop(){
 if(!proc)return;
 const {child,done,lines}=proc;proc=null;
 if(child.exitCode===null&&child.signalCode===null)child.kill('SIGTERM');
 const r=await Promise.race([done,delay(7000,null,{ref:false})]);lines.close();
 assert.deepEqual(r,{code:0,signal:null});
 await assert.rejects(fetch(origin+'/gift-lab/',{signal:AbortSignal.timeout(1000)}));
}
const waitFor=(test,...args)=>test.waitFor(...args);
const auth=(p,phrase)=>p.getByLabel('試験招待コード').fill(phrase);
const btn=(p,label)=>p.getByRole('button',{name:label,exact:true});
const room=(p)=>p.locator('#room');
const active=(p,what,data)=>p.locator('#'+what+' li[data-item="'+data+'"][data-status="offered"]');
const owned=(p,id)=>p.locator('#held li[data-item="'+id+'"]');
const verify=async fn=>{await fn();};
const shot=async(p,name)=>{if(out)await p.screenshot({path:join(out,name+'.png'),animations:'disabled'});};
async function enter(p,role){
 await auth(p,secret[role]);await btn(p,'試験に入る').click();
 await waitFor(room(p),{state:'visible'});
 assert.equal(await p.locator('#role').innerText(),role==='host'?'ホストの試験画面':'ゲストの試験画面');
 assert.equal(await p.getByLabel('試験招待コード').inputValue(),'');
}
async function decision(p,title,button){
 const dialog=p.getByRole('dialog',{name:title});await dialog.waitFor();
 const d=btn(dialog,button);await d.click();await dialog.waitFor({state:'hidden'});
}
async function offer(p,id){
 await p.locator('#pick').selectOption(id);
 await btn(p,'相手に提示する').click();
 await decision(p,'相手に提示しますか？','相手に提示する');
 await waitFor(active(p,'sent',id));
}
try{
 await start(true);
 assert.equal((await fetch(origin+'/gift-lab/state')).status,403);
 assert.equal((await fetch(origin+'/')).status,404);
 browser=await chromium.launch({args:['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
 const mobile={viewport:{width:390,height:844},hasTouch:true,locale:'ja-JP'};
 const hostContext=await browser.newContext(mobile),guestContext=await browser.newContext(mobile);
 for(const ctx of [hostContext,guestContext]){
  await ctx.route('**/*',async route=>await (new URL(route.request().url()).origin===origin?route.continue():route.abort()));
 }
 const host=await hostContext.newPage(),guest=await guestContext.newPage();
 for(const p of [host,guest])p.on('pageerror',e=>issue.push(String(e)));
 for(const [p,guard] of [[host,trustedHostState],[guest,trustedGuestState]]){
  await p.goto(origin+'/gift-lab/');
  await p.evaluate(([key,value])=>localStorage.setItem(key,value),[guardKey,guard]);
 }
 await auth(guest,'00000000000000000000000000000000');await btn(guest,'試験に入る').click();
 await guest.getByRole('status').getByText('その試験コードでは入れません。').waitFor();assert(!await room(guest).isVisible());
 await Promise.all([enter(host,'host'),enter(guest,'guest')]);
 const shell='paper-shell',leaf='foam-leaf',star='chalk-star';
 assert.equal(await owned(host,shell).count(),1);assert.equal(await owned(host,leaf).count(),1);
 assert.equal(await owned(guest,star).count(),1);assert.equal(await owned(guest,shell).count(),0);
 await offer(host,shell);
 const first=active(guest,'incoming',shell);await first.waitFor();
 assert.equal(await owned(host,shell).count(),1);assert.equal(await owned(guest,shell).count(),0);
 await shot(guest,'gift-guest-before');
 const accept=btn(first,'受け取る');
 await accept.click();
 await decision(guest,'受け取りますか？','戻る');
 assert.equal(await owned(host,shell).count(),1);
 await accept.click();
 await decision(guest,'受け取りますか？','受け取りを承認');
 const warning=guest.locator('#uncertain');
 await warning.waitFor();
 const committed=await readFile(ledger,'utf8');
 assert.equal(JSON.parse(committed).owners[shell],'b');
 const original=await guest.evaluate(k=>sessionStorage.getItem(k),pendingKey);
 assert(original&&JSON.parse(original).type==='accept');
 // Stop an actual HTTP process; keep the two anonymous browser contexts in place.
 const firstOrigin=origin;
 await stop();await start();assert.equal(origin,firstOrigin);
 await Promise.all([guest.reload(),host.reload()]);
 await warning.waitFor();await owned(guest,shell).waitFor();
 assert.equal(await guest.evaluate(k=>sessionStorage.getItem(k),pendingKey),original);
 await btn(guest,'同じ操作を再確認').click();
 await warning.waitFor({state:'hidden'});
 await guest.getByRole('status').getByText('受け取りました。持ち物を確認できます。').waitFor();
 assert.equal(await owned(guest,shell).count(),1);
 await owned(host,shell).waitFor({state:'detached'});
 assert.equal(await readFile(ledger,'utf8'),committed);
 assert.equal(await guest.evaluate(k=>sessionStorage.getItem(k),pendingKey),null);
 await shot(guest,'gift-guest-after');
 console.log('PASS two isolated role screens, explicit acceptance, real lost response/restart and idempotent retry');
 await offer(host,leaf);
 const received=active(guest,'incoming',leaf);await received.waitFor();
 await guest.setViewportSize({width:320,height:568});
 const decline=btn(received,'見送る');const rect=await decline.boundingBox();
 assert(rect&&rect.height>=44);assert(await guest.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await decline.click();await decision(guest,'受け取りを見送りますか？','見送る');
 await host.locator('#sent li[data-item="foam-leaf"][data-status="declined"]').waitFor();
 assert.equal(await owned(host,leaf).count(),1);assert.equal(await owned(guest,leaf).count(),0);
 await offer(host,leaf);await received.waitFor();
 // Open a real receive dialog before the other party withdraws, then confirm after withdrawal.
 await btn(received,'受け取る').click();await guest.getByRole('dialog',{name:'受け取りますか？'}).waitFor();
 await btn(host,'退出する').click();await decision(host,'試験から退出しますか？','退出する');
 assert.equal(await host.evaluate(()=>sessionStorage.getItem('island-gift-lab:key:v1')),null);
 await host.locator('#join').waitFor();
 const waiting=JSON.parse(await readFile(ledger,'utf8'));
 assert.equal(Object.values(waiting.offers).filter(o=>o.item===leaf&&o.status==='offered').length,1);
 await enter(host,'host');await active(host,'sent',leaf).waitFor();
 await btn(active(host,'sent',leaf),'提示を取り消す').click();
 await decision(host,'提示を取り消しますか？','提示を取り消す');
 await host.locator('#sent li[data-item="foam-leaf"][data-status="canceled"]').waitFor();
 await decision(guest,'受け取りますか？','受け取りを承認');
 await guest.getByRole('status').getByText('このおみやげは既に処理されました。').waitFor();
 assert.equal(await owned(host,leaf).count(),1);assert.equal(await owned(guest,leaf).count(),0);
 assert.equal(await host.evaluate(k=>localStorage.getItem(k),guardKey),trustedHostState);
 assert.equal(await guest.evaluate(k=>localStorage.getItem(k),guardKey),trustedGuestState);
 assert.deepEqual(issue,[]);
 console.log('PASS mobile refusal, exit preserves unaccepted offer, re-entry and withdrawal fence an open stale dialog; ordinary storage unchanged');
 console.log('ISLAND_GIFT_BROWSER_PROOF '+JSON.stringify({anonymousContexts:2,phoneWidths:[390,320],minTouch44:true,serverProcesses:starts,atomicAcceptanceNoDuplicate:true,
  explicitConfirmation:true,exitAndWithdrawal:true,noGameSaveMutation:true,noGameIntegration:true,browserErrors:issue.length}));
}finally{await browser?.close();try{await stop();}finally{await rm(dir,{recursive:true,force:true});}}
