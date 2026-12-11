import {OUTDOOR_THEME_WAVE_THIRTEEN_B} from './islandOutdoorThemeWaveThirteenB';
import {OUTDOOR_THEME_WAVE_THIRTEEN_A} from './islandOutdoorThemeWaveThirteenA';
import {OUTDOOR_THEME_WAVE_TWELVE_B} from './islandOutdoorThemeWaveTwelveB';
import {OUTDOOR_THEME_WAVE_TWELVE_A} from './islandOutdoorThemeWaveTwelveA';
import {OUTDOOR_THEME_WAVE_ELEVEN_B} from './islandOutdoorThemeWaveElevenB';
import {OUTDOOR_THEME_WAVE_ELEVEN_A} from './islandOutdoorThemeWaveElevenA';
import {OUTDOOR_THEME_WAVE_TEN_B} from './islandOutdoorThemeWaveTenB';
import {OUTDOOR_THEME_WAVE_TEN_A} from './islandOutdoorThemeWaveTenA';
import {OUTDOOR_THEME_WAVE_NINE} from './islandOutdoorThemeWaveNine';
import {OUTDOOR_THEME_WAVE_EIGHT} from './islandOutdoorThemeWaveEight';
import {OUTDOOR_THEME_WAVE_SEVEN} from './islandOutdoorThemeWaveSeven';
import {OUTDOOR_THEME_WAVE_SIX} from './islandOutdoorThemeWaveSix';
import {OUTDOOR_THEME_WAVE_FIVE} from './islandOutdoorThemeWaveFive';
import {OUTDOOR_THEME_WAVE_FOUR} from './islandOutdoorThemeWaveFour';
import {OUTDOOR_THEME_WAVE_TWO} from './islandOutdoorThemeWaveTwo';
import {OUTDOOR_THEME_WAVE_THREE} from './islandOutdoorThemeWaveThree';
type Box=readonly [x:number,y:number,z:number,width:number,height:number,depth:number,color:string];
export type OutdoorThemeFixture={name:readonly [string,string,string];cost:{wood:number;stone:number};boxes:readonly Box[]};
/** Original single-tile outdoor props, grouped into one mesh per prop on the field. */
export const OUTDOOR_THEME_FIXTURES={
 'courtyard-gate':{name:['和風 · 小庭の鳥居','Japanese · Courtyard gate','わふう · こにわの とりい'],cost:{wood:4,stone:1},boxes:[
  [-.28,.05,0,.16,.10,.18,'#817e6c'],[.28,.05,0,.16,.10,.18,'#817e6c'],[-.28,.50,0,.095,.90,.095,'#a93a3d'],[.28,.50,0,.095,.90,.095,'#a93a3d'],
  [0,.72,0,.72,.09,.11,'#c14e41'],[0,.95,0,.86,.09,.14,'#9c3936'],[0,1.01,0,.92,.042,.17,'#4b3b40'],[0,.81,.02,.115,.16,.08,'#d6b277'],
 ]},
 'bird-roof':{name:['北欧 · 野鳥の家','Nordic · Birdhouse','ほくおう · やちょうの いえ'],cost:{wood:3,stone:1},boxes:[
  [0,.05,0,.40,.10,.33,'#9a8e70'],[0,.42,0,.11,.76,.12,'#926b4a'],[0,.78,0,.43,.38,.33,'#386760'],[0,.99,0,.53,.087,.42,'#b96249'],
  [0,1.05,-.04,.32,.04,.39,'#db9368'],[0,.82,.176,.125,.135,.023,'#344a4d'],[0,.66,.225,.26,.04,.15,'#dbb980'],[0,.59,.15,.53,.055,.16,'#9caeae'],
 ]},
 'street-clock':{name:['アンティーク · 街角時計','Antique · Street clock','アンティーク · まちかどどけい'],cost:{wood:2,stone:4},boxes:[
  [0,.054,0,.39,.11,.37,'#3e574e'],[0,.39,0,.091,.68,.095,'#537b5c'],[0,.72,0,.31,.072,.15,'#78885d'],
  [0,.95,0,.46,.40,.16,'#385a4c'],[0,.95,.092,.34,.29,.028,'#e9d397'],[0,1.03,.11,.022,.132,.02,'#574830'],[.065,.94,.11,.14,.021,.02,'#574830'],
  [0,1.17,0,.27,.065,.14,'#4d6b52'],
 ]},
 'ring-fountain':{name:['洋風 · 二段の噴水','Western · Tiered fountain','ようふう · にだんの ふんすい'],cost:{wood:0,stone:6},boxes:[
  [0,.06,0,.75,.12,.75,'#908f97'],[0,.121,0,.65,.025,.65,'#62a9c1'],[-.34,.17,0,.09,.09,.72,'#b7b1a7'],[.34,.17,0,.09,.09,.72,'#b7b1a7'],
  [0,.17,-.34,.59,.09,.09,'#b7b1a7'],[0,.17,.34,.59,.09,.09,'#b7b1a7'],[0,.29,0,.155,.34,.16,'#8f9aa9'],
  [0,.435,0,.40,.062,.40,'#c3b6b2'],[0,.47,0,.33,.022,.33,'#83c2c7'],[0,.59,0,.05,.24,.054,'#b8dddf'],
 ]},
 'harbor-lifering':{name:['海辺 · 救命浮き輪の台','Coastal · Lifering stand','うみべ · うきわの だい'],cost:{wood:3,stone:2},boxes:[
  [0,.05,0,.51,.10,.29,'#89765f'],[-.19,.38,0,.074,.66,.095,'#717b7a'],[.19,.38,0,.074,.66,.095,'#717b7a'],
  [0,.63,0,.47,.11,.087,'#435f62'],[0,.65,.069,.30,.082,.087,'#df7657'],[0,.38,.069,.30,.082,.087,'#df7657'],
  [-.13,.51,.069,.07,.23,.087,'#f1d9b2'],[.13,.51,.069,.07,.23,.087,'#f1d9b2'],
 ]},
 'harvest-cart':{name:['農村 · 収穫の手押し車','Countryside · Harvest cart','のうそん · しゅうかくの くるま'],cost:{wood:5,stone:1},boxes:[
  [-.235,.17,.06,.126,.30,.31,'#595047'],[.235,.17,.06,.126,.30,.31,'#595047'],[0,.31,.065,.55,.17,.57,'#a97954'],
  [0,.41,.065,.44,.04,.48,'#c6a475'],[-.145,.48,-.04,.18,.13,.20,'#659164'],[.10,.49,-.04,.23,.16,.18,'#d7a053'],
  [-.225,.32,-.31,.065,.06,.36,'#8d6445'],[.225,.32,-.31,.065,.06,.36,'#8d6445'],
 ]},
 'parcel-kiosk':{name:['都会 · 宅配ロッカー','Urban · Parcel locker','とかい · たくはい ロッカー'],cost:{wood:2,stone:4},boxes:[
  [0,.061,0,.68,.12,.43,'#617580'],[0,.54,0,.63,.90,.38,'#456876'],
  [-.145,.32,.20,.265,.24,.044,'#e6b46e'],[-.145,.59,.20,.265,.24,.044,'#d2a45f'],[.145,.32,.20,.256,.24,.044,'#9bc3c2'],
  [.145,.59,.20,.256,.24,.044,'#9bc3c2'],[.17,.83,.22,.20,.16,.052,'#283f52'],[.17,.85,.255,.123,.08,.019,'#7bc8b9'],
 ]},
 'observation-beacon':{name:['SF · 観測ビーコン','Sci-fi · Observation beacon','エスエフ · かんそく ビーコン'],cost:{wood:1,stone:5},boxes:[
  [0,.06,0,.54,.12,.54,'#395666'],[-.19,.20,-.15,.13,.28,.13,'#607d90'],[.19,.20,-.15,.13,.28,.13,'#607d90'],
  [0,.20,.183,.13,.28,.13,'#607d90'],[0,.365,0,.33,.15,.34,'#7974ad'],[0,.466,0,.26,.055,.26,'#75c9c8'],
  [0,.60,0,.09,.27,.09,'#4d657a'],[0,.754,0,.22,.09,.22,'#72b6ba'],[0,.842,0,.11,.09,.11,'#eec575'],
 ]},
 ...OUTDOOR_THEME_WAVE_TWO,
 ...OUTDOOR_THEME_WAVE_THREE,
 ...OUTDOOR_THEME_WAVE_FOUR,
 ...OUTDOOR_THEME_WAVE_FIVE,
 ...OUTDOOR_THEME_WAVE_SIX,
 ...OUTDOOR_THEME_WAVE_SEVEN,
 ...OUTDOOR_THEME_WAVE_EIGHT,
 ...OUTDOOR_THEME_WAVE_NINE,
 ...OUTDOOR_THEME_WAVE_TEN_A,
 ...OUTDOOR_THEME_WAVE_TEN_B,
 ...OUTDOOR_THEME_WAVE_ELEVEN_A,
 ...OUTDOOR_THEME_WAVE_ELEVEN_B,
 ...OUTDOOR_THEME_WAVE_TWELVE_A,
 ...OUTDOOR_THEME_WAVE_TWELVE_B,
 ...OUTDOOR_THEME_WAVE_THIRTEEN_A,
 ...OUTDOOR_THEME_WAVE_THIRTEEN_B,
} as const satisfies Record<string,OutdoorThemeFixture>;
export type OutdoorThemeFixtureId=keyof typeof OUTDOOR_THEME_FIXTURES;
export const OUTDOOR_THEME_IDS=Object.keys(OUTDOOR_THEME_FIXTURES) as OutdoorThemeFixtureId[];
export const isOutdoorThemeFixture=(v:unknown):v is OutdoorThemeFixtureId=>typeof v==='string'&&Object.hasOwn(OUTDOOR_THEME_FIXTURES,v);
export const OUTDOOR_THEME_COSTS=Object.fromEntries(OUTDOOR_THEME_IDS.map(id=>[id,OUTDOOR_THEME_FIXTURES[id].cost])) as Record<OutdoorThemeFixtureId,OutdoorThemeFixture['cost']>;
export const OUTDOOR_THEME_NAMES=Object.fromEntries(OUTDOOR_THEME_IDS.map(id=>[id,OUTDOOR_THEME_FIXTURES[id].name])) as Record<OutdoorThemeFixtureId,OutdoorThemeFixture['name']>;
