import {createReadStream,readFileSync,statSync} from 'node:fs';
import {isAbsolute,join,resolve} from 'node:path';
import type {IncomingMessage,ServerResponse} from 'node:http';
import {createIslandVisitStagingService} from './islandVisitDevelopment';
import {createIslandGardenDevStore} from './islandGardenDevStore';
import {readVisitTrialSize} from '../src/mini-games/gakuro-island/islandVisitWire';

const headers={'Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',
 'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"};
const safeAsset=/^\/assets\/[0-9A-Za-z_-]+\.(?:css|js)$/;
const entry='island-social-trial.html';

export async function launchIslandVisitPilot(env:NodeJS.ProcessEnv=process.env){
 const {ISLAND_SOCIAL_PILOT_ENABLE:enable,ISLAND_TRIAL_STORE:dir,ISLAND_TRIAL_SIGNING_KEY:key}=env;
 const origin=env.ISLAND_TRIAL_ORIGIN||env.RENDER_EXTERNAL_URL;
 const root=resolve(env.ISLAND_SOCIAL_PILOT_DIST||'dist-island-social-trial');
 const players=Number(env.ISLAND_TRIAL_PARTICIPANTS||12),capacity=readVisitTrialSize(players);
 const port=Number(env.PORT||10000);
 const host=env.ISLAND_SOCIAL_PILOT_BIND==='edge'?'0.0.0.0':'127.0.0.1';
 if(enable!=='1'||!origin||!dir||!isAbsolute(dir)||!key||!/^[A-Za-z0-9_-]{43}$/.test(key)||!capacity||
  !Number.isInteger(port)||port<0||port>65535||host==='0.0.0.0'&&port===0)throw Error('Invalid Island social pilot configuration');
 const originUrl=new URL(origin),secret=Buffer.from(key,'base64url');
 if(originUrl.protocol!=='https:'||originUrl.origin!==origin||secret.length!==32||secret.toString('base64url')!==key)throw Error('Invalid pilot HTTPS configuration');
 const manifest=JSON.parse(readFileSync(join(root,'trial-build.json'),'utf-8'));
 if(manifest.origin!==origin||manifest.kind!=='island-social-pilot'||!statSync(join(root,entry)).isFile())throw Error('The pilot build is not for this HTTPS origin');
 function serve(req:IncomingMessage,res:ServerResponse){
  const raw=req.url||'',route=raw.split('?')[0];
  res.setHeader('Cache-Control','no-store');for(const [k,v] of Object.entries(headers))res.setHeader(k,v);
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'}).end();return;}
  if(route==='/health'){res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'}).end(req.method==='HEAD'?undefined:'ok');return;}
  const isEntry=route==='/'||route==='/'+entry,isAsset=safeAsset.test(route);
  if(!isEntry&&!isAsset){res.writeHead(404).end();return;}
  const file=join(root,isEntry?entry:route.slice(1));
  let size:number;try{const st=statSync(file);if(!st.isFile())throw Error('not a file');size=st.size;}catch{res.writeHead(404).end();return;}
  const contentType=isEntry?'text/html; charset=utf-8':route.endsWith('.js')?'application/javascript; charset=utf-8':'text/css; charset=utf-8';
  res.writeHead(200,{'Content-Type':contentType,'Content-Length':size});
  if(req.method==='HEAD'){res.end();return;}
  createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 }
 const service=createIslandVisitStagingService(origin,secret,{gardenStore:createIslandGardenDevStore(dir),maxPlayers:capacity,httpHandler:serve,host});
 const listening=await service.listen(port);
 return {port:listening,close:service.close};
}

if(process.argv[1]?.endsWith('/island-visit-pilot.mjs')){
 void launchIslandVisitPilot().then(service=>{
  console.log('Island social pilot listening on port '+service.port);
  let stopped=false;
  function stop(){if(!stopped){stopped=true;void service.close().catch(()=>{process.exitCode=1;});}}
  process.on('SIGTERM',stop);process.on('SIGINT',stop);
 }).catch(()=>{console.error('Island social pilot could not start. Verify opt-in, build origin, port and private storage.');process.exitCode=1;});
}
