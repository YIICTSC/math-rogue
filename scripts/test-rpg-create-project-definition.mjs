import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',server:{middlewareMode:true},logLevel:'error'});
try {
 const {parseCreateProjectDefinition:parse,importLegacyCreativeProject:importLegacy,cloneCreateProjectDefinition:clone}=
   await server.ssrLoadModule('/src/rpg/createMode2/projectDefinition.ts');
 const source={version:1,world:{seed:42,start:{x:10.5,y:2,z:10.5},edits:[{x:11,y:3,z:11,block:'plank'}]},
   rules:{materials:'gather',allowFlight:false,allowBreak:false,goal:null,combat:'off'}};
 const original=JSON.stringify(source);
 const project=importLegacy(source,'島の練習場');
 assert(project);assert.equal(project.version,2);
 assert.equal(project.actionPolicy.actions.flight,false);assert.equal(project.actionPolicy.actions.blockPlace,true);
 assert.equal(project.actionPolicy.actions.blockBreak,false);
 assert.deepEqual(parse(JSON.parse(JSON.stringify(project))),project);
 assert.equal(parse({ ...project, privateProfile:{} }),null);
 assert.equal(parse({...project,actionPolicy:{version:1,actions:{...project.actionPolicy.actions,flight:true}}}),null);
 assert.equal(parse({...project,actionPolicy:{version:1,actions:{...project.actionPolicy.actions,friendlyFire:true}}}),null);
 assert.equal(parse({...project,metadata:{...project.metadata,get title(){throw Error('must not invoke')}}}),null);
 const one=clone(project),two=clone(project);
 one.scenario.world.edits[0].block='stone';
 assert.equal(two.scenario.world.edits[0].block,'plank');
 assert.equal(project.scenario.world.edits[0].block,'plank');
 assert.equal(JSON.stringify(source),original);
 console.log('PASS v1 import, v2 round trip, permission conflicts, private fields and isolated copies');
} finally {await server.close();}
