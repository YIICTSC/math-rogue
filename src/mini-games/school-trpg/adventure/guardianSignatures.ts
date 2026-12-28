import { FOES, regionalWardenIndex, type Biome, type Intent, type Text } from './content';
import type { Encounter, Enemy } from './state';

export type GuardianSignature={
 name:Text; intent:Intent; hint:Text;
 guard:boolean;weaknessBreak?:boolean;waitOutside?:boolean;preserveLight?:boolean;
};
const SIGNATURES={
 academy:{name:['砂時計の封印','Hourglass seal','すなどけいの ふういん'],intent:'hex',guard:true,
  hint:['防御・観察で集中の封印を防ぐ。','Guard or study to stop the Focus seal.','ぼうぎょ・かんさつで ふういんを ふせぐ。']},
 grove:{name:['根冠の再生','Rootcrown renewal','ねかんむりの さいせい'],intent:'mend',guard:false,weaknessBreak:true,
  hint:['弱点への命中、またはひるみで回復を止める。','Land a weakness hit or stagger it to stop healing.','じゃくてんを つくか ひるませて かいふくを とめる。']},
 coast:{name:['潮硝子の消灯波','Tideglass undertow','しおガラスの しょうとうは'],intent:'drain',guard:true,preserveLight:true,
  hint:['防御・観察で灯りの消耗を0にする。','Guard or study to prevent all lamp loss.','ぼうぎょ・かんさつで あかりを まもる。']},
 alpine:{name:['霜鏡の装甲','Frostmirror shell','しもかがみの そうこう'],intent:'brace',guard:false,
  hint:['崩し（重攻撃）を命中させ、構えを破る。','Land a heavy attack to break its brace.','おもい こうげきを あてて かまえを くずす。']},
 ember:{name:['金床炉の圧撃','Anvil-furnace crush','かなとこ ろの あつげき'],intent:'heavy',guard:true,waitOutside:true,
  hint:['防御・ひるみで対抗。戦術戦闘では仲間も射程外へ。','Guard or stagger it. In tactical combat, keep the whole party outside its range.','ぼうぎょか ひるませる。せんじゅつでは なかまも しゃていがいへ。']},
 sky:{name:['星翼の封呪','Astral binding','ほしつばさの ふうじゅ'],intent:'hex',guard:true,weaknessBreak:true,
  hint:['弱点への命中で封呪を中断。防御・観察でも集中を守れる。','Land a weakness hit to interrupt the hex; guard or study to protect Focus.','じゃくてんを ついて とめる。ぼうぎょ・かんさつで しゅうちゅうを まもる。']},
} satisfies Record<Biome,GuardianSignature>;

export function guardianProfile(template:number):GuardianSignature|undefined{
 const foe=FOES[template];
 return foe?.warden&&regionalWardenIndex(foe.theme)===template?SIGNATURES[foe.theme]:undefined;
}
export function guardianSignature(battle:Encounter,enemy:Enemy,intent:Intent):GuardianSignature|undefined{
 if(!battle.guardian)return undefined;
 const p=guardianProfile(enemy.template);
 return p?.intent===intent?p:undefined;
}
export function guardianPattern(battle:Encounter,enemy:Enemy){
 const pattern=FOES[enemy.template].pattern;
 const at=(battle.turn-1+enemy.pattern)%pattern.length;
 return {current:pattern[at],next:pattern[(at+1)%pattern.length],
   upcoming:Array.from({length:pattern.length},(_,i)=>pattern[(at+i)%pattern.length])};
}
