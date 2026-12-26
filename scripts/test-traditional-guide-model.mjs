import assert from 'node:assert/strict';
import {build} from 'esbuild';
const built=await build({stdin:{contents:"export {traditionalGuideStories,traditionalGuideSpoken} from './src/mini-games/traditional-games/guideContent';export {DOMINO_GAMES} from './src/mini-games/traditional-games/model';export {TABLE_GAMES} from './src/mini-games/traditional-games/catalog';export {matchesPattern} from './src/mini-games/traditional-games/dominoGrid';export {orientedChain,isMeld} from './src/mini-games/traditional-games/dominoSets';export {dominoTile,openPips} from './src/mini-games/traditional-games/domino';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'node',write:false,logLevel:'error'});
const M=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'));
assert.equal(Object.keys(M.traditionalGuideStories).length,37);
assert.deepEqual(Object.keys(M.traditionalGuideStories).sort(),Object.keys(M.TABLE_GAMES).sort());
assert.deepEqual(Object.keys(M.traditionalGuideStories).sort(),[...M.DOMINO_GAMES,'peeper','crokinole','goita'].sort());
const thought=new Set(),globalScenes=new Set(),allHosts=new Set();let steps=0,tokens=0;
const copy=a=>{assert.equal(a.length,3);assert(a.every(x=>typeof x==='string'&&x.trim()));};
const rows=(rs,id,step)=>{
 assert(rs.length>=1&&rs.length<=3,id+'/'+step);
 for(const r of rs){copy(r.label);assert(r.tokens.length>=1&&r.tokens.length<=6,id+'/'+step+' '+JSON.stringify(r.tokens));
  for(const tok of r.tokens){tokens++;const v=tok.length>1&&'+-*'.includes(tok[0])?tok.slice(1):tok;
   if(v.startsWith('@'))copy(v.slice(1).split('|'));
   else if(/^[dv]\d+-\d+$/.test(v)){const [a,b]=v.slice(1).split('-').map(Number);assert(a>=0&&a<=12&&b>=0&&b<=12);}
   else assert(/^(B|n(?:[1-9]|1[0-5]|X)|g[し香馬銀金角飛王]|cblue|cred|RING|>|<|=|\+|-|÷|×|↑|↰|↔|↕|←)$/.test(v),id+'/'+step+' bad token '+v);
  }
 }
 const key=JSON.stringify(rs.map(r=>r.tokens));assert(!thought.has(key),id+'/'+step+' repeats its own diagram');thought.add(key);globalScenes.add(key);steps++;
};
for(const [id,s] of Object.entries(M.traditionalGuideStories)){
 thought.clear();
 assert.equal(s.steps.length,5);assert(s.sources.every(x=>/^https:\/\//.test(x.url)));
 s.pair.forEach(x=>allHosts.add(x));assert.notEqual(s.pair[0],s.pair[1]);
 s.steps.forEach((step,i)=>{copy(step.name);copy(step.line);rows(step.rows,id,i);const spoken=M.traditionalGuideSpoken(id,i,null);copy(spoken.line);assert(!/[\p{Script=Han}a-zA-Z0-9]/u.test(spoken.line[2]));assert.equal(spoken.host,s.pair[i%2]);});
 copy(s.quiz.prompt);copy(s.quiz.success);copy(s.quiz.retry);assert.equal(s.quiz.options.length,3);s.quiz.options.forEach(copy);assert(s.quiz.correct>=0&&s.quiz.correct<3);rows(s.quiz.rows,id,'quiz');
 for(const a of [null,0,1,2])assert(!/[\p{Script=Han}a-zA-Z0-9]/u.test(M.traditionalGuideSpoken(id,5,a).line[2]));
}
assert.equal(steps,222);assert.equal(allHosts.size,10);assert(globalScenes.size>=215);
const t=M.dominoTile;
assert(M.matchesPattern([2,3,2,3]));assert(!M.matchesPattern([2,3,2,4]));assert(!M.matchesPattern([2,2,3]));
assert(M.orientedChain([t(2,3),t(3,5)],[2,5]));assert(!M.orientedChain([t(2,3),t(4,5)],[2,5]));
assert(M.isMeld([t(1,3),t(2,3),t(3,5)]));assert(M.isMeld([t(1,5),t(2,4),t(3,3)]));
assert(M.isMeld([t(1,4),t(2,4),t(0,0)]));
const line=(pip,tiles=[])=>({pip,tiles,parent:-1,anchor:-1,public:false});
assert.equal(M.openPips({game:'five-up',hub:t(3,3),lines:[line(1,[t(3,1)]),line(5,[t(3,5)]),line(4,[t(3,4)]),line(3)]}),10);
assert.equal(M.openPips({game:'sniff',hub:t(3,3),lines:[line(2,[t(3,2)]),line(5,[t(3,5)]),line(0,[t(3,0)]),line(3)]}),10);
assert.equal(M.openPips({game:'seven-rocks',hub:t(3,3),lines:[line(4,[t(3,4)]),line(5,[t(3,5)]),line(1,[t(3,1)]),line(3)]}),10);
console.log('PASS 37 actual rules, '+steps+' distinct within-game diagram states, '+globalScenes.size+' global distinct scenes, '+tokens+' illustrated tokens, all 10 hosts and trilingual spoken/visual data; arithmetic, pattern, chain and meld examples use actual rules.');
