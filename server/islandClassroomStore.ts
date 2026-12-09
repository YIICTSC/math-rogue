import {randomBytes} from 'node:crypto';
import {closeSync,fsyncSync,lstatSync,mkdirSync,openSync,readdirSync,readFileSync,renameSync,rmSync,unlinkSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {CLASS_ID,CLASS_INVITE} from '../src/mini-games/gakuro-island/islandClassroomWire';
import {readClassroomState,type ClassroomState,type ClassroomStore} from './islandClassroomCore';

const CAP=24,MAX_BYTES=1_500_000;
const record=/^([a-f0-9]{32})\.json$/;
/** Isolated single-process durable classroom records. Do not share this directory across service replicas. */
export function createIslandClassroomStore(directory:string):ClassroomStore{
 const dir=resolve(directory);mkdirSync(dir,{recursive:true,mode:0o700});
 const st=lstatSync(dir);
 if(!st.isDirectory()||(st.mode&0o077)!==0)throw Error('Classroom store must be an isolated private directory');
 const cache=new Map<string,{fingerprint:string;value:ClassroomState}>();
 function immutable<T>(value:T):T{
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
   for(const child of Object.values(value))immutable(child);
   Object.freeze(value);
  }
  return value;
 }
 const file=(id:string)=>join(dir,id+'.json');
 function list(){
  return readdirSync(dir).flatMap(name=>{const m=record.exec(name);return m?[m[1]]:[];});
 }
 function get(id:string):ClassroomState|null{
  if(!CLASS_ID.test(id))return null;
  try{
   const st=lstatSync(file(id),{bigint:true});
   if(!st.isFile()||st.size>BigInt(MAX_BYTES)||st.mode&0o077n){cache.delete(id);return null;}
   const fingerprint=[st.dev,st.ino,st.ctimeNs,st.mtimeNs,st.size].join(':');
   const fromCache=cache.get(id);
   if(fromCache?.fingerprint===fingerprint)return fromCache.value;
   cache.delete(id);
   const found=readClassroomState(JSON.parse(readFileSync(file(id),'utf8')));
   if(found?.id!==id)return null;
   const value=immutable(found);
   if(cache.size>=CAP){const oldest=cache.keys().next().value;if(oldest)cache.delete(oldest);}
   cache.set(id,{fingerprint,value});return value;
  }catch{cache.delete(id);return null;}
 }
 function find(code:string):ClassroomState|null{
  if(!CLASS_INVITE.test(code))return null;
  try{
   for(const id of list()){
    const current=get(id);if(current?.code===code)return current;
   }
  }catch{}
  return null;
 }
 function write(value:ClassroomState){
  let fd:number|undefined;
  const tmp=join(dir,'.'+value.id+'.'+randomBytes(8).toString('hex')+'.tmp');
  try{
   const data=Buffer.from(JSON.stringify(value));
   if(data.length>MAX_BYTES)return false;
   fd=openSync(tmp,'wx',0o600);writeFileSync(fd,data);fsyncSync(fd);closeSync(fd);fd=undefined;
   renameSync(tmp,file(value.id));cache.delete(value.id);return true;
  }catch{
   try{if(fd!==undefined)closeSync(fd);rmSync(tmp,{force:true});}catch{}
   return false;
  }
 }
 return {get,find,insert(value){
  const next=readClassroomState(value);
  if(!next||next.rev!==0)return false;
  try{if(list().length>=CAP||lstatSync(file(next.id),{throwIfNoEntry:false})||find(next.code))return false;return write(next);}
  catch{return false;}
 },commit(id,expected,nextRaw){
  const previous=get(id),next=readClassroomState(nextRaw);
  if(!previous||!next||previous.rev!==expected||next.rev!==expected+1||next.id!==previous.id
   ||next.owner!==previous.owner||next.code!==previous.code||next.school!==previous.school)return false;
  if(previous.archived&&!next.archived)return false;
  return write(next);
 },remove(id,expected,owner){
  const record=get(id);
  if(!record||!record.archived||record.owner!==owner||record.rev!==expected)return false;
  try{unlinkSync(file(id));cache.delete(id);return true;}catch{return false;}
 }};
}
