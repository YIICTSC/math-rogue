import assert from 'node:assert/strict';
import {createHash,X509Certificate} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer as netServer} from 'node:net';
import {mkdtemp,mkdir,readFile,readdir,rm} from 'node:fs/promises';
import {extname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build as esbuild} from 'esbuild';
import {build,createServer} from 'vite';
import {chromium} from 'playwright';

const work=await mkdtemp(join(process.cwd(),'.classroom-stage-client-'));
let api,vite,browser;
try{
 const sources=['islandClassroomTrialHttp','islandClassroomStore','islandClassroomTokenVerifier','islandClassroomPortalBroker'];
 await esbuild({entryPoints:sources.map(name=>'server/'+name+'.ts'),outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const [http,store,auth,portal]=await Promise.all(sources.map(name=>import(pathToFileURL(join(work,name+'.mjs')).href)));
 const server=netServer();await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok);});
 const port=server.address().port;await new Promise(r=>server.close(r));
 const origin='https://127.0.0.1:'+port,client='test-stage-client',issuer='https://stage-fixture.invalid',audience=origin+'/island-classroom-trial';
 const rsa=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},false,['sign','verify']);
 const identityKey=await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256',length:256},false,['sign']);
 const membershipBySession=new Map([
  ['educator',{role:'teacher',groupId:'section-01'}],
  ['student1',{role:'learner',groupId:'section-01'}],
  ['wrong-section',{role:'learner',groupId:'section-02'}],
 ]);
 const broker=portal.createClassroomPortalBroker({issuer,audience,clientId:client,kid:'synthetic-portal',signingKey:rsa.privateKey,identityKey,
  membership:async(session,group)=>{
   const match=membershipBySession.get(session);
   return match?.groupId===group?{organizationType:'school',organizationId:'synthetic-school',groupId:group,accountId:session,role:match.role,active:true}:null;
  }});
 const teacherGrant=await broker('educator','section-01'),learnerGrant=await broker('student1','section-01'),otherGrant=await broker('wrong-section','section-02');
 assert(teacherGrant&&learnerGrant&&otherGrant);
 const verify=auth.createSchoolAccessTokenVerifier({issuer,audience,clientId:client,requireClassScope:true,
  keys:[{kid:'synthetic-portal',jwk:await crypto.subtle.exportKey('jwk',rsa.publicKey)}],
  schools:[{tenant:teacherGrant.tenant,teachers:[teacherGrant.subject]}]});
 const temporaryAccounts=new Map([['teacher',teacherGrant.token],['learner',learnerGrant.token],['wrong-class',otherGrant.token]]);
 const certFile=join(work,'cert.pem'),keyFile=join(work,'key.pem');
 execFileSync('openssl',['req','-x509','-nodes','-newkey','rsa:2048','-days','1','-keyout',keyFile,'-out',certFile,'-subj','/CN=localhost','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});
 const cert=await readFile(certFile),key=await readFile(keyFile);
 api=http.createIslandClassroomTrialHttp(origin,store.createIslandClassroomStore(join(work,'school')),verify,{upstreamOnly:true});
 const apiPort=await api.listen();
 const assets=join(work,'client');
 const configFile=resolve('build-tools/vite-classroom-closed-stage.ts');
 process.env.VITE_ISLAND_CLASSROOM_ORIGIN=origin;
 await assert.rejects(()=>build({configFile,mode:'production',logLevel:'silent',build:{outDir:assets}}),/dedicated closed-stage/);
 await build({configFile,mode:'classroom-closed-stage',logLevel:'error',build:{outDir:assets}});
 // This mock proxy is used only by the isolated fixture; the production proxy must authenticate via its authorized school provider.
 function bridge(proxy){
  const inject=(out,req)=>{
   out.removeHeader('authorization');
   const role=req.headers.cookie?.match(/(?:^|; )synthetic-role=(teacher|learner|wrong-class)(?:;|$)/)?.[1];
   const token=temporaryAccounts.get(role);
   if(token)out.setHeader('authorization','Bearer '+token);
  };
  proxy.on('proxyReq',inject);proxy.on('proxyReqWs',inject);
 }
 const proxied={target:'http://127.0.0.1:'+apiPort,configure:bridge,changeOrigin:false};
 const models=await readdir(join(assets,'models/protagonists'));
 assert.equal(models.filter(name=>name.endsWith('.glb')).length,26);
 assert.equal(models.filter(name=>name.endsWith('.png')).length,26);
 assert(models.every(name=>/^(?:magic|high-school)-[a-z-]+\.(?:glb|png)$/.test(name)));
 const heroRoutes=new Set(models.map(name=>'/models/protagonists/'+name));
 const media={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.glb':'model/gltf-binary','.png':'image/png'};
 vite=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{host:'127.0.0.1',port,strictPort:true,watch:null,hmr:false,https:{cert,key},
   proxy:{'/island-classroom-trial':proxied,'/island-classroom-stream':{...proxied,ws:true,rewriteWsOrigin:false}}},
  plugins:[{name:'built-classroom-static-only',configureServer(s){s.middlewares.use(async(req,res,next)=>{
   const path=req.url?.split('?')[0]??'';
   if(path==='/island-classroom-trial')return next();
   if(path!=='/classroom-trial.html'&&!heroRoutes.has(path)&&!/^\/assets\/[A-Za-z0-9._-]+\.(?:js|css)$/.test(path)){res.statusCode=404;res.end();return;}
   try{res.setHeader('Content-Type',media[extname(path)]);res.end(await readFile(join(assets,path)));}
   catch{res.statusCode=404;res.end();}
  });}}]});
 await vite.listen();
 const spki=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=1','--ignore-certificate-errors-spki-list='+spki]});
 async function open(role,lang,viewport,target=origin){
  const ctx=await browser.newContext({locale:lang,viewport,hasTouch:lang==='en-US'});
  if(role)await ctx.addCookies([{name:'synthetic-role',value:role,url:origin,httpOnly:true,secure:true,sameSite:'Strict'}]);
  const page=await ctx.newPage(),wire=[];
  page.on('websocket',ws=>ws.on('framesent',e=>wire.push(String(e.payload))));
  await page.goto(target+'/classroom-trial.html');
  return {page,wire,hit:s=>lang==='en-US'?page.locator(s).tap():page.locator(s).click()};
 }
 const unverified=await open(null,'ja-JP',{width:950,height:700});
 await unverified.page.locator('[data-classroom-stage=denied]').waitFor();
 const mismatch=await open(null,'ja-JP',{width:950,height:700},'https://localhost:'+port);
 await mismatch.page.locator('[data-classroom-stage=unavailable]').waitFor();
 const teacher=await open('teacher','ja-JP',{width:1100,height:780});
 const learner=await open('learner','en-US',{width:390,height:844});
 await teacher.hit('[data-classroom-create]');
 const code=await teacher.page.locator('[data-classroom-code]').innerText();
 const wrongClass=await open('wrong-class','ja-JP',{width:950,height:700});
 await wrongClass.page.locator('[data-classroom-code-input]').fill(code);await wrongClass.hit('[data-classroom-join]');
 await wrongClass.page.locator('[data-classroom-stage=ready] [role=status]').waitFor();
 assert.equal(await wrongClass.page.locator('[data-classroom-view=learner]').count(),0);
 await learner.page.locator('[data-classroom-code-input]').fill(code);await learner.hit('[data-classroom-join]');
 await learner.page.locator('[data-classroom-live]').waitFor();await teacher.page.locator('[data-classroom-live]').waitFor();
 await teacher.hit('[data-classroom-lock]');await learner.page.locator('[data-classroom-kit]').waitFor();
 await teacher.hit('[data-classroom-tab=work]');await teacher.hit('[data-classroom-assign]');
 await learner.hit('[data-classroom-tab=work]');await learner.page.locator('[data-classroom-assignment]').waitFor();
 await teacher.hit('[data-classroom-tab=walk]');
 const actualHero='magic-minato';
 await teacher.page.locator('[data-classroom-avatar]').selectOption(actualHero);
 const walk=teacher.page.locator('[data-classroom-walk]');
 await walk.locator('canvas[data-workshop-avatar="'+actualHero+'"][data-workshop-avatar-render=model]').waitFor();
 const school=walk.locator('[data-classroom-door=school]');
 const walker=walk.locator('.workshop-3d-frame');
 for(let n=0;n<12&&!await school.isVisible();n++){
  const before=await walker.getAttribute('data-workshop-walker');
  const [x,z]=before.split(',').map(Number);
  const dir=x<12?'ArrowRight':x>12?'ArrowLeft':z>11?'ArrowUp':'ArrowDown';
  await teacher.hit('[data-workshop-step='+dir+']');
  await walker.locator('canvas[data-workshop-walk]:not([data-workshop-walk="'+before+'"])').waitFor();
 }
 await school.click();
 const interior=walk.locator('canvas[data-plaza-interior-webgl=school][data-plaza-interior-avatar="'+actualHero+'"][data-plaza-interior-avatar-render=model]');
 await interior.waitFor();
 assert(!teacher.wire.some(frame=>frame.includes(actualHero)),'the selected protagonist stays local');
 if(process.env.QA_OUTPUT){
  await mkdir(process.env.QA_OUTPUT,{recursive:true});
  await walk.locator('[data-plaza-interior=school]').screenshot({path:join(process.env.QA_OUTPUT,'classroom-stage-same-protagonist.png')});
 }
 assert(learner.wire.some(frame=>JSON.parse(frame).type==='subscribe'));
 for(const client of [teacher,learner]){
  assert(!client.wire.some(frame=>frame.includes('credential')||frame.includes('Bearer')));
  assert(!(await client.page.evaluate(()=>JSON.stringify([location.href,...Object.values(localStorage),...Object.values(sessionStorage)]))).includes('eyJ'));
 }
 const where=process.env.QA_OUTPUT;
 if(where){await mkdir(where,{recursive:true});await learner.page.locator('[data-classroom-view=learner]').screenshot({path:join(where,'classroom-stage-learner.png')});}
 console.log('PASS standalone class build, exact HTTPS guard, scoped authentication via a synthetic portal proxy including cross-class refusal, automatic assignment delivery and no bearer tokens in browser state or frames.');
}finally{await browser?.close();await vite?.close();await api?.close();await rm(work,{recursive:true,force:true});}
