import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFileSync} from 'node:fs';
const {outputFiles}=await build({entryPoints:['src/components/school-dungeon/campPrize.ts'],bundle:true,write:false,format:'esm'});
const {takeCampPrize}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
for(const won of [true,false]){
 const state={place:'RELAY',townUsed:['SMITH']};
 assert.equal(takeCampPrize(state,20,won),undefined);
 assert.deepEqual(state.townUsed,['SMITH']);
 const prize=takeCampPrize(state,19,won);
 assert.ok((won?['GRASS_LIFE','GRASS_SPEED','FOOD_MEAT']:['GRASS_HEAL','FOOD_ONIGIRI']).includes(prize));
 for(const suffix of ['','2'])assert.ok(readFileSync('src/components/SchoolDungeonRPG'+suffix+'.tsx','utf8').includes("'"+prize+"':"));
 assert.equal(takeCampPrize(state,0,!won),undefined);
 assert.deepEqual(state.townUsed,['SMITH','FESTIVAL']);
 assert.equal(takeCampPrize(JSON.parse(JSON.stringify(state)),1,won),undefined);
 state.townUsed=[];
 assert.ok(takeCampPrize(state,0,won));
}
for(const place of ['HOME','DUNGEON'])assert.equal(takeCampPrize({place},0,true),undefined);
console.log('PASS: relay prizes, capacity, visit reset and save/restore');
