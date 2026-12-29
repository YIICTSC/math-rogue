import {applyTownAction,useSupply} from './life';
import {enterSurface} from './delve';
import {dailySurface} from './outdoor';
import {editPlot,yardNeighbor} from './plot';
import {note,type Adventure} from './state';
import {addressKey} from './world';

export type TutorialStage='walk'|'gather'|'meal'|'combat'|'build'|'exit'|'complete';
export type TutorialClearing={stage:TutorialStage;cell:number;direction:number};
export type TutorialAction={type:'tutorial-step';direction:number}|{type:'tutorial-act'};
export const CLEARING={start:12,wood:7,food:11,foe:13,build:17,exit:22};
export const TUTORIAL_STAGES:readonly TutorialStage[]=['walk','gather','meal','combat','build','exit','complete'];
export const tutorialActive=(s:Pick<Adventure,'tutorial'>)=>!!s.tutorial&&s.tutorial.stage!=='complete';
const directions=[-5,1,5,-1] as const;
export function tutorialNeighbor(cell:number,direction:number){return Number.isInteger(direction)&&direction>=0&&direction<4?yardNeighbor(cell,directions[direction]):-1}
function near(cell:number,target:number){return cell===target||directions.some(dir=>yardNeighbor(cell,dir)===target);}
export function tutorialTarget(stage:TutorialStage){
 return stage==='gather'?CLEARING.wood:stage==='meal'?CLEARING.food:stage==='combat'?CLEARING.foe:stage==='build'?CLEARING.build:stage==='exit'?CLEARING.exit:undefined;
}
export const tutorialCanAct=(s:Adventure)=>{
 const p=s.tutorial;if(!p||!tutorialActive(s)||s.delve)return false;
 const target=tutorialTarget(p.stage);
 return target!==undefined && (p.stage==='exit'?p.cell===target:near(p.cell,target));
};
export function validTutorial(s:Adventure){
 const p=s.tutorial;
 if(p===undefined)return true;
 if(!p||!TUTORIAL_STAGES.includes(p.stage)||!Number.isInteger(p.cell)||p.cell<0||p.cell>=25||!Number.isInteger(p.direction)||p.direction<0||p.direction>3)return false;
 if(p.stage==='complete')return true;
 return addressKey(s.location)===addressKey(s.homeGate)&&!s.regionExpedition&&(!s.delve||p.stage==='combat'&&s.delve.surface===true);
}
export function applyTutorial(s:Adventure,a:TutorialAction){
 const p=s.tutorial;
 if(!p||p.stage==='complete'||s.delve)return false;
 if(a.type==='tutorial-step'){
  const cell=tutorialNeighbor(p.cell,a.direction);
  if(cell<0)return false;
  p.cell=cell;p.direction=a.direction;
  if(p.stage==='walk'){p.stage='gather';note(s,['目を覚まし、広場を歩き始めた。','You wake up and take your first steps.','めを さまし、あるきはじめた。']);}
  return true;
 }
 if(!tutorialCanAct(s))return false;
 if(p.stage==='gather'){
  const timber=s.goods.timber;
  if(!applyTownAction(s,{type:'life',activity:'gather'}))return false;
  // The ordinary local gathering roll may award ore instead of timber.
  // This clearing also contains the visible stick resource for the first build.
  if(s.goods.timber===timber){s.goods.timber++;note(s,['落ちていた枝も拾った。木材 +1','You also picked up a fallen branch. Timber +1','えだも ひろった。もくざい +1'],'good')}
  p.stage='meal';
 }else if(p.stage==='meal'){
  if(!useSupply(s,'ration'))return false;
  p.stage='combat';
 }else if(p.stage==='combat'){
  const trip=dailySurface(s);
  if(!trip)return false;
  if(!enterSurface(s,trip.cell,false))return false;
  // The actual biome creature, combat controls, damage, effects and loot are
  // retained, but the beginner drill has deliberately gentle enemy numbers.
  const delve=(s as Adventure).delve;
  for(const enemy of delve?.encounter?.enemies??[]){enemy.max=Math.min(enemy.max,10);enemy.hp=enemy.max;enemy.power=Math.min(enemy.power,2);}
  return true;
 }else if(p.stage==='build'){
  // The real building reducer deducts the normal material cost and validates
  // the floor placement. The clearing is not a free city-property deed.
  const home={level:1,planted:[]};
  if(!editPlot(home,s.goods,CLEARING.build,0))return false;
  note(s,['木材を使って足元に床を張った。','You build a wooden floor using timber.','もくざいで ゆかを はった。'],'good');
  p.stage='exit';
 }else if(p.stage==='exit'){
  p.stage='complete';
  note(s,['広場での練習を終え、町への道を進んだ。','You finish practicing in the clearing and follow the road into town.','れんしゅうを おえ、まちへ すすんだ。'],'good');
 }else return false;
 return true;
}
export function observeTutorial(prior:Adventure,next:Adventure){
 if(prior.tutorial?.stage!=='combat'||!prior.delve?.encounter||next.delve||next.tutorial?.stage!=='combat')return;
 if(next.counters.combats>prior.counters.combats||next.counters.pacified>prior.counters.pacified){
  next.tutorial.stage='build';
  delete next.surfaceTrip;
  if(next.surfaceClears)delete next.surfaceClears[addressKey(next.location)];
  note(next,['戦闘の練習を終えた。次は建築だ。','You finish combat practice. Next, learn building.','せんとうの れんしゅうを おえた。つぎは けんちく。'],'good');
 }else if(next.surfaceClears){
  // Retreat and avoiding the encounter never count as passing the lesson.
  delete next.surfaceClears[addressKey(next.location)];
 }
}
