import assert from 'node:assert/strict';
import {test} from 'node:test';
import {advanceMatch,createMatch,matchParticipantStatus} from '../src/rpg/createMode2/matchRules.ts';

const point=(x,y=2,z=3)=>({x,y,z});
const marker=(x,y=2,z=3)=>({position:point(x,y,z),radius:1});
const player=(id,x,extra={})=>({id,position:point(x),...extra});
const frame=(tick,now,...players)=>({tick,now,players});
const start=(config,ids=['z','a','b'])=>createMatch(config,ids.map(id=>({id})),1000);
const goalConfig={end:'first',goal:marker(20)};
const race=(end='first')=>({...goalConfig,end,checkPoints:[marker(5),marker(12)]});
const teams=[{id:'one',teamId:'Blue'},{id:'two',teamId:'Blue'},{id:'three',teamId:'Red'},{id:'four',teamId:'Red'}];

test('start validates rules, duplicate IDs, dimensions and roster',()=>{
  for(const [config,ids] of [[{},['a']],[goalConfig,[]],[goalConfig,['a','a']],[goalConfig,['a',' c']],
    [{...goalConfig,goal:marker(Infinity)},['a']],[{...goalConfig,timeLimitMs:-1},['a']],
    [{end:'last-standing'},['a']],[{end:'last-standing',goal:marker(4)},['a','b']]])assert.equal(start(config,ids),null);
  assert.equal(createMatch({...goalConfig,teams:'any-member'},[{id:'a'}],1000),null);
  assert.equal(createMatch({end:'last-standing',teams:'any-member'},teams.slice(0,2),1000),null);
  assert.equal(createMatch(goalConfig,[{id:'a'}],-1000),null);
});
test('the match owns copied configuration and a locked starting roster',()=>{
  const config={end:'first',goal:marker(20),checkPoints:[marker(5)]};
  const ids=[{id:'b'},{id:'a'}];
  const m=createMatch(config,ids,1000);
  config.goal.position.x=10;config.checkPoints[0].position.x=10; ids[0].id='intruder';
  assert.equal(m.config.goal.position.x,20); assert.equal(m.config.checkPoints[0].position.x,5);
  assert.deepEqual(m.competitors.map(p=>p.id),['a','b']);
  assert.equal(matchParticipantStatus(m,'intruder'),'spectator');
  assert.equal(matchParticipantStatus(m,'a'),'active');
});
test('checkpoints are ordered, 3D, and a continuous segment cannot claim two per frame',()=>{
  let m=start(race());
  m=advanceMatch(m,frame(0,1000,player('a',20),player('b',5,{position:point(5,5)})));
  assert.deepEqual(m.competitors.map(p=>p.checkpoints),[0,0,0]);
  const old=m;
  m=advanceMatch(m,frame(1,1100,player('a',13,{from:point(4)})));
  assert.equal(old.competitors[0].checkpoints,0);
  assert.equal(m.competitors[0].checkpoints,1);
  m=advanceMatch(m,frame(2,1150,player('a',20)));
  assert.equal(m.competitors[0].checkpoints,1);
  m=advanceMatch(m,frame(3,1200,player('a',12)));
  m=advanceMatch(m,frame(4,1230,player('a',22,{from:point(18)})));
  assert.equal(m.result.reason,'goal');
  assert.deepEqual(m.result.winnerIds,['a']);
  assert.equal(matchParticipantStatus(m,'a'),'finished');
  assert.equal(matchParticipantStatus(m,'z'),'spectator');
});
test('tie is a cohort from one authoritative frame independent of sample order',()=>{
  const m=start(goalConfig);
  const direct=advanceMatch(m,frame(0,1000,player('z',20),player('a',19),player('b',50)));
  const reversed=advanceMatch(m,frame(0,1000,player('b',50),player('a',19),player('z',20)));
  assert.deepEqual(direct,reversed);
  assert.deepEqual(direct.result.winnerIds,['a','z']);
  assert.equal(advanceMatch(direct,frame(2,1200,player('b',20))),direct);
});
test('all-finish mode retains first place through later placements and forfeits',()=>{
  let m=start({...goalConfig,end:'all'});
  m=advanceMatch(m,frame(0,1050,player('z',20)));
  assert.equal(m.result,null);
  assert.deepEqual(m.placements,[{tick:0,elapsedMs:50,ids:['z'],teamIds:[]}]);
  m=advanceMatch(m,frame(1,1120,player('a',20),{id:'b',eliminated:true}));
  assert.equal(m.result.reason,'all-finished');
  assert.deepEqual(m.result.winnerIds,['z']);
  assert.deepEqual(m.placements.map(p=>p.ids),[['z'],['a']]);
  assert.equal(matchParticipantStatus(m,'b'),'eliminated');
});
test('timer excludes post-deadline movement and preserves completed first cohort',()=>{
  const config={...goalConfig,end:'all',timeLimitMs:120};
  const m=start(config);
  const one=advanceMatch(m,frame(0,1100,player('a',20)));
  const late=advanceMatch(one,frame(1,1200,player('z',20)));
  assert.equal(late.result.reason,'timeout');assert.equal(late.result.endedAt,1120);
  assert.deepEqual(late.result.winnerIds,['a']);
  assert.equal(matchParticipantStatus(late,'z'),'spectator');
  const exact=advanceMatch(start({...goalConfig,timeLimitMs:120}),frame(0,1120,player('z',20)));
  assert.equal(exact.result.reason,'goal');assert.deepEqual(exact.result.winnerIds,['z']);
});
test('team victory supports any-member and all-members rules without duplicate ranks',()=>{
  const any=createMatch({...goalConfig,teams:'any-member'},teams,1000);
  const tie=advanceMatch(any,frame(0,1100,player('three',20),player('two',20)));
  assert.deepEqual(tie.result.winnerTeamIds,['Blue','Red']);
  assert.deepEqual(tie.result.winnerIds,['four','one','three','two']);
  let all=createMatch({...goalConfig,teams:'all-members'},teams,1000);
  all=advanceMatch(all,frame(1,1100,player('one',20),player('three',20)));
  assert.equal(all.result,null);assert.equal(all.placements.length,0);
  all=advanceMatch(all,frame(2,1200,player('four',20),{id:'two',eliminated:true}));
  assert.deepEqual(all.result.winnerTeamIds,['Red']);assert.deepEqual(all.result.winnerIds,['four','three']);
});
test('last-standing is based on explicitly observed eliminations, not missing samples',()=>{
  const base=start({end:'last-standing'});
  const pending=advanceMatch(base,frame(1,1100,{id:'a',eliminated:true}));
  assert.equal(pending.result,null);assert.equal(matchParticipantStatus(pending,'z'),'active');
  assert.equal(matchParticipantStatus(pending,'late'),'spectator');
  const result=advanceMatch(pending,frame(2,1200,{id:'b',eliminated:true}));
  assert.equal(result.result.reason,'survival');assert.deepEqual(result.result.winnerIds,['z']);
  const mutual=advanceMatch(base,frame(1,1100,...['a','b','z'].map(id=>({id,eliminated:true}))));
  assert.equal(mutual.result.reason,'no-contest');assert.deepEqual(mutual.result.winnerIds,[]);
  const team=createMatch({end:'last-standing',teams:'any-member'},teams,1000);
  const redGone=advanceMatch(team,frame(0,1000,{id:'three',eliminated:true},{id:'four',eliminated:true}));
  assert.deepEqual(redGone.result.winnerTeamIds,['Blue']);
});
test('invalid and stale frames no-op; outsider observations cannot score',()=>{
  const m=start(goalConfig);
  for(const invalid of [frame(0,900), frame(1,1100,player('a',20),player('a',21)),frame(1,1100,player('a',NaN)),
    frame(-1,1100),frame(1,1100,{id:'a',from:point(20)}),frame(1,1100,{id:'a',eliminated:'yes'})])
    assert.equal(advanceMatch(m,invalid),m);
  const next=advanceMatch(m,frame(1,1100,player('late',20,{eliminated:true})));
  assert.equal(next.result,null);assert.equal(matchParticipantStatus(next,'late'),'spectator');
  assert.equal(advanceMatch(next,frame(1,1300,player('a',20))),next);
  assert.equal(advanceMatch(next,frame(2,1050,player('a',20))),next);
});

