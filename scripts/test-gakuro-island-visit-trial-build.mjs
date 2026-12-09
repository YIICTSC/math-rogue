import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {randomBytes} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const origin='https://test-island.example';
async function visible({mode,flag='1',dev=false,host=origin,expected=origin}){
 const code=await build({stdin:{contents:"import {islandVisitDevAvailable as visible} from './src/mini-games/gakuro-island/IslandVisitPanel'; export {visible};",resolveDir:process.cwd()},write:false,platform:'node',format:'esm',bundle:true,minify:true,loader:{'.css':'empty'},define:{
  'import.meta.env.MODE':JSON.stringify(mode),'import.meta.env.DEV':String(dev),'import.meta.env.VITE_ISLAND_VISIT_TRIAL':JSON.stringify(flag),
  'import.meta.env.VITE_ISLAND_VISIT_TRIAL_ORIGIN':JSON.stringify(expected),'import.meta.env.VITE_ISLAND_VISIT_DEV':'"0"','location':JSON.stringify(((u)=>({origin:u.origin,protocol:u.protocol,host:u.host}))(new URL(host))),
 }});
 const m=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'));return m.visible;
}
for(const [config,on] of [
 [{mode:'production'},false],[{mode:'island-closed-trial'},true],
 [{mode:'island-closed-trial',host:'https://another.example'},false],
 [{mode:'island-closed-trial',host:'http://test-island.example',expected:'http://test-island.example'},false],
 [{mode:'island-closed-trial',flag:'0'},false],[{mode:'development',dev:true},true],
])assert.equal(await visible(config),on,JSON.stringify(config));
const work=await mkdtemp(join(process.cwd(),'.island-trial-build-'));
try{
 const file=join(work,'entry.mjs'),issue=join(work,'issue.mjs'),gate=join(work,'gate.mjs');
 await build({entryPoints:{entry:'server/islandVisitTrialLauncher.ts',issue:'server/islandVisitTrialIssue.ts',gate:'server/islandVisitTrialGate.ts'},outdir:work,outExtension:{'.js':'.mjs'},bundle:true,platform:'node',format:'esm',packages:'external'});
 const net=createServer();await new Promise((ok,no)=>{net.once('error',no);net.listen(0,'127.0.0.1',ok);});
 const port=net.address().port;await new Promise(ok=>net.close(ok));
 const cfg={...process.env,ISLAND_TRIAL_ENABLE:'0',ISLAND_TRIAL_ORIGIN:origin,ISLAND_TRIAL_PORT:String(port),ISLAND_TRIAL_SIGNING_KEY:randomBytes(32).toString('base64url'),ISLAND_TRIAL_STORE:join(work,'store')};
 const run=(env,entry=file)=>{
  const child=spawn(process.execPath,[entry],{env,stdio:['ignore','pipe','pipe']});let out='';
  const exit=new Promise((ok,no)=>{child.once('error',no);child.once('exit',code=>ok({code,out}));});
  const ready=new Promise(resolve=>child.stdout.on('data',x=>{if(String(x).includes('listening on loopback'))resolve();}));
  child.stdout.on('data',x=>{out+=x;});child.stderr.on('data',x=>{out+=x;});
  return {child,exit,ready};
 };
 assert.equal((await run(cfg).exit).code,1);
 assert.equal((await run(cfg,issue).exit).code,1);
 const valid={...cfg,ISLAND_TRIAL_ENABLE:'1'};
 const minted=await run(valid,issue).exit;assert.equal(minted.code,0);
 const one=JSON.parse(minted.out);
 const two=JSON.parse((await run({...valid,ISLAND_TRIAL_SUBJECT:one.subject},issue).exit).out);
 assert.equal(two.subject,one.subject);assert(!minted.out.includes(cfg.ISLAND_TRIAL_SIGNING_KEY));
 const {createIslandVisitTrialGate}=await import(pathToFileURL(gate).href);
 const verify=createIslandVisitTrialGate(origin,Buffer.from(cfg.ISLAND_TRIAL_SIGNING_KEY,'base64url'));
 assert.equal(verify(one.credential,Date.now())?.subject,one.subject);assert.equal(verify(two.credential,two.expiresAt),null);

 assert.equal((await run({...cfg,ISLAND_TRIAL_ENABLE:'1',ISLAND_TRIAL_ORIGIN:'http://test-island.example'}).exit).code,1);
 for(const size of ['5','13','012','40']){
  assert.equal((await run({...cfg,ISLAND_TRIAL_ENABLE:'1',ISLAND_TRIAL_PARTICIPANTS:size}).exit).code,1);
 }
 const good=run({...cfg,ISLAND_TRIAL_ENABLE:'1',ISLAND_TRIAL_PARTICIPANTS:'12'});let timer;
 try{
  await Promise.race([good.ready,good.exit.then(()=>{throw Error('trial launcher exited before listening');}),new Promise((_,no)=>{timer=setTimeout(()=>no(Error('not running')),4000);})]);
  const res=await fetch('http://127.0.0.1:'+port);assert.equal(res.status,404);
 }finally{clearTimeout(timer);good.child.kill('SIGTERM');const result=await good.exit;assert.equal(result.code,0);assert(!result.out.includes(cfg.ISLAND_TRIAL_SIGNING_KEY));}
 console.log('PASS closed staging build gate: isolated mode, exact HTTPS origin and opt-in; standalone listener fails closed and starts on loopback only.');
}finally{await rm(work,{recursive:true,force:true});}
