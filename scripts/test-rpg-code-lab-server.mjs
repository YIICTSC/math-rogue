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

  const write=(client,command,fields={})=>send(client,{type:'code-lab',command,...fields});
  const request=crypto.randomUUID();
  write(resumed,'class-export',{request});
  write(staff,'class-export',{request});
  const archive=await until(()=>staff.report?.file?.archive);
  assert.equal(archive.submissions.find(row=>row.id===id)?.reflection,'I moved forward.');
  assert.equal(resumed.report.file,undefined);
  assert(!JSON.stringify(resumed.state).includes('I moved forward.'));
  write(staff,'export-done',{request});
  await until(()=>!staff.report?.file);
  for(const client of [staff,resumed,...students])client.ws.terminate();

  const teacher=await connect({create:true,name:'Class host',minutes:15,
    setup:{visualTheme:'elementary',mode:'MULTIPLICATION',answerMode:'CHOICE',difficultyLevel:1}});
  const pupil=await connect({code:teacher.code,name:'Course player'});
  write(teacher,'classroom-mode',{enabled:true});
  await until(()=>pupil.state.codeLabClassroom?.revision===0);
  send(teacher,{type:'rpg-start'});
  await until(()=>pupil.state.started&&pupil.state.creative);
  assert.equal(pupil.state.timeLimitMinutes,0);
  const {blockAt,protectedVoxel}=await loader.ssrLoadModule('/src/rpg/voxel.ts');
  const point=[...Array(36)].map((_,i)=>i+24).find(x=>!protectedVoxel(pupil.state,x,40));
  assert.notEqual(point,undefined);
  const initial={version:1,name:'Room baseline',blocks:[[point,3,40,'plank',0]]};
  write(teacher,'classroom-layout',{layout:initial});
  await until(()=>pupil.state.codeLabClassroom.layout?.name===initial.name);
  const version=pupil.state.codeLabClassroom.revision;
  write(pupil,'classroom-reset',{revision:version});
  await wait(220);
  assert.equal(pupil.state.codeLabClassroom.revision,version);
  write(teacher,'classroom-reset',{revision:version});
  await until(()=>pupil.state.codeLabClassroom.revision>version);
  assert.equal(blockAt(pupil.state,point,3,40),'plank');
  await wait(500);

  const {position3D:pos}=pupil.state.players[pupil.id];
  const destination={x:Math.floor(pos.x),y:Math.floor(pos.y),z:Math.floor(pos.z)};
  const guideArgs=[destination,'Guide','Welcome to the classroom course.'];
  const op=(name,...values)=>({id:name,kind:'do',expr:{kind:'op',name,args:values.map(value=>({kind:'value',value}))}});
  write(teacher,'run',{program:{version:1,functions:[],handlers:[{event:'run',body:[
    op('gameStart',30),op('gameNpc',...guideArgs),op('checkpoint',destination,'First checkpoint'),
  ]}]}});
  await until(()=>teacher.report?.game?.targets.length===1);
  write(teacher,'course-publish',{title:'Classroom course',mode:'race'});
  const course=await until(()=>pupil.state.codeLabCourse?.id);
  write(pupil,'course-join',{course});
  await until(()=>teacher.state.codeLabCourse.players[pupil.id]);
  write(teacher,'course-start',{course});
  await until(()=>pupil.state.codeLabCourse.phase==='finished',25_000);
  assert.equal(teacher.state.codeLabCourse.players[pupil.id].hits.length,1);
  assert.equal(pupil.state.players[pupil.id].correctAnswers,0);
  await wait(500);
  write(teacher,'classroom-reset',{revision:teacher.state.codeLabClassroom.revision});
  await until(()=>!pupil.state.codeLabCourse);
  assert.equal(blockAt(pupil.state,point,3,40),'plank');
  console.log('PASS WebSocket classroom reset, persistent terrain baseline, private archive, shared course and authority scoring');
} finally {
  for(const socket of sockets)socket.terminate();
  node.kill();
  await loader.close();
}
