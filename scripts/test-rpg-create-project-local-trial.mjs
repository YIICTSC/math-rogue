import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,entries:[]},appType:'custom',server:{middlewareMode:true},logLevel:'error'});
try {
 const {createLocalProjectTrial:trial}=await server.ssrLoadModule('/src/rpg/createMode2/projectTrial.ts');
 const {importLegacyCreativeProject:convert}=await server.ssrLoadModule('/src/rpg/createMode2/projectDefinition.ts');
 const base={version:1,world:{seed:523,start:{x:15.5,y:2,z:12.5},edits:[{x:16,y:2,z:12,block:'stone'}]},
   rules:{materials:'gather',allowFlight:false,goal:null,combat:'off'}};
 const doc=convert(base,'実験用ワールド');assert(doc);
 const raw=JSON.stringify(doc);const now=10000;
 const blocked=trial(doc,now);assert(blocked.ok);assert.equal(blocked.value.canGather,false);
 const breakOne={type:'voxel-break',x:16,y:2,z:12};
 const fly={type:'voxel-creative-flight'};
 assert.equal(blocked.value.submit(breakOne,now+300),false);
 assert.equal(blocked.value.submit(fly,now+300),false);
 const open={...doc,actionPolicy:{version:1,actions:{...doc.actionPolicy.actions,itemGather:true}}};
 const first=trial(open,now),again=trial(open,now);assert(first.ok&&again.ok);assert.equal(first.value.canGather,true);
 assert.equal(first.value.submit(breakOne,now+300),true);
 assert.equal(first.value.world.voxels.edits['16,2,12'],null);
 assert.equal(again.value.world.voxels.edits['16,2,12'],'stone');
 assert.equal(JSON.stringify(doc),raw);
 assert.equal(trial({...doc,actionPolicy:{version:1,actions:{...doc.actionPolicy.actions,enemyCombat:true}}}).reason,'unsupported');
 console.log('PASS local author trial: authoritative deny/allow, mining, re-run from original, unsupported rules refused');
} finally {await server.close();}
