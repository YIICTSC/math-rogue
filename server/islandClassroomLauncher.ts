import {lstatSync,readFileSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import {createIslandClassroomStore} from './islandClassroomStore';
import {createIslandClassroomTrialHttp} from './islandClassroomTrialHttp';
import {createSchoolAccessTokenVerifier} from './islandClassroomTokenVerifier';

type Trust=Parameters<typeof createSchoolAccessTokenVerifier>[0];
function readTrust(path:string):Trust{
 const st=lstatSync(path);
 if(!st.isFile()||(st.mode&0o077)!==0||st.size>64_000)throw Error('Invalid school trust file');
 const d=visitRecord(JSON.parse(readFileSync(path,'utf8')));
 if(!d||typeof d.issuer!=='string'||typeof d.audience!=='string'||typeof d.clientId!=='string'||d.requireClassScope!==undefined&&typeof d.requireClassScope!=='boolean'||!Array.isArray(d.keys)||!Array.isArray(d.schools))throw Error('Invalid school trust file');
 if(!d.keys.every(x=>{const item=visitRecord(x);return item&&typeof item.kid==='string'&&visitRecord(item.jwk);})
  ||!d.schools.every(x=>{const item=visitRecord(x);return item&&typeof item.tenant==='string'&&Array.isArray(item.teachers)&&item.teachers.every(s=>typeof s==='string');}))
  throw Error('Invalid school trust file');
 return {issuer:d.issuer,audience:d.audience,clientId:d.clientId,keys:d.keys as Trust['keys'],schools:d.schools as Trust['schools'],requireClassScope:d.requireClassScope===true};
}
async function launch(){
 const {ISLAND_CLASSROOM_ENABLE:on,ISLAND_CLASSROOM_ORIGIN:origin,ISLAND_CLASSROOM_TRUST:trust,ISLAND_CLASSROOM_STORE:dir,ISLAND_CLASSROOM_PORT:portText}=process.env;
 if(on!=='1'||!origin||!trust||!dir||!isAbsolute(trust)||!isAbsolute(dir))throw Error('Missing classroom staging configuration');
 const u=new URL(origin);if(u.origin!==origin||u.protocol!=='https:')throw Error('An exact HTTPS origin is required');
 const port=portText===undefined?4208:Number(portText);
 if(portText!==undefined&&(!/^\d{4,5}$/.test(portText)||String(port)!==portText)||!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid classroom staging port');
 const verify=createSchoolAccessTokenVerifier(readTrust(trust));
 const service=createIslandClassroomTrialHttp(origin,createIslandClassroomStore(dir),verify,{upstreamOnly:true});
 const bound=await service.listen(port);
 console.log('Classroom trial listening on loopback port '+bound);
 let stopping=false;
 const stop=()=>{if(stopping)return;stopping=true;void service.close().catch(()=>{process.exitCode=1;});};
 process.on('SIGINT',stop);process.on('SIGTERM',stop);
}
void launch().catch(()=>{
 console.error('Classroom trial was not started. Check opt-in, exact HTTPS origin, private issuer trust file, private data directory and port.');
 process.exitCode=1;
});
