import {createServer,type IncomingMessage} from 'node:http';
import {createIslandClassroomAuthority,type ClassroomStore,type SchoolIdentityVerifier} from './islandClassroomCore';

import {attachClassroomStream} from './islandClassroomStream';

import {visitRecord} from '../src/mini-games/gakuro-island/islandVisitWire';

const MAX_BODY=4096;
async function body(req:IncomingMessage):Promise<unknown>{
 const chunks:Buffer[]=[];let size=0;
 for await(const chunk of req){
  const buf=Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk);
  size+=buf.length;if(size>MAX_BODY)throw Error('Classroom request exceeds its body limit');
  chunks.push(buf);
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** Deliberately no launcher or normal game-server registration. The caller must supply
 * a verified school identity adapter, dedicated HTTPS origin and isolated store. */
export function createIslandClassroomTrialHttp(origin:string,store:ClassroomStore,verify:SchoolIdentityVerifier,options:{upstreamOnly?:boolean}={}){
 const url=new URL(origin);
 if(url.protocol!=='https:'||url.origin!==origin)throw Error('One exact HTTPS origin is required');
 const authority=createIslandClassroomAuthority(store,verify);
 const server=createServer({requestTimeout:12_000,headersTimeout:6000},(req,res)=>{
  const send=(status:number,result:unknown)=>{
   if(res.destroyed)return;
   res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify(result));
  };
  if(req.url!=='/island-classroom-trial'||req.method!=='POST'){send(404,{kind:'denied'});return;}
  const credential=req.headers.authorization;
  if(req.headers.origin!==origin||typeof credential!=='string'||!credential.startsWith('Bearer ')||
   !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']??'')){send(403,{kind:'denied'});return;}
  if(Number(req.headers['content-length']??0)>MAX_BODY){send(413,{kind:'invalid'});return;}
  void body(req).then(async data=>{
   const result=await authority(credential.slice(7),data),action=visitRecord(data)?.action;
   send(result.kind==='denied'?403:result.kind==='storage'?503:200,result);
   if(result.classroom&&(result.kind==='ok'||result.kind==='correct')&&action!=='read'&&action!=='question'&&action!=='export-summary')stream.changed(result.classroom.id,result.classroom.rev);
   if(result.kind==='ok'&&action==='purge'){
    const id=visitRecord(data)?.classroom;
    if(typeof id==='string')stream.changed(id,Number.MAX_SAFE_INTEGER);
   }
  },()=>send(400,{kind:'invalid'})).catch(()=>send(500,{kind:'storage'}));
 });
 server.maxConnections=100;
 const stream=attachClassroomStream(server,origin,authority,verify,options.upstreamOnly);
 return {listen(port=0){return new Promise<number>((resolve,reject)=>{
  server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.off('error',reject);const address=server.address();if(address&&typeof address!=='string')resolve(address.port);else reject(Error('No address'));});
 });},close(){stream.close();return new Promise<void>((resolve,reject)=>server.close(error=>error?reject(error):resolve()));}};
}
