import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,randomUUID} from 'node:crypto';
import {execFileSync,spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {mkdtemp,writeFile,chmod,rm} from 'node:fs/promises';
import {join} from 'node:path';

const work=await mkdtemp(join(process.cwd(),'.island-classroom-launcher-'));
const running=[];
try{
 execFileSync(process.execPath,['server/build-island-classroom-trial.mjs',work],{stdio:'pipe'});
 const socket=createServer();await new Promise((r,n)=>{socket.once('error',n);socket.listen(0,'127.0.0.1',r);});
 const port=socket.address().port;await new Promise(r=>socket.close(r));
 const issuer='https://issuer.fixture.invalid',audience='https://isolated-classroom.fixture.invalid/island-classroom-trial',clientId='fixture-client';
 const key=generateKeyPairSync('rsa',{modulusLength:2048});
 const profile={issuer,audience,clientId,keys:[{kid:'fixture',jwk:key.publicKey.export({format:'jwk'})}],schools:[{tenant:'fixture1',teachers:['teacher1']}]};
 const trust=join(work,'trust.json');
 await writeFile(trust,JSON.stringify(profile),{mode:0o600});
 const config={ISLAND_CLASSROOM_ENABLE:'1',ISLAND_CLASSROOM_ORIGIN:'https://isolated-classroom.fixture.invalid',ISLAND_CLASSROOM_STORE:join(work,'records'),ISLAND_CLASSROOM_TRUST:trust,ISLAND_CLASSROOM_PORT:String(port)};
 function run(env){
  const child=spawn(process.execPath,[join(work,'classroom-trial.mjs')],{env:{PATH:process.env.PATH,...env}});running.push(child);
  let data='';
  let ready;
  const started=new Promise(resolve=>{ready=resolve;});
  const exit=new Promise((resolve,reject)=>{child.on('error',reject);child.once('exit',code=>resolve({code,data}));});
  for(const p of [child.stdout,child.stderr])p.on('data',chunk=>{data+=chunk.toString();if(data.includes('Classroom trial listening'))ready();});
  return {child,exit,started};
 }
 for(const patch of [{ISLAND_CLASSROOM_ENABLE:'0'},{ISLAND_CLASSROOM_ORIGIN:'http://localhost'},
  {ISLAND_CLASSROOM_TRUST:'trust.json'},{ISLAND_CLASSROOM_PORT:'80'},{ISLAND_CLASSROOM_STORE:'records'}])
  assert.equal((await run({...config,...patch}).exit).code,1);
 await chmod(trust,0o644);assert.equal((await run(config).exit).code,1);await chmod(trust,0o600);
 const live=run(config);let timer;
 try{
  await Promise.race([live.started,live.exit.then(x=>{throw Error(x.data);}),new Promise((_,no)=>{timer=setTimeout(()=>no(Error('Classroom trial did not start')),5000);})]);
  const path='http://127.0.0.1:'+port+'/island-classroom-trial';
  assert.equal((await fetch(path)).status,404);
  const t=Math.floor(Date.now()/1000),e=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const body=e({alg:'RS256',typ:'at+jwt',kid:'fixture'})+'.'+e({iss:issuer,aud:audience,client_id:clientId,sub:'teacher1',tenant:'fixture1',
   roles:['gakuro.teacher'],scope:'island:classroom',iat:t,exp:t+300,jti:randomUUID()});
  const token=body+'.'+sign('RSA-SHA256',Buffer.from(body),key.privateKey).toString('base64url');
  const headers={Origin:config.ISLAND_CLASSROOM_ORIGIN,'Content-Type':'application/json',Authorization:'Bearer '+token};
  const outside=await fetch(path,{method:'POST',headers:{...headers,Origin:'https://outside.fixture.invalid'},body:JSON.stringify({action:'create'})});
  assert.equal(outside.status,403);
  const created=await fetch(path,{method:'POST',headers,body:JSON.stringify({action:'create'})});assert.equal(created.status,200);
  assert.equal((await created.json()).classroom.role,'teacher');
 }finally{clearTimeout(timer);live.child.kill('SIGTERM');const stopped=await live.exit;assert.equal(stopped.code,0);assert(!stopped.data.includes(trust));}
 console.log('PASS classroom launcher is opt-in, loopback-only, validates private trust settings, and accepts only a pinned school access token and origin.');
}finally{for(const child of running)if(child.exitCode===null)child.kill('SIGTERM');await rm(work,{recursive:true,force:true});}
