import {pairProfile,pairPaths} from '../src/mini-games/school-clash/pairAssist.ts';
import assert from 'node:assert/strict';
import {createMatch,step} from '../src/mini-games/school-clash/engine.ts';
import {ClashVoicePlan,voiceSnapshot,voicePath,readyCue} from '../src/mini-games/school-clash/voice.ts';
let count=0;
for(let hero=0;hero<12;hero++){
 const enemy=(hero+1)%6,ally=(hero+2)%6;
 const m=createMatch([hero,ally],[enemy,(enemy+1)%6],1,true), plan=new ClashVoicePlan();
 const cue=(input={})=>{const b=voiceSnapshot(m);step(m,input);return plan.observe(b,m);};
 assert.equal(readyCue(m).hero,hero);assert.match(voicePath(readyCue(m)),/school-clash-voices/);
 while(m.phase!=='fight')cue();
 const j=cue({up:true});assert.equal(j[0]?.action,'jump');assert.equal(j[0]?.hero,hero);
 for(let i=0;i<100;i++)cue();
 const a=cue({light:true});assert.equal(a[0]?.action,'attack');assert.equal(a[0]?.hero,hero);
 assert.match(voicePath(a[0],()=>0),hero<6?/high-school-voices/:/school-clash-voices/);
 for(let i=0;i<50;i++)assert.ok(cue().every(c=>c.action!=='attack'));
 const superCue=cue({skill:true});assert.equal(superCue[0]?.action,'super');assert.equal(superCue[0]?.hero,hero);
 assert.ok(voicePath(superCue[0]).endsWith('/super.ogg'));
 for(let i=0;i<200;i++)assert.ok(cue().every(c=>c.action!=='super'));
 const assist=cue({assist:true});assert.equal(m.fighters[0].move,'assist');assert.ok(assist.every(c=>c.action!=='assist'));const pair=pairProfile(hero,ally);assert.ok(pair.members.includes(hero)&&pair.members.includes(ally));assert.match(pairPaths(pair).a,/school-clash-pair-assists/);assert.match(pairPaths(pair).b,/-b\.ogg$/);
 for(let i=0;i<300;i++)cue();
 const b=voiceSnapshot(m);m.fighters[0].hp-=10;m.fighters[0].pose='hurt';m.ticks+=100;const hit=plan.observe(b,m);assert.equal(hit[0]?.action,'damage');assert.equal(hit[0]?.priority,a[0]?.priority,'a routine impact must not cut off a voiced attack');assert.ok(superCue[0].priority>hit[0].priority);
 const k=voiceSnapshot(m);m.phase='round';m.winner=1;m.fighters[0].hp=0;assert.equal(plan.observe(k,m)[0]?.action,'defeat');
 const r=voiceSnapshot(m);m.phase='result';assert.equal(plan.observe(r,m)[0]?.action,'win');assert.equal(plan.observe(r,m)[0]?.hero,enemy);
 for(const action of ['ready','jump','super','assist','win','attack','block','damage','defeat'])assert.ok(voicePath({hero,action,priority:1,side:0}));
 count++;
}
console.log('Voice cues for all',count,'heroes: correct speaker, once-per-move, assists, KO, victory, original paths.');
