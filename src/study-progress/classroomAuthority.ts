import type {ClassroomUnitCommand} from './classroomUnits';
const curve={name:'ECDSA',namedCurve:'P-256'} as const;
const algorithm={name:'ECDSA',hash:'SHA-256'} as const;
const encoded=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function decoded(value:unknown,size:number){
  if(typeof value!=='string'||value.length!==Math.ceil(size*4/3)||!/^[-_a-zA-Z0-9]+$/.test(value))return null;
  try{
    const bytes=Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    return bytes.length===size&&encoded(bytes)===value?bytes:null;
  }catch{return null;}
}
export function classroomTeacherKey(value:unknown){return decoded(value,65)?.[0]===4?value as string:undefined;}
export async function createClassroomTeacherKey(){
  const pair=await crypto.subtle.generateKey(curve,false,['sign','verify']);
  return {publicKey:encoded(new Uint8Array(await crypto.subtle.exportKey('raw',pair.publicKey))),privateKey:pair.privateKey};
}
export async function readClassroomTeacherKey(value:unknown){
  const publicKey=classroomTeacherKey(value);
  const bytes=publicKey&&decoded(publicKey,65);
  if(!bytes)return null;
  try{return await crypto.subtle.importKey('raw',bytes,curve,false,['verify']);}catch{return null;}
}
const payload=(room:string,member:string,command:ClassroomUnitCommand)=>new TextEncoder().encode(
  JSON.stringify(['gakuro-classroom-unit-v1',room,member,command.revision,command.unitId])
);
export async function signClassroomUnit(key:CryptoKey,room:string,member:string,cmd:ClassroomUnitCommand){
  return encoded(new Uint8Array(await crypto.subtle.sign(algorithm,key,payload(room,member,cmd))));
}
export async function verifyClassroomUnit(key:CryptoKey,room:string,member:string,cmd:ClassroomUnitCommand,signature:unknown){
  const bytes=decoded(signature,64);
  if(!bytes)return false;
  try{return await crypto.subtle.verify(algorithm,key,bytes,payload(room,member,cmd));}catch{return false;}
}
