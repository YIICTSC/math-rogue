import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
 export * from './src/mini-games/gakuro-island/islandGuideHallSeason';
 export {createIsland} from './src/mini-games/gakuro-island/engine';
`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const {GUIDE_HALL_SEASON_ORDER,GUIDE_HALL_PROJECTS,guideHallHours,checkGuideHallProject,createIsland}
 =await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const expected=[[1,0],[2,0],[1,2],[0,1]];
for(const [i,season] of GUIDE_HALL_SEASON_ORDER.entries()){
 const month=[4,7,10,1][i];
 const dates=[7,8,17,18,23].map(hour=>new Date(2026,month-1,1,hour).getTime());
 for(const [idx,value] of dates.entries()){
  const island=createIsland({seed:'ribbon-river',mode:'real',name:'Island',playerName:'Rin'},value);
  assert.equal(guideHallHours(island).season,season);
  assert.equal(guideHallHours(island).hasKeeper,idx===1||idx===2);
 }
 assert.equal(GUIDE_HALL_PROJECTS[season].steps.length,2);
 for(const stage of [0,1]){
  const step=GUIDE_HALL_PROJECTS[season].steps[stage];
  assert.equal(step.correct,expected[i][stage]);
  for(const option of [0,1,2,3,-1,NaN])assert.equal(checkGuideHallProject(season,stage,option),option===step.correct);
  for(const lang of [0,1,2]){
   assert(step.prompt[lang].length>5&&step.hint[lang].length>5);
   assert.equal(new Set(step.options.map(o=>o[lang])).size,3);
  }
 }
}
console.log('PASS Guide hall 4 seasonal projects, localized choices, correct retry logic, 20 opening-hour cases');
