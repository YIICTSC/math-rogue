import {getEcology,elementalImpact,fieldDefense,strikingElement,localForm,noteForm,formTell,formHeight,formStride,formRest,formShotSpeed,type EcoElement,type EcoForm} from './fieldEcology.ts';
import { folioStats, observeFolio, recordFolioWin } from './chronicleFieldJournal.ts';
import { applyScoreAilment, scoreEffectFor, type AilmentId } from './chronicleScoreStatus.ts';
import {destinationHabitats} from './finalDistrictRegistry.ts';
import {isTheatreRoom,THEATRE_HABITATS} from './mirrorTheatreRooms.ts';
import {isDuskRoom,DUSK_HABITATS} from './duskShelfRooms.ts';
import { isSnowglassRoom,SNOWGLASS_HABITATS } from './snowglassRooms.ts';
import { isMineGardenRoom, MINE_GARDEN_HABITATS } from './mineGardenRooms.ts';
import { getEquipmentStats, grantFieldItem } from './fieldEquipment.ts';
import type { ChronicleProgress } from './save.ts';
import type { Room } from './world.ts';
import type { Game } from './simulation.ts';

export const FIELD_SPECIES={
  nibkin:{ja:'ペン先こびと',en:'Nib Runner',hp:2,span:24,body:16,tint:0x96e8a6,loot:'quillNib'},
  foldhare:{ja:'折本うさぎ',en:'Foldleaf Hare',hp:3,span:25,body:18,tint:0xf4ad87,loot:'folioVest'},
  wisp:{ja:'灯綿クラゲ',en:'Lamploom Wisp',hp:2,span:35,body:19,tint:0xf8cc6c,loot:'lanternSeed'},
  bellback:{ja:'鳴石ヤドカリ',en:'Carillon Hermit',hp:4,span:22,body:24,tint:0xb6affe,loot:'tuningPin'},
  skimmer:{ja:'葦筆トビウオ',en:'Reedfin Skimmer',hp:3,span:27,body:15,tint:0x65e5d1,loot:'reedSeal'},
  kilnrook:{ja:'絵付け鎧鳥',en:'Kilnglaze Rook',hp:4,span:23,body:27,tint:0xffa0a6,loot:'ceramicCape'},
} as const;
type Species=keyof typeof FIELD_SPECIES;
type Habitat={id:string;kind:Species;x:number;y:number};
export type FieldMob=Habitat & {form?:EcoForm;baseX:number;baseY:number;hp:number;face:-1|1;clock:number;phase:'idle'|'tell'|'strike'|'tired';time:number;stagger:number;scoreHold?:number;};
type Drop={x:number;y:number;id:string;age:number};
type Shot={x:number;y:number;vx:number;vy:number;life:number;element?:EcoElement;ailment?:AilmentId};
export type FieldEncounter={reaction?:{x:number;y:number;rating:number;ticks:number};mobs:FieldMob[];drops:Drop[];shots:Shot[];recent:{id:string;ticks:number}|null};
export function habitats(p:ChronicleProgress,r:Room):Habitat[]{
  const at=(id:string,kind:Species,x:number,y:number):Habitat=>({id,kind,x,y});
  const terminal=destinationHabitats(p.room);if(terminal)return terminal;
  if(isTheatreRoom(p.room))return THEATRE_HABITATS[p.room];
  if(isDuskRoom(p.room))return DUSK_HABITATS[p.room];
  if(isSnowglassRoom(p.room))return SNOWGLASS_HABITATS[p.room];
  if(isMineGardenRoom(p.room))return MINE_GARDEN_HABITATS[p.room];
  switch(p.room){
    case 'cloudseedPorch':return [at('porch-sprout','foldhare',938,250)];
    case 'fogglassFernery':return [at('fern-sprout','nibkin',739,306),at('fern-glint','wisp',666,600)];
    case 'trellisChimney':return [at('chimney-flitter','wisp',745,592)];
    case 'cisternCanopy':return [at('root-scribe','nibkin',830,515)];
    case 'blossomGantry':return [at('carrier-bell','bellback',1480,303)];
    case 'sunwheelBed':return [at('sun-hare','foldhare',954,365),at('sun-drifter','wisp',1160,541)];
    case 'windseedLoft':return [at('wind-hare','foldhare',977,331)];
    // Always optional, on an elevated side ledge where it cannot intercept the boss below.
    case 'court': return [at('court-fold','foldhare',429,208)];
    case 'tree': return [at('tree-nib','nibkin',406,254)];
    case 'library':return p.archiveMemory?[at('library-wisp','wisp',775,600)]:[];
    case 'resonanceWalk':return r.width>=2050?[at('walk-run','nibkin',880,344),at('walk-back','bellback',1800,344),at('walk-rook','kilnrook',2050,344)]:[at('walk-run','nibkin',538,344),at('walk-back','bellback',854,344)];
    case 'resonanceShaft':return r.floor>800?[at('shaft-hare','foldhare',640,r.floor),at('shaft-wisp','wisp',635,565),at('shaft-rook','kilnrook',655,309)]:[at('shaft-hare','foldhare',612,r.floor),at('shaft-wisp','wisp',586,178)];
    case 'resonanceCistern':return [at('cistern-fin','skimmer',654,r.floor),at('cistern-wisp','wisp',753,r.floor)];
    case 'resonanceGallery':return [at('gallery-rook','kilnrook',771,r.floor),at('gallery-back','bellback',355,r.floor)];
    default:return [];
  }
}
export const newFieldEncounter=(p:ChronicleProgress,r:Room):FieldEncounter=>({
  mobs:habitats(p,r).map(h=>({...h,form:localForm(h.id),baseX:h.x,baseY:h.y,hp:FIELD_SPECIES[h.kind].hp,face:-1,clock:0,phase:'idle',time:38,stagger:0})),drops:[],shots:[],recent:null
});
export function strikeField(game:Game,x0:number,y0:number,x1:number,y1:number,power:number,radius=0,canReach:(m:FieldMob)=>boolean=()=>true,score?:{plain?:boolean;effectOnly?:boolean;onHit?:(mob:FieldMob)=>void}){
  const dx=x1-x0,dy=y1-y0,span=dx*dx+dy*dy;
  const struck=game.field.mobs.filter(m=>m.hp>0).map(m=>{
    const y=m.y-FIELD_SPECIES[m.kind].body*.52;
    const t=span?Math.max(0,Math.min(1,((m.x-x0)*dx+(y-y0)*dy)/span)):0;
    return {m,t,d:Math.hypot(m.x-(x0+t*dx),y-(y0+t*dy))};
  }).filter(e=>e.d<=radius+15&&canReach(e.m)).sort((a,b)=>a.t-b.t)[0];
  if(!struck)return false;
  const m=struck.m, spec=FIELD_SPECIES[m.kind];
  // Its open back and its post-charge lull remain vulnerable even to an unenhanced hit.
  const shields=m.kind==='bellback'&&m.phase==='tell'&&(x0-m.x)*m.face>0;
  if(!shields){
    if(!score?.effectOnly){
      const hit=score?.plain ? {damage:power,rating:0} :
        elementalImpact(power+getEquipmentStats(game.progress).attack-1+folioStats(game.progress).fieldPower,strikingElement(game.progress),m.kind,m.form);
      m.hp=Math.max(0,m.hp-hit.damage);
      if(hit.rating)game.field.reaction={x:m.x,y:m.y-spec.body-3,rating:hit.rating,ticks:26};
    }
    score?.onHit?.(m);
  }
  m.stagger=shields?0:9;
  game.burst={x:m.x,y:m.y-spec.body/2,kind:shields?'guard':m.hp?'spark':'shatter',age:0};
  if(!m.hp){
    recordFolioWin(game,m.kind);if(noteForm(game.progress.folio,m.form))game.saveNeeded=true;
    // Only acquisition is permanent; leaving a room with an uncollected relic never loses it forever.
    const unique=!(game.progress.fieldGear?.owned.includes(spec.loot)||game.field.drops.some(d=>d.id===spec.loot));
    const id=unique?spec.loot:(m.kind==='wisp'||m.kind==='skimmer'?'dew':'berry');
    game.field.drops.push({x:m.x,y:m.baseY,id,age:0});
  }
  return true;
}
type Hurt=(g:Game,direction:number,strength?:number)=>void;
type Blocked=(x:number,y:number,u:number,v:number)=>boolean;
export function tickField(g:Game,hurt:Hurt,blocked:Blocked,maxHp:number){
  const p=g.player,f=g.field;
  if(f.reaction&&--f.reaction.ticks<=0)delete f.reaction;
  const hitHero=(dir:number,power:number,el:EcoElement)=>{const d=fieldDefense(g.progress,el,power);hurt(g,dir,d.power);if(p.hearts>0&&p.invulnerable>0)p.invulnerable+=d.extraGrace};
  if(f.recent&&--f.recent.ticks<=0)f.recent=null;
  for(const m of f.mobs){
    if(!m.hp||Math.abs(p.x-m.baseX)>g.viewWidth+80)continue;
    const s=FIELD_SPECIES[m.kind];m.clock++;
    if((!g.progress.folio?.seen.includes(m.kind)||(m.form&&!g.progress.folio?.seenForms?.includes(m.form)))&&Math.abs(p.x-m.x)<145&&Math.abs(p.y-m.y)<78&&!blocked(p.x,p.y-13,m.x,m.y-10)){observeFolio(g,m.kind);if(noteForm(g.progress.folio,m.form))g.saveNeeded=true;}
    if(m.scoreHold){m.scoreHold--;continue;}
    if(m.stagger){m.stagger--;continue;}
    if(m.phase==='idle'){
      const bob=Math.sin(m.clock*.055);
      m.x=m.baseX+Math.sin(m.clock*.024)*s.span;
      m.y=m.baseY-(m.kind==='wisp'?32+9*bob:m.kind==='skimmer'?3+Math.max(0,bob)*5:0);
      const dx=p.x-m.x,dy=p.y-m.y,range=m.kind==='wisp'?145:m.kind==='skimmer'?110:86;
      if(Math.abs(dx)<range&&Math.abs(dy)<(m.kind==='wisp'?55:35)&&m.time--<=0&&!blocked(m.x,m.y-s.body/2,p.x,p.y-13)){
        m.face=dx<0?-1:1;m.phase='tell';m.time=formTell(m.form,m.kind==='kilnrook'?39:27);
      }
    }else if(m.phase==='tell'){
      if(--m.time<=0){
        m.phase='strike';m.time=30;
        if(m.kind==='wisp'){const dx=p.x-m.x,dy=p.y-15-(m.y-10),dist=Math.hypot(dx,dy)||1;
          f.shots.push({x:m.x,y:m.y-10,vx:dx/dist*formShotSpeed(m.form),vy:dy/dist*formShotSpeed(m.form),life:68,ailment:scoreEffectFor(m.id),element:getEcology(m.kind,m.form).attack});}
      }
    }else if(m.phase==='strike'){
      const phase=(31-m.time)/30;
      const high=formHeight(m.form,m.kind==='foldhare'?44:m.kind==='skimmer'?32:m.kind==='kilnrook'?16:0);
      if(m.kind!=='wisp'){
        const stride=formStride(m.form,m.time,m.kind==='nibkin'?3.1:m.kind==='bellback'?1.25:m.kind==='kilnrook'?1.9:2.25);
        // Authored perches are short: never step, collide or drop rewards off the edge.
        m.x=Math.max(m.baseX-s.span,Math.min(m.baseX+s.span,m.x+stride*m.face));
        m.y=m.baseY-Math.sin(Math.PI*phase)*high;
        if(!p.invulnerable&&Math.abs(p.x-m.x)<(m.kind==='kilnrook'?29:20)&&Math.abs((p.y-14)-(m.y-s.body/2))<21){
          hitHero(m.face,m.kind==='kilnrook'?2:1,getEcology(m.kind,m.form).attack);
          const ailment=scoreEffectFor(m.id);if(ailment)applyScoreAilment(g.score.ailments,ailment);
        }
      }
      if(--m.time<=0){m.phase='tired';m.time=formRest(m.form);if(m.kind!=='wisp')m.y=m.baseY;}
    }else if(--m.time<=0){m.phase='idle';m.time=24;}
  }
  for(const b of f.shots){
    if(b.life<=0)continue;
    const x=b.x+b.vx,y=b.y+b.vy;if(blocked(b.x,b.y,x,y)){b.life=0;continue;}
    b.x=x;b.y=y;b.life--;
    if(!p.invulnerable&&Math.abs(p.x-x)<12&&Math.abs(p.y-15-y)<15){b.life=0;hitHero(b.vx<0?-1:1,1,b.element??'gleam');if(b.ailment)applyScoreAilment(g.score.ailments,b.ailment);}
  }
  f.shots=f.shots.filter(b=>b.life>0);
  f.drops=f.drops.filter(d=>{
    if(++d.age<15||Math.abs(p.x-d.x)>27||Math.abs(p.y-d.y)>39)return true;
    if(d.id==='berry')p.hearts=Math.min(maxHp,p.hearts+1);
    else if(d.id==='dew')g.combat.mp=Math.min(g.combat.maxMp,g.combat.mp+3);
    else if(grantFieldItem(g.progress,d.id))g.saveNeeded=true;
    f.recent={id:d.id,ticks:115};
    g.burst={x:d.x,y:d.y-12,kind:'star',age:0};return false;
  });
}
