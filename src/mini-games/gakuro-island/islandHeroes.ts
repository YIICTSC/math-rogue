import {PROTAGONISTS,type ProtagonistId} from '../../three/protagonistCatalog';

// Keep the selected model and attachments at the same tile scale in every walkable scene.
export const ISLAND_PROTAGONIST_SCALE=.83;
export const islandScarfHeight=(modelHeight:number)=>Math.min(1.8,Math.max(.46,modelHeight*.73));
export const islandAppearanceScale=(modelHeight:number)=>Math.max(.50,Math.min(1.55,modelHeight/1.19));

/** Island selection is the same roster and asset IDs as RPG Online / sports. */
export type IslandProtagonistId=Extract<ProtagonistId,`high-school-${string}`|`magic-${string}`>;
export type IslandAvatar='islander'|IslandProtagonistId;
type Hero={id:IslandProtagonistId;name:string};
const permitted=(hero:(typeof PROTAGONISTS)[number]):hero is Extract<(typeof PROTAGONISTS)[number],Hero>=>
  hero.id.startsWith('high-school-')||hero.id.startsWith('magic-');
export const ISLAND_HEROES:readonly Hero[]=PROTAGONISTS.filter(permitted);
const ids=new Set<string>(ISLAND_HEROES.map(hero=>hero.id));
export function islandAvatar(value:unknown):IslandAvatar{
  return typeof value==='string'&&ids.has(value)?value as IslandProtagonistId:'islander';
}
const english:Record<IslandProtagonistId,string>={
 'high-school-warrior':'Rebel Student','high-school-caretaker':'Biology Club Senior','high-school-assassin':'Mysterious Transfer Student',
 'high-school-mage':'Chemistry Club President','high-school-dodgeball':'Basketball Ace','high-school-bard':'Broadcast Club Director',
 'high-school-librarian':'Literature Club Secretary','high-school-chef':'Cafeteria Head Chef','high-school-gardener':'Gardening Club President',
 'magic-akari':'Akari Hoshimiya','magic-shizuku':'Shizuku Mizuki','magic-hiyori':'Hiyori Hanasaki','magic-tsubasa':'Tsubasa Kagami',
 'magic-rei':'Rei Kuroha','magic-madoka':'Madoka Midorikawa','magic-koharu':'Koharu Kazamori','magic-mirai':'Mirai Shido',
 'magic-sera':'Sera Shiramine','magic-ren':'Ren Asagiri','magic-soma':'Soma Mikage','magic-minato':'Minato Shiraishi',
 'magic-riku':'Riku Amane','magic-yamato':'Yamato Kurose','magic-leon':'Leon Kamishiro','magic-elliot':'Elliot Knox','magic-sakuya':'Sakuya Kujo',
};
const reading:Record<IslandProtagonistId,string>={
 'high-school-warrior':'はんぎゃくの こうこうせい','high-school-caretaker':'せいぶつぶの せんぱい','high-school-assassin':'なぞめく てんにゅうせい',
 'high-school-mage':'かがく けんきゅうかいちょう','high-school-dodgeball':'バスケぶ エース','high-school-bard':'ほうそうぶ ディレクター',
 'high-school-librarian':'ぶんげいぶ しょき','high-school-chef':'がくしょくの りょうりちょう','high-school-gardener':'えんげいぶ ぶちょう',
 'magic-akari':'ほしみや あかり','magic-shizuku':'みずき しずく','magic-hiyori':'はなさき ひより','magic-tsubasa':'かがみ つばさ',
 'magic-rei':'くろは れい','magic-madoka':'みどりかわ まどか','magic-koharu':'かざもり こはる','magic-mirai':'しどう みらい',
 'magic-sera':'しらみね セラ','magic-ren':'あさぎり れん','magic-soma':'みかげ そうま','magic-minato':'しらいし みなと',
 'magic-riku':'あまね りく','magic-yamato':'くろせ やまと','magic-leon':'かみしろ レオン','magic-elliot':'エリオット・ノクス','magic-sakuya':'くじょう さくや',
};
export function islandHeroName(id:IslandProtagonistId,language:number){
  if(language===1)return english[id];
  if(language===2)return reading[id];
  return ISLAND_HEROES.find(hero=>hero.id===id)?.name??id;
}
