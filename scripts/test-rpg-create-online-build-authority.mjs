import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',server:{middlewareMode:true},logLevel:'error'});
try {
 const {prepareOnlineBuildWorld:prepare,applyOnlineBuildAction:submit}=await server.ssrLoadModule('/src/rpg/createMode2/onlineBuildAuthority.ts');
 const {importLegacyCreativeProject:convert}=await server.ssrLoadModule('/src/rpg/createMode2/projectDefinition.ts');
 const {buildOnlinePublication:publish}=await server.ssrLoadModule('/src/rpg/createMode2/onlinePublication.ts');
 const {addPlayer,applyAction}=await server.ssrLoadModule('/src/rpg/engine.ts');
 const now=10000;
 const scenario={version:1,world:{seed:523,start:{x:15.5,y:2,z:12.5},edits:[{x:16,y:2,z:12,block:'stone'}]},
   rules:{materials:'starter',allowFlight:false,startingItems:[{item:'plank',quantity:3}],goal:null,combat:'off'}};
 const doc=convert(scenario,'共同建築 β');assert(doc);
 const permit={...doc,actionPolicy:{version:1,actions:{...doc.actionPolicy.actions,itemGather:true}}};
 const summary=publish(permit);assert(summary);
 const noGather=publish(doc);assert(noGather);

 const brokenMap={...scenario,world:{...scenario.world,start:{...scenario.world.start,y:28}}};
 const unsupportedTerrain={...scenario,world:{...scenario.world,edits:[{...scenario.world.edits[0],block:'piston'}]}};
 assert.equal(prepare(brokenMap,summary),null);
 assert.equal(prepare(unsupportedTerrain,summary),null);
 assert.equal(prepare({...scenario,players:{old:{id:'offline-profile'}}},summary),null);
 assert.equal(prepare({...scenario,rules:{...scenario.rules,allowBreak:false}},summary),null);
 assert.equal(prepare(scenario,{...summary,materials:'gather'}),null);
 assert.equal(prepare(scenario,publish(permit,'join')),null);
 assert.equal(prepare({...scenario,rules:{...scenario.rules,allowFlight:true}},summary),null);

 const before=JSON.stringify(scenario);
 const initial=prepare(scenario,summary,{assignment:{id:'private-assignment'}},now);
 const second=prepare(scenario,summary,undefined,now);
 const blocked=prepare(scenario,noGather,undefined,now);
 assert(initial&&second&&blocked);
 assert.deepEqual(initial.publication,summary);
 assert.equal(initial.world.setup,undefined);
 assert.deepEqual(Object.keys(initial.world.players),[]);
 const mining={type:'voxel-break',x:16,y:2,z:12};
 const building={type:'voxel-place',x:16,y:2,z:12,block:'plank'};
 const addHost=world=>{assert(addPlayer(world,'host','ホスト'));world.hostId='host';};
 for(const session of [initial,blocked])addHost(session.world);
 assert(addPlayer(initial.world,'guest','ゲスト'));
 assert.equal(initial.world.players.host.life.bag.plank,3);
 assert.equal(submit(initial.world,summary.actionPolicy,'host',mining,now+300),false);
 assert(applyAction(initial.world,'host',{type:'rpg-start'},now));
 assert(applyAction(blocked.world,'host',{type:'rpg-start'},now));
 assert.equal(submit(blocked.world,noGather.actionPolicy,'host',mining,now+300),false);
 assert.equal(blocked.world.voxels.edits['16,2,12'],'stone');

 assert.equal(submit(initial.world,summary.actionPolicy,'guest',{type:'voxel-creative-flight'},now+300),false);
 assert.equal(submit(initial.world,summary.actionPolicy,'host',{...mining,x:40},now+300),false);
 assert.equal(submit(initial.world,summary.actionPolicy,'guest',mining,now+300),true);
 assert.equal(initial.world.voxels.edits['16,2,12'],null);
 assert.equal(initial.world.players.guest.life.bag.stone,1);
 assert.equal(submit(initial.world,summary.actionPolicy,'host',building,now+600),true);
 assert.equal(initial.world.voxels.edits['16,2,12'],'plank');
 assert.equal(initial.world.players.host.life.bag.plank,2);
 assert.equal(second.world.voxels.edits['16,2,12'],'stone');
 assert.equal(JSON.stringify(scenario),before);

 console.log('PASS online build authority: closed publication agreement, private setup excluded, independent worlds, participant build and gather, normal policy restrictions');
} finally {await server.close();}
