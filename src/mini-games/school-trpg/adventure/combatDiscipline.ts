import { type Text, type Weapon, WEAPONS } from './content';
import { equipped, note, recover, maxFocus, maxHp, type Adventure, type Encounter } from './state';
import { weaponRank, techniqueFor } from './battleTechniques';
import { borrowedCreature, tacticalTarget, TACTICAL_MOVEMENT } from './fieldTactics';
import { foePoint, heroPoint, type BattleEvent, type BattleArt } from './battleFeedback';
import type { CombatMove } from './state';
import type { Floor } from './world';

export const DISCIPLINES = {
  readyGuard: { level: 2, cost: 2, name: ['備えの構え','Ready stance','そなえの かまえ'], hint: ['集中2で防御を整え、そのまま主行動へ。','Spend 2 Focus to guard before taking your main action.','しゅうちゅう2で まもりを かため、そのまま しゅこうどうへ。'] },
  readyAim: { level: 2, cost: 2, name: ['一瞬の照準','Swift aim','いっしゅんの しょうじゅん'], hint: ['集中2で今の敵を狙い、同じ手番の攻撃判定に＋3。','Spend 2 Focus to aim at the selected foe, adding +3 to the attack check.','しゅうちゅう2で てきを ねらい、こうげきの はんてい＋3。'] },
  weaponPrecision: { level: 4, cost: 0, name: ['熟達の精度','Masterful precision','じゅくたつの せいど'], hint: ['武器攻撃の判定が熟練R1・R3・R5で＋1・＋2・＋3。','Weapon attack checks gain +1/+2/+3 at mastery ranks 1/3/5.','ぶきの こうげき はんていが ランク1・3・5で＋1・2・3。'] },
  weaponArt: { level: 4, cost: 0, name: ['武器の極意','Weapon insight','ぶきの ごくい'], hint: ['熟練R3から武器ごとに通常攻撃の追加効果を得る。','At mastery rank 3, basic weapon hits gain a distinct effect.','ランク3から ぶきごとに つうじょうこうげきの ついかこうか。'] },
  readyExpose: { level: 6, cost: 3, name: ['観察の号令','Expose opening','かんさつの ごうれい'], hint: ['集中3で選んだ敵の弱点を明かし目印を付け、そのまま主行動へ。','Spend 3 Focus to reveal and mark the selected foe before your main action.','しゅうちゅう3で てきの じゃくてんを みぬき めじるし。そのまま しゅこうどうへ。'] },
  readyCounter: { level: 6, cost: 3, name: ['逆風の備え','Counter stance','ぎゃくふうの そなえ'], hint: ['集中3で次に自分に当たる攻撃に一度反撃する構え。そのまま主行動へ。','Spend 3 Focus to prepare one counter to an incoming hit, then take a main action.','しゅうちゅう3で つぎに うけた こうげきに 1かい はんげき。そのまま しゅこうどうへ。'] },
  readyStride: { level: 8, cost: 3, name: ['追い風の歩法','Second stride','おいかぜの ほほう'], hint: ['集中3で広域戦の移動力を最大2回復（上限3）。','Spend 3 Focus to restore up to 2 movement in expanded battles (cap 3).','しゅうちゅう3で いどうりょくを 2まで かいふく（さいだい3）。'] },
  readyMend: { level: 8, cost: 4, name: ['再起の呼吸','Renewing breath','さいきの こきゅう'], hint: ['集中4で自分のHPを最大6回復し、主行動を残す。','Spend 4 Focus to restore up to 6 HP, keeping your main action.','しゅうちゅう4で HPを 6まで かいふく。しゅこうどうは のこる。'] },
  guardMeditation: { level: 10, cost: 0, name: ['静心の構え','Stillmind guard','せいしんの かまえ'], hint: ['主行動の防御で集中を通常より2多く回復する。','The main Guard action restores 2 extra Focus before recovery modifiers.','しゅこうどうの ぼうぎょで しゅうちゅうの かいふくが 2ふえる。'] },
  criticalResolve: { level: 10, cost: 0, name: ['背水の覚悟','Last stand','はいすいの かくご'], hint: ['HPが半分以下なら攻撃判定＋2。危険を覚悟して攻める。','Gain +2 to attack checks while HP is at or below half.','HPが はんぶんいかなら こうげきの はんてい＋2。'] },
  readyRoot: { level: 12, cost: 5, name: ['封じの目印','Seal and mark','ふうじの めじるし'], hint: ['集中5で射程4以内の敵を足止めし、目印を刻む。','Spend 5 Focus to pin and mark a foe in sight within 4 tiles.','しゅうちゅう5で 4マスまでの てきを あしどめし めじるし。'] },
  readyWard: { level: 12, cost: 5, name: ['双翼の守り','Twin-wing stance','そうよくの まもり'], hint: ['集中5で防御と一度の反撃を同時に備える。','Spend 5 Focus to prepare both guard and a one-hit counter.','しゅうちゅう5で ぼうぎょと 1かいの はんげきを そなえる。'] },
} as const satisfies Record<string,{level:number;cost:number;name:Text;hint:Text}>;
export type DisciplineId = keyof typeof DISCIPLINES;
export type Preparation = typeof PREPARATIONS[number];
export type DisciplineChoice = Partial<Record<2|4|6|8|10|12,DisciplineId>>;
export const DISCIPLINE_LEVELS = [2,4,6,8,10,12] as const;
export const PREPARATIONS = ['readyGuard','readyAim','readyExpose','readyCounter','readyStride','readyMend','readyRoot','readyWard'] as const;
export const hasDiscipline = (s:Adventure,id:DisciplineId) => s.combatDiscipline?.[DISCIPLINES[id].level]===id;
export const learnedPreparations = (s:Adventure) => PREPARATIONS.filter(id=>hasDiscipline(s,id));
export const unchosenDisciplines = (s:Adventure) => DISCIPLINE_LEVELS.filter(level=>s.level>=level&&!s.combatDiscipline?.[level]);
export function validCombatDiscipline(s:Adventure) {
  const choices=s.combatDiscipline;
  if(choices===undefined)return true;
  return !!choices&&typeof choices==='object'&&!Array.isArray(choices)&&Object.entries(choices).every(([level,id])=>
    typeof id==='string'&&Object.hasOwn(DISCIPLINES,id)&&String(DISCIPLINES[id].level)===level&&s.level>=DISCIPLINES[id].level);
}
export function selectDiscipline(s:Adventure,id:DisciplineId,revision:number) {
  if(revision!==s.revision||!Object.hasOwn(DISCIPLINES,id)||s.delve?.encounter||s.fallenAt!==null)return false;
  const skill=DISCIPLINES[id];
  if(s.level<skill.level||s.combatDiscipline?.[skill.level])return false;
  (s.combatDiscipline??={})[skill.level]=id;
  note(s,[skill.name[0]+'を習得した。','You learned '+skill.name[1]+'.',skill.name[2]+'を おぼえた。'],'good');
  return true;
}
export function preparationReady(s:Adventure,id:Preparation,target:number,floor?:Floor) {
  const b=s.delve?.encounter;
  return Boolean(PREPARATIONS.includes(id)&&b?.tactics&&b.preparedTurn!==b.turn&&borrowedCreature(b)<0&&
    hasDiscipline(s,id)&&s.focus>=DISCIPLINES[id].cost&&
    (id!=='readyGuard'||!b.guard)&&(id!=='readyCounter'||!b.riposte)&&
    (id!=='readyAim'||(b.tactics.aim!==target&&tacticalTarget(s,'strike',target,floor)))&&
    (id!=='readyExpose'||(tacticalTarget(s,'study',target,floor)&&!(b.enemies[target].known&&(b.enemies[target].markedUntil??0)>=b.turn)))&&
    (id!=='readyStride'||(b.tactics.movement!==undefined&&b.tactics.movement<TACTICAL_MOVEMENT))&&
    (id!=='readyMend'||s.hp<maxHp(s))&&
    (id!=='readyRoot'||(tacticalTarget(s,'study',target,floor)&&((b.enemies[target].pinnedUntil??0)<b.turn+1||(b.enemies[target].markedUntil??0)<b.turn+3)))&&
    (id!=='readyWard'||(!b.guard||!b.riposte)));
}
export function prepareCombat(s:Adventure,id:Preparation,target:number,revision:number,floor:Floor|undefined,events?:BattleEvent[]) {
  if(revision!==s.revision||!preparationReady(s,id,target,floor))return false;
  const b=s.delve!.encounter!;
  s.focus-=DISCIPLINES[id].cost;
  b.preparedTurn=b.turn;
  let art:BattleArt='guard';
  let to=heroPoint(s);
  const hpBefore=s.hp;
  switch(id) {
    case 'readyGuard':b.guard=true;break;
    case 'readyAim':b.tactics!.aim=target;break;
    case 'readyExpose':b.enemies[target].known=true;b.enemies[target].markedUntil=b.turn+3;to=foePoint(b,target);art='wind';break;
    case 'readyCounter':b.riposte=true;art='riposte';break;
    case 'readyStride':b.tactics!.movement=Math.min(TACTICAL_MOVEMENT,b.tactics!.movement!+2);art='wind';break;
    case 'readyMend':s.hp=Math.min(maxHp(s),s.hp+6);art='heal';break;
    case 'readyRoot':b.enemies[target].pinnedUntil=b.turn+1;b.enemies[target].markedUntil=b.turn+3;to=foePoint(b,target);art='wind';break;
    case 'readyWard':b.guard=true;b.riposte=true;art='riposte';break;
  }
  events?.push({art,from:heroPoint(s),to,outcome:'power',...(s.hp>hpBefore?{hp:s.hp-hpBefore}:{})});
  note(s,[DISCIPLINES[id].name[0]+'。主行動はまだ使える。',DISCIPLINES[id].name[1]+'. Your main action is still available.',DISCIPLINES[id].name[2]+'。しゅこうどうは まだ つかえる。'],'good');
  return true;
}
const manualHero=(s:Adventure)=>!!s.delve?.encounter?.tactics&&borrowedCreature(s.delve.encounter)<0;
export const guardFocusBonus=(s:Adventure)=>manualHero(s)&&hasDiscipline(s,'guardMeditation')?2:0;
export const resolveCheckBonus=(s:Adventure)=>manualHero(s)&&hasDiscipline(s,'criticalResolve')&&s.hp*2<=maxHp(s)?2:0;
export const WEAPON_INSIGHT: Record<Weapon,Text> = {
  sabre:['連携＋1','Combo +1','れんけい＋1'],
  knife:['目印を刻む（次の命中＋3ダメージ）','Mark the foe (+3 damage on next hit)','めじるし（つぎの めいちゅう＋3ダメージ）'],
  wand:['弱点命中時に集中＋1','Restore 1 Focus on weakness hits','じゃくてんに あたると しゅうちゅう＋1'],
  hammer:['防御の構えを無視する','Ignore a foe’s brace','ぼうぎょの かまえを むしする'],
  spear:['敵を次の手番まで足止め','Pin the foe until the next turn','つぎの ターンまで あしどめ'],
  bow:['敵の弱点を明かす','Reveal the foe’s weakness','じゃくてんを みぬく'],
  staff:['水たまり・帯電床の敵に追加3ダメージ','Deal 3 bonus damage to foes on wet or live ground','ぬれた ゆか・でんきの ゆかの てきに＋3ダメージ'],
};
export function masteryCheckBonus(s:Adventure, move:CombatMove) {
  const weapon=equipped(s,'weapon');
  if(!weapon?.weapon||!hasDiscipline(s,'weaponPrecision')||!s.delve?.encounter?.tactics||borrowedCreature(s.delve.encounter)>=0)return 0;
  const tech=techniqueFor(move);
  if(move!=='strike'&&move!=='heavy'&&tech?.weapon!==weapon.weapon&&!(tech?.unlock?.kind==='equipment'&&tech.unlock.item===weapon.masterwork))return 0;
  return Math.ceil(weaponRank(s,weapon.weapon)/2);
}
export function weaponInsightReady(s:Adventure,weapon:Weapon,move:CombatMove) {
  const b=s.delve?.encounter;
  return move==='strike'&&!!b?.tactics&&borrowedCreature(b)<0&&hasDiscipline(s,'weaponArt')&&weaponRank(s,weapon)>=3;
}
// Staff's extra damage uses normal attack resolution rather than a second hit.
export function weaponInsightPower(s:Adventure,weapon:Weapon,move:CombatMove,terrain:string|undefined) {
  return weaponInsightReady(s,weapon,move)&&weapon==='staff'&&(terrain==='puddle'||terrain==='wire')?3:0;
}
export function applyWeaponInsight(s:Adventure,b:Encounter,weapon:Weapon,index:number,weakness:boolean,bracing:boolean,rankReady:boolean,terrainBonus:number) {
  if(!rankReady)return;
  const enemy=b.enemies[index];
  let applied=false;
  switch(weapon) {
    case 'sabre':if(b.combo<4){b.combo++;applied=true;}break;
    case 'knife':if(enemy.hp>0){enemy.markedUntil=b.turn+3;applied=true;}break;
    case 'wand':if(weakness&&s.focus<maxFocus(s)){recover(s,0,1);applied=true;}break;
    case 'hammer':applied=bracing;break;
    case 'spear':if(enemy.hp>0){enemy.pinnedUntil=b.turn+1;applied=true;}break;
    case 'bow':if(!enemy.known){enemy.known=true;applied=true;}break;
    case 'staff':applied=terrainBonus>0;break;
  }
  if(applied)note(s,[WEAPONS[weapon].name[0]+'の極意：'+WEAPON_INSIGHT[weapon][0],WEAPONS[weapon].name[1]+': '+WEAPON_INSIGHT[weapon][1],(WEAPONS[weapon].name[2]??WEAPONS[weapon].name[0])+'の ごくい：'+WEAPON_INSIGHT[weapon][2]],'good');
}
