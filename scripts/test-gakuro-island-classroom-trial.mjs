import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,randomUUID,sign,X509Certificate} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {request as httpsRequest} from 'node:https';
import {createServer as netServer} from 'node:net';
import {mkdtemp,mkdir,readdir,readFile,rename,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {WebSocket} from 'ws';

const work=await mkdtemp(join(process.cwd(),'.island-classroom-'));
const browserProof=process.env.ISLAND_CLASSROOM_BROWSER_PROOF==='1',mapProof=process.env.ISLAND_CLASSROOM_3D_PROOF==='1',output=process.env.QA_OUTPUT;
let api,vite,browser,failSave=false;const sockets=[];
try{
 await build({entryPoints:['server/islandClassroomTrialHttp.ts','server/islandClassroomStore.ts','server/islandClassroomTokenVerifier.ts','server/islandClassroomMainBank.ts'],outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const {createIslandClassroomTrialHttp}=await import(pathToFileURL(join(work,'islandClassroomTrialHttp.mjs')).href);
 const {createIslandClassroomStore}=await import(pathToFileURL(join(work,'islandClassroomStore.mjs')).href);
 const {createSchoolAccessTokenVerifier}=await import(pathToFileURL(join(work,'islandClassroomTokenVerifier.mjs')).href);
 const {availableClassroomCards}=await import(pathToFileURL(join(work,'islandClassroomMainBank.mjs')).href);
 const certPath=join(work,'cert.pem'),keyPath=join(work,'key.pem');
 execFileSync('openssl',['req','-x509','-nodes','-newkey','rsa:2048','-days','1','-keyout',keyPath,'-out',certPath,'-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
 const https={cert:await readFile(certPath),key:await readFile(keyPath)};
 const lease=netServer();await new Promise((ok,no)=>{lease.once('error',no);lease.listen(0,'127.0.0.1',ok);});
 const port=lease.address().port;await new Promise(ok=>lease.close(ok));
 const origin='https://127.0.0.1:'+port;
 const issuer='https://fixture.invalid',audience=origin+'/island-classroom-trial',clientId='isolated-test-client';
 const signed=generateKeyPairSync('rsa',{modulusLength:2048});
 const primary='isolated-school-01',secondary='separate-school';
 const teacherSubjects={primary:['fixture-owner','fixture-other-teacher','fixture-browser-teacher'],secondary:['fixture-foreign-teacher']};
 const verify=createSchoolAccessTokenVerifier({issuer,audience,clientId,keys:[{kid:'fixture-issuer',jwk:signed.publicKey.export({format:'jwk'})}],
  requireClassScope:true,schools:[{tenant:primary,teachers:teacherSubjects.primary},{tenant:secondary,teachers:teacherSubjects.secondary}]});
 const segment=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 function testIdentity(role,tenant=primary,subject='fixture-'+randomUUID(),scope='synthetic-class-a'){
  const issued=Math.floor(Date.now()/1000);
  const h=segment({typ:'at+jwt',alg:'RS256',kid:'fixture-issuer'}),p=segment({iss:issuer,aud:audience,client_id:clientId,
   sub:subject,jti:randomUUID(),tenant,class_scope:scope,roles:['gakuro.'+role],scope:'island:classroom',iat:issued,exp:issued+300});
  const body=h+'.'+p;
  return {token:body+'.'+sign('RSA-SHA256',Buffer.from(body),signed.privateKey).toString('base64url'),subject,role};
 }
 const storage=join(work,'records');
 let store=createIslandClassroomStore(storage);
 const start=async(port=0)=>{api=createIslandClassroomTrialHttp(origin,{...store,commit(...args){return !failSave&&store.commit(...args);}},verify);return api.listen(port);};
 const upstream=await start();
 const fixture='/classroom-trial-fixture';
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(work,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},
  server:{host:'127.0.0.1',port,strictPort:true,watch:null,hmr:false,https,proxy:{'/island-classroom-trial':{
   target:'http://127.0.0.1:'+upstream,configure(proxy){
    proxy.on('proxyReq',p=>p.setHeader('x-isolated-fixture','1'));
   },
  },'/island-classroom-stream':{target:'http://127.0.0.1:'+upstream,ws:true,changeOrigin:false,rewriteWsOrigin:false}}},plugins:[{name:'class-trial-fixture',configureServer(s){
   s.middlewares.use(fixture,async(_req,res)=>{res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:12px;background:#e4eee7}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-classroom.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 function send(user,data,from=origin){
  const payload=JSON.stringify(data);
  return new Promise((resolve,reject)=>{
   const req=httpsRequest(origin+'/island-classroom-trial',{method:'POST',ca:https.cert,headers:{origin:from,
     Authorization:'Bearer '+user.token,'Content-Type':'application/json','Content-Length':Buffer.byteLength(payload)}},res=>{
    let body='';res.on('data',c=>body+=c);res.on('end',()=>{try{resolve(JSON.parse(body));}catch(err){reject(err);}});
   });
   req.on('error',reject);req.end(payload);
  });
 }
 async function subscribe(actor,id,website=origin){
  const socket=new WebSocket(origin.replace('https:','wss:')+'/island-classroom-stream',{origin:website,ca:https.cert});
  const queue=[];sockets.push(socket);socket.on('error',()=>{});socket.on('message',raw=>queue.push(JSON.parse(raw.toString())));
  await new Promise((ok,no)=>{socket.once('open',ok);socket.once('error',no);});
  socket.send(JSON.stringify({type:'subscribe',credential:actor.token,classroom:id}));
  return {socket,async take(type,when=()=>true){
   const end=Date.now()+4500;
   while(Date.now()<end){
    const i=queue.findIndex(x=>x.type===type&&when(x));if(i>=0)return queue.splice(i,1)[0];await new Promise(r=>setTimeout(r,8));
   }
   throw Error('Scheduled stream update missing: '+type+'; saw '+JSON.stringify(queue.map(x=>x.type)));
  }};
 }
 const owner=testIdentity('teacher',primary,'fixture-owner'),differentTeacher=testIdentity('teacher',primary,'fixture-other-teacher'),foreign=testIdentity('teacher',secondary,'fixture-foreign-teacher');
 const learners=Array.from({length:41},()=>testIdentity('learner'));
 const created=await send(owner,{action:'create'});assert.equal(created.kind,'ok');
 const id=created.classroom.id,code=created.classroom.code;
 // Cached records are immutable; an atomic replacement must invalidate even a warm cache.
 const recordPath=join(storage,id+'.json');
 const original=await readFile(recordPath,'utf8'),cached=store.get(id);
 assert.strictEqual(store.get(id),cached);
 assert(Object.isFrozen(cached)&&Object.isFrozen(cached.groups[0].tiles));
 const replacement=recordPath+'.fixture';
 await writeFile(replacement,'{}',{mode:0o600});await rename(replacement,recordPath);
 assert.equal(store.get(id),null);
 await writeFile(replacement,original,{mode:0o600});await rename(replacement,recordPath);
 assert.deepEqual(store.get(id),cached);assert.notStrictEqual(store.get(id),cached);

 const task=(actor,rev,action,args={},op=randomUUID())=>send(actor,{classroom:id,rev,action,op,...args});
 assert.equal((await send(learners[0],{action:'create',role:'teacher'})).kind,'denied');
 assert.equal((await send(testIdentity('teacher'),{action:'create'})).kind,'denied');
 assert.equal((await send({token:'a-synthetic-unrecognized-credential'},{action:'create'})).kind,'denied');
 assert.equal((await send(differentTeacher,{classroom:id,action:'read'})).kind,'denied');
 assert.equal((await send(foreign,{classroom:id,action:'read'})).kind,'denied');
 assert.equal((await send(owner,{action:'create'},'https://other-origin.invalid')).kind,'denied');
 assert.equal((await task(learners[0],0,'join')).kind,'denied');
 assert.equal((await task(testIdentity('learner','separate-school'),undefined,'join',{code})).kind,'denied');
 const otherGroup=testIdentity('learner',primary,learners[0].subject,'synthetic-class-b');
 assert.equal((await task(otherGroup,undefined,'join',{code})).kind,'denied');
 const ownerOutsideGroup=testIdentity('teacher',primary,owner.subject,'synthetic-class-b');
 assert.equal((await task(ownerOutsideGroup,0,'read')).kind,'denied');
 const started=performance.now();
 const admitted=await Promise.all(learners.slice(0,40).map(p=>task(p,undefined,'join',{code})));
 assert(admitted.every(r=>r.kind==='ok'));
 let page=await task(owner,0,'read');assert.equal(page.classroom.active,40);
 assert.equal((await task(learners[40],undefined,'join',{code})).kind,'full');
 assert.equal(new Set(page.classroom.roster.map(x=>x.team)).size,8);
 assert(!admitted.some(r=>r.classroom.roster||r.classroom.events||r.classroom.code||r.classroom.backups));
 for(let t=0;t<8;t++)assert.equal(page.classroom.roster.filter(x=>x.team===t).length,5);
 const initial=admitted[0].classroom;
 const member=learners[0],team=initial.team;
 const otherI=admitted.findIndex(r=>r.classroom.team!==team),other=learners[otherI],otherTeam=admitted[otherI].classroom.team;
 let rev=page.classroom.rev;
 const streams=await Promise.all(learners.slice(0,40).map(actor=>subscribe(actor,id)));
 const teacherStream=await subscribe(owner,id);
 const initialStreams=await Promise.all([...streams,teacherStream].map(p=>p.take('snapshot',x=>x.classroom.rev===rev)));
 assert(initialStreams.slice(0,40).every(frame=>frame.classroom.role==='learner'&&!frame.classroom.events));
 assert.equal(initialStreams.at(-1).classroom.role,'teacher');
 const allWalkers=[...streams,teacherStream];
 for(const p of allWalkers)p.socket.send(JSON.stringify({type:'walk-enter'}));
 const allTogether=await Promise.all(allWalkers.map(p=>p.take('walkers',x=>x.walk.walkers.length===41)));
 assert(allTogether.every(x=>new Set(x.walk.walkers.map(w=>w.seat)).size===41));
 assert(allTogether.every(x=>new Set(x.walk.walkers.map(w=>w.x+','+w.z)).size===41));
 const nearSchool=allTogether.findIndex(x=>x.walk.walkers.some(w=>w.seat===x.walk.self&&w.x===12&&w.z===11));
 assert(nearSchool>=0);
 const visitor=allWalkers[nearSchool];
 visitor.socket.send(JSON.stringify({type:'class-door',facility:'school'}));
 const school=await visitor.take('walkers',x=>x.walk.facility==='school');assert.equal(school.walk.walkers.length,1);
 await allWalkers[(nearSchool+1)%41].take('walkers',x=>x.walk.facility===null&&x.walk.walkers.length===40);
 await new Promise(r=>setTimeout(r,15));
 visitor.socket.send(JSON.stringify({type:'class-out'}));
 await visitor.take('walkers',x=>x.walk.facility===null&&x.walk.walkers.length===41);
 const first=allTogether[0].walk,position=first.walkers.find(w=>w.seat===first.self);
 streams[0].socket.send(JSON.stringify({type:'walk-step',dx:3,dz:0}));
 streams[0].socket.send(JSON.stringify({type:'walk-exit'}));
 const afterExit=await teacherStream.take('walkers',x=>x.walk.facility===null&&x.walk.walkers.length===40&&!x.walk.walkers.some(w=>w.seat===position.seat));
 assert(!afterExit.walk.walkers.some(w=>w.seat===position.seat));
 for(const p of allWalkers.slice(1))p.socket.send(JSON.stringify({type:'walk-exit'}));
 await Promise.all(allWalkers.map(p=>p.take('walk-exited')));
 const duplicate=await subscribe(learners[0],id);await duplicate.take('unavailable');
 const unknown=await subscribe(learners[40],id);await unknown.take('denied');
 await assert.rejects(subscribe(owner,id,'https://other-origin.invalid'));
 const write=async(actor,action,args={})=>{
  const r=await task(actor,rev,action,args);assert.equal(r.kind,'ok',JSON.stringify(r));rev++;return r.classroom;
 };
 assert.equal((await task(member,rev,'paint',{team,i:0,kit:'path'})).kind,'denied');
 await write(owner,'lock',{team,edit:true});
 await Promise.all([...streams,teacherStream].map(p=>p.take('snapshot',x=>x.classroom.rev===rev&&x.classroom.groups[team].edit)));
 const away=streams[otherI];
 await new Promise(r=>{away.socket.once('close',r);away.socket.close();});await new Promise(r=>setTimeout(r,25));
 streams[otherI]=await subscribe(other,id);
 assert.equal((await streams[otherI].take('snapshot',x=>x.classroom.rev===rev)).classroom.team,otherTeam);
 assert.equal((await task(other,rev,'paint',{team,i:0,kit:'house'})).kind,'denied');
 const op=randomUUID();failSave=true;
 assert.equal((await task(member,rev,'paint',{team,i:0,kit:'pond'},op)).kind,'storage');
 assert.equal((await task(member,rev,'read')).classroom.groups[team].tiles[0],'grass');
 failSave=false;
 assert.equal((await task(member,rev,'paint',{team,i:0,kit:'pond'},op)).kind,'ok');rev++;
 assert.equal((await task(member,rev,'paint',{team,i:0,kit:'pond'},op)).kind,'duplicate');
 await write(member,'exhibit',{team,item:'pond'});
 await write(member,'farm',{plot:0,step:'plant'});
 await write(other,'farm',{plot:0,step:'water'});
 const harvest=await write(member,'farm',{plot:0,step:'harvest'});
 assert.equal(harvest.farm.harvest,1);assert.equal(harvest.farmTeams[team],1);
 const one=await write(owner,'assignment',{team,subject:'science',target:4});
 assert.equal((await task(member,rev,'read')).classroom.assignments[0].target,4);
 assert.equal((await task(other,rev,'read')).classroom.assignments.length,0);
 const assignmentId=one.assignments[0].id;
 assert.equal((await task(other,rev,'question',{id:assignmentId})).kind,'denied');
 const prompt=(await task(member,rev,'question',{id:assignmentId})).question;
 assert.equal(prompt.turn,0);assert(!('correct' in prompt));
 const rubric=new Map([
  ['Which part usually makes food for a plant using light?','Leaves'],
  ['What does ice become when it melts?','Water'],
  ['Which does a magnet attract?','Iron nail'],
  ['Why does a shadow form on the ground?','Something blocks light'],
 ]);
 const keyed=p=>p.choices.findIndex(text=>text[1]===rubric.get(p.prompt[1]));
 const key=keyed(prompt);assert(key>=0);
 const wrong=await task(member,rev,'answer',{id:assignmentId,turn:0,choice:(key+1)%3});
 assert.equal(wrong.kind,'retry');assert.equal(wrong.classroom.rev,rev);assert.equal(wrong.classroom.progress.length,0);
 const attempt=randomUUID();
 const correct=await task(member,rev,'answer',{id:assignmentId,turn:0,choice:key},attempt);
 assert.equal(correct.kind,'correct');rev++;
 assert.equal(correct.classroom.progress[0].correct,1);
 assert.equal((await task(member,rev,'answer',{id:assignmentId,turn:0,choice:key},attempt)).kind,'duplicate');
 assert.equal((await task(member,rev,'answer',{id:assignmentId,turn:0,choice:key})).kind,'stale');
 for(let turn=1;turn<4;turn++){
  const q=(await task(member,rev,'question',{id:assignmentId})).question;assert.equal(q.turn,turn);
  const r=await task(member,rev,'answer',{id:assignmentId,turn,choice:keyed(q)});
  assert.equal(r.kind,'correct');rev++;
 }
 assert.equal((await task(member,rev,'question',{id:assignmentId})).kind,'denied');
 const aggregate=(await task(owner,rev,'read')).classroom;
 assert.deepEqual(aggregate.reports,[{id:assignmentId,total:5,done:1}]);assert.equal(aggregate.progress,undefined);

 assert.equal((await task(owner,rev,'assignment',{team,subject:'science',unit:'MATH_G1_U05',target:3})).kind,'invalid');
 assert.equal((await task(owner,rev,'assignment',{team,subject:'math',unit:'MATH_G1_U01',target:12})).kind,'invalid');
 const bankSet=await write(owner,'assignment',{team,subject:'math',unit:'MATH_G1_U05',target:3});
 const bankId=bankSet.assignments.at(-1).id;
 assert(!('decks' in bankSet));
 const canonical=(await task(member,rev,'question',{id:bankId})).question;
 const source=availableClassroomCards('MATH_G1_U05').find(v=>v.text===canonical.prompt[0]);assert(source);
 assert.equal(canonical.unit,'MATH_G1_U05');assert(!('answer' in canonical));
 const expected=source.choices[source.answer],guess=canonical.choices.findIndex(c=>c[0]===expected);assert(guess>=0);
 const fromBank=await task(member,rev,'answer',{id:bankId,turn:0,choice:guess});assert.equal(fromBank.kind,'correct');rev++;
 const secondFromBank=(await task(member,rev,'question',{id:bankId})).question;
 const saved=await write(owner,'backup');const checkpoint=saved.backups[0];
 assert.equal((await task(member,rev,'backup')).kind,'denied');
 await write(member,'paint',{team,i:0,kit:'bench'});
 await write(owner,'delete-assignment',{id:one.assignments[0].id});
 await write(owner,'lock',{team,edit:false});
 const restored=await write(owner,'restore',{id:checkpoint});
 assert.equal(restored.groups[team].tiles[0],'pond');
 assert.equal(restored.groups[team].edit,false);
 assert.equal(restored.assignments.length,2);
 assert.equal((await task(member,rev,'read')).classroom.progress.find(x=>x.id===assignmentId)?.correct,4);
 assert.deepEqual((await task(member,rev,'question',{id:bankId})).question,secondFromBank);
 assert.equal(restored.events.at(-1).kind,'restore');
 const a=admitted[0].classroom,b=admitted[otherI].classroom;
 const seatA=restored.roster.find(p=>p.seat===a.active)?.seat; // Each first join view reports the increasing active seat number.
 const seatB=restored.roster.find(p=>p.seat===b.active)?.seat;
 assert(seatA&&seatB);await write(owner,'swap-teams',{seat:seatA,other:seatB});
 assert.equal((await task(member,rev,'read')).classroom.team,otherTeam);
 await write(owner,'enable',{seat:seatA,enabled:false});
 await streams[0].take('denied');
 assert.equal((await task(member,rev,'read')).kind,'denied');
 assert.equal((await task(member,undefined,'join',{code})).kind,'denied');
 const simultaneous=await Promise.all(Array.from({length:40},(_,i)=>task(owner,rev,'paint',{team:0,i:i%16,kit:'lantern'})));
 assert.equal(simultaneous.filter(r=>r.kind==='ok').length,1);assert.equal(simultaneous.filter(r=>r.kind==='stale').length,39);rev++;
 const beforeRestart=(await task(owner,rev,'read')).classroom;
 const raw=await readFile(join(storage,(await readdir(storage))[0]),'utf8');
 assert(!raw.includes(owner.token)&&!raw.includes(owner.subject)&&!raw.includes(member.subject));
 // Restart the HTTP service and reopen the private files, not a cached state.
 await api.close();api=null;store=createIslandClassroomStore(storage);await start(upstream);
 assert.deepEqual((await task(owner,rev,'read')).classroom,beforeRestart);
 assert.equal((await task(member,rev,'read')).kind,'denied');
 const smaller=(await send(differentTeacher,{action:'create'})).classroom;
 const thirty=await Promise.all(learners.slice(0,30).map(actor=>send(actor,{action:'join',op:randomUUID(),code:smaller.code})));
 assert(thirty.every(r=>r.kind==='ok'));
 const readThirty=await send(differentTeacher,{action:'read',classroom:smaller.id});assert.equal(readThirty.classroom.active,30);
 const sizes=Array.from({length:8},(_,team)=>readThirty.classroom.roster.filter(member=>member.team===team).length);
 assert.equal(Math.max(...sizes)-Math.min(...sizes),1);
 const liveThirty=await Promise.all(learners.slice(0,30).map(actor=>subscribe(actor,smaller.id)));
 await Promise.all(liveThirty.map(p=>p.take('snapshot',x=>x.classroom.active===30)));
 const sent=await send(differentTeacher,{action:'assignment',classroom:smaller.id,rev:readThirty.classroom.rev,op:randomUUID(),subject:'math',team:null,target:3});
 assert.equal(sent.kind,'ok');
 await Promise.all(liveThirty.map(p=>p.take('snapshot',x=>x.classroom.assignments.some(a=>a.subject==='math'&&a.target===3))));
 liveThirty.forEach(p=>p.socket.terminate());
 const readConcurrent=await Promise.all(learners.slice(0,30).map(actor=>send(actor,{action:'read',classroom:smaller.id})));
 assert(readConcurrent.every(r=>r.kind==='ok'&&r.classroom.active===30));
 const removeClass=(actor,action,more={})=>send(actor,{classroom:smaller.id,rev:sent.classroom.rev,op:randomUUID(),action,...more});
 assert.equal((await removeClass(learners[1],'export-summary')).kind,'denied');
 assert.equal((await removeClass(owner,'archive',{confirm:'ARCHIVE'})).kind,'denied');
 assert.equal((await removeClass(differentTeacher,'purge',{confirm:smaller.code})).kind,'denied');
 assert.equal((await removeClass(differentTeacher,'archive',{confirm:'NO'})).kind,'invalid');
 const blocked=await removeClass(differentTeacher,'archive',{confirm:'ARCHIVE'});assert.equal(blocked.kind,'ok');assert.equal(blocked.classroom.archived,true);
 assert.equal((await send(learners[1],{action:'read',classroom:smaller.id})).kind,'denied');
 assert.equal((await send(learners[1],{action:'join',op:randomUUID(),code:smaller.code})).kind,'denied');
 const {summary}=await removeClass(differentTeacher,'export-summary');
 assert(summary.archived&&summary.total===30&&summary.classes.length===1);
 assert(!('roster' in summary)&&!('code' in summary)&&!('seat' in summary.events[0])&&!JSON.stringify(summary).includes(learners[1].subject));
 assert.equal((await removeClass(differentTeacher,'purge',{rev:blocked.classroom.rev,confirm:'WRONG'})).kind,'denied');
 assert.equal((await removeClass(differentTeacher,'purge',{confirm:smaller.code})).kind,'stale');
 assert.equal((await removeClass(differentTeacher,'purge',{rev:blocked.classroom.rev,confirm:smaller.code})).kind,'ok');
 assert.equal((await send(differentTeacher,{action:'read',classroom:smaller.id})).kind,'denied');
 assert(!((await readdir(storage)).includes(smaller.id+'.json')));
 console.log(JSON.stringify({scope:'isolated HTTPS/WSS, synthetic signed identities',learners:[30,40],excessRefusedAt41:true,concurrentWrites:40,milliseconds:Math.round(performance.now()-started)}));
 console.log('PASS classroom authority, membership, 8 balanced plots, teacher-only permissions/history, separated assignment audience, failed-write recovery and durable backup/restore.');
 if(browserProof){
  assert(output);await mkdir(output,{recursive:true});
  const spki=createHash('sha256').update(new X509Certificate(https.cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage',...(mapProof?['--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=1']:[]),'--ignore-certificate-errors-spki-list='+spki]});
  async function pageFor(user,lang,viewport){
   const touch=lang===1,ctx=await browser.newContext({viewport,hasTouch:touch});
   await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   const p=await ctx.newPage();await p.addInitScript(session=>{
    window.classroomTestSession=session;window.schoolTrialSockets=[];
    const Native=window.WebSocket;
    window.WebSocket=class extends Native{constructor(url,...args){super(url,...args);if(String(url).includes('/island-classroom-stream'))window.schoolTrialSockets.push(this);}};
   },{token:user.token,role:user.role,lang});
   await p.goto(origin+fixture);return {p,hit:s=>touch?p.locator(s).tap():p.locator(s).click()};
  }
  const teacherUI=await pageFor(testIdentity('teacher',primary,'fixture-browser-teacher'),0,{width:1100,height:780});
  const learnerUI=await pageFor(testIdentity('learner'),1,{width:390,height:844});
  await teacherUI.hit('[data-classroom-create]');
  const uiCode=await teacherUI.p.locator('[data-classroom-code]').innerText();
  await learnerUI.p.locator('[data-classroom-code-input]').fill(uiCode);
  await learnerUI.hit('[data-classroom-join]');
  await learnerUI.p.locator('[data-classroom-view=learner]').waitFor();
  assert(await learnerUI.p.locator('[data-classroom-cell="0"]').isDisabled());
  await teacherUI.p.locator('[data-classroom-live]').waitFor();await learnerUI.p.locator('[data-classroom-live]').waitFor();
  await teacherUI.p.locator('[data-classroom-seats="1"]').waitFor();
  await teacherUI.hit('[data-classroom-lock]');
  await learnerUI.p.locator('[data-classroom-kit]').waitFor();
  await learnerUI.p.locator('[data-classroom-kit]').selectOption('house');
  await learnerUI.hit('[data-classroom-cell="0"]');
  await learnerUI.p.locator('[data-classroom-cell="0"][data-classroom-item=house]').waitFor();
  await learnerUI.p.locator('[data-classroom-view=learner]').screenshot({path:join(output,'island-classroom-learner.png')});
  await learnerUI.hit('[data-classroom-tab=work]');
  await learnerUI.p.locator('[data-classroom-exhibit]').selectOption('garden');await learnerUI.hit('[data-classroom-exhibit-submit]');
  await learnerUI.p.locator('[data-classroom-exhibit-item=garden]').waitFor();
  await teacherUI.hit('[data-classroom-refresh]');await teacherUI.hit('[data-classroom-tab=work]');
  await teacherUI.p.locator('[data-classroom-subject]').selectOption('science');
  await teacherUI.p.locator('[data-classroom-audience]').selectOption('0');
  await teacherUI.hit('[data-classroom-assign]');await teacherUI.p.locator('[data-classroom-assignment]').waitFor();
  await learnerUI.p.locator('[data-classroom-assignment]').waitFor();
  await learnerUI.p.evaluate(()=>window.schoolTrialSockets.at(-1).close());
  await learnerUI.p.waitForFunction(()=>window.schoolTrialSockets.length>=2);
  await learnerUI.p.locator('[data-classroom-live]').waitFor();
  await learnerUI.hit('[data-classroom-question-start]');
  const question=learnerUI.p.locator('[data-classroom-question]');await question.waitFor();
  const questionText=await question.locator('p').innerText();
  const correctText=rubric.get(questionText);assert(correctText);
  await question.getByRole('button',{name:correctText,exact:true}).tap();
  await learnerUI.p.locator('[data-classroom-progress]').filter({hasText:'1/3'}).waitFor();
  await learnerUI.hit('[data-classroom-question-start]');await question.waitFor();
  await learnerUI.p.locator('[data-classroom-view=learner]').screenshot({path:join(output,'island-classroom-question.png')});
  await teacherUI.p.locator('[data-classroom-subject]').selectOption('math');await teacherUI.p.locator('[data-classroom-unit]').selectOption('MATH_G1_U05');
  await teacherUI.hit('[data-classroom-assign]');
  const bankCard=learnerUI.p.locator('[data-classroom-assignment]').filter({hasText:'Grade 1 · Addition'});
  await bankCard.waitFor();
  await bankCard.locator('[data-classroom-question-start]').tap();
  await learnerUI.p.locator('[data-classroom-bank-label]').waitFor();
  const jpText=await question.locator('p').innerText();
  assert(availableClassroomCards('MATH_G1_U05').some(x=>x.text===jpText));
  await learnerUI.p.locator('[data-classroom-view=learner]').screenshot({path:join(output,'island-classroom-main-bank.png')});
  await learnerUI.hit('[data-classroom-tab=plots]');await learnerUI.hit('[data-classroom-tab=work]');
  assert.equal(await learnerUI.p.locator('[data-classroom-tab=tools]').count(),0);
  await teacherUI.p.locator('.island-classroom-card').screenshot({path:join(output,'island-classroom-teacher.png')});
  await teacherUI.hit('[data-classroom-refresh]');await teacherUI.hit('[data-classroom-tab=tools]');await teacherUI.hit('[data-classroom-backup]');
  await teacherUI.hit('[data-classroom-restore]');await teacherUI.hit('[data-classroom-restore-confirm]');
  await teacherUI.p.locator('[data-classroom-history]').getByText('復元',{exact:false}).waitFor();
  if(mapProof){
   await learnerUI.hit('[data-classroom-refresh]');
   await learnerUI.hit('[data-classroom-tab=walk]');
   const frame=learnerUI.p.locator('[data-classroom-walk] .workshop-3d-frame');
   await frame.locator('canvas[data-workshop-webgl=true]').waitFor();
   await teacherUI.hit('[data-classroom-tab=walk]');
   await teacherUI.p.locator('[data-classroom-walk] canvas[data-workshop-webgl=true]').waitFor();
   await learnerUI.p.locator('[data-classroom-walkers="2"]').waitFor();
   await teacherUI.p.locator('[data-classroom-walkers="2"]').waitFor();
   const before=await frame.getAttribute('data-workshop-walker');
   await learnerUI.hit('[data-workshop-step=ArrowDown]');
   await learnerUI.p.waitForFunction(old=>document.querySelector('[data-classroom-walk] .workshop-3d-frame').dataset.workshopWalker!==old,before);
   const after=await frame.getAttribute('data-workshop-walker');
   await teacherUI.p.waitForFunction(at=>document.querySelector('[data-classroom-walk] canvas').dataset.workshopRemote==='1:'+at,after);
   await learnerUI.hit('[data-workshop-zoom]');
   await learnerUI.p.locator('[data-classroom-walk]').screenshot({path:join(output,'island-classroom-walk.png')});
   await teacherUI.hit('[data-workshop-zoom]');await teacherUI.hit('[data-workshop-zoom]');
   await teacherUI.p.locator('[data-classroom-walk]').screenshot({path:join(output,'island-classroom-walk-ja.png')});
   async function getToSchool(ui){
    const person=ui.p.locator('[data-classroom-walk] .workshop-3d-frame');
    for(let step=0;step<10;step++){
     if(await ui.p.locator('[data-classroom-door=school]').isVisible())return;
     const before=await person.getAttribute('data-workshop-walker');
     const [x,z]=before.split(',').map(Number);
     const key=x<12?'ArrowRight':x>12?'ArrowLeft':z>11?'ArrowUp':'ArrowDown';
     await ui.hit('[data-workshop-step='+key+']');
     await ui.p.waitForFunction(prev=>document.querySelector('[data-classroom-walk] .workshop-3d-frame').dataset.workshopWalker!==prev,before);
    }
    throw Error('Could not reach the school entrance');
   }
   await getToSchool(teacherUI);await teacherUI.hit('[data-classroom-door=school]');
   await teacherUI.p.locator('canvas[data-plaza-interior-webgl=school]').waitFor();
   await teacherUI.p.locator('[data-plaza-interior-count="1"]').waitFor();
   await getToSchool(learnerUI);await learnerUI.hit('[data-classroom-door=school]');
   await teacherUI.p.locator('[data-plaza-interior-count="2"]').waitFor();
   await learnerUI.p.locator('canvas[data-plaza-interior-webgl=school]').waitFor();
   await teacherUI.p.locator('[data-plaza-interior=school]').screenshot({path:join(output,'island-classroom-collab-school.png')});
   await learnerUI.hit('[data-classroom-open-schoolwork]');
   await learnerUI.p.locator('[data-classroom-assignment]').filter({hasText:'Science · Team 1'}).waitFor();
   await bankCard.waitFor();
   await teacherUI.p.locator('[data-plaza-interior-count="1"]').waitFor();
   await teacherUI.hit('[data-plaza-room-exit]');await teacherUI.p.locator('[data-classroom-walkers="1"]').waitFor();
   await learnerUI.hit('[data-classroom-tab=farm]');await teacherUI.hit('[data-classroom-tab=farm]');
   await learnerUI.hit('[data-classroom-farm-plot="0"] [data-classroom-farm-act]');
   await teacherUI.p.locator('[data-classroom-farm-plot="0"][data-classroom-farm-state=planted]').waitFor();
   await teacherUI.hit('[data-classroom-farm-plot="0"] [data-classroom-farm-act]');
   await learnerUI.p.locator('[data-classroom-farm-plot="0"][data-classroom-farm-state=watered]').waitFor();
   await learnerUI.hit('[data-classroom-farm-plot="0"] [data-classroom-farm-act]');
   await teacherUI.p.locator('[data-classroom-harvest="1"]').waitFor();
   await teacherUI.p.locator('[data-classroom-farm]').screenshot({path:join(output,'island-classroom-shared-farm.png')});
   await learnerUI.hit('[data-classroom-tab=plots]');
   console.log('PASS both browsers visit the same school room, open assignments, and synchronize planting, watering and harvest.');

  }
  await teacherUI.hit('[data-classroom-tab=tools]');
  const downloadEvent=teacherUI.p.waitForEvent('download');await teacherUI.hit('[data-classroom-export]');
  const exported=await downloadEvent;assert.equal(exported.suggestedFilename(),'class-island-summary.json');
  const data=JSON.parse(await readFile(await exported.path(),'utf8'));assert(!data.roster&&!data.code);
  await teacherUI.hit('[data-classroom-archive]');await teacherUI.hit('[data-classroom-archive-confirm]');
  await teacherUI.p.locator('[data-classroom-archived]').waitFor();await learnerUI.p.locator('[data-classroom-view=closed]').waitFor();
  await teacherUI.p.locator('[data-classroom-archived]').screenshot({path:join(output,'island-classroom-archived.png')});
  await teacherUI.hit('[data-classroom-purge]');
  assert(await teacherUI.p.locator('[data-classroom-purge-confirm]').isDisabled());
  await teacherUI.p.locator('[data-classroom-purge-code]').fill(uiCode);
  await teacherUI.hit('[data-classroom-purge-confirm]');await teacherUI.p.locator('[data-classroom-view=closed]').waitFor();
  console.log('PASS archived class access revokes live learner access; summaries omit raw identities and confirmed permanent removal clears the scoped class.');
  console.log('PASS isolated teacher and touch learner UI: create, join, live permission update, build, exhibit, live assignment, solve, teacher-only backup and restore.');
 }
}finally{for(const socket of sockets)socket.terminate();await browser?.close();await vite?.close();await api?.close();await rm(work,{recursive:true,force:true});}
