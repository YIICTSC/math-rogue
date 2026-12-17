import type {FantasiaCampaign} from './fantasiaCampaign';
import {inventoryAction,inventoryStats} from './fantasiaInventory';
import {castStar,gainSkill,meleePower,progressionStats} from './fantasiaProgression';

export type FieldAction='strike'|'guard'|'spell'|'sneak'|'ward'|'heal'|'flee';
type Intent='strike'|'heavy'|'rest';
type Enemy={name:string;weapon:string;hp:number;power:number;pattern:readonly Intent[]; meteorMultiplier?:number; burnOnHeavy?:boolean};
const enemies={
  briar:{name:'茨尾の仔狼',weapon:'茨の牙',hp:38,power:8,pattern:['strike','strike','rest','heavy']},
  mist:{name:'霧羽の梟',weapon:'霧の鉤爪',hp:58,power:11,pattern:['strike','heavy','rest']},
  slate:{name:'石鎧の番兵',weapon:'岩砕きの槌',hp:86,power:15,pattern:['rest','heavy','strike','rest','heavy']},
  ember:{name:'灯火の古竜',weapon:'灯火の息吹',hp:125,power:18,pattern:['strike','rest','heavy','strike','heavy','rest'],meteorMultiplier:0.5,burnOnHeavy:true},
} as const satisfies Record<string,Enemy>;
export type FieldEnemyId=keyof typeof enemies;
export interface FieldCombat {
  campaign:FantasiaCampaign;
  hp:number; maxHp:number; mp:number; maxMp:number; stamina:number; maxStamina:number;
  enemyId:FieldEnemyId; enemyName:string; enemyWeapon:string; enemyHp:number; enemyMaxHp:number;
  turn:number; sneakReady:boolean; intent:Intent; counter:boolean; status:'active'|'won'|'lost'|'fled';
  log:string; dealt:number; taken:number;
  burnTurns:number; burnDamage:number; meteorResisted:boolean;
}
const bounded=(n:number|undefined,max:number,min=0)=>typeof n==='number'&&Number.isFinite(n)
  ? Math.min(max,Math.max(min,Math.floor(n))) : max;

// Start from the validated campaign. Enemy stats and intent are never read from a save.
export function createFieldCombat(campaign:FantasiaCampaign,enemyId='briar',
  initial?:{hp?:number;mp?:number;stamina?:number;sneak?:boolean}):FieldCombat {
  const id=typeof enemyId==='string'&&Object.hasOwn(enemies,enemyId)?enemyId as FieldEnemyId:'briar';
  const enemy=enemies[id],stats=progressionStats(campaign.progression);
  const maxStamina=stats.stamina+inventoryStats(campaign.inventory).stamina;
  return {campaign,enemyId:id,enemyName:enemy.name,enemyWeapon:enemy.weapon,enemyMaxHp:enemy.hp,enemyHp:enemy.hp,
    hp:bounded(initial?.hp,stats.health,1),maxHp:stats.health,mp:bounded(initial?.mp,stats.focus),maxMp:stats.focus,
    stamina:bounded(initial?.stamina,maxStamina),maxStamina,turn:0,sneakReady:initial?.sneak===undefined||initial.sneak===true,intent:enemy.pattern[0],counter:false,
    status:'active',log:enemy.name+'が現れた。',dealt:0,taken:0,burnTurns:0,burnDamage:0,meteorResisted:false};
}
function cast(s:FieldCombat,action:'spell'|'ward'){
  // castStar accepts only the character's native stamina; gear extends the reserve.
  return castStar(s.campaign.progression,{health:s.hp,focus:s.mp,
    stamina:Math.min(s.stamina,progressionStats(s.campaign.progression).stamina)},action==='spell'?'meteor':'dew',true);
}
function remedy(s:FieldCombat){
  const bag=s.campaign.inventory.bag;
  return bag.draught&&(!bag.tea||s.maxHp-s.hp>12)?'draught':'tea';
}
export function canFieldAction(s:FieldCombat,a:FieldAction):boolean {
  if(s.status!=='active'||s.hp<=0||s.enemyHp<=0)return false;
  switch(a){
    case 'strike':case 'flee':return true;
    case 'sneak':return s.sneakReady&&s.turn===0&&s.stamina>=22;
    case 'guard':return s.intent!=='rest'&&s.stamina>=Math.ceil(18*progressionStats(s.campaign.progression).guardCost);
    case 'heal':return (s.hp<s.maxHp||s.burnTurns>0)&&!!s.campaign.inventory.bag[remedy(s)];
    case 'spell':case 'ward':return !!cast(s,a);
    default:return false;
  }
}

