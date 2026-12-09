import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import {WebSocket} from 'ws';

const work=await mkdtemp(join(process.cwd(),'.island-pilot-host-'));
let service,ws;
try{
 const entry=join(work,'host.mjs'),keys=join(work,'key.mjs');
 const options={bundle:true,platform:'node',format:'esm',packages:'external'};
 await build({...options,entryPoints:['server/islandVisitPilotHost.ts'],outfile:entry});
 await build({...options,entryPoints:['server/islandVisitTrialGate.ts'],outfile:keys});
 const {launchIslandVisitPilot}=await import(entry);
 const {issueIslandVisitTrialCredential}=await import(keys);
 const origin='https://friends-trial.example.invalid',dist=join(work,'dist'),key=randomBytes(32);
 await mkdir(join(dist,'assets'),{recursive:true});
 await writeFile(join(dist,'island-social-trial.html'),'<main>Friends only</main>');
 await writeFile(join(dist,'assets/index-build.js'),'export {};');
 await writeFile(join(dist,'trial-build.json'),JSON.stringify({origin,kind:'island-social-pilot'}));
 const env={PORT:'0',ISLAND_SOCIAL_PILOT_ENABLE:'1',ISLAND_SOCIAL_PILOT_DIST:dist,ISLAND_TRIAL_SIGNING_KEY:key.toString('base64url'),ISLAND_TRIAL_STORE:join(work,'store'),RENDER_EXTERNAL_URL:origin};
 await assert.rejects(launchIslandVisitPilot({...env,ISLAND_SOCIAL_PILOT_ENABLE:'0'}));
 await assert.rejects(launchIslandVisitPilot({...env,RENDER_EXTERNAL_URL:'https://other-trial.example.invalid'}));
 service=await launchIslandVisitPilot(env);
 const local='http://127.0.0.1:'+service.port;
 const res=await fetch(local);assert.equal(res.status,200);assert.match(await res.text(),/Friends only/);
 assert.equal(res.headers.get('cache-control'),'no-store');assert.match(res.headers.get('content-security-policy'),/connect-src 'self'/);
 assert.equal(await (await fetch(local+'/health')).text(),'ok');
 assert.match((await fetch(local+'/assets/index-build.js')).headers.get('content-type'),/javascript/);
 for(const path of ['/trial-build.json','/classroom-trial.html','/index.html','/server/dist/island-visit-trial-issue.mjs'])assert.equal((await fetch(local+path)).status,404);
 const credential=issueIslandVisitTrialCredential(origin,key,'a'.repeat(32)).credential;
 ws=new WebSocket(local.replace('http','ws')+'/island-visit-trial',{origin});
 const reply=new Promise((r,j)=>{ws.once('message',p=>r(JSON.parse(String(p))));ws.once('error',j);});
 ws.once('open',()=>ws.send(JSON.stringify({type:'authenticate',credential})));
 assert.equal((await reply).type,'authenticated');
 console.log('PASS dedicated one-port pilot: opt-in, exact build origin, static allowlist, health and authenticated WebSocket, no classroom or admin routes.');
}finally{ws?.terminate();await service?.close();await rm(work,{recursive:true,force:true});}
