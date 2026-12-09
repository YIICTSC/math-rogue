import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';

const work=await mkdtemp(join(process.cwd(),'.classroom-portal-contract-'));
try{
 await build({entryPoints:['server/islandClassroomPortalBroker.ts','server/islandClassroomTokenVerifier.ts'],
  outdir:work,outExtension:{'.js':'.mjs'},bundle:true,format:'esm',platform:'node'});
 const {createClassroomPortalBroker}=await import(pathToFileURL(join(work,'islandClassroomPortalBroker.mjs')).href);
 const {createSchoolAccessTokenVerifier}=await import(pathToFileURL(join(work,'islandClassroomTokenVerifier.mjs')).href);
 const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},false,['sign','verify']);
 const pub=await crypto.subtle.exportKey('jwk',pair.publicKey);
 const identityKey=await crypto.subtle.generateKey({name:'HMAC',hash:'SHA-256',length:256},false,['sign']);
 const issuer='https://test-portal.invalid',audience='https://class-stage.invalid',clientId='closed-class-test',kid='test-key';
 const members=new Map([
  ['verified-teacher-session/group-a',{organizationType:'school',organizationId:'test-organization',groupId:'group-a',accountId:'educator-A',role:'teacher',active:true}],
  ['verified-teacher-session/group-b',{organizationType:'school',organizationId:'test-organization',groupId:'group-b',accountId:'educator-A',role:'teacher',active:true}],
  ['verified-student-session/group-a',{organizationType:'school',organizationId:'test-organization',groupId:'group-a',accountId:'student-B',role:'learner',active:true}],
  ['revoked-session/group-a',{organizationType:'school',organizationId:'test-organization',groupId:'group-a',accountId:'educator-Z',role:'teacher',active:false}],
  ['family-session/group-a',{organizationType:'family',organizationId:'wrong-kind',groupId:'group-a',accountId:'adult-family',role:'teacher',active:true}],
 ]);
 const broker=createClassroomPortalBroker({issuer,audience,clientId,kid,signingKey:pair.privateKey,identityKey,
  membership:async(session,group)=>members.get(session+'/'+group)??null,now:()=>1000});
 assert.equal(await broker('unknown-session','group-a'),null);
 assert.equal(await broker('verified-student-session','group-b'),null);
 assert.equal(await broker('revoked-session','group-a'),null);
 assert.equal(await broker('family-session','group-a'),null);
 const a=await broker('verified-teacher-session','group-a'),b=await broker('verified-teacher-session','group-b'),learner=await broker('verified-student-session','group-a');
 assert.equal(a.role,'teacher');assert.equal(learner.role,'learner');assert.equal(a.tenant,b.tenant);assert.equal(a.subject,b.subject);
 assert.notEqual(a.classScope,b.classScope);assert.equal(a.classScope,learner.classScope);assert.notEqual(a.subject,learner.subject);
 const decode=grant=>Buffer.from(grant.token.split('.')[1],'base64url').toString('utf8');
 assert(!decode(a).includes('educator-A')&&!decode(a).includes('group-a')&&!decode(a).includes('test-organization'));
 let now=1000;
 const verifier=createSchoolAccessTokenVerifier({issuer,audience,clientId,requireClassScope:true,keys:[{kid,jwk:pub}],
  schools:[{tenant:a.tenant,teachers:[a.subject]}],now:()=>now});
 assert.equal((await verifier(a.token)).classScope,a.classScope);
 assert.equal((await verifier(b.token)).classScope,b.classScope);
 assert.equal((await verifier(learner.token)).role,'learner');
 now=1300;
 assert.equal(await verifier(a.token),null);
 console.log('PASS portal bridge contract: only verified school membership can receive scoped credentials; group boundaries, opaque identity and short expiry verified.');
}finally{await rm(work,{recursive:true,force:true});}
