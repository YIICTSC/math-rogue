import assert from 'node:assert/strict';
import test from 'node:test';
import {completeIslandMission,ISLAND_MISSIONS,ISLAND_MISSION_IDS,islandMissionsForLocation,modeMatchesIslandMission,parseIslandMissionLedger} from '../src/mini-games/gakuro-island/islandLearningMissionRules.ts';
test('the actual question modes match the named curriculum, not unrelated modes',()=>{
 const examples=['ADDITION','KOKUGO_G2_1','SCIENCE_3_U03','SOCIAL_3_U02','ENGLISH_CONV_1'];
 assert.deepEqual(ISLAND_MISSION_IDS.slice(0,5).map(id=>examples.filter(mode=>modeMatchesIslandMission(id,mode))),examples.map(mode=>[mode]));
 const subjects=['math','language','science','social','english'];
 const counts=[7,6,5,5,4];
 subjects.forEach((subject,i)=>assert.equal(ISLAND_MISSION_IDS.filter(id=>ISLAND_MISSIONS[id].subject===subject).length,counts[i]));
 assert.equal(new Set(ISLAND_MISSION_IDS).size,27);
 assert.equal(modeMatchesIslandMission('garden','NATIVE_SCIENCE_G3'),true);
 assert.equal(modeMatchesIslandMission('shop','NATIVE_ELA_G1'),false);
 assert.equal(modeMatchesIslandMission('routes','ASSIGNMENT_CUSTOM'),false);
});
test('first valid answer gives one reward; wrong, mismatched and duplicate answers do not',()=>{
 const initial={mode:'real',energy:10,inventory:{tomato:3}};
 const answer1={mode:'SCIENCE_3_U03',correct:true};
 assert.equal(completeIslandMission(initial,'garden',{...answer1,correct:false}),null);
 assert.equal(completeIslandMission(initial,'routes',answer1),null);
 const next=completeIslandMission(initial,'garden',answer1);
 assert.equal(initial.energy,10);
 assert.equal(next.energy,12);
 assert.equal(next.inventory,initial.inventory);
 assert.deepEqual(next.learningMissions,{version:1,completed:['garden']});
 assert.equal(completeIslandMission(next,'garden',answer1),null);
 assert.equal(completeIslandMission(initial,'garden',answer1).energy,12,'retrying unsaved input does not compound a bonus');
});
test('old and malformed records are safe; large energy never overflows',()=>{
 for(const input of [null,{}, {version:2,completed:[]}, {version:1,completed:['fake']},{version:1,completed:['shop','shop']}])
  assert.equal(parseIslandMissionLedger(input),undefined);
 assert.deepEqual(parseIslandMissionLedger({version:1,completed:['shop','letter']}),{version:1,completed:['letter','shop']});
 assert.equal(completeIslandMission({mode:'play',energy:Number.MAX_SAFE_INTEGER},'shop',{mode:'ENGLISH_G3_1',correct:true}).energy,Number.MAX_SAFE_INTEGER);
});
test('facility suggestions are relevant and unknown facilities remain unchanged',()=>{
 assert.deepEqual(islandMissionsForLocation('museum'),['garden','water-sky','classify','habitat']);
 assert.deepEqual(islandMissionsForLocation('school'),['routes','sign','directions']);
 assert.deepEqual(islandMissionsForLocation('clinic'),[]);
 assert.deepEqual(islandMissionsForLocation('__proto__'),[]);
});
