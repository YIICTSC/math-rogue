import {createPublicKey,verify,type JsonWebKey,type KeyObject} from 'node:crypto';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';
import type {SchoolIdentityVerifier} from './islandClassroomCore';

type Key=Readonly<{kid:string;jwk:JsonWebKey}>;
type School=Readonly<{tenant:string;teachers:readonly string[]}>;
type Options=Readonly<{issuer:string;audience:string;clientId:string;keys:readonly Key[];schools:readonly School[];requireClassScope?:boolean;now?:()=>number}>;
const base64=/^[A-Za-z0-9_-]+$/;
const kidPattern=/^[A-Za-z0-9_-]{1,96}$/;
const nowInSeconds=()=>Math.floor(Date.now()/1000);
const integer=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
const text=(v:unknown,max:number):v is string=>typeof v==='string'&&v.length>0&&v.length<=max&&!/[\u0000-\u001f\u007f]/.test(v);
const headerFields=new Set(['alg','typ','kid']);
function decode(part:string,bytes:number){
 if(!base64.test(part))return null;
 const decoded=Buffer.from(part,'base64url');
 return decoded.length<=bytes&&decoded.toString('base64url')===part?decoded:null;
}
function json(part:string,bytes:number){
 const decoded=decode(part,bytes);if(!decoded)return null;
 try{return visitRecord(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded)));}catch{return null;}
}

/** Verifies a pinned RFC 9068 access-token profile, not OpenID ID tokens.
 * The configured school operator supplies issuer keys and an explicit teacher allowlist.
 * No token controls key lookups; there are no browser-role, visit-key or unverified fallbacks. */
export function createSchoolAccessTokenVerifier(options:Options):SchoolIdentityVerifier{
 const {issuer,audience,clientId,requireClassScope=false,now=nowInSeconds}=options;
 const url=new URL(issuer);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!text(issuer,250)
  ||!text(audience,255)||!text(clientId,255)||!options.keys.length||options.keys.length>12||!options.schools.length||options.schools.length>24)
  throw Error('School authentication is not configured');
 const keys=new Map<string,KeyObject>(),schools=new Map<string,Set<string>>();
 for(const {kid,jwk} of options.keys){
  if(!kidPattern.test(kid)||keys.has(kid)||jwk.kty!=='RSA'||typeof jwk.n!=='string'||typeof jwk.e!=='string'||jwk.d!==undefined
   ||jwk.use!==undefined&&jwk.use!=='sig'||jwk.alg!==undefined&&jwk.alg!=='RS256')throw Error('Invalid school issuer key');
  const key=createPublicKey({key:{kty:'RSA',n:jwk.n,e:jwk.e},format:'jwk'});
  const bits=key.asymmetricKeyDetails?.modulusLength??0;
  if(key.asymmetricKeyType!=='rsa'||bits<2048||bits>4096)throw Error('Unsupported issuer key');
  keys.set(kid,key);
 }
 for(const school of options.schools){
  if(!kidPattern.test(school.tenant)||schools.has(school.tenant)||school.teachers.length>100||!school.teachers.every(s=>text(s,256)))
   throw Error('Invalid school tenant or teacher allowlist');
  schools.set(school.tenant,new Set(school.teachers));
 }
 return async token=>{
  if(typeof token!=='string'||token.length>4096||token.length<40)return null;
  const parts=token.split('.');
  if(parts.length!==3)return null;
  const [encoded,payload,signed]=parts;
  const h=json(encoded,384),signature=decode(signed,512);
  if(!h||!signature||Object.keys(h).some(k=>!headerFields.has(k))||h.alg!=='RS256'
   ||h.typ!=='at+jwt'&&h.typ!=='application/at+jwt'||typeof h.kid!=='string'||!kidPattern.test(h.kid))return null;
  const key=keys.get(h.kid);
  if(!key||!verify('RSA-SHA256',Buffer.from(encoded+'.'+payload),key,signature))return null;
  const p=json(payload,2700),t=now();
  if(!p||!integer(t)||p.iss!==issuer||p.aud!==audience||p.client_id!==clientId
   ||!text(p.sub,256)||!text(p.jti,256)||!integer(p.iat)||!integer(p.exp)||p.exp<=t||p.iat>t+20
   ||p.exp<=p.iat||p.exp-p.iat>1200||(p.nbf!==undefined&&(!integer(p.nbf)||p.nbf>t+20))
   ||!text(p.scope,512)||!p.scope.split(' ').includes('island:classroom')
   ||typeof p.tenant!=='string'||!kidPattern.test(p.tenant)||!Array.isArray(p.roles)||p.roles.length>12
   ||!p.roles.every(v=>text(v,96)))return null;
  const classScope=p.class_scope;
  if(classScope!==undefined&&(typeof classScope!=='string'||!kidPattern.test(classScope))||
   requireClassScope&&classScope===undefined)return null;
  const allowlist=schools.get(p.tenant);if(!allowlist)return null;
  const teacher=p.roles.includes('gakuro.teacher'),learner=p.roles.includes('gakuro.learner');
  if(teacher&&!allowlist.has(p.sub)||teacher===learner)return null;
  return {issuer,tenant:p.tenant,subject:p.sub,role:teacher?'teacher':'learner',...(typeof classScope==='string'?{classScope}:{})};
 };
}
