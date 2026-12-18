import { ABYSS_HEROES } from '../../components/school-dungeon/dungeons2/roster.ts';

export const DUNGEONS2_KEYS=['lyria','celis','flora','noctia','aurene','ignis','leon','orion','leif'] as const;
export type Dungeons2Key=typeof DUNGEONS2_KEYS[number];
export type Dungeons2HeroId=`dungeons2-${Dungeons2Key}`;
export type Dungeons2TechniqueId=`${Dungeons2HeroId}-${'spell'|'finisher'}`;
export type MotionKey='up'|'down'|'away'|'toward';
export type MoveKind='line'|'arc'|'guard'|'cut'|'bloom';
export type StrikeStyle='blade'|'staff'|'spear'|'bow'|'shield';

export const DUNGEONS2_HERO_IDS=DUNGEONS2_KEYS.map(key=>`dungeons2-${key}` as const);
export function isDungeons2Hero(id:unknown):id is Dungeons2HeroId {
  return typeof id==='string' && (DUNGEONS2_HERO_IDS as readonly string[]).includes(id);
}
export const dungeons2Unlocked=(p:{belfryMemory:boolean})=>p.belfryMemory;

type Design={kana:string,style:StrikeStyle,weapon:readonly [string,string,string],normal:readonly [string,string,string],
  normalRange:number, recovery:number, ranged?:readonly [speed:number,life:number], mp:number,
  command:readonly [MotionKey,MotionKey], spellKana:string, finishKana:string,
  spell:readonly [kind:MoveKind,range:number,damage:number,cost:number,life:number,cooldown:number],
  finish:readonly [kind:MoveKind,range:number,damage:number,cost:number,life:number,cooldown:number]};
const designs={
  lyria:{kana:'りりあ',style:'blade',weapon:['星剣','せいけん','Starblade'],normal:['星剣斬り','せいけんぎり','Starblade Cut'],normalRange:53,recovery:20,mp:13,command:['down','toward'],spellKana:'せいもん いっせん',finishKana:'てんきょく グランドクロス',spell:['cut',96,1,3,19,37],finish:['bloom',97,2,6,21,53]},
  celis:{kana:'せりす',style:'staff',weapon:['氷晶杖','ひょうしょうづえ','Frost Staff'],normal:['氷晶弾','ひょうしょうだん','Ice Shard'],normalRange:0,recovery:31,ranged:[7.8,25],mp:15,command:['down','up'],spellKana:'ひょうしょうの や',finishKana:'ぜつれいの おうかん',spell:['line',178,1,3,25,39],finish:['bloom',107,2,6,22,58]},
  flora:{kana:'ふろーら',style:'bow',weapon:['翠葉弓','すいようきゅう','Verdant Bow'],normal:['葉の矢','はの や','Leaf Arrow'],normalRange:0,recovery:25,ranged:[11,19],mp:13,command:['away','toward'],spellKana:'すいようの しゃせん',finishKana:'ばんかの けっかい',spell:['line',224,1,3,20,34],finish:['guard',43,0,5,75,105]},
  noctia:{kana:'のくてぃあ',style:'staff',weapon:['月影杖','つきかげづえ','Moonshadow Staff'],normal:['影弾','かげだん','Shadow Orb'],normalRange:0,recovery:33,ranged:[5.8,29],mp:16,command:['up','away'],spellKana:'つきかげ わたり',finishKana:'かいきげっしょく',spell:['arc',153,1,3,28,36],finish:['bloom',113,2,7,25,64]},
  aurene:{kana:'おーれね',style:'spear',weapon:['曙光槍','しょこうそう','Dawnlight Lance'],normal:['光の突き','ひかりの つき','Light Thrust'],normalRange:66,recovery:23,mp:17,command:['up','toward'],spellKana:'しょこうの やり',finishKana:'せいじつの しゅくさい',spell:['line',194,1,3,25,36],finish:['guard',65,0,6,93,120]},
  ignis:{kana:'いぐにす',style:'blade',weapon:['紅蓮剣','ぐれんけん','Crimson Sword'],normal:['火焔斬り','かえんぎり','Flame Cut'],normalRange:64,recovery:24,mp:12,command:['toward','toward'],spellKana:'ゆうきの いっせん',finishKana:'ぐれん ブレイバー',spell:['cut',113,2,4,19,47],finish:['cut',147,3,7,22,66]},
  leon:{kana:'れおん',style:'shield',weapon:['聖盾','せいじゅん','Sacred Shield'],normal:['盾打ち','たてうち','Shield Bash'],normalRange:43,recovery:22,mp:14,command:['away','down'],spellKana:'せいじゅんの いちげき',finishKana:'にちりん エクスカリバー',spell:['guard',38,0,3,50,79],finish:['cut',124,2,5,21,49]},
  orion:{kana:'おりおん',style:'blade',weapon:['月影剣','つきかげけん','Moonrune Blade'],normal:['ルーン斬り','ルーンぎり','Runic Cut'],normalRange:60,recovery:23,mp:15,command:['down','away'],spellKana:'つきかげ ルーンざん',finishKana:'こくげつ エクリプス',spell:['cut',115,1,3,20,35],finish:['arc',214,2,6,27,56]},
  leif:{kana:'りーふ',style:'bow',weapon:['翠風弓','すいふうきゅう','Forestwind Bow'],normal:['風の矢','かぜの や','Wind Arrow'],normalRange:0,recovery:24,ranged:[12,20],mp:14,command:['toward','up'],spellKana:'しっぷうの や',finishKana:'せんようの りゅうせいう',spell:['line',236,1,3,20,35],finish:['arc',245,2,6,29,58]},
} as const satisfies Record<Dungeons2Key,Design>;

const makeProfile=(id:Dungeons2HeroId)=>{
  const key=id.slice(10) as Dungeons2Key;
  const canon=ABYSS_HEROES.find(h=>h.id===id)!;
  const design:Design=designs[key];
  return {key,canon,design,portrait:canon.afterPortrait,
    sheet:`sprites/dungeons2/animations/${key}-transformed.webp`,
    idle:`sprites/dungeons2/${key}-transformed-directions.webp`,
    color:Number.parseInt(canon.color.slice(1),16)};
};
const profiles=new Map(DUNGEONS2_HERO_IDS.map(id=>[id,makeProfile(id)]));
export const dungeons2Profile=(id:Dungeons2HeroId)=>profiles.get(id)!;
export const dungeons2Name=(id:Dungeons2HeroId)=>{
  const {canon,design}=dungeons2Profile(id);
  return [canon.name,design.kana,canon.en] as const;
};
