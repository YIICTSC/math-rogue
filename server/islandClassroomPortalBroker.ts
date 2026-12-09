/**
 * Bridge contract for the management portal's server runtime. There is deliberately
 * no route here. The caller has to supply its authenticated membership lookup and
 * keep the signing keys in the portal/proxy, never in browser code.
 */
type ApprovedMembership=Readonly<{
 organizationType:'school';organizationId:string;groupId:string;accountId:string;
 role:'teacher'|'learner';active:boolean;
}>;
type Broker<S>=Readonly<{
 issuer:string;audience:string;clientId:string;kid:string;signingKey:CryptoKey;identityKey:CryptoKey;
 membership:(authenticatedSession:S,selectedGroup:string)=>Promise<ApprovedMembership|null>;
 now?:()=>number;
}>;
const id=/^[A-Za-z0-9_-]{1,140}$/;
const validId=(x:unknown):x is string=>typeof x==='string'&&id.test(x);
const enc=new TextEncoder();
function base64(bytes:Uint8Array):string{
 return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
const pack=(value:unknown)=>base64(enc.encode(JSON.stringify(value)));
export function createClassroomPortalBroker<S>(config:Broker<S>){
 const url=new URL(config.issuer);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||config.issuer.length>250
  ||!config.audience||config.audience.length>255||!config.clientId||config.clientId.length>255||!validId(config.kid)||
  config.kid.length>96||typeof config.membership!=='function'||config.signingKey.type!=='private'||config.signingKey.extractable
  ||config.signingKey.algorithm.name!=='RSASSA-PKCS1-v1_5'||!config.signingKey.usages.includes('sign')
  ||(config.signingKey.algorithm as RsaHashedKeyAlgorithm).hash.name!=='SHA-256'
  ||(config.signingKey.algorithm as RsaHashedKeyAlgorithm).modulusLength<2048
  ||(config.signingKey.algorithm as RsaHashedKeyAlgorithm).modulusLength>4096
  ||config.identityKey.type!=='secret'||config.identityKey.extractable||config.identityKey.algorithm.name!=='HMAC'
  ||!config.identityKey.usages.includes('sign')||(config.identityKey.algorithm as HmacKeyAlgorithm).hash.name!=='SHA-256'
  ||(config.identityKey.algorithm as HmacKeyAlgorithm).length<256)throw Error('Classroom portal broker configuration is incomplete');
 const mapped=async(context:string,parts:readonly string[])=>base64(new Uint8Array(await crypto.subtle.sign('HMAC',config.identityKey,enc.encode(JSON.stringify(['learning-rogue-island',context,...parts])))));
 return async function portalGrant(authenticatedSession:S,selectedGroup:unknown){
  if(!validId(selectedGroup))return null;
  try{
   const member=await config.membership(authenticatedSession,selectedGroup);
   if(!member||member.organizationType!=='school'||member.active!==true||member.groupId!==selectedGroup||
    !validId(member.accountId)||!validId(member.organizationId)||!validId(member.groupId)||member.role!=='teacher'&&member.role!=='learner')return null;
   const [tenant,classScope,subject]=await Promise.all([
    mapped('tenant',[config.issuer,member.organizationId]),
    mapped('class',[config.issuer,member.organizationId,member.groupId]),
    mapped('member',[config.issuer,member.organizationId,member.accountId]),
   ]);
   const at=config.now?config.now():Math.floor(Date.now()/1000);
   if(!Number.isSafeInteger(at)||at<0||at>Number.MAX_SAFE_INTEGER-300)return null;
   const expires=at+300;
   const header=pack({typ:'at+jwt',alg:'RS256',kid:config.kid});
   const claims=pack({iss:config.issuer,aud:config.audience,client_id:config.clientId,tenant,class_scope:classScope,
    sub:subject,jti:crypto.randomUUID(),iat:at,nbf:at,exp:expires,scope:'island:classroom',roles:['gakuro.'+member.role]});
   const input=header+'.'+claims;
   const signature=base64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',config.signingKey,enc.encode(input))));
   return {token:input+'.'+signature,expiresAt:expires,tenant,classScope,subject,role:member.role};
  }catch{return null;}
 };
}
