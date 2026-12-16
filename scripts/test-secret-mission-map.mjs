import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';

const bundle=await build({stdin:{contents:`
  export * from './src/mini-games/secret-mission/maps';
  export * from './src/mini-games/secret-mission/mapDesign';
  export * from './src/mini-games/secret-mission/pathfinding';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {MAPS,missionMap,canStand:stand,missionDesign,pathTo,paintMissionRoutes}=await import(
  'data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const previous={
  school:['bcf8c1a116f0c2a44892bb18c30c573d123ee25e3f94fc5b663d556055e1529b','b046ecad9949678b0875e0f63f13cb91021ce37722af780bd33e7984c10be820'],
  orbit:['8eeb816096435b13e458f30d5c60aad2d479ab41616ef9e174f6659b1a36eab0','43f83bb22a5d5f0b372f9dc0692443f3e90c1e69aae10defb18e04b4902b3ed9'],
  magic:['9384cd33013cf03a1f22b36ad8e550b6bc6ba22651d349cd3ae0abe3e8e195a3','94c608657c6437e9a675ba1ee301e933e6cbfe50a55c5b8de7fb272942894ff0'],
  ruins:['16842b22522e3217e7ee0b28b47e570e213d7e0bbee91113709038d653642c44','f8fbb90aabd6f83c2d69ffbefd5966b85dd750d587ed07121c32680b41f19e77'],
};
for(const id of Object.keys(MAPS)) for(const large of [false,true]){
  const map=missionMap(id,large);
  const {id:_id,large:_large,...legacy}=map;
  assert.equal(createHash('sha256').update(JSON.stringify(legacy)).digest('hex'),previous[id][Number(large)],
    id+' collision, doors, terminals, spawn anchor, tunnels and camera coordinates are identical to legacy');
  const layout=missionDesign(map);
  assert.equal(missionDesign(map),layout,'Cache layout across minimap updates');
  const {routes,rooms}=layout;
  const pixels=[];
  paintMissionRoutes({fillRect(x,z,w,d){pixels.push([this.fillStyle,x,z,w,d]);}},map,n=>n*5,n=>n*6);
  assert.equal(pixels.length,routes.length);
  assert.equal(new Set(pixels.map(p=>p[0])).size,2);
  assert.equal(routes.filter(route=>route.kind==='main').length,1);
  for(const line of routes){
    for(let t=-.5;t<=.5;t+=.01) {
      const x=line.x+(line.w>line.d?t*line.w:0),z=line.z+(line.d>line.w?t*line.d:0);
      assert(stand(map,{x,z}),id+' signposted route must be walkable');
    }
  }
  assert.equal(rooms.length,map.facilities.length);
  for(const f of map.facilities){
    const room=rooms[f.id],door=map.doors[f.id];
    assert(room.fixtures.length&&room.marks.length);
    assert.deepEqual(room.exits[0],door);
    assert(pathTo(map,map.meeting,f,-1).length>0);
    for(const fixture of room.fixtures){
      for(const dx of [-.5,.5]) for(const dz of [-.5,.5])
        assert(!stand(map,{x:fixture.x+dx*fixture.w,z:fixture.z+dz*fixture.d}),f.en+' fixtures must not occupy playable space');
    }
    for(const exit of room.exits) {
      assert(stand(map,exit),f.en+' entry marking is placed at a real opening');
      for(const side of [-1,1])assert(!stand(map,{x:exit.x+side*(exit.w/2+.07),z:exit.z}),f.en+' jamb must not occupy playable space');
    }
    if(room.exits.length===2){
      assert(!stand(map,door,f.id),'Sabotage still closes the primary gate');
      assert(stand(map,room.exits[1],f.id),'The existing alternate exit remains open');
      assert(pathTo(map,map.meeting,f,f.id).length>0,'The existing alternate exit still reaches the task');
    }
  }
}
console.log('PASS all 8 facility layouts preserve legacy world geometry, mark usable route loops, and keep doors and paths clear');
