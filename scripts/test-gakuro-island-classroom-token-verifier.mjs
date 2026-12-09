import assert from 'node:assert/strict';
import {generateKeyPairSync,randomUUID,sign} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
const scope=await mkdtemp(join(process.cwd(),'.school-issuer-fixture-'));
try{
 const output=join(scope,'adapter.mjs');
 await build({entryPoints:['server/islandClassroomTokenVerifier.ts'],outfile:output,bundle:true,format:'esm',platform:'node'});
 const {createSchoolAccessTokenVerifier}=await import(pathToFileURL(output).href);
 const good=generateKeyPairSync('rsa',{modulusLength:2048});
 const outsider=generateKeyPairSync('rsa',{modulusLength:2048});
 const config={issuer:'https://school-issuer.invalid',audience:'https://class-resource.invalid',clientId:'isolated-class-client',
  keys:[{kid:'test-rsa',jwk:good.publicKey.export({format:'jwk'})}],schools:[{tenant:'school1',teachers:['owner']}],now:()=>2000};
 const verify=createSchoolAccessTokenVerifier(config);
 const base={iss:config.issuer,aud:config.audience,sub:'owner',jti:randomUUID(),scope:'island:classroom',
  tenant:'school1',roles:['gakuro.teacher'],client_id:config.clientId,iat:1960,exp:2100};
 const header={typ:'at+jwt',alg:'RS256',kid:'test-rsa'};
 const segment=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 function token(body={},metadata={},key=good.privateKey){
  const input=segment({...header,...metadata})+'.'+segment({...base,...body});
  return input+'.'+sign('RSA-SHA256',Buffer.from(input),key).toString('base64url');
 }
 assert.deepEqual(await verify(token()),{issuer:config.issuer,tenant:'school1',subject:'owner',role:'teacher'});
 assert.deepEqual(await verify(token({sub:'learner1',roles:['gakuro.learner']})),{issuer:config.issuer,tenant:'school1',subject:'learner1',role:'learner'});
 for(const claims of [{exp:2000},{nbf:2021},{iat:4000},{exp:4000},{iss:'https://other-issuer.invalid'},{aud:'wrong'},
  {client_id:'different-client'},{tenant:'different-school'},{sub:'not-appointed'},{scope:'openid'},
  {roles:['gakuro.teacher','gakuro.learner']},{roles:[]},{jti:undefined}]){
  assert.equal(await verify(token(claims)),null);
 }
 for(const metadata of [{typ:'JWT'},{alg:'HS256'},{kid:'unconfigured'},{jku:'https://other-issuer.invalid/keys'}]){
  assert.equal(await verify(token({},metadata)),null);
 }
 assert.equal(await verify(token({}, {}, outsider.privateKey)),null);
 assert.equal(await verify('opaque closed trial key'),null);
 const scoped=createSchoolAccessTokenVerifier({...config,requireClassScope:true});
 assert.equal(await scoped(token()),null);
 assert.equal(await scoped(token({class_scope:'unstructured group name'})),null);
 assert.deepEqual(await scoped(token({class_scope:'opaque-class-a'})),{issuer:config.issuer,tenant:'school1',subject:'owner',role:'teacher',classScope:'opaque-class-a'});
 assert.equal(await scoped(token({class_scope:'opaque-class-a',sub:'unexpected-teacher'})),null);
 assert.throws(()=>createSchoolAccessTokenVerifier({...config,keys:[]}));
 assert.throws(()=>createSchoolAccessTokenVerifier({...config,issuer:'http://school-issuer.invalid'}));
 assert.throws(()=>createSchoolAccessTokenVerifier({...config,keys:[{kid:'private',jwk:good.privateKey.export({format:'jwk'})}]}));
 console.log('PASS pinned school access-token adapter: verified roles and appointed teachers only, separate from visit keys, invalid issuer/audience/expiry/key rejected.');
}finally{await rm(scope,{recursive:true,force:true});}
