import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import {createIslandGiftLab,ISLAND_GIFT_LAB_TTL_MS,ISLAND_LAB_ITEMS} from './fixtures/island-gift-lab-ledger.mjs';

const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
if(process.argv[2]==='--serve'){
 // Test route only: this mode is spawned exclusively by the proof below.
 assert.equal(process.env.ISLAND_GIFT_ENABLE_FIXTURE,'1');
 const [directory]=process.argv.slice(3);
 const a=process.env.ISLAND_GIFT_CREDENTIAL_A,b=process.env.ISLAND_GIFT_CREDENTIAL_B;
 assert(/^[a-f0-9]{32}$/.test(a)&&/^[a-f0-9]{32}$/.test(b)&&a!==b);
 let failOnce=process.env.ISLAND_GIFT_FAIL_BEFORE_RENAME==='1';
 const ledger=await createIslandGiftLab({enabled:true,directory,beforePublish(){
  if(failOnce){failOnce=false;throw Error('isolated fixture write failure before rename');}
 }});
 const server=createServer(async(req,res)=>{
  const actor=req.headers.authorization==='Bearer '+a?'a':req.headers.authorization==='Bearer '+b?'b':null;
  const send=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
  if(req.socket.remoteAddress!=='127.0.0.1'||!actor){send(403,{status:'not-authorized'});return;}
  try{
   if(req.method==='GET'&&req.url==='/lab/gift/state'){send(200,await ledger.view(actor));return;}
   if(req.method!=='POST'||req.url!=='/lab/gift/command'){send(404,{status:'not-found'});return;}
   let body='';
   for await(const bytes of req){body+=bytes.toString();if(body.length>1024){send(400,{status:'invalid-command'});return;}}
   let c;try{c=JSON.parse(body);}catch{send(400,{status:'invalid-command'});return;}
   const receipt=await ledger.apply(actor,c);
   if(process.env.ISLAND_GIFT_DROP_ACCEPT_RESPONSE==='1'&&receipt.status==='accepted'){res.destroy();return;}
   send(200,receipt);
  }catch{send(503,{status:'storage-unavailable'});}
 });
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok);});
 console.log(JSON.stringify({port:server.address().port}));
 process.once('SIGTERM',()=>{server.close(async()=>{await ledger.close();process.exitCode=0;});server.closeAllConnections();});
}else{
 const directory=await mkdtemp(join(tmpdir(),'island-gift-lab-'));
 const corrupt=await mkdtemp(join(tmpdir(),'island-gift-lab-'));
 const persisted=join(directory,'ledger.json'),getDisk=()=>readFile(persisted,'utf8');
 const credentials={a:randomBytes(16).toString('hex'),b:randomBytes(16).toString('hex')};
 let processFixture,startCount=0;
 const marks=[];
 const stage=(name)=>{marks.push(name);console.log('PASS '+name);};
 async function start(flags={}){
  assert(!processFixture);
  const child=spawn(process.execPath,[fileURLToPath(import.meta.url),'--serve',directory],{
   env:{...process.env,ISLAND_GIFT_ENABLE_FIXTURE:'1',ISLAND_GIFT_CREDENTIAL_A:credentials.a,
    ISLAND_GIFT_CREDENTIAL_B:credentials.b,ISLAND_GIFT_FAIL_BEFORE_RENAME:'0',ISLAND_GIFT_DROP_ACCEPT_RESPONSE:'0',...flags},
   stdio:['ignore','pipe','pipe'],
  });
  const lines=createInterface({input:child.stdout});let startup;
  const done=new Promise(ok=>child.once('exit',(code,signal)=>ok({code,signal})));
  processFixture={child,done,lines};
  try{
   const firstLine=new Promise(ok=>lines.once('line',l=>ok(JSON.parse(l))));
   const failed=done.then(()=>{throw Error('Fixture server exited before readiness');});
   startup=await Promise.race([firstLine,failed,new Promise((_,no)=>{setTimeout(()=>no(Error('Fixture readiness timed out')),6000).unref();})]);
  }catch(e){await stop();throw e;}
  startCount++;
  assert(Number.isSafeInteger(startup.port)&&startup.port>0);
  processFixture.origin='http://127.0.0.1:'+startup.port;
 }
 async function stop(){
  if(!processFixture)return;
  const {child,done,lines,origin}=processFixture;
  processFixture=null;
  if(child.exitCode===null&&child.signalCode===null)child.kill('SIGTERM');
  const ended=await Promise.race([done,new Promise((_,no)=>{setTimeout(()=>no(Error('Fixture shutdown timed out')),6000).unref();})]);
  lines.close();assert.deepEqual(ended,{code:0,signal:null});
  if(origin)await assert.rejects(fetch(origin+'/lab/gift/state',{signal:AbortSignal.timeout(1000)}));
 }
 async function request(actor,body){
  const headers={};if(actor)headers.Authorization='Bearer '+credentials[actor];
  if(body)headers['Content-Type']='application/json';
  const response=await fetch(processFixture.origin+'/lab/gift/'+(body?'command':'state'),
   {method:body?'POST':'GET',headers,body:body&&JSON.stringify(body),signal:AbortSignal.timeout(5000)});
  return {code:response.status,json:await response.json()};
 }
 const send=async(actor,body,status,code=200)=>{
  const r=await request(actor,body);assert.equal(r.code,code);assert.equal(r.json.status,status);return r.json;
 };
 const read=async(actor)=>{const r=await request(actor);assert.equal(r.code,200);return r.json;};
 const offer=(actor,n,item)=>send(actor,{type:'offer',request:'r-'+n,item},'offered').then(r=>r.offer);
 const decide=(actor,type,n,id,status,code)=>send(actor,{type,request:'r-'+n,offer:id},status,code);
 const checkOwn=async expected=>{
  const [a,b]=await Promise.all(['a','b'].map(read));
  assert.deepEqual(a.items,ISLAND_LAB_ITEMS.filter(i=>expected[i]==='a'));
  assert.deepEqual(b.items,ISLAND_LAB_ITEMS.filter(i=>expected[i]==='b'));
  assert.deepEqual([...a.items,...b.items].sort(),[...ISLAND_LAB_ITEMS].sort());
  const s=JSON.parse(await getDisk());assert.deepEqual(s.owners,expected);
  return {a,b};
 };
 const seed={'paper-shell':'a','foam-leaf':'a','chalk-star':'b'},passed={...seed,'paper-shell':'b'};
 try{
  await assert.rejects(createIslandGiftLab({directory}),/explicitly enabled/);
  await start();
  await assert.rejects(createIslandGiftLab({enabled:true,directory}),{code:'EEXIST'});
  await send(null,null,'not-authorized',403);
  await send('a',{type:'offer',request:'r-1',item:'paper-shell',name:'not-accepted'},'invalid-command');
  await send('a',{type:'offer',request:'r-1',item:'not-lab-item'},'invalid-command');
  await checkOwn(seed);stage('off by default, one writer, credentials required and synthetic payload only');
  const first=await offer('a',1,'paper-shell');
  assert.equal(first,'g-a-1');
  await decide('a','accept',2,first,'not-authorized');
  await decide('b','cancel',2,first,'not-authorized');
  await send('a',{type:'offer',request:'r-3',item:'paper-shell'},'already-offered');
  let {a,b}=await checkOwn(seed);
  assert(a.offers.some(o=>o.offer===first&&o.direction==='sent'&&o.status==='offered'));
  assert(b.offers.some(o=>o.offer===first&&o.direction==='received'&&o.status==='offered'));
  const stable=await getDisk();stage('offer reserves the item without debit; only the recipient may accept');
  await stop();await start({ISLAND_GIFT_FAIL_BEFORE_RENAME:'1'});
  await decide('b','accept',5,first,'storage-unavailable',503);
  assert.equal(await getDisk(),stable);
  await checkOwn(seed);stage('pre-publication failure changes neither owner nor receipt');
  await stop();await start({ISLAND_GIFT_DROP_ACCEPT_RESPONSE:'1'});
  await assert.rejects(request('b',{type:'accept',request:'r-5',offer:first}));
  const afterLostReply=await getDisk();assert.notEqual(afterLostReply,stable);
  const durable=JSON.parse(afterLostReply);
  assert.deepEqual(durable.owners,passed);assert.equal(durable.receipts['b:r-5'].result.status,'accepted');
  assert.equal(durable.offers[first].status,'accepted');
  await stop();await start();
  await Promise.all(Array.from({length:8},()=>decide('b','accept',5,first,'accepted')));
  await decide('b','accept',6,first,'already-final');
  await decide('b','reject',5,first,'request-conflict');
  assert.equal(await getDisk(),afterLostReply);await checkOwn(passed);
  stage('new server process safely repeats an acceptance after losing its original reply');
  const declined=await offer('a',10,'foam-leaf');
  await decide('b','reject',10,declined,'declined');
  const canceled=await offer('a',11,'foam-leaf');
  await decide('a','cancel',12,canceled,'canceled');
  await decide('b','accept',11,canceled,'already-final');
  const expired=await offer('a',13,'foam-leaf');
  await wait(ISLAND_GIFT_LAB_TTL_MS+50);
  await decide('b','accept',12,expired,'expired');
  ({a,b}=await checkOwn(passed));
  for(const [id,status] of [[declined,'declined'],[canceled,'canceled'],[expired,'expired']]){
   assert.equal(a.offers.find(o=>o.offer===id)?.status,status);
   assert.equal(b.offers.find(o=>o.offer===id)?.status,status);
  }
  stage('decline, cancel and real expiry leave ownership untouched and free the reservation');
  const race=await offer('a',14,'foam-leaf');
  const results=await Promise.all([
   request('b',{type:'accept',request:'r-20',offer:race}),
   request('a',{type:'cancel',request:'r-20',offer:race}),
  ]);
  assert(results.every(r=>r.code===200));
  const [buyer,seller]=results.map(r=>r.json.status);
  assert(buyer==='accepted'&&seller==='already-final'||buyer==='already-final'&&seller==='canceled');
  const final=buyer==='accepted'?{...passed,'foam-leaf':'b'}:passed;
  await checkOwn(final);
  await stop();await start();
  await checkOwn(final);
  stage('concurrent acceptance vs cancellation has one terminal result and one owner');
  await writeFile(join(corrupt,'ledger.json'),'corrupted fixture\n',{mode:0o600});
  await assert.rejects(createIslandGiftLab({enabled:true,directory:corrupt}));
  assert.equal(await readFile(join(corrupt,'ledger.json'),'utf8'),'corrupted fixture\n');
  stage('corrupt fixture fails closed without re-seeding');
  await stop();
  console.log('ISLAND_GIFT_LAB_PROOF '+JSON.stringify({scope:'isolated-loopback synthetic inventory and temporary JSON',stages:marks.length,
   serverProcesses:startCount,validObjects:ISLAND_LAB_ITEMS.length,expiredByRealClock:true,acceptedReplayCount:8,noUserFields:true,
   noLiveGameOrExternalStore:true,noProductionIntegration:true}));
 }finally{await stop();await Promise.all([directory,corrupt].map(path=>rm(path,{recursive:true,force:true})));}
}
