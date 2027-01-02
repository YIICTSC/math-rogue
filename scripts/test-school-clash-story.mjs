import assert from 'node:assert/strict';
import {createStory,advanceStory,stepStory,STORY_STAGES,storyGates,stageLength,waveCount,storyFighter} from '../src/mini-games/school-clash/storyEngine.ts';
function input(s){const p=s.player,foes=s.foes.filter(x=>x.hp>0);if(!foes.length)return {right:true};const e=foes.sort((a,b)=>Math.abs(a.x-p.x)+Math.abs(a.z-p.z)*170-(Math.abs(b.x-p.x)+Math.abs(b.z-p.z)*170))[0];const dx=e.x-p.x,dz=e.z-p.z;
 if(p.move||p.stun>0)return{};
 const dir=dx<0?{left:true}:{right:true};
 if(Math.abs(dz)>.105)return {...(Math.abs(dx)>75?dir:{}),[dz>0?'down':'up']:true};
 if(Math.abs(dx)>73)return dir;
 if((dx<0&&p.face>0)||(dx>0&&p.face<0))return dir;
 if(e.pose==='wind'&&p.hp<20)return{guard:true};
 if(p.meter>=40&&foes.length>1)return{skill:true};
 return{light:true};
}
const stageSeen=new Set(),rivals=new Set(),bosses=new Set();for(let difficulty=0;difficulty<3;difficulty++)for(let hero=0;hero<6;hero++){
 const s=createStory(hero,(hero+1)%6,difficulty);assert.equal(s.phase,'intro');assert.equal(s.player.hp,100);stepStory(s,{right:true});assert.equal(s.player.x,80);advanceStory(s);let n=0,prevScore=0,waves=0;
 while(n++<70000&&s.phase!=='win'&&s.phase!=='lose'){
  if(s.phase==='clear'||s.phase==='intro'){stageSeen.add(s.stage);advanceStory(s);continue;}
  const before=s.wave;stepStory(s,input(s));assert.ok(s.score>=prevScore);prevScore=s.score;assert.ok(s.player.z>=.1&&s.player.z<=.9);if(s.lock)assert.ok(s.player.x<=Math.min(stageLength(s)-20,s.gate+340)+.001);
  for(const e of s.foes){rivals.add(s.stage*3+e.kind);if(e.kind===2)bosses.add(s.stage);}
  if(s.wave>before){waves++;assert.equal(s.lock,false);}
 }
 assert.equal(s.phase,'win',JSON.stringify({hero,n,stage:s.stage,wave:s.wave,hp:s.player.hp,lives:s.lives,foes:s.foes,player:s.player,score:s.score}));
 assert.equal(waves,15);assert.ok(s.score>10000);console.log('Story full campaign PASS',difficulty,hero,'ticks',n,'score',s.score,'hearts',s.lives+1);
}
assert.equal(rivals.size,9);assert.equal(bosses.size,3);assert.equal(stageSeen.size,3);
const loss=createStory(0,1,1);advanceStory(loss);loss.player.hp=0;loss.lives=0;stepStory(loss);assert.equal(loss.phase,'lose');advanceStory(loss);assert.equal(loss.phase,'intro');assert.equal(loss.continues,1);assert.equal(loss.player.hp,100);
const gate=createStory(2,3,1);advanceStory(gate);for(let n=0;n<400;n++)stepStory(gate,{right:true});assert.ok(gate.lock);assert.ok(gate.player.x<=storyGates(gate)[0]+340);assert.ok(gate.foes.length>0);const f=storyFighter(gate);assert.equal(f.hero,2);
console.log('Nine rivals, three bosses, wave lock, all six leads, results, continue and movement PASS');
