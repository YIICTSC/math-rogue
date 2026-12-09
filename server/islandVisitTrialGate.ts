import {createHmac,timingSafeEqual} from 'node:crypto';
import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';

const MAX_SPAN=10*60_000;
const DOMAIN='learning-rogue:island:closed-trial:v1\n';
const credential=/^[A-Za-z0-9_-]{43,440}\.[A-Za-z0-9_-]{43}$/;
const subjectPattern=/^[a-f0-9]{32}$/;
export type IslandTrialAdmission=Readonly<{subject:string;expiresAt:number}>;
/** Offline-issued access for a closed test. Not an account, teacher credential, or public sign-up. */
export function createIslandVisitTrialGate(origin:string,secret:Uint8Array){
 const url=new URL(origin);
 if(url.protocol!=='https:'||url.origin!==origin||secret.length<32)throw Error('Invalid closed trial configuration');
 const key=Buffer.from(secret);
 return (token:unknown,now:number):IslandTrialAdmission|null=>{
  if(typeof token!=='string'||!credential.test(token)||!Number.isSafeInteger(now)||now<0)return null;
  const [body,sig]=token.split('.');
  const expected=createHmac('sha256',key).update(DOMAIN).update(body).digest();
  const signature=Buffer.from(sig,'base64url');
  if(signature.length!==expected.length||signature.toString('base64url')!==sig||!timingSafeEqual(expected,signature))return null;
  let d:Record<string,unknown>|null=null;
  try{const bytes=Buffer.from(body,'base64url');if(bytes.toString('base64url')!==body)return null;d=visitRecord(JSON.parse(bytes.toString('utf8')));}catch{return null;}
  if(!d||Object.keys(d).length!==6||d.v!==1||d.scope!=='island-visit-trial'||d.aud!==origin
   ||typeof d.sub!=='string'||!subjectPattern.test(d.sub)||typeof d.iat!=='number'||typeof d.exp!=='number'
   ||!Number.isSafeInteger(d.iat)||!Number.isSafeInteger(d.exp)||d.iat<0||now<d.iat||now>=d.exp||d.exp-d.iat>MAX_SPAN)return null;
  return Object.freeze({subject:d.sub,expiresAt:d.exp});
 };
}

/** Run by the closed-test operator, never by a game client or a public route. */
export function issueIslandVisitTrialCredential(origin:string,secret:Uint8Array,subject:string,now=Date.now(),lifetime=5*60_000){
 const verify=createIslandVisitTrialGate(origin,secret);
 if(!subjectPattern.test(subject)||!Number.isSafeInteger(lifetime)||lifetime<1000||lifetime>MAX_SPAN
  ||!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(now+lifetime))throw Error('Invalid closed-trial issuance request');
 const expiresAt=now+lifetime;
 const encoded=Buffer.from(JSON.stringify({v:1,scope:'island-visit-trial',aud:origin,sub:subject,iat:now,exp:expiresAt})).toString('base64url');
 const sig=createHmac('sha256',secret).update(DOMAIN).update(encoded).digest('base64url');
 const credential=encoded+'.'+sig;
 if(!verify(credential,now))throw Error('Token is outside the supported scope');
 return {subject,expiresAt,credential};
}
