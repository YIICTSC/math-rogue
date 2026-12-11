import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { createServer } from 'vite';

const loader=await createServer({publicDir:false,optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,hmr:false,ws:false,watch:{ignored:['**/public/**']}},appType:'custom',logLevel:'error'});
try {
  const [{LabRuntime}, P, A, E, S, C, V, L, T, M, W, Q, Access, Classroom, Record, Projects, Delta, Course]=await Promise.all([
    'codeLab/runtime','codeLab/program','codeLab/authority','engine','codeLab/simulation','codeLab/lessons',
    'voxel','life','codeLab/textCode','machinery','worldSave','codeLab/coursework','sandboxAccess',
    'codeLab/classroom','codeLab/classArchive','codeLab/projects','worldDelta','codeLab/sharedCourse',
  ].map(path=>loader.ssrLoadModule(`/src/rpg/${path}.ts`)));
  const D=await loader.ssrLoadModule('/src/rpg/codeLab/worldApi.ts');
  for(const [direction,expected] of Object.entries({forward:[1,0,0],back:[-1,0,0],up:[0,0,1],down:[0,0,-1],left:[0,-1,0],right:[0,1,0]}))assert.deepEqual(D.labDirectionVector(direction),expected);
  assert.deepEqual(D.labDirectionVector('forward',1),[0,0,1]);assert.throws(()=>D.labDirectionVector('invalid'));
  let now=1795854000000, sequence=0;
  const val=P.literal;
  const op=(name,...values)=>P.query(name,...values.map(val));
  const step=(name,...values)=>({id:'block-'+(++sequence),kind:'do',expr:op(name,...values)});
  const set=(name,expr)=>({id:'block-'+(++sequence),kind:'set',name,expr});
  const document=(...body)=>({version:1,functions:[],handlers:[{event:'run',body}]});
  const events=[];
  const first=step('message','first'), second=step('message','second');
  const program=P.readLabProgram(document(first,second));
  const directional=P.readLabProgram(document(step('moveDirection','right',2),step('faceDirection','up'),step('placeDirection','down')));for(const lang of ['javascript','python'])assert.deepEqual(T.readLabText(T.labTextCode(directional,lang),lang).handlers[0].body.map(s=>s.expr),directional.handlers[0].body.map(s=>s.expr));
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
    const lesson={version:1,functions:[{name:'twice',parameters:['n'],body:[
      {id:'return',kind:'return',expr:P.query('mul',P.variable('n'),val(2))},
    ]}],handlers:[
      {event:'run',body:[set('total',val(0)),{id:'t-repeat',kind:'repeat',test:val(3),body:[
        set('total',{kind:'function',name:'twice',args:[P.query('add',P.variable('total'),val(1))]}),
      ]},{id:'t-if',kind:'if',test:P.query('more',P.variable('total'),val(10)),
        body:[step('message','large')],otherwise:[step('message','small')]}]},
      {event:'signalOn',cell:{x:1,y:-3,z:2},body:[step('message','light')]},
      {event:'chat',key:'build',body:[step('message','chat')]},
    ]};
    const roundtrip=T.readLabText(T.labTextCode(lesson,language),language);
    assert.equal(roundtrip.functions[0].name,'twice');
    assert.deepEqual(roundtrip.handlers[1].cell,{x:1,y:-3,z:2});
    assert.equal(roundtrip.handlers[2].key,'build');
    const runner=new LabRuntime(roundtrip,(name,args,vm)=>{if(name==='message')vm.log(String(args[0]));return null;});
    runner.start(now);
    for(let i=0;i<20&&!['armed','error','done'].includes(runner.status);i++)runner.advance(now+=125);
    assert.equal(runner.globals.get('total'),14);
    assert.deepEqual(runner.report().logs,['large']);
    assert.throws(()=>T.readLabText(language==='python'?'while True:\n    os.system("whoami")':'while (true) {\n  fetch("file");\n}',language),/L2/);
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
  {
    const aerial=fixture('flat'), owner=aerial.players.lab, ground=D.labPlayerPosition(aerial,owner);
    const cell={x:ground.x,y:ground.y,z:ground.z-2};
    const airProgram={version:1,functions:[],handlers:[{event:'chat',key:'watch',body:[
      step('summon'),step('placeAt',cell,'yellowwool'),step('message','from-above'),
    ]}]};
    assert.equal(play(aerial,airProgram).status,'armed');
    owner.creativeFlight=true;
    owner.position3D={...owner.position3D,x:ground.x+.5,y:ground.y+32,z:ground.z+.5};
    const elevated={...owner.position3D};
    assert(!D.canUseCodeLab(aerial,owner),'the ground-only rules for classroom/course/device operations are unchanged');
    assert(D.canUseCodeLab(aerial,owner,true));
    assert(!D.canUseCodeLab(aerial,{...owner,spectator:true},true));
    assert(!D.canUseCodeLab({...aerial,creative:undefined},owner,true));
    assert(E.applyAction(aerial,'lab',{type:'code-lab',command:'chat',value:'watch'},now+=500));
    for(let i=0;i<30&&!A.codeLabReport(aerial,'lab').logs.includes('from-above');i++)A.advanceCodeLab(aerial,now+=500);
    assert.equal(V.blockAt(aerial,cell.x,cell.y,cell.z),'yellowwool');
    assert.equal(A.codeLabReport(aerial,'lab').logs.filter(x=>x==='from-above').length,1);
    assert.deepEqual(owner.position3D,elevated);assert.equal(owner.creativeFlight,true);
    assert.equal(D.labPlayerPosition(aerial,owner).y,ground.y+32,'the real player coordinate is not projected');
    assert.equal(new D.LabWorld(aerial,owner).position.y,ground.y,'ground operations keep their working height');
    aerial.codeLabClass={paused:true};
    assert(!E.applyAction(aerial,'lab',{type:'code-lab',command:'chat',value:'watch'},now+=500),'paused class cannot run chat');
    console.log('PASS airborne command keeps its flight, uses a ground work origin and keeps class and action limits');
  }
  const lessons=C.LAB_LESSONS;
  const motions=await loader.ssrLoadModule('/src/rpg/codeLab/agentSprite.ts');
  const sculpture=fixture('flat');
  const sculptor=new (await loader.ssrLoadModule('/src/rpg/codeLab/worldApi.ts')).LabWorld(sculpture,sculpture.players.lab);
  const robot={cell:{x:30,y:0,z:29},facing:0,pose:'idle',color:'jade',tool:true,selected:'plank',changedAt:now};
  sculpture.players.lab.codeLabAgent=robot;
  sculptor.setPose('build',now,'plank');
  sculptor.finish('done',now);
  assert.equal(motions.agentPose(robot,false,now+300),'build','the final action remains visible through program completion');
  assert.equal(motions.agentPose(robot,false,now+500),'done');
  sculptor.setPose('mine',now+500);
  assert.equal(motions.agentPose(robot,false,now+500),'mine');
  sculptor.setPose('walk',now+700);
  assert.equal(motions.agentPose(robot,false,now+715),'walk','new movement interrupts the previous gesture');
  assert.equal(motions.agentPose(robot,true,now+715),'idle');
  assert(lessons.length>=100);
  const failed=[];
  for(const lesson of lessons){
    const world=fixture(lesson.fixture), result=play(world,lesson.solution);
    if(!C.lessonPassed(lesson,world,'lab',result))failed.push(`${lesson.id} ${lesson.name[1]} ${JSON.stringify(result.error??result.variables)}`);
  }
  const movementCases=[
    [[], {x:30,y:0,z:28},0],
    [[step('turnRight')], {x:31,y:0,z:29},1],
    [[step('stepForward'),step('turnRight'),step('turnRight')], {x:30,y:0,z:29},2],
    [[step('turnLeft')], {x:29,y:0,z:29},3],
    [[step('faceDirection','up')], {x:30,y:0,z:28},0],
  ];
  for(const [turns,expected,facing] of movementCases){
    const world=fixture('flat');
    const report=play(world,document(step('summon'),...turns,step('stepForward')));
    assert.equal(report.status,'done',JSON.stringify({turns,error:report.error}));
    assert.deepEqual(world.players.lab.codeLabAgent.cell,expected);
    assert.equal(world.players.lab.codeLabAgent.facing,facing);
  }
  const vertical=fixture('flat');
  assert.equal(play(vertical,document(step('summon'),step('stepUp'))).status,'done');
  assert.deepEqual(vertical.players.lab.codeLabAgent.cell,{x:30,y:1,z:29});
  const beginner=lessons.filter(l=>l.level===2).slice(0,4);
  assert.deepEqual(beginner.map(l=>l.name[1]),['Workshop floor','Square flower bed','Timber tower','Workshop floor: world XYZ']);
  assert.deepEqual(beginner[0].objective,beginner[3].objective);
  assert.deepEqual(beginner.map(l=>l.objective.cells.length),[8,8,4,8]);
  const oldBed=fixture('flat');
  const oldBedResult=play(oldBed,document(step('summon'),step('go',{x:30,y:0,z:25}),step('shape','square',{x:28,y:0,z:26},{x:3,y:1,z:3},'dirt',true)));
  assert(C.lessonPassed(beginner[1],oldBed,'lab',oldBedResult),'An old flower-bed project must still clear');
  console.log('PASS robot-relative axes, yaw-independent XYZ bridge, and legacy flower-bed lesson');
  const nested=P.readLabProgram({...document({
    id:'branch',kind:'if',test:val(true),body:[step('stepUp')],
    otherwise:[{id:'loop',kind:'repeat',test:val(2),body:[step('layForward')]}],
  }),functions:[{name:'turnAndMove',parameters:[],body:[step('turnRight'),step('turnLeft'),step('stepForward')]}]});
  const frozen=JSON.stringify(nested);
  const compatibility=P.readLabProgram(P.legacyLabProgramForWire(nested));
  assert.equal(JSON.stringify(nested),frozen,'Wire translation must not mutate the learner project');
  const [decision]=compatibility.handlers[0].body;
  assert.deepEqual(decision.body[0],{...nested.handlers[0].body[0].body[0],expr:op('move',0,0,1)});
  assert.deepEqual(decision.otherwise[0].body[0],{...nested.handlers[0].body[0].otherwise[0].body[0],expr:op('moveBuild',1)});
  assert.deepEqual(compatibility.functions[0].body.map((s,i)=>[s.id,s.expr]),nested.functions[0].body.map((s,i)=>[s.id,[op('turn',1),op('turn',-1),op('move',1,0,0)][i]]));
  for(const example of beginner){
    const world=fixture('flat'), result=play(world,P.legacyLabProgramForWire(example.solution));
    assert(C.lessonPassed(example,world,'lab',result),`Old-wire equivalent must produce the same objective: ${example.id}`);
  }
  console.log('PASS lower beginner opcodes for legacy authorities, preserve nested functions, Blockly and breakpoint IDs');
  const examples=C.LAB_SAMPLES;
  assert(examples.length>=30);
  const sampleFailures=[];
  for(const sample of examples){
    const result=play(fixture(sample.fixture),sample.program);
    if(result.error)sampleFailures.push(`${sample.name[1]} ${JSON.stringify(result.error)}`);
    for(const language of ['javascript','python']){
      const parsed=T.readLabText(T.labTextCode(sample.program,language),language);
      const readback=play(fixture(sample.fixture),parsed);
      if(readback.error)sampleFailures.push(`${sample.name[1]} (${language}) ${JSON.stringify(readback.error)}`);
    }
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

  const room=E.createWorld(41040,undefined,15,now);
  room.started=false;
  assert(E.addPlayer(room,'lab','Instructor'));
  assert(E.addPlayer(room,'learner','Learner'));
  const act=(world,id,command,fields={})=>E.applyAction(world,id,{type:'code-lab',command,...fields},now+=500);
  assert(!act(room,'learner','classroom-mode',{enabled:true}));
  assert(act(room,'lab','classroom-mode',{enabled:true}));
  assert(E.applyAction(room,'lab',{type:'rpg-start'},now+=500));
  assert.equal(room.timeLimitMinutes,0);
  assert.equal(room.creative,true);
  const stamp={x:31,y:1,z:27},wire=()=>{const {tiles,...state}=room;return state;};
  assert(!V.protectedVoxel(room,stamp.x,stamp.z));
  const delta=new Delta.WorldDeltaWriter();
  let viewer=structuredClone(wire());
  delta.capture(viewer);
  const sync=()=>{
    const packet=JSON.parse(JSON.stringify(delta.capture(wire())));
    viewer=Delta.applyWorldDelta(viewer,packet);
    assert(viewer);
    return packet;
  };
  const template={version:1,name:'First class',blocks:[[stamp.x,stamp.y,stamp.z,'crystal_controller',2]]};
  assert(Classroom.readClassroomLayout(template),'the template can include a rotated machine');
  assert(!act(room,'learner','classroom-layout',{layout:template}));
  assert(!act(room,'lab','classroom-layout',{layout:{...template,blocks:[...template.blocks,...template.blocks]}}));
  assert(act(room,'lab','classroom-layout',{layout:template}),JSON.stringify({
    error:A.codeLabReport(room,'lab')?.error,started:room.started,ended:room.ended,
    protected:V.protectedVoxel(room,stamp.x,stamp.z),classroom:room.codeLabClassroom,
  }));
  assert.deepEqual(sync().classroomLayout,template);
  assert(!act(room,'lab','classroom-reset',{revision:0}));
  assert(!act(room,'learner','classroom-reset',{revision:room.codeLabClassroom.revision}));
  assert(act(room,'lab','classroom-reset',{revision:room.codeLabClassroom.revision}));
  assert.equal(sync().classroomLayout,undefined,'unchanged layout is omitted from terrain diffs');
  const cell=P.cellKey(stamp);
  assert.equal(viewer.voxels.edits[cell],'crystal_controller');
  assert.equal(viewer.voxels.rotations[cell],2);
  assert.equal(M.inspectMachine(room,stamp.x,stamp.y,stamp.z).device.labRegistration,undefined);
  assert.deepEqual(Classroom.captureClassroomLayout(room,'First class'),template);
  assert(E.addPlayer(room,'late','Late learner'));
  assert(room.players.late.position3D&&room.players.late.life.bag.plank);
  assert(!act(coursework,'lab','classroom-mode',{enabled:true}),'existing RPG world cannot be changed into a resettable classroom');
  const artTask={...task,id:'articular',opensAt:now-1000,closesAt:now+90_000,practice:undefined};
  assert(act(room,'lab','room-rules',{rules:{paused:false,assignment:artTask}}));
  assert(act(room,'learner','submit',{assignment:artTask.id,
    program:document(step('placeAt',target,'plank'),...lessons[0].solution.handlers[0].body),reflection:'I made a wooden sign.'}));
  for(let i=0;i<24;i++)E.advanceWorld(room,now+=250);
  assert.equal(A.codeLabReport(room,'learner').classProgress[0].state,'passed');
  const request=crypto.randomUUID();
  assert(!act(room,'learner','class-export',{request}));
  assert(act(room,'lab','class-export',{request}));
  const exported=A.codeLabReport(room,'lab').file;
  assert.equal(exported.request,request);
  assert.equal(A.codeLabReport(room,'learner').file,undefined);
  assert(!JSON.stringify(room).includes('I made a wooden sign.'));
  const archive=Record.readClassArchive(JSON.stringify(exported.archive));
  const reviewedWorld=Record.submissionWorld(archive.assignment,archive.submissions[0],'reviewer');
  assert.equal(V.blockAt(reviewedWorld,target.x,target.y,target.z),'plank');
  assert(act(room,'lab','export-done',{request}));
  assert.equal(A.codeLabReport(room,'lab').file,undefined);
  assert(act(room,'lab','classroom-reset',{revision:room.codeLabClassroom.revision}));
  assert.equal(A.codeLabReport(room,'learner').classProgress[0].state,'passed');
  const firstProject=Projects.newLabProject('Steps',{});
  const current={kind:'code-lab-portfolio',version:1,projects:[firstProject],passed:['lab-001']};
  const sameId={...firstProject,name:'A revised project'};
  const restoredPortfolio=Projects.mergeLabPortfolio(current,Projects.readLabPortfolio(JSON.stringify({
    ...current,projects:[firstProject,sameId],passed:['lab-002'],
  })));
  assert.deepEqual(restoredPortfolio.passed,['lab-001','lab-002']);
  assert.equal(restoredPortfolio.projects.length,2);
  assert.notEqual(restoredPortfolio.projects[0].id,restoredPortfolio.projects[1].id);
  console.log('PASS shared classroom world reset and terrain diffs, instructor-only archives, submitted construction and portfolio migration');

  const courseWorld=fixture('flat');
  courseWorld.sites=E.createWorld(41040,undefined,0,now).sites.filter(site=>site.kind==='town');
  assert(E.addPlayer(courseWorld,'friend','Friend'));
  courseWorld.sites=[];
  const stand=(id,x,z)=>Object.assign(courseWorld.players[id],{x,y:z,position3D:{x:x+.5,y:0,z:z+.5,surface2D:true,layered2D:true}});
  stand('friend',30,30);
  assert.equal(play(courseWorld,document(step('gameStart',25),step('checkpoint',{x:29,y:0,z:30},'West'),
    step('checkpoint',{x:31,y:0,z:30},'East'),step('gameNpc',{x:30,y:0,z:29},'Guide','Take both paths.'),
    step('goal',{x:30,y:0,z:27}))).status,'done');
  assert(act(courseWorld,'lab','course-publish',{title:'Cooperative course',mode:'coop'}));
  const course=courseWorld.codeLabCourse, action={course:course.id};
  const quick=(id,command)=>E.applyAction(courseWorld,id,{type:'code-lab',command,...action},now+=30);
  assert(!quick('friend','course-start'));
  assert(quick('lab','course-join'));
  assert(quick('friend','course-join'));
  assert(quick('lab','course-start'));
  assert.equal(course.openingAt,now);
  assert.equal(course.startsAt,now+Course.LAB_COURSE_OPENING_MS);
  assert.equal(course.endsAt-course.startsAt,25_000);
  assert(Course.isCourseOpening(course,'friend',undefined,now));
  assert(!Course.isCourseOpening(course,'spectator',undefined,now));
  assert(!Course.courseGame(course,'friend',undefined,now));
  const markers=Course.openingCourseMarkers(course,'friend',undefined,now);
  assert.equal(markers.targets.length,2);assert(markers.goal);
  assert(!Course.openingCourseMarkers(course,'observer',undefined,now));
  assert(!Course.openingCourseMarkers(course,'friend',undefined,course.startsAt));
  assert(!E.applyAction(courseWorld,'friend',{type:'move',dx:-1,dy:0},now+=100));
  stand('lab',29,30);
  E.advanceWorld(courseWorld,course.startsAt-1);
  assert.deepEqual(Course.courseHits(course,'lab'),[]);
  now=course.startsAt;
  stand('lab',30,30);
  assert(act(courseWorld,'friend','course-talk',{...action,npc:0}));
  stand('lab',29,30);stand('friend',31,30);
  E.advanceWorld(courseWorld,now+=500);
  assert.deepEqual(Course.courseHits(course,'lab').sort(),[0,1]);
  assert.equal(Course.courseGame(course,'friend',undefined,now).targets.every(point=>point.collected),true);
  assert.equal(course.players.friend.dialogue,0);
  stand('friend',30,27);
  E.advanceWorld(courseWorld,now+=500);
  assert.equal(course.phase,'finished');
  assert.equal(course.won,true);
  assert.equal(courseWorld.players.friend.correctAnswers,0);
  const restoredCourse=structuredClone(courseWorld);
  A.restoreCodeLab(restoredCourse);
  assert.equal(restoredCourse.codeLabCourse,undefined);
  console.log('PASS opt-in shared course, team checkpoints, guide interaction, result, and safe restore');

  const transferFixture=fixture('flat'), from={x:29,y:0,z:27}, to={x:30,y:0,z:27};
  for(const cell of [from,to]){
    transferFixture.voxels.edits[P.cellKey(cell)]='chest';
    transferFixture.voxels.placedBy[P.cellKey(cell)]='lab';
  }
  transferFixture.voxels.containers[P.cellKey(from)]={items:{plank:10}};
  transferFixture.voxels.containers[P.cellKey(to)]={items:{plank:60}};
  const load=amount=>document(step('transferStock',from,to,'plank',amount));
  assert.equal(play(transferFixture,load(5)).error?.code,'device');
  assert.equal(transferFixture.voxels.containers[P.cellKey(from)].items.plank,10);
  assert.equal(play(transferFixture,load(4)).status,'done');
  assert.equal(transferFixture.voxels.containers[P.cellKey(to)].items.plank,64);
  assert.equal(transferFixture.voxels.containers[P.cellKey(from)].items.plank,6);
  transferFixture.voxels.placedBy[P.cellKey(to)]='guest';
  assert.equal(play(transferFixture,load(1)).error?.code,'device');
  const ranch=fixture('garden'), herd=ranch.farm.people.lab;
  herd.animals.push({id:'cow-fixture',kind:'cow',name:'Belle',born:-2,feed:-1,brush:-1,clean:-1,bond:10,health:90,progress:0,ready:2});
  const ranchResult=play(ranch,document(set('herd',op('myLivestock')),set('pending',op('produceReady','cow-fixture')),
    step('ranchCare','cow-fixture','brush'),step('collect','cow-fixture')));
  assert.equal(ranchResult.status,'done');
  assert.deepEqual(ranchResult.variables.find(([key])=>key==='herd')[1],['cow-fixture']);
  assert.equal(ranchResult.variables.find(([key])=>key==='pending')[1],2);
  assert.equal(herd.animals[0].ready,0);
  assert.equal(herd.products,2);
  assert.equal(play(ranch,document(step('collect','cow-fixture'))).error?.code,'garden');
  assert.equal(herd.products,2);
  console.log('PASS atomic cargo, capacity and owner checks, livestock care and single collection');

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
