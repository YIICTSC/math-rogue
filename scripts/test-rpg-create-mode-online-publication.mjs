import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server=await createServer({
  configFile:false,publicDir:false,optimizeDeps:{noDiscovery:true,entries:[]},
  server:{middlewareMode:true,hmr:false,ws:false},appType:'custom',logLevel:'error',
});
try {
  const {buildOnlinePublication:build,parseOnlinePublication:parse,ONLINE_PUBLICATION_MAX_PLAYERS,ONLINE_PUBLICATION_MAX_BYTES}=
    await server.ssrLoadModule('/src/rpg/createMode2/onlinePublication.ts');
  const {createActionPolicy}=await server.ssrLoadModule('/src/rpg/createMode2/actionPolicy.ts');
  assert.equal(ONLINE_PUBLICATION_MAX_PLAYERS,40);
  const stored={
    id:'a'.repeat(32),createdAt:1,updatedAt:2,revision:3,
    definition:{
      version:2,
      metadata:{version:1,title:'みんなの建築練習',description:'PRIVATE https://example.test/world',
        thumbnailKey:'private-thumb',genre:'build',minPlayers:1,maxPlayers:40,timeLimitSeconds:null},
      scenario:{version:1,world:{seed:34851,start:{x:10.5,y:0,z:10.5},edits:[{x:17,y:2,z:18,block:'plank'}]},
        rules:{materials:'starter',allowFlight:false,allowBuild:true,allowBreak:true,goal:null,combat:'off',
          startingItems:[{item:'stone',quantity:42}]}},
      actionPolicy:createActionPolicy({blockPlace:true,blockBreak:true,itemGather:true}),
    },
  };
  const before=JSON.stringify(stored);
  const publication=build(stored.definition);
  assert(publication);
  assert.deepEqual(publication,{
    version:1,availability:'preview-only',title:'みんなの建築練習',genre:'build',materials:'starter',
    actionPolicy:stored.definition.actionPolicy,
    seating:{minimum:1,maximum:40,hostCounts:true,lateJoin:'closed'},
  });
  assert.equal(JSON.stringify(stored),before,'preview creation does not change author data');
  assert.deepEqual(parse(JSON.parse(JSON.stringify(publication))),publication);
  assert(Object.isFrozen(publication)&&Object.isFrozen(publication.seating)&&Object.isFrozen(publication.actionPolicy.actions));
  const wire=JSON.stringify(publication);
  assert(new TextEncoder().encode(wire).byteLength<=ONLINE_PUBLICATION_MAX_BYTES);
  for(const privateText of [stored.id,'example.test','private-thumb','34851','plank','startingItems','createdAt','updatedAt','players','profile']){
    assert(!wire.includes(privateText),privateText);
  }
  assert.equal(build(stored),null,'storage envelope is not a publication input');
  assert.equal(build(stored.definition.scenario),null,'legacy v1 cannot enter the v2 publication path');

  const source=()=>JSON.parse(before).definition;
  for(const [minPlayers,maxPlayers] of [[1,1],[1,40],[2,40],[40,40]]){
    const definition=source();
    Object.assign(definition.metadata,{minPlayers,maxPlayers});
    for(const lateJoin of ['join','spectate','closed']){
      assert.deepEqual(build(definition,lateJoin)?.seating,
        {minimum:minPlayers,maximum:maxPlayers,hostCounts:true,lateJoin});
    }
  }
  for(const [minPlayers,maxPlayers] of [[0,1],[1,0],[1,41],[24,20],[1.5,40],[1,2.5]]){
    const definition=source();
    Object.assign(definition.metadata,{minPlayers,maxPlayers});
    assert.equal(build(definition),null);
  }
  for(const materials of ['infinite','gather','starter']){
    const definition=source();
    definition.scenario.rules.materials=materials;
    if(materials!=='starter')delete definition.scenario.rules.startingItems;
    assert.equal(build(definition)?.materials,materials);
  }
  assert.equal(build(stored.definition,'invalid'),null);

  for(const edit of [
    d=>{d.metadata.timeLimitSeconds=120;},d=>{d.metadata.genre='arena';},d=>{d.metadata.genre='race';},
    d=>{d.actionPolicy.actions.flight=true;d.scenario.rules.allowFlight=true;},
    d=>{d.actionPolicy.actions.playerCombat=true;d.scenario.rules.combat='pvp';},
    d=>{d.scenario.rules.goal={position:{x:16.5,y:0,z:16.5},mode:'first'};},
    d=>{d.raceCourse={start:null,checkpoints:[],goal:null};},d=>{d.actionPolicy.actions.learning=true;},
    d=>{d.metadata.title='https://example.test';},d=>{d.metadata.title='Author author@example.test';},
    d=>{d.metadata.title='ＷＷＷ．example.test';},d=>{d.metadata.title='🧱'.repeat(49);},
  ]){
    const definition=source();edit(definition);
    assert.equal(build(definition),null,String(edit));
  }
  const custom=source();custom.metadata.genre='custom';custom.metadata.title='🧱'.repeat(48);
  assert.equal(build(custom)?.genre,'custom');
  assert.equal(build(custom)?.title,'🧱'.repeat(48));

  for(const edit of [
    p=>{p.version=2;},p=>{p.availability='playable';},p=>{p.seating.hostCounts=false;},p=>{p.seating.maximum=41;},
    p=>{p.seating.maximum=0;},p=>{p.seating.lateJoin='open';},p=>{p.seating.players=['identity'];},
    p=>{p.world=stored.definition.scenario.world;},p=>{p.actionPolicy.actions.playerCombat=true;},
    p=>{delete p.actionPolicy.actions.flight;},p=>{p.actionPolicy.times=1;},p=>{p.timeLimitSeconds=90;},
  ]){
    const fresh=JSON.parse(wire);edit(fresh);
    assert.equal(parse(fresh),null,String(edit));
  }
  console.log('PASS Create Mode 2.0 public preview: allowlisted projection, 1–40 seats including the host, roundtrip, no unsupported mechanics or private data');
} finally {await server.close();}