// Only a legal command advances the clock. The caller settles rewards once on victory.
export function actFieldCombat(s:FieldCombat,a:FieldAction):FieldCombat {
  if(!canFieldAction(s,a))return s;
  if(a==='flee')return {...s,status:'fled',sneakReady:false,log:'距離を取って退いた。',dealt:0,taken:0};
  const enemy:Enemy=enemies[s.enemyId],stats=progressionStats(s.campaign.progression);
  const gear=inventoryStats(s.campaign.inventory);
  let {inventory,progression}=s.campaign;
  let {hp,mp,stamina}=s;
  const cleanses=a==='heal'||a==='ward';
  let burnTurns=cleanses?0:s.burnTurns;
  let dealt=0,log='';
  if(a==='strike'||a==='sneak'){
    const hidden=a==='sneak';
    dealt=meleePower(progression,(10+gear.attack*2)*(hidden?1.5:1),{
      counter:s.counter,hidden,targetFraction:s.enemyHp/s.enemyMaxHp});
    if(hidden)stamina-=22;
    else stamina=Math.min(s.maxStamina,stamina+10);
    progression=gainSkill(progression,hidden?'shadow':'blade');
    log=hidden?'奇襲':inventory.equipped.hand==='bow'?'射撃':'攻撃';
  }else if(a==='guard'){
    stamina-=Math.ceil(18*stats.guardCost);
    mp=Math.min(s.maxMp,mp+stats.guardFocus);
    progression=gainSkill(progression,'guard');
    log='防御成功';
  }else if(a==='spell'||a==='ward'){
    const result=cast(s,a);
    if(!result)return s;
    hp=result.vitals.health; mp=result.vitals.focus;
    progression=result.state; dealt=result.damage;
    log=a==='spell'?'流星弾':'朝露で体力＋'+result.heal;
  }else{
    const used=inventoryAction(inventory,{type:'use',id:remedy(s)});
    if(!used.ok||!used.heal)return s;
    const recovered=Math.min(s.maxHp-hp,Math.round(used.heal*stats.potionPower));
    hp+=recovered; inventory=used.state; log='道具で体力＋'+recovered;
  }
  const meteorResisted=a==='spell'&&enemy.meteorMultiplier!==undefined&&dealt>0;
  if(meteorResisted)dealt=Math.max(1,Math.floor(dealt*(enemy.meteorMultiplier??1)));
  if(cleanses&&s.burnTurns)log+='・やけどが治った';
  dealt=Math.min(s.enemyHp,dealt);
  const enemyHp=s.enemyHp-dealt,turn=s.turn+1;
  const power=s.intent==='heavy'?enemy.power*2:enemy.power;
  const hit=enemyHp===0||a==='sneak'||s.intent==='rest'?0:
    Math.min(hp,Math.max(1,Math.round((power-gear.armor)*(a==='guard'?0.22*stats.blockedDamage:1))));
  hp-=hit;
  const burnDamage=enemyHp>0&&burnTurns>0?Math.min(hp,4):0;
  hp-=burnDamage;
  if(burnTurns>0)burnTurns--;
  if(hp>0&&hit>0&&enemy.burnOnHeavy&&s.intent==='heavy'&&a!=='guard')burnTurns=2;
  if(enemyHp===0||hp===0)burnTurns=0;
  const taken=hit+burnDamage;
  const status=enemyHp===0?'won':hp===0?'lost':'active';
  if(dealt)log+='で'+dealt+'ダメージ';
  if(meteorResisted)log+='（流星耐性）';
  if(burnDamage)log+='・やけど'+burnDamage;
  if(taken)log+='・被害'+taken;
  if(status==='won')log+='。勝利！';
  if(status==='lost')log+='。力尽きた。';
  return {...s,campaign:{...s.campaign,inventory,progression},hp,mp,stamina,turn,enemyHp,
    sneakReady:false,intent:enemy.pattern[turn%enemy.pattern.length],counter:a==='guard',status,log,dealt,taken,burnTurns,burnDamage,meteorResisted};
}
