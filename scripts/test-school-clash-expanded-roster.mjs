import assert from 'node:assert/strict';
import { ROSTER,HERO_SLUGS } from '../src/mini-games/school-clash/roster.ts';
import { SPECIALS,createMatch,step,attackData } from '../src/mini-games/school-clash/engine.ts';
import { PAIR_ASSISTS,pairProfile,pairPaths,pairSubtitle } from '../src/mini-games/school-clash/pairAssist.ts';
import { rivalOrder,portraitPairPath,pairVoicePath } from '../src/mini-games/school-clash/rivalCampaign.ts';
import { createStory,createRogueStory,stepStory } from '../src/mini-games/school-clash/storyEngine.ts';
import { readClassicCheckpoint,readRogueCheckpoint } from '../src/mini-games/school-clash/rogueSave.ts';
import {readCareer} from '../src/mini-games/school-clash/rogueEngine.ts';
import {isSchoolClashVoicePath} from '../src/services/schoolClashVoicePath.ts';
import { voicePath } from '../src/mini-games/school-clash/voice.ts';
import oldDialogue from '../src/mini-games/school-clash/pairDialogue.json' with {type:'json'};
import newDialogue from '../src/mini-games/school-clash/pairDialogueExpansion.json' with {type:'json'};
assert.deepEqual(HERO_SLUGS,['warrior','assassin','mage','dodgeball','caretaker','bard','akari','hiyori','ren','soma','lyria','aurene']);
assert.equal(new Set(ROSTER.map(x=>x.id)).size,12);
assert.equal(new Set(SPECIALS.map(x=>x.style)).size,12);
assert.equal(PAIR_ASSISTS.filter(x=>!x.composed).length,15);
assert.equal(PAIR_ASSISTS.filter(x=>x.composed).length,51);
assert.equal(Object.keys(oldDialogue).length,30); assert.equal(Object.keys(newDialogue).length,102);
const dialogue={...oldDialogue,...newDialogue}, images=new Set(), voices=new Set(), duoVoices=new Set();
for(let hero=0;hero<12;hero++)for(let ally=0;ally<12;ally++)if(hero!==ally){
 const rivals=rivalOrder(hero,ally);assert.equal(new Set(rivals).size,3);assert.ok(rivals.every(i=>i!==hero&&i!==ally&&i>=0&&i<12));
 const p=pairProfile(hero,ally);assert.ok(p); for(const line of [0,1]){assert.equal(pairSubtitle(p,line,0),p.lines[line]);assert.match(pairSubtitle(p,line,1),/^[^\u3040-\u30ff\u3400-\u9fff]+$/);assert.ok(pairSubtitle(p,line,2)!==pairSubtitle(p,line,1));assert.ok(!/[\u3400-\u9fff]/.test(pairSubtitle(p,line,2)));}duoVoices.add(pairPaths(p).a);duoVoices.add(pairPaths(p).b);
 const pair=dialogue[HERO_SLUGS[hero]+'-'+HERO_SLUGS[ally]];
 for(const scene of ['opening','ending']){
  images.add(portraitPairPath(hero,ally,scene));assert.equal(pair[scene].length,2);
  for(let i=0;i<2;i++){voices.add(pairVoicePath(hero,ally,scene,i));assert.equal(pair[scene][i].length,3);assert.ok(pair[scene][i].every(x=>x.length>1));}
 }
 const s=createStory(hero,ally,0,true);s.phase='intro';assert.deepEqual(readClassicCheckpoint(JSON.stringify(s)),s);
 const career=readCareer(null),rogue=createRogueStory(hero,ally,0,987,'expanded-'+hero+'-'+ally,career,true);assert.deepEqual(readRogueCheckpoint(JSON.stringify(rogue),career),rogue);
 for(const bad of [-1,12,6.5]){const invalid=structuredClone(s);invalid.player.hero=invalid.hero=bad;assert.equal(readClassicCheckpoint(JSON.stringify(invalid)),null);}
}
assert.equal(images.size,132);assert.equal(voices.size,528);assert.equal(duoVoices.size,132);assert.ok([...voices,...duoVoices].every(isSchoolClashVoicePath));
const newVoice=new Set(),normal=new Set(),results=[];
function duel(hero,distance=1){const s=createMatch([hero,0],[1,2],0,true);for(let i=0;i<90;i++)step(s);s.fighters[0].x=-distance/2;s.fighters[1].x=distance/2;s.fighters[0].meter=100;s.fighters[0].hp=45;s.cpuWait=10000;return s;}
for(let hero=6;hero<12;hero++){
 const p=SPECIALS[hero],s=duel(hero),a=s.fighters[0],b=s.fighters[1];step(s,{skill:true});assert.equal(a.meter,60);assert.equal(s.event.kind,'super');
 const hitMask=new Set(),stuns=[],launches=[];
 for(let t=0;t<300&&a.move;t++){step(s);hitMask.add(a.skillHitMask);stuns.push(b.stun);launches.push(b.vy);}
 assert.equal(a.skillHitMask,(1<<p.strikes.length)-1,p.style);
 assert.ok(b.hp<85&&b.hp>10,p.style+' actual damage');
 if(p.heal)assert.equal(a.hp,45+p.heal);
 if(p.bonusStun)assert.ok(Math.max(...stuns)>=36+p.bonusStun);
 if(p.launch)assert.ok(Math.max(...launches)>.08);
 const far=duel(hero,9.5);step(far,{skill:true});for(let t=0;t<300;t++)step(far);assert.equal(far.fighters[1].hp,100);
 const low=duel(hero);low.fighters[0].meter=39;step(low,{skill:true});assert.notEqual(low.fighters[0].move,'skill');
 const story=createStory(hero,0,0,true);story.phase='play';story.lock=true;story.gate=220;story.player.x=250;story.player.z=.5;story.player.hp=45;story.player.meter=100;
 story.foes=[{id:900,kind:2,hp:300,maxHp:300,x:315,z:.5,face:-1,pose:'idle',age:0,cooldown:999,stun:0,dead:0}];stepStory(story,{skill:true});let storyStun=0,storyHeight=0;
 for(let i=0;i<300&&story.player.move;i++){stepStory(story);storyStun=Math.max(storyStun,story.foes[0].stun);storyHeight=Math.max(storyHeight,story.foes[0].height??0);}
 assert.ok(story.foes[0].hp<280,p.style+' belt damage');
 if(p.heal)assert.equal(story.player.hp,45+p.heal);
 if(p.launch)assert.ok(storyHeight>=38);
 const stats=['light','heavy'].map(move=>attackData({hero,move,attackChain:0}));normal.add(JSON.stringify(stats));
 for(const action of ['ready','jump','attack','block','damage','super','assist','win','defeat']){const path=voicePath({hero,action,side:0,priority:1});assert.equal(path,'sfx/school-clash-voices/'+HERO_SLUGS[hero]+'/'+action+'.ogg');newVoice.add(path);}
 results.push({hero:HERO_SLUGS[hero],special:p.style,hits:p.strikes.length,damage:100-b.hp,heal:a.hp-45,maxStun:Math.max(...stuns),beltDamage:300-story.foes[0].hp,storyStun,storyHeight});
}
assert.equal(newVoice.size,54);assert.ok([...newVoice].every(isSchoolClashVoicePath));assert.equal(normal.size,6);
for(let hero=0;hero<6;hero++)for(const action of ['ready','jump','attack','block','damage','super','assist','win','defeat'])assert.ok(isSchoolClashVoicePath(voicePath({hero,action,priority:1,side:0},()=>.999)));
for(const bad of ['sfx/school-clash-voices/warrior/attack.ogg','sfx/school-clash-voices/akari/../../super.ogg','https://example.com/sfx/school-clash-voices/akari/ready.ogg','sfx/school-clash-voices/unknown/win.ogg','sfx/school-clash-pair-assists/akari-unknown-a.ogg','sfx/school-clash-pair-assists/akari-lyria-c.ogg','sfx/school-clash-pair-stories/ren-soma-ending-3.ogg','sfx/school-clash-voices/akari/ready.mp3'])assert.equal(isSchoolClashVoicePath(bad),false,bad);
console.log(JSON.stringify({roster:12,orderedPairs:132,distinctPortraits:images.size,storyVoices:voices.size,duoVoices:duoVoices.size,newVoice:newVoice.size,heroes:results}));
