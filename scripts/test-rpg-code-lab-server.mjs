import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import { createServer } from 'vite';

const port=process.env.RPG_CODE_LAB_TEST_PORT??'10129';
const url=`http://127.0.0.1:${port}`;
const node=spawn(process.execPath,['server/dist/index.mjs'],{env:{...process.env,PORT:port},stdio:['ignore','pipe','pipe']});
const sockets=[];
let logs='';
node.stderr.on('data',d=>{logs+=d;});
const loader=await createServer({publicDir:false,optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**/public/**']}},appType:'custom',logLevel:'error'});
const wait=ms=>new Promise(res=>setTimeout(res,ms));
async function until(test,max=12_000) {
  const end=Date.now()+max;
  while(Date.now()<end){const result=await test();if(result)return result;await wait(35);}
  throw new Error('Timed out in Code Lab WebSocket test. '+logs);
}
try{
  const {applyWorldDelta}=await loader.ssrLoadModule('/src/rpg/worldDelta.ts');
  await until(async()=>{try{return (await fetch(url+'/health')).ok;}catch{return false;}});
  const connect=async packet=>{
    const ws=new WebSocket(`ws://127.0.0.1:${port}/online`);
    sockets.push(ws);
    const client={ws,report:undefined,state:undefined,id:'',code:'',resumeToken:'',reports:[]};
    ws.on('message',raw=>{
      const msg=JSON.parse(raw.toString());
      if(msg.type==='connected'){client.id=msg.id;client.code=msg.code;}
      if(msg.type==='init'){
        client.state={...msg.world,tiles:msg.world.tiles.split(',')};
        client.resumeToken=msg.resumeToken;
      }
      if(msg.type==='state')client.state={...client.state,...msg.state};
      if(msg.type==='state-delta'&&client.state){
        const result=applyWorldDelta(client.state,msg);
        if(result)client.state={...result,tiles:client.state.tiles};
        else ws.send(JSON.stringify({type:'state-resync'}));
      }
      if(msg.type==='code-lab-report'){client.report=msg.report;client.reports.push(msg.report);}
    });
    await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
    ws.send(JSON.stringify({type:'connect',protocol:1,machineryProtocol:1,sandboxDeltas:1,...packet}));
    await until(()=>client.state);
    return client;
  };
  const staff=await connect({create:true,name:'Instructor',minutes:0,
    setup:{visualTheme:'elementary',mode:'MULTIPLICATION',answerMode:'CHOICE',difficultyLevel:1}});
  const students=await Promise.all(Array.from({length:39},(_,i)=>connect({code:staff.code,name:'Student '+(i+1)})));
  const send=(client,action)=>client.ws.send(JSON.stringify({type:'action',action}));
  send(staff,{type:'rpg-start'});
  await until(()=>staff.state.started&&Object.keys(staff.state.players).length===40);
  const lesson=index=>({version:1,functions:[],handlers:[{event:'run',body:[
    {id:'launch',kind:'set',name:'local',expr:{kind:'value',value:index}},
    {id:'repeat',kind:'repeat',test:{kind:'value',value:30},body:[
      {id:'loop',kind:'set',name:'sum',expr:{kind:'op',name:'add',args:[{kind:'var',name:'local'},{kind:'value',value:2}]}},
    ]},
  ]}]});
  [staff,...students].forEach((client,i)=>send(client,{type:'code-lab',command:'run',program:lesson(i)}));
  await until(()=>[staff,...students].every(client=>client.report?.steps>=8));
  for(const [i,client] of [staff,...students].entries()){
    assert.equal(client.report.variables.find(v=>v[0]==='local')?.[1],i);
    assert(!client.state.codeLabReport);
    assert(!Object.values(client.state.players).some(p=>p.codeLabProgram));
  }
  const member=students[0],other=students[1];
  send(member,{type:'code-lab',command:'stop',target:other.id});
  await wait(300);
  assert.notEqual(other.report.status,'stopped');
  send(staff,{type:'code-lab',command:'stop',target:other.id});
  await until(()=>other.report.status==='stopped');
  send(staff,{type:'code-lab',command:'room-rules',rules:{paused:true}});
  await until(()=>member.state.codeLabClass?.paused===true);
  await wait(600);
  const time=member.report.steps;
  await wait(600);
  assert.equal(member.report.steps,time);
  assert.notEqual(member.report.status,'stopped');
  const uninterrupted=students[3],heldAt=uninterrupted.report.steps;
  const rejoin=member.resumeToken,id=member.id;
  await new Promise(resolve=>{member.ws.once('close',resolve);member.ws.close();});
  const resumed=await connect({code:staff.code,name:'Student 1',resumeToken:rejoin});
  assert.equal(resumed.id,id);
  await until(()=>resumed.report?.status==='stopped');
  send(staff,{type:'code-lab',command:'room-rules',rules:{paused:false}});
  await until(()=>!resumed.state.codeLabClass?.paused);
  await until(()=>uninterrupted.report.steps>heldAt);
  await wait(500);
  send(resumed,{type:'code-lab',command:'run',program:lesson(54)});
  await until(()=>resumed.report.variables.some(([name,v])=>name==='local'&&v===54));
  assert.equal(resumed.reports.filter(r=>r.variables.some(v=>v[1]===39)).length,0);
  const task={id:'class-first-step',lesson:'lab-001',title:'First step',description:'Reach the marker.',
    opensAt:Date.now(),closesAt:Date.now()+120000};
  send(staff,{type:'code-lab',command:'room-rules',rules:{paused:false,assignment:task}});
  await until(()=>resumed.state.codeLabClass?.assignment?.id===task.id);
  const {LAB_LESSONS}=await loader.ssrLoadModule('/src/rpg/codeLab/lessons.ts');
  send(resumed,{type:'code-lab',command:'submit',assignment:task.id,program:LAB_LESSONS[0].solution,reflection:'I moved forward.'});
  await until(()=>resumed.report?.classProgress?.[0]?.state==='passed');
  assert.equal(resumed.report.review,undefined);
  await until(()=>staff.report?.classProgress?.some(row=>row.id===id&&row.state==='passed'));
  send(staff,{type:'code-lab',command:'review',target:id});
  const reviewed=await until(()=>staff.report?.review);
  assert.equal(reviewed.reflection,'I moved forward.');
  assert.equal(students[2].report.review,undefined);
  console.log('PASS dedicated server, 40 concurrent students, private telemetry, host moderation, reconnect without replay');
} finally {
  for(const socket of sockets)socket.terminate();
  node.kill();
  await loader.close();
}
