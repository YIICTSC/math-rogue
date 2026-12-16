import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createServer} from 'node:https';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {PeerServer} from 'peer';
const bundle=await build({stdin:{contents:`
 import {createIslandVisitPeerAdapter,islandVisitPeerCode} from './src/mini-games/gakuro-island/islandVisitPeerTransport';
 const map={version:1,access:'view-only',width:5,height:5,terrain:Array(25).fill('grass')};
 const params=new URLSearchParams(location.search);
 const adapter=createIslandVisitPeerAdapter({project:()=>map,cottagesEnabled:true,options:{
   host:'127.0.0.1',port:Number(params.get('broker')),path:'/fixture',secure:true,config:{iceServers:[]},
 }});
 globalThis.fixture={adapter,short:islandVisitPeerCode};
`,loader:'ts',resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',write:false});
const temporary=await mkdtemp(join(tmpdir(),'island-peer-test-'));
const key=join(temporary,'key.pem'),cert=join(temporary,'cert.pem');
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',key,'-out',cert],{stdio:'ignore'});
const tls={key:await readFile(key),cert:await readFile(cert)};
const broker=await new Promise(resolve=>PeerServer({host:'127.0.0.1',port:0,path:'/fixture',ssl:tls,allow_discovery:false},resolve));
const web=createServer(tls,(req,res)=>{
 if(req.url==='/fixture.js'){res.setHeader('Content-Type','text/javascript');res.end(bundle.outputFiles[0].text);return;}
 res.setHeader('Content-Type','text/html');res.end('<script type="module" src="/fixture.js"></script>');
});
await new Promise(resolve=>web.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns']});
const contexts=[];
try{
 for(let i=0;i<2;i++)contexts.push(await browser.newContext({ignoreHTTPSErrors:true}));
 const [host,guest]=await Promise.all(contexts.map(c=>c.newPage()));
 const errors=[];for(const p of [host,guest])p.on('pageerror',error=>errors.push(error.message));
 const base='https://127.0.0.1:'+web.address().port+'/?broker='+broker.address().port;
 await Promise.all([host.goto(base),guest.goto(base)]);
 for(const p of [host,guest])await p.waitForFunction(()=>globalThis.fixture?.adapter.getSnapshot().phase==='idle');
 const snap=page=>page.evaluate(()=>fixture.adapter.getSnapshot());
 const wait=(page,phase)=>page.waitForFunction(value=>fixture.adapter.getSnapshot().phase===value,phase,{timeout:18_000});
 assert.equal((await snap(host)).phase,'idle');
 await host.evaluate(()=>fixture.adapter.open({confirmed:true}));await wait(host,'hosting');
 const code=await host.evaluate(()=>fixture.short(fixture.adapter.getSnapshot().code));
 assert.match(code,/^[A-F0-9]{10}$/);
 assert.equal(await guest.evaluate(()=>fixture.short('S-1234567890')),'');
 await guest.evaluate(code=>fixture.adapter.request('H-'+code),code);
 await wait(guest,'waiting');
 assert.equal((await snap(guest)).map,undefined,'no terrain before host approval');
 await host.waitForFunction(()=>fixture.adapter.getSnapshot().guests.some(g=>!g.approved));
 const seat=(await snap(host)).guests[0].seat;
 await host.evaluate(seat=>fixture.adapter.decide('approve',seat),seat);
 await wait(guest,'viewing');
 assert.deepEqual(Object.keys((await snap(guest)).map).sort(),['access','height','terrain','version','width']);
 await host.waitForFunction(()=>!!fixture.adapter.getSnapshot().cottages);
 await host.evaluate(()=>{
  const {adapter}=fixture;adapter.cottages({type:'cottages-open',tiles:[6],revision:adapter.getSnapshot().cottages.revision});
 });
 await guest.waitForFunction(()=>fixture.adapter.getSnapshot().cottages?.plots.length===1);
 await guest.evaluate(()=>{
  const {adapter}=fixture;adapter.cottages({type:'cottage-place',tile:6,style:'mint',revision:adapter.getSnapshot().cottages.revision});
 });
 await host.waitForFunction(()=>fixture.adapter.getSnapshot().cottages?.plots[0]?.style==='mint');
 await host.evaluate(seat=>fixture.adapter.decide('revoke',seat),seat);
 await guest.waitForFunction(()=>['ended','denied','paused'].includes(fixture.adapter.getSnapshot().phase));
 assert.equal((await snap(guest)).map,undefined);
 assert.deepEqual(errors,[]);
 console.log('HTTPS local PeerServer, two Chromium contexts, approved-only terrain, cottages and revocation passed.');
}finally{
 await browser.close();
 web.closeAllConnections();broker.closeAllConnections();
 await Promise.all([new Promise(resolve=>web.close(resolve)),new Promise(resolve=>broker.close(resolve))]);
 await rm(temporary,{recursive:true,force:true});
}
// PeerServer v1 retains internal housekeeping timers after HTTP close.
process.exit(0);