test('multi-lap race requires the full checkpoints again and retains finish time',()=>{
  assert.equal(start({...goalConfig,laps:2}),null);
  let m=start({...race(),laps:2});
  for(const [tick,x] of [5,12,20,20,5,12,20].entries()){
    m=advanceMatch(m,frame(tick,1000+tick*30,player('a',x)));
    if(tick<6)assert.equal(m.result,null);
  }
  assert.equal(m.competitors[0].lap,2);
  assert.equal(m.placements[0].elapsedMs,180);
});
test('respawn returns last effective checkpoint or team start until the revival limit',()=>{
  const cfg={...race(),teams:'any-member',respawn:{mode:'checkpoint',start:point(2),teamStarts:{Blue:point(3)},count:2}};
  let m=createMatch(cfg,teams,1000);
  m=advanceMatch(m,frame(0,1000,player('one',5),player('two',20,{defeated:true})));
  assert.deepEqual(m.respawns,[{id:'two',position:point(3)}]);
  assert.equal(m.competitors.find(p=>p.id==='two').checkpoints,0);
  m=advanceMatch(m,frame(1,1060,player('one',20,{defeated:true}),player('two',20,{defeated:true})));
  assert.deepEqual(m.respawns,[{id:'one',position:point(5)},{id:'two',position:point(3)}]);
  m=advanceMatch(m,frame(2,1200,{id:'two',defeated:true}));
  assert.deepEqual(m.respawns,[]);assert.equal(matchParticipantStatus(m,'two'),'eliminated');
  assert.equal(matchParticipantStatus(m,'one'),'active');
});
test('score threshold and timer standings use cumulative trusted scores, not additive replays',()=>{
  const config={end:'score',scoreTarget:10,teams:'any-member',timeLimitMs:100};
  let m=createMatch(config,teams,1000);
  const scored=frame(0,1020,{id:'one',score:4},{id:'two',score:4},{id:'three',score:9});
  m=advanceMatch(m,scored);
  assert.equal(advanceMatch(m,scored),m);
  m=advanceMatch(m,frame(1,1040,{id:'one',score:4},{id:'two',score:4}));
  assert.equal(m.result,null);
  const won=advanceMatch(m,frame(2,1060,{id:'two',score:6},{id:'four',score:1}));
  assert.deepEqual(won.result.winnerTeamIds,['Blue','Red']);
  assert.equal(won.result.reason,'score');
  const timeout=advanceMatch(m,frame(2,1110,{id:'two',score:9}));
  assert.deepEqual(timeout.result.winnerTeamIds,['Red']);
  assert.equal(timeout.result.reason,'timeout');
  const noWinner=createMatch({...config,timeoutResult:'no-winner'},teams,1000);
  assert.deepEqual(advanceMatch(noWinner,frame(0,1100,{id:'two',score:9})).result.winnerTeamIds,[]);
});
