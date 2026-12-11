import {ISLAND_RESIDENT_WAVE_EIGHT} from './islandResidentWaveEight';
import {ISLAND_RESIDENT_WAVE_SEVEN} from './islandResidentWaveSeven';
import {ISLAND_RESIDENT_WAVE_SIX} from './islandResidentWaveSix';
import {ISLAND_RESIDENT_WAVE_FIVE} from './islandResidentWaveFive';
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
  iroha:ISLAND_RESIDENT_WAVE_FIVE[0].likes,
  uzune:ISLAND_RESIDENT_WAVE_FIVE[1].likes,
  minamo:ISLAND_RESIDENT_WAVE_FIVE[2].likes,
  ibuki:ISLAND_RESIDENT_WAVE_FIVE[3].likes,
  kasane:ISLAND_RESIDENT_WAVE_FIVE[4].likes,
  tsuzura:ISLAND_RESIDENT_WAVE_FIVE[5].likes,
  tsunogi:ISLAND_RESIDENT_WAVE_FIVE[6].likes,
  mashiro:ISLAND_RESIDENT_WAVE_FIVE[7].likes,
  ayame:ISLAND_RESIDENT_WAVE_SIX[0].likes,
  kaede:ISLAND_RESIDENT_WAVE_SIX[1].likes,
  oribe:ISLAND_RESIDENT_WAVE_SIX[2].likes,
  miharu:ISLAND_RESIDENT_WAVE_SIX[3].likes,
  nagiha:ISLAND_RESIDENT_WAVE_SIX[4].likes,
  hirune:ISLAND_RESIDENT_WAVE_SIX[5].likes,
  asabo:ISLAND_RESIDENT_WAVE_SIX[6].likes,
  tomoru:ISLAND_RESIDENT_WAVE_SIX[7].likes,
  chisato:ISLAND_RESIDENT_WAVE_SEVEN[0].likes,
  fuuta:ISLAND_RESIDENT_WAVE_SEVEN[1].likes,
  itsuha:ISLAND_RESIDENT_WAVE_SEVEN[2].likes,
  kureha:ISLAND_RESIDENT_WAVE_SEVEN[3].likes,
  naoru:ISLAND_RESIDENT_WAVE_SEVEN[4].likes,
  makina:ISLAND_RESIDENT_WAVE_SEVEN[5].likes,
  shigure:ISLAND_RESIDENT_WAVE_SEVEN[6].likes,
  chidori:ISLAND_RESIDENT_WAVE_SEVEN[7].likes,
  isana:ISLAND_RESIDENT_WAVE_EIGHT[0].likes,
  hiyori:ISLAND_RESIDENT_WAVE_EIGHT[1].likes,
  nobara:ISLAND_RESIDENT_WAVE_EIGHT[2].likes,
  susuki:ISLAND_RESIDENT_WAVE_EIGHT[3].likes,
  tsukushi:ISLAND_RESIDENT_WAVE_EIGHT[4].likes,
  hibiki:ISLAND_RESIDENT_WAVE_EIGHT[5].likes,
  aoba:ISLAND_RESIDENT_WAVE_EIGHT[6].likes,
  amane:ISLAND_RESIDENT_WAVE_EIGHT[7].likes,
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
