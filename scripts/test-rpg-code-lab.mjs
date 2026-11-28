import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createServer } from 'vite';

const loader=await createServer({publicDir:false,optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**/public/**']}},appType:'custom',logLevel:'error'});
try {
  const [{LabRuntime}, P, A, E, S, C, V, L, T, M, W, Q, Access]=await Promise.all([
    'codeLab/runtime','codeLab/program','codeLab/authority','engine','codeLab/simulation','codeLab/lessons',
    'voxel','life','codeLab/textCode','machinery','worldSave','codeLab/coursework','sandboxAccess',
  ].map(path=>loader.ssrLoadModule(`/src/rpg/${path}.ts`)));
  let now=1795854000000, sequence=0;
  const val=P.literal;
  const op=(name,...values)=>P.query(name,...values.map(val));
  const step=(name,...values)=>({id:'block-'+(++sequence),kind:'do',expr:op(name,...values)});
  const set=(name,expr)=>({id:'block-'+(++sequence),kind:'set',name,expr});
  const document=(...body)=>({version:1,functions:[],handlers:[{event:'run',body}]});
  const events=[];
  const first=step('message','first'), second=step('message','second');
  const program=P.readLabProgram(document(first,second));
  const vm=new LabRuntime(program,(_,args)=>{events.push(args[0]);return null;},[first.id]);
  vm.start(now);
  vm.advance(now+=150);
  assert.equal(vm.status,'paused');
  assert.equal(vm.block,first.id);
  vm.resume(true);
  vm.advance(now+=150);
  assert.equal(vm.status,'paused');
  assert.equal(vm.block,second.id);
  assert.deepEqual(events,['first']);
  vm.resume();
  vm.advance(now+=150);
  assert.equal(vm.status,'done');
  assert.deepEqual(events,['first','second']);
  assert.throws(()=>P.readLabProgram(document(step('eval','process.exit()'))),/eval/);
  assert.throws(()=>P.readLabProgram(document(step('constructor'))),/constructor/);
  assert.throws(()=>P.readLabProgram(document(step('portOut',{x:1,y:0,z:2},2,'not a number'))),/number/);
  assert.throws(()=>P.readLabProgram(document(set('huge',val(Array.from({length:65},()=>3))))),/memory/);
  const forever=new LabRuntime(P.readLabProgram(document({id:'loop',kind:'forever',body:[]})),()=>null);
  forever.start(now);
  for(let i=0;i<P.LAB_LIMITS.runSteps&&forever.accepting;i++)forever.advance(now+=125);
  assert.equal(forever.fault?.code,'limit');
  const trigger=new LabRuntime(P.readLabProgram({version:1,functions:[],handlers:[
    {event:'timer',seconds:2,body:[step('message','timer')]},
    {event:'chat',key:'build',body:[set('argument',P.query('item',P.variable('event_args'),val(0)))]},
  ]}),(name,args,instance)=>{if(name==='message')instance.log(String(args[0]));return null;});
  trigger.start(now);
  trigger.trigger({event:'chat',key:'build',args:[8]});
  trigger.advance(now+=125);
  assert.equal(trigger.globals.get('argument'),8);
  trigger.advance(now+=2000);
  assert.deepEqual(trigger.report().logs,['timer']);
  const stored=new LabRuntime(P.readLabProgram(document(set('value',P.query('add',P.variable('value'),val(1))))),()=>null);
  stored.start(now,P.readLabVariables([['value',6]]));
  stored.advance(now+=125);
  assert.equal(stored.globals.get('value'),7);
  assert.throws(()=>P.readLabVariables([['event_args',[]]]),/program/);
  trigger.stop();
  trigger.advance(now+=2000);
  assert.deepEqual(trigger.report().logs,['timer']);
  assert.match(T.labTextCode(program,'javascript'),/lab\.on\("run"/);
  assert.match(T.labTextCode(program,'python'),/@lab\.on\("run"\)/);
  for(const language of ['javascript','python']){
    assert.deepEqual(T.readLabText(T.labTextCode(program,language),language).handlers[0].body.map(s=>s.expr),program.handlers[0].body.map(s=>s.expr));
    assert.throws(()=>T.readLabText('v_value = eval("1+1")',language),/L1/);
    assert.throws(()=>T.readLabText('lab.__proto__.constructor("hello")',language),/L1/);
    assert.equal(T.readLabText('v_value = 3 * (2 + 1)',language).handlers[0].body[0].expr.name,'mul');
  }
  console.log('PASS interpreter, debugger, bounded loop, timers, restricted operations, and learning code');

  const fixtures=new Map();
  const fixture=kind=>{
    if(!fixtures.has(kind))fixtures.set(kind,S.createLabLessonWorld('lab','Test pilot',kind,now));
    const world=structuredClone(fixtures.get(kind));
    world.life.now=now;world.life.lastTick=now;
    return world;
  };
  const play=(world,program,options={})=>{
    assert(E.applyAction(world,'lab',{type:'code-lab',command:'run',program,...options},now+=500),
      JSON.stringify(A.codeLabReport(world,'lab')?.error));
    let report=A.codeLabReport(world,'lab'), index=0;
    while(index++<200&&!['done','armed','error','paused','stopped'].includes(report.status)){
      E.advanceWorld(world,now+=500);
      report=A.codeLabReport(world,'lab');
    }
    return report;
  };
  const lessons=C.LAB_LESSONS;
  assert(lessons.length>=100);
  const failed=[];
  for(const lesson of lessons){
    const world=fixture(lesson.fixture), result=play(world,lesson.solution);
    if(!C.lessonPassed(lesson,world,'lab',result))failed.push(`${lesson.id} ${lesson.name[1]} ${JSON.stringify(result.error??result.variables)}`);
  }
  const examples=C.LAB_SAMPLES;
  assert(examples.length>=30);
  const sampleFailures=[];
  for(const sample of examples){
    const result=play(fixture(sample.fixture),sample.program);
    if(result.error)sampleFailures.push(`${sample.name[1]} ${JSON.stringify(result.error)}`);
  }
  assert.deepEqual(failed,[],'walk through every lesson with its working solution');
  assert.deepEqual(sampleFailures,[],'all examples execute on their fixture worlds');
  console.log(`PASS ${lessons.length} clearable objectives and ${examples.length} examples`);

  const railway=fixture('rail'), departure={x:30,y:0,z:27}, station={x:34,y:0,z:27};
  const cartId=M.inspectMachine(railway,30,0,27).cartId;
  assert.equal(new Map(play(railway,document(set('arrival',op('waitStation',station,1)))).variables).get('arrival'),'');
  const delivery=play(railway,document(step('cartStart',departure),set('moving',op('cartSpeed',cartId)),
    set('arrival',op('waitStation',station,10)),set('stopped',op('cartSpeed',cartId))));
  assert.equal(delivery.status,'done');
  assert.deepEqual(Object.fromEntries(delivery.variables),{moving:2,arrival:cartId,stopped:0});
  assert.equal(M.inspectMachine(railway,34,0,27).cartId,cartId);

  const factory=fixture('store'), sorter={x:32,y:0,z:27}, freight={x:33,y:0,z:27};
  const paused=play(factory,document(step('summon'),step('automation',sorter,false),step('filter',sorter,'cobble'),step('wait',2),
    set('on',op('automationEnabled',sorter)),set('delivered',op('inventory',freight,'cobble'))));
  assert.deepEqual(Object.fromEntries(paused.variables),{on:false,delivered:0});
  const resumed=play(factory,document(step('automation',sorter,true),step('wait',2),
    set('on',op('automationEnabled',sorter)),set('delivered',op('inventory',freight,'cobble'))));
  assert.deepEqual(Object.fromEntries(resumed.variables),{on:true,delivered:2});
  assert.equal(factory.voxels.containers[P.cellKey(sorter)].items.cobble,undefined);
  console.log('PASS Code Lab waits for the physical station, reports cart speed and pauses logistics without duplicating inventory');

  const original=fixture('flat');
  delete original.creative;
  const owner=original.players.lab;
  owner.life.bag.plank=2;
  const sandbox=new S.LabSimulation(original,'lab');
  const target={x:29,y:0,z:28};
  const build=document(step('summon'),step('placeAt',target,'plank'));
  const result=play(sandbox.world,build);
  assert.equal(result.status,'done');
  assert.equal(V.blockAt(sandbox.world,target.x,target.y,target.z),'plank');
  assert.equal(V.blockAt(original,target.x,target.y,target.z),null);
  assert.equal(owner.life.bag.plank,2);
  assert.equal(sandbox.world.players.lab.life.bag.plank,1);
  sandbox.reset();
  assert.equal(V.blockAt(sandbox.world,target.x,target.y,target.z),null);
  assert.equal(play(original,build).status,'done');
  assert.equal(owner.life.bag.plank,1);
  const saved=structuredClone(original);
  A.restoreCodeLab(saved);
  assert.deepEqual(saved.players.lab.codeLabAgent.cell,original.players.lab.codeLabAgent.cell);
  assert.equal(saved.players.lab.codeLabAgent.pose,'sleep');
  assert.equal(A.codeLabReport(saved,'lab'),undefined);
  assert.equal(play(original,document(step('capture',{x:29,y:0,z:28},{x:1,y:1,z:1},'Tile'))).blueprints.length,1);
  assert.equal(play(original,document(step('placeAt',{x:99999,y:0,z:0},'plank'))).error?.code,'protected');
  assert.equal(play(original,document(step('teleport',{x:29,y:0,z:30}))).error?.code,'creative');
  const protectedWorld=fixture('circuit');
  const device={x:31,y:0,z:27};
  protectedWorld.voxels.placedBy[P.cellKey(device)]='someone-else';
  assert.equal(play(protectedWorld,document(step('portOut',device,0,15))).error?.code,'device');
  assert.equal(M.inspectMachine(protectedWorld,31,0,27).device.signal,0);
  const circuit=fixture('circuit');
  assert.equal(play(circuit,document(step('portOut',device,0,14),step('wait',2))).status,'done');
  assert.equal(M.inspectMachine(circuit,31,0,26).device.signal,14);
  E.applyAction(circuit,'lab',{type:'code-lab',command:'stop'},now+=250);
  E.advanceWorld(circuit,now+=250);
  assert.equal(M.inspectMachine(circuit,31,0,26).device.signal,0);

  const registered=fixture('circuit');
  const install={type:'code-lab',command:'controller-install',cell:device,name:'Lantern',
    program:document(step('portOut',device,0,12),step('message','Private controller source'),step('wait',20))};
  assert(E.applyAction(registered,'lab',install,now+=500));
  const {id}=M.inspectMachine(registered,31,0,27).device.labRegistration;
  assert.equal(M.inspectMachine(registered,31,0,26).device.signal,0,'installation never executes code');
  assert(!JSON.stringify(registered).includes('Private controller source'),'installation source stays outside the shared world');
  registered.sites=E.createWorld(41040,undefined,0,now).sites.filter(site=>site.kind==='town');
  E.addPlayer(registered,'guest','Guest');
  registered.sites=[];
  [registered.players.guest.x,registered.players.guest.y]=[32,28];
  const start={type:'code-lab',command:'controller-start',cell:device,id};
  assert.equal(E.applyAction(registered,'guest',start,now+=500),false);
  assert(E.applyAction(registered,'lab',start,now+=500));
  for(let i=0;i<5;i++)E.advanceWorld(registered,now+=250);
  assert.equal(M.inspectMachine(registered,31,0,26).device.signal,12);
  const player={id:'WARRIOR',currentHp:72,maxHp:75,gold:123,deck:[],relics:[],potions:[],imageData:'',rpgMutationRevision:0};
  registered.players.lab.profile={hp:72,maxHp:75,gold:123,character:'WARRIOR',image:'',deck:[],deckSize:0};
  const restored=W.restoreWorldSave(W.makeWorldSave(registered,'lab',player,now),now+=60_000);
  assert.equal(M.inspectMachine(restored,31,0,27).device.labRegistration.id,id);
  assert.equal(M.inspectMachine(restored,31,0,27).device.signal,0);
  assert.equal(A.codeLabReport(restored,'lab'),undefined);
  assert(E.applyAction(restored,'lab',start,now+=500));
  for(let i=0;i<5;i++)E.advanceWorld(restored,now+=250);
  assert.equal(M.inspectMachine(restored,31,0,26).device.signal,12);
  assert(E.applyAction(restored,'lab',{type:'voxel-device',command:'use',...device},now+=250));
  for(let i=0;i<5;i++)E.advanceWorld(restored,now+=250);
  assert.equal(A.codeLabReport(restored,'lab').status,'stopped');
  assert.equal(M.inspectMachine(restored,31,0,26).device.signal,0);
  assert(E.applyAction(restored,'lab',{type:'code-lab',command:'controller-delete',cell:device,id},now+=500));
  assert.equal(A.saveControllerPrograms(restored,'lab').length,0);
  console.log('PASS owned controller installation, explicit start, circuit output, private save and off switch');
  for(const height of [-3,6]){
    const layered=fixture('flat');
    const p=layered.players.lab;
    p.position3D.y=height;
    for(let z=26;z<=30;z++)for(let x=28;x<=32;x++){
      layered.voxels.edits[`${x},${height-1},${z}`]='stone';
      layered.voxels.edits[`${x},${height},${z}`]=null;
      layered.voxels.edits[`${x},${height+1},${z}`]=null;
    }
    assert.equal(play(layered,document(step('summon'),step('placeAt',{x:29,y:height,z:28},'plank'))).status,'done');
    assert.equal(layered.players.lab.codeLabAgent.cell.y,height);
    assert.equal(V.blockAt(layered,29,height,28),'plank');
  }
  const fixtureWithZone=fixture('flat');
  fixtureWithZone.sandbox={options:{},zones:[{id:'zone-1',name:'Class B',left:27,right:29,front:26,back:30,access:'private',owner:'b'}],history:[],sequence:1};
  assert.equal(play(fixtureWithZone,build).error?.code,'protected');
  E.applyAction(fixtureWithZone,'lab',{type:'code-lab',command:'room-rules',rules:{paused:true}},now+=500);
  assert.equal(E.applyAction(fixtureWithZone,'lab',{type:'code-lab',command:'run',program:build},now+=500),false);
  assert.equal(A.codeLabReport(fixtureWithZone,'lab').error.code,'classroom');
  console.log('PASS simulation isolation, normal resource use, blueprint, owner and area checks, safe restore');

  const groups=fixture('flat'), blue={left:27,right:30,front:26,back:30}, red={left:31,right:33,front:26,back:30};
  assert(!A.readLabClassRules({paused:false,areas:{lab:blue,red:{...red,left:30}}}),'different groups may not overlap');
  assert(E.applyAction(groups,'lab',{type:'code-lab',command:'room-rules',rules:{paused:false,
    areas:{lab:blue,bluePeer:blue,red},materials:['plank']}},now+=500));
  assert(Access.sandboxAllows(groups,'bluePeer',target,'build'),'a teammate can work in the group area');
  assert(!Access.sandboxAllows(groups,'red',target,'break'),'another group cannot break in the area');
  assert(!Access.sandboxAllows(groups,'visitor',target,'device'),'unassigned participants cannot operate group equipment');
  const outside={x:31,y:0,z:28};
  assert(!E.applyAction(groups,'lab',{type:'voxel-place',block:'plank',...outside},now+=500));
  assert.equal(play(groups,document(step('placeAt',outside,'plank'))).error?.code,'protected');
  assert.equal(play(groups,document(step('placeAt',target,'stone'))).error?.code,'classroom');
  assert.equal(play(groups,document(step('placeAt',target,'plank'))).status,'done');
  console.log('PASS classroom build boundaries and materials through manual and scripted world actions');

  const coursework=fixture('flat'), lamp={x:31,y:0,z:26};
  const layout={origin:lamp,pattern:{version:1,name:'Lamp lesson',cells:[
    {x:0,y:0,z:0,block:'crystal_lamp',rotation:0},{x:0,y:0,z:1,block:'crystal_controller',rotation:0},
  ]}};
  const practice={fixture:'flat',layout,objective:{kind:'signal',cell:lamp,level:9}};
  const task={id:'custom-lamp',lesson:'lab-001',title:'Studio light',description:'',opensAt:now,closesAt:now+120_000,practice};
  assert(!Q.readLabPractice({...practice,layout:{...layout,origin:{x:30,y:0,z:30}}}),'space for the learner at spawn');
  assert(!Q.readLabPractice({...practice,objective:{...practice.objective,level:16}}));
  assert(E.applyAction(coursework,'lab',{type:'code-lab',command:'room-rules',rules:{paused:false,assignment:task}},now+=500));
  const topic=Q.classroomLesson(coursework.codeLabClass.assignment);
  assert.match(topic.goal[1],/signal 9/);
  const classProgram=document(step('portOut',device,0,9),step('wait',1));
  const trial=new S.LabSimulation(coursework,'lab',topic.fixture,topic.layout,coursework.codeLabClass);
  const resultOfTrial=play(trial.world,classProgram);
  assert(C.lessonPassed(topic,trial.world,'lab',resultOfTrial));
  assert.equal(V.blockAt(coursework,31,0,26),null,'course resources remain isolated');
  trial.reset();
  assert.equal(M.inspectMachine(trial.world,31,0,26).device.signal,0);
  assert.equal(V.blockAt(trial.world,31,0,26),'crystal_lamp');
  assert(E.applyAction(coursework,'lab',{type:'code-lab',command:'submit',assignment:task.id,program:classProgram,reflection:'Set the source.'},now+=500));
  for(let i=0;i<24;i++)E.advanceWorld(coursework,now+=250);
  assert.equal(A.codeLabReport(coursework,'lab').classProgress[0].state,'passed');
  assert(E.applyAction(coursework,'lab',{type:'code-lab',command:'reset-practice',assignment:task.id},now+=500));
  assert.equal(coursework.codeLabClass.practiceRevision,1);
  assert.equal(A.codeLabReport(coursework,'lab').classProgress[0].state,'passed');
  console.log('PASS teacher-authored starting blueprint, simulated and authoritative circuit outcome, and practice reset');

  const shared=fixture('flat');
  shared.sites=E.createWorld(41040,undefined,0,now).sites.filter(site=>site.kind==='town');
  for(let i=1;i<40;i++)assert(E.addPlayer(shared,'student-'+i,'Student '+i));
  const workload=document({id:'lots',kind:'repeat',test:val(300),body:[
    set('x',op('add',2,3)),set('z',op('mod',35,4)),
  ]});
  for(const id of Object.keys(shared.players))assert(E.applyAction(shared,id,{type:'code-lab',command:'run',program:workload},now));
  const durations=[];
  for(let i=0;i<150;i++){
    const t=performance.now();
    E.advanceWorld(shared,now+=500);
    durations.push(performance.now()-t);
  }
  durations.sort((a,b)=>a-b);
  for(const id of Object.keys(shared.players))assert(A.codeLabReport(shared,id).steps>300,'fair budget for '+id);
  console.log(`PASS 40 active scripts. World tick median ${durations[75].toFixed(2)} ms, p95 ${durations[142].toFixed(2)} ms`);
} finally {await loader.close();}
