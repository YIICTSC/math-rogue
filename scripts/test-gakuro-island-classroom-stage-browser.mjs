import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,randomUUID,sign,X509Certificate} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer as netServer} from 'node:net';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import {extname,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build as esbuild} from 'esbuild';
import {build,createServer} from 'vite';
import {chromium} from 'playwright';

const work=await mkdtemp(join(process.cwd(),'.classroom-stage-client-'));
let api,vite,browser;
try{
 const sources=['islandClassroomTrialHttp','islandClassroomStore','islandClassroomTokenVerifier'];
 await esbuild({entryPoints:sources.map(name=>'server/'+name+'.ts'),outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node',packages:'external'});
 const [http,store,auth]=await Promise.all(sources.map(name=>import(pathToFileURL(join(work,name+'.mjs')).href)));
 const server=netServer();await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok);});
 const port=server.address().port;await new Promise(r=>server.close(r));
 const origin='https://127.0.0.1:'+port,client='test-stage-client',issuer='https://stage-fixture.invalid',audience=origin+'/island-classroom-trial';
 const rsa=generateKeyPairSync('rsa',{modulusLength:2048});
 const verify=auth.createSchoolAccessTokenVerifier({issuer,audience,clientId:client,keys:[{kid:'fixture',jwk:rsa.publicKey.export({format:'jwk'})}],
  schools:[{tenant:'isolated',teachers:['host-fixture']}]});
 const claims=(role,sub)=>{
  const now=Math.floor(Date.now()/1000),pack=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const payload=pack({kid:'fixture',alg:'RS256',typ:'at+jwt'})+'.'+pack({iss:issuer,aud:audience,client_id:client,tenant:'isolated',roles:['gakuro.'+role],
   sub,jti:randomUUID(),scope:'island:classroom',iat:now-1,exp:now+300});
  return payload+'.'+sign('RSA-SHA256',Buffer.from(payload),rsa.privateKey).toString('base64url');
 };
 const temporaryAccounts=new Map([['teacher',claims('teacher','host-fixture')],['learner',claims('learner','learner-fixture')]]);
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
   const role=req.headers.cookie?.match(/(?:^|; )synthetic-role=(teacher|learner)(?:;|$)/)?.[1];
   const token=temporaryAccounts.get(role);
   if(token)out.setHeader('authorization','Bearer '+token);
  };
  proxy.on('proxyReq',inject);proxy.on('proxyReqWs',inject);
 }
 const proxied={target:'http://127.0.0.1:'+apiPort,configure:bridge,changeOrigin:false};
 const media={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css'};
 vite=await createServer({configFile:false,logLevel:'error',appType:'custom',
  server:{host:'127.0.0.1',port,strictPort:true,watch:null,hmr:false,https:{cert,key},
   proxy:{'/island-classroom-trial':proxied,'/island-classroom-stream':{...proxied,ws:true,rewriteWsOrigin:false}}},
  plugins:[{name:'built-classroom-static-only',configureServer(s){s.middlewares.use(async(req,res,next)=>{
   const path=req.url?.split('?')[0]??'';
   if(path==='/island-classroom-trial')return next();
   if(path!=='/classroom-trial.html'&&!/^\/assets\/[A-Za-z0-9._-]+\.(?:js|css)$/.test(path)){res.statusCode=404;res.end();return;}
   try{res.setHeader('Content-Type',media[extname(path)]);res.end(await readFile(join(assets,path)));}
   catch{res.statusCode=404;res.end();}
  });}}]});
 await vite.listen();
 const spki=createHash('sha256').update(new X509Certificate(cert).publicKey.export({type:'spki',format:'der'})).digest('base64');
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--ignore-certificate-errors-spki-list='+spki]});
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
 await learner.page.locator('[data-classroom-code-input]').fill(code);await learner.hit('[data-classroom-join]');
 await learner.page.locator('[data-classroom-live]').waitFor();await teacher.page.locator('[data-classroom-live]').waitFor();
 await teacher.hit('[data-classroom-lock]');await learner.page.locator('[data-classroom-kit]').waitFor();
 await teacher.hit('[data-classroom-tab=work]');await teacher.hit('[data-classroom-assign]');
 await learner.hit('[data-classroom-tab=work]');await learner.page.locator('[data-classroom-assignment]').waitFor();
 assert(learner.wire.some(frame=>JSON.parse(frame).type==='subscribe'));
 for(const client of [teacher,learner]){
  assert(!client.wire.some(frame=>frame.includes('credential')||frame.includes('Bearer')));
  assert(!(await client.page.evaluate(()=>JSON.stringify([location.href,...Object.values(localStorage),...Object.values(sessionStorage)]))).includes('eyJ'));
 }
 const where=process.env.QA_OUTPUT;
 if(where){await mkdir(where,{recursive:true});await learner.page.locator('[data-classroom-view=learner]').screenshot({path:join(where,'classroom-stage-learner.png')});}
 console.log('PASS standalone class build, exact HTTPS guard, authentication via a synthetic proxy only, automatic assignment delivery and no bearer tokens in browser state or frames.');
}finally{await browser?.close();await vite?.close();await api?.close();await rm(work,{recursive:true,force:true});}
