import {ISLAND_RESIDENT_WAVE_FOUR} from './islandResidentWaveFour';
import type {Item} from './engine';
import {DISH_IDS} from './farmCatalog';

export const RESIDENT_LIKES={
  komugi:['flower','bouquet','carrot'],
  yuzuha:['tomato','tomatoSalad','carrotSoup'],
  mameta:['wood','bench','tomisatoWatermelon'],
  shion:['shell','charm','watermelonSorbet'],
  shizuku:['wood','shell','carrotSoup'],
  natsume:['bench','tomato','tomatoSalad'],
  kokage:['stone','charm','wood'],
  azuki:['flower','bouquet','tomisatoWatermelon'],
  takumi:["wood","bench","carrotSoup"],
  mizuame:["stone","tomatoSalad","shell"],
  komore:["flower","carrot","charm"],
  chokora:["charm","tomisatoWatermelon","bouquet"],
  sango:["shell","stone","watermelonSorbet"],
  kinari:["bouquet","flower","tomato"],
  suzuna:["carrotSoup","flower","wood"],
  tsumugi:["bench","stone","wood"],
  akane:["flower","tomatoSalad","bench"],
  rakka:["carrot","stone","tomisatoWatermelon"],
  kirari:["shell","watermelonSorbet","charm"],
  kohaku:["wood","bench","carrotSoup"],
  tsubame:["flower","tomato","charm"],
  sumire:["carrot","stone","bouquet"],
  hotaru:ISLAND_RESIDENT_WAVE_FOUR[0].likes,
  ito:ISLAND_RESIDENT_WAVE_FOUR[1].likes,
  kanata:ISLAND_RESIDENT_WAVE_FOUR[2].likes,
  wakaba:ISLAND_RESIDENT_WAVE_FOUR[3].likes,
  koyomi:ISLAND_RESIDENT_WAVE_FOUR[4].likes,
  tsugumi:ISLAND_RESIDENT_WAVE_FOUR[5].likes,
} as const satisfies Record<string,readonly Item[]>;
export type ResidentId=keyof typeof RESIDENT_LIKES;
export const RESIDENT_IDS=Object.keys(RESIDENT_LIKES) as ResidentId[];
export const RESIDENT_GIFT_ITEMS=[
  'wood','stone','flower','shell','bouquet','bench','charm','tomato','carrot','tomisatoWatermelon',
  ...DISH_IDS,
] as const satisfies readonly Item[];
export type ResidentGift=typeof RESIDENT_GIFT_ITEMS[number];
export interface FriendshipRecord {points:number; lastTalkDay:number; lastGiftDay:number}
export const MAX_FRIENDSHIP=99;
