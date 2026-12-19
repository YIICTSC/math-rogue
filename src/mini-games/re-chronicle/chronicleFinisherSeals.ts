
import { combatProfile, type ChronicleCast } from './chronicleCombat.ts';
import { hasTechniqueCast, type JournalHero, type TechniqueJournal } from './chronicleTechniqueJournal.ts';
import type { Point } from './world.ts';
import type { RoomId } from './save.ts';

type Words=readonly [ja:string,kana:string,en:string];
type Seal=Point & {room:RoomId;hint:Words; color:number};

export const FINISHER_SEALS={
 ronin:{room:'hall',x:778,y:252,hint:['中央校舎の東、渡り廊下の手前にある上段。','ちゅうおうこうしゃの ひがし。わたりろうかの てまえの うえ。','On a high shelf in the east of the main hall.'],color:0xffad58},
 akari:{room:'basement',x:411,y:255,hint:['地下回廊で最初に見える足場の上。','ちかの さいしょの あしばの うえ。','On the first raised ledge of the underground passage.'],color:0xeca7ff},
 ren:{room:'resonanceCistern',x:886,y:305,hint:['底鳴りの貯水層、東岸を見下ろす足場。','ちょすいそうの ひがしを みおろす あしば。','On a shelf overlooking the east side of Deepnote Cistern.'],color:0x76ffe8},
 'dungeons2-lyria':{room:'resonanceWalk',x:1311,y:218,hint:['残響の回廊、中央の足場伝いに上った銀の段。','ざんきょうの かいろう。まんなかの あしばを のぼる。','On the silver shelf above the middle of Resonance Walk.'],color:0x93eaff},
 'dungeons2-celis':{room:'permafrost',x:804,y:301,hint:['永久凍土の中腹、連なる氷棚の途中。','こおりの だいち。こおりの あしばを のぼる とちゅう。','Partway up the chain of ice shelves in the Permafrost.'],color:0xafebff},
 'dungeons2-flora':{room:'saltglassBasin',x:891,y:426,hint:['塩硝子の渡し庭、葦の水面で一番高い足場。','しおがらすの にわ。あしの みずべで いちばん たかい あしば。','On the tallest platform above the reeds in Saltglass Basin.'],color:0xb1ff78},
 'dungeons2-noctia':{room:'afterimageStage',x:1231,y:414,hint:['残像劇場、袖から上がる照明の回廊。','ざんぞうげきじょう。ぶたいの はしから しょうめいの つうろへ。','Along the lighting catwalk above the Afterimage Stage.'],color:0xe0b1ff},
 'dungeons2-aurene':{room:'resonanceGallery',x:789,y:254,hint:['遠音の展望台、東の空へ続く階段。','とおねの てんぼうだい。ひがしの そらへ のぼる。','On the eastward stairs of Distant Note Lookout.'],color:0xffeb93},
 'dungeons2-ignis':{room:'lanternMine',x:1324,y:330,hint:['鉱灯の旧採掘場、東へ上る鉱石棚。','きゅうさいくつじょう。ひがしへ のぼる こうせきの あしば。','On an ore shelf above the eastern ascent of the Lantern Mine.'],color:0xff874f},
 'dungeons2-leon':{room:'marginaliaStudy',x:617,y:336,hint:['欄外の稽古部屋、地上の譜面よりずっと上。','けいこべや。したの ふめんより ずっと うえ。','High above the ground-floor practice score in Marginalia Study.'],color:0xffc575},
 'dungeons2-orion':{room:'starwakeExchange',x:770,y:344,hint:['星跡の交換所、上段の貨物足場。','ほしあと の こうかんじょ。うえの にもつの あしば。','On the elevated freight shelves in Starwake Exchange.'],color:0xb6bdff},
 'dungeons2-leif':{room:'windseedLoft',x:978,y:331,hint:['風種の屋根裏、東へ吹き抜ける風の階段。','かぜだねの やねうら。ひがしへ のぼる あしば。','On the eastern staircase in Windseed Loft.'],color:0x99ffb3},
} as const satisfies Record<JournalHero,Seal>;

export const FINISHER_WORDS={
 finisherSeal:['奥義の封印を解く','おうぎの ふういんを とく','Claim the finisher seal'],
 finisherLearned:['奥義を習得した。MP表示から技の手引きを開ける。','おうぎを おぼえた。MPを おすと わざの てびきが ひらく。','Finisher learned. Open the technique guide from the MP display.'],
 finisherLocked:['奥義はまだ使えない。探索で封印を見つけよう。','おうぎは まだ つかえない。たんけんして ふういんを さがそう。','Discover its seal to unlock this finisher.'],
 finisherStateLearned:['奥義習得済み','おうぎを おぼえた','Finisher learned'],
 finisherStateLocked:['未習得・探索報酬','まだ・たんけんで おぼえる','Locked · exploration reward'],
 finisherGuard:['守りの奥義：発動後の短時間は攻撃を防ぐ。','まもりの おうぎ。すこしの あいだ こうげきを ふせぐ。','Guard finisher: briefly protects against attacks.'],
 finisherRehearsal:['練習では試せる（習得は冒険から）','れんしゅうでは ためせるよ','Available in practice; learn it in the adventure'],
} as const satisfies Record<string,Words>;

type Holder={techniqueJournal?:TechniqueJournal};
export type FinisherArtId=JournalHero extends infer H ? H extends `dungeons2-${infer Key}` ? Key : H : never;
export const finisherArtId=(hero:JournalHero)=>hero.replace(/^dungeons2-/,'') as FinisherArtId;
export const FINISHER_ART_DIR='sprites/rechronicle/finisher-cutins/';
export const FINISHER_CUTIN_MS=580;
export const FINISHER_REDUCED_MS=450;

export const knownFinisherHero=(hero:string):hero is JournalHero=>Object.prototype.hasOwnProperty.call(FINISHER_SEALS,hero);
export function finisherLearned(progress:Holder,hero:string){
 return knownFinisherHero(hero) &&
   (!!progress.techniqueJournal?.seals?.includes(hero)||hasTechniqueCast(progress,hero,combatProfile(hero).finisher));
}
const sealsAt=Object.entries(FINISHER_SEALS) as [JournalHero,Seal][];
export function finisherSealIn(room:string,progress:Holder){
 return sealsAt.find(([hero,seal])=>seal.room===room&&!finisherLearned(progress,hero));
}
export function finisherSealAt(room:string,feet:Point,progress:Holder){
 const seal=finisherSealIn(room,progress);
 return seal&&Math.abs(feet.x-seal[1].x)<=29&&Math.abs(feet.y-seal[1].y)<=25?seal:undefined;
}
export function collectFinisherSeal(progress:Holder,hero:JournalHero){
 if(finisherLearned(progress,hero))return false;
 const journal=progress.techniqueJournal??{scores:[],casts:[]};
 progress.techniqueJournal={...journal,seals:[...(journal.seals??[]),hero]};
 return true;
}

export type FinisherFxCue=Pick<ChronicleCast,'caster'|'id'|'fromX'|'fromY'|'face'> & {hero:JournalHero;tick:number};

