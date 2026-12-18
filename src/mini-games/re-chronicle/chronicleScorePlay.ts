import { abilityActive,collectScoreSupply,equipScoreTool,scoreGrip,scorePackOf,scoreSupplyAt,scoreToolIn,toggleScoreAbility,
 type ItemId,type OptionalAbility,type ToolHand,type ToolId } from './chronicleScorePack.ts';
import { cureScoreAilment,tickScoreAilments,type ScoreAilments } from './chronicleScoreStatus.ts';
import { strikeField } from './fieldEncounter.ts';
import type { Game } from './simulation.ts';

export type ScoreInput=
 |{kind:'equip';hand:ToolHand;tool:ToolId|null;replace?:boolean}
 |{kind:'aim';hand:ToolHand;angle:-1|0|1}
 |{kind:'fire';hand:ToolHand;angle:-1|0|1}
 |{kind:'cancel'}
 |{kind:'item';item:ItemId}
 |{kind:'ability';ability:OptionalAbility;enable:boolean};
type Glyph={tool:ToolId;x:number;y:number;vx:number;vy:number;life:number;strikes:number;spread:number;used:Set<string>;charge:boolean};
export type ScorePlay={
 ailments:ScoreAilments;amount:number;notice:'supply'|'emptySupply'|'empty'|'loaded'|'held'|'notNow'|'treated'|'unneeded'|'ability'|null;noticeTime:number;
 aim:{tool:ToolId;hand:ToolHand;angle:-1|0|1;start:number}|null;glyphs:Glyph[];pending?:ScoreInput;
};
export const newScorePlay=():ScorePlay=>({ailments:{},notice:null,noticeTime:0,amount:0,aim:null,glyphs:[]});
const setNotice=(game:Game,notice:ScorePlay['notice'])=>{game.score.notice=notice;game.score.noticeTime=126;};
type Blocked=(x:number,y:number,u:number,v:number)=>boolean;
export function interactScoreSupply(game:Game){
 if(!scoreSupplyAt(game.progress.room,game.player))return false;
 const found=collectScoreSupply(game.progress,game.progress.room,game.player);
 if(found)game.saveNeeded=true;
 setNotice(game,found?'supply':'emptySupply');return true;
}
function useItem(game:Game,item:ItemId,maxHp:number){
 const pack=scorePackOf(game.progress),p=game.player;
 if(!pack.items[item]){setNotice(game,'empty');return;}
 const healed=item==='berryTart'&&p.hearts<maxHp;
 if(!healed&&!cureScoreAilment(game.score.ailments,item)){setNotice(game,'unneeded');return;}
 if(healed)p.hearts=Math.min(maxHp,p.hearts+2);
 pack.items[item]--;game.saveNeeded=true;
 game.burst={x:p.x,y:p.y-16*p.gravity,kind:'star',age:0};
 setNotice(game,'treated');
}
function release(game:Game,input:Extract<ScoreInput,{kind:'fire'}>,blocked:Blocked){
 const p=game.player,r=game.score,state=scorePackOf(game.progress),tool=scoreToolIn(game.progress,input.hand);
 const aim=r.aim?.hand===input.hand&&r.aim.tool===tool?r.aim:null;
 r.aim=null;
 if(!tool||!state.sheets[tool]){setNotice(game,'empty');return;}
 if(p.hurt||p.dash||p.attack){setNotice(game,'notNow');return;}
 state.sheets[tool]--;game.saveNeeded=true;
 const charge=!!aim&&game.tick-aim.start>=28, angle=aim?.angle??input.angle;
 const grip=scoreGrip(tool,input.hand),x=p.x+p.face*grip.forward,y=p.y-grip.height*p.gravity;
 const vx=(angle===0?6.6:5.4)*p.face, vy=angle*3.8;
 let reflected=false;
 if(tool==='reboundFan'){
  const target=game.field.shots.filter(s=>Math.hypot(s.x-x,s.y-y)<92&&(s.x-x)*p.face>=-13&&!blocked(x,y,s.x,s.y))
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  if(target){const n=Math.hypot(target.vx,target.vy)||1;target.life=0;reflected=true;
   r.glyphs.push({tool,x:target.x,y:target.y,vx:-target.vx/n*6.6,vy:-target.vy/n*6.6,life:23,strikes:1,spread:grip.spread,used:new Set(),charge:false});
  }
 }
 if(!reflected)r.glyphs.push({tool,x,y,vx,vy,life:Math.ceil(grip.range/Math.hypot(vx,vy))+(charge?8:0),spread:grip.spread,
  strikes:tool==='prismQuill'&&charge?2:1,used:new Set(),charge});
 game.burst={x,y,kind:tool==='reboundFan'?'guard':'star',age:0};
}
export function advanceScore(game:Game,input:ScoreInput|undefined,blocked:Blocked,maxHp:number,safeShelf:boolean){
 const r=game.score,p=game.player;
 if(r.noticeTime>0&&--r.noticeTime===0)r.notice=null;
 tickScoreAilments(r.ailments,p,()=>{game.burst={x:p.x,y:p.y-14*p.gravity,kind:'hurt',age:0};});
 if(p.hurt||p.dash){r.aim=null;r.amount=0;}
 if(!input)return;
 switch(input.kind){
  case 'cancel':r.aim=null;r.amount=0;break;
  case 'aim':{
   const tool=scoreToolIn(game.progress,input.hand);if(!tool||p.hurt||p.dash||p.attack){r.aim=null;return;}
   if(r.aim?.tool===tool&&r.aim.hand===input.hand)r.aim.angle=input.angle;
   else r.aim={tool,hand:input.hand,angle:input.angle,start:game.tick};
   break;
  }
  case 'fire':release(game,input,blocked);break;
  case 'item':useItem(game,input.item,maxHp);break;
  case 'equip':
   if(equipScoreTool(game.progress,input.hand,input.tool,input.replace)){game.saveNeeded=true;r.aim=null;setNotice(game,'loaded');}
   else setNotice(game,'held');
   break;
  case 'ability':
   if(toggleScoreAbility(game.progress,input.ability,input.enable,safeShelf)){game.saveNeeded=true;setNotice(game,'ability');}
   else setNotice(game,'notNow');
   break;
 }
}
export function advanceScoreGlyphs(game:Game,blocked:Blocked){
 const r=game.score;if(r.aim)r.amount=Math.min(28,Math.max(0,game.tick-r.aim.start));else r.amount=0;
 for(const g of r.glyphs){
  const x=g.x+g.vx,y=g.y+g.vy;g.life--;
  if(blocked(g.x,g.y,x,y)){g.life=0;continue;}
  for(const m of game.field.mobs){
   if(!m.hp||g.used.has(m.id)||!g.strikes)continue;
   if(g.tool==='restLyre'&&(m.stagger>=12||m.scoreHold))continue;
   if(strikeField(game,g.x,g.y,x,y,g.tool==='restLyre'?0:1,g.spread,other=>m===other,
      {plain:true,effectOnly:g.tool==='restLyre',onHit:g.tool==='restLyre'?mob=>{mob.scoreHold=73;}:undefined})){
    g.used.add(m.id);g.strikes--;
   }
  }
  g.x=x;g.y=y;
 }
 r.glyphs=r.glyphs.filter(g=>g.life>0&&g.strikes>0&&g.y>=0&&g.x>=0);
}
export const activeScoreAbility=abilityActive;
