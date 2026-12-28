import { FOES, regionalWardenIndex, type Biome, type Text } from './content';
import { guardianProfile } from './guardianSignatures';
import type { Adventure, Encounter } from './state';

export type GuardianTrophyRecord={template:number;method:'fight'|'parley';earnedAt:number};
export const GUARDIAN_TROPHIES={
 academy:{name:['砂時計の見取り印','Hourglass study seal','すなどけいの みとりいん'],effect:['戦闘で弱点を見抜くと、集中の基本回復＋1。','Studying an enemy restores 1 base Focus (normal recovery limits apply).','じゃくてんを みぬくと しゅうちゅうの きほんかいふく＋1。']},
 grove:{name:['根冠の生命印','Rootcrown life seal','ねかんむりの せいめいいん'],effect:['勝利・和解の後、体力の基本回復＋2。','Fight or parley resolution restores 2 base HP (normal recovery limits apply).','かち・わかいの あと たいりょくの きほんかいふく＋2。']},
 coast:{name:['潮硝子の灯守印','Tideglass lantern seal','しおガラスの ひもりいん'],effect:['敵の消灯攻撃による灯り消耗−1（最小0）。','Lose 1 less lamp light to enemy drain attacks (minimum 0).','てきの あかりを うばう わざで へる あかり−1。']},
 alpine:{name:['霜鏡の護り印','Frostmirror guard seal','しもかがみの まもりいん'],effect:['主人公が防御して受ける大技のダメージ−1（最小1）。','Take 1 less damage from heavy attacks when the hero guards (minimum 1).','しゅじんこうが ぼうぎょして うける おおわざの ダメージ−1。']},
 ember:{name:['金床炉の崩し印','Anvil-furnace break seal','かなとこ ろの くずしいん'],effect:['防御・大技の構えに対する重攻撃の基本威力＋2。','Heavy attack base power +2 against foes bracing or winding up.','ぼうぎょ・おおわざの かまえへの おもい こうげきの いりょく＋2。']},
 sky:{name:['星翼の解読印','Astral insight seal','ほしつばさの かいどくいん'],effect:['判明済みの弱点を突く攻撃判定＋1。','Attack check +1 when using a known enemy weakness.','わかった じゃくてんを つく こうげきの はんてい＋1。']},
} satisfies Record<Biome,{name:Text;effect:Text}>;

export function guardianTrophyRegion(template:number):Biome|undefined{
 return guardianProfile(template)?FOES[template].theme:undefined;
}
export function guardianTrophyActive(s:Adventure,biome:Biome){
 return s.journey.relic===null&&s.journey.guardianRelic===biome&&
  s.journey.guardianTrophies?.[biome]?.template===regionalWardenIndex(biome);
}

// A guardian feature must actually be resolved after counterplay in that
// encounter. A retreat, bypass, prior encounter counter or re-fight cannot
// manufacture extra seals. The choice of what to wear is made back in town.
export function awardGuardianTrophy(s:Adventure,battle:Encounter,method:'fight'|'parley'|'bypass'){
 if(method==='bypass'||!battle.guardian||!battle.bound||!battle.guardianCountered||battle.enemies.length!==1)return undefined;
 const template=battle.enemies[0].template,region=guardianTrophyRegion(template);
 if(!region||s.journey.guardianTrophies?.[region]||!(s.journey.bestiary[template]?.signatureCounters??0))return undefined;
 (s.journey.guardianTrophies??={})[region]={template,method,earnedAt:s.time};
 return GUARDIAN_TROPHIES[region];
}
