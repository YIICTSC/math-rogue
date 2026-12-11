import {ISLAND_TAILORED_WAVE_TWENTY_IDS} from './islandTailoredLooksWaveTwenty';
import {ISLAND_TAILORED_WAVE_NINETEEN_IDS} from './islandTailoredLooksWaveNineteen';
import {ISLAND_TAILORED_WAVE_EIGHTEEN_IDS} from './islandTailoredLooksWaveEighteen';
import {ISLAND_TAILORED_WAVE_SEVENTEEN_IDS} from './islandTailoredLooksWaveSeventeen';
import {ISLAND_TAILORED_WAVE_SIXTEEN_IDS} from './islandTailoredLooksWaveSixteen';
import {ISLAND_TAILORED_WAVE_FIFTEEN_IDS} from './islandTailoredLooksWaveFifteen';
import {ISLAND_TAILORED_WAVE_FOURTEEN_IDS} from './islandTailoredLooksWaveFourteen';
import {ISLAND_TAILORED_WAVE_THIRTEEN_IDS} from './islandTailoredLooksWaveThirteen';
import {ISLAND_TAILORED_WAVE_TWELVE_IDS} from './islandTailoredLooksWaveTwelve';
import {ISLAND_TAILORED_WAVE_ELEVEN_IDS} from './islandTailoredLooksWaveEleven';
import {ISLAND_TAILORED_WAVE_TEN_IDS} from './islandTailoredLooksWaveTen';
import {ISLAND_TAILORED_WAVE_NINE_IDS} from './islandTailoredLooksWaveNine';
import {ISLAND_TAILORED_WAVE_EIGHT_IDS} from './islandTailoredLooksWaveEight';
import {ISLAND_TAILORED_WAVE_SEVEN_IDS} from './islandTailoredLooksWaveSeven';
import {ISLAND_TAILORED_WAVE_SIX_IDS} from './islandTailoredLooksWaveSix';
import {ISLAND_TAILORED_WAVE_FIVE_IDS} from './islandTailoredLooksWaveFive';
import {ISLAND_TAILORED_WAVE_FOUR_IDS} from './islandTailoredLooksWaveFour';
import {ISLAND_TAILORED_WAVE_THREE} from './islandTailoredLooksWaveThree';

/** Full outfits replace the authored uniform; bags, bows and other accessories layer over it. */
export const ISLAND_GARMENT_LOOKS=['festivalHappi','nordicKnit','antiqueVest','deckBib','schoolTie','mageMantle','cityRaincoat','keeperPeacoat','greenhouseSmock','tramUniform','rangerAnorak','planetariumTunic',...Object.keys(ISLAND_TAILORED_WAVE_THREE) as (keyof typeof ISLAND_TAILORED_WAVE_THREE)[],...ISLAND_TAILORED_WAVE_FOUR_IDS,...ISLAND_TAILORED_WAVE_FIVE_IDS,...ISLAND_TAILORED_WAVE_SIX_IDS,...ISLAND_TAILORED_WAVE_SEVEN_IDS,...ISLAND_TAILORED_WAVE_EIGHT_IDS,...ISLAND_TAILORED_WAVE_NINE_IDS,...ISLAND_TAILORED_WAVE_TEN_IDS,...ISLAND_TAILORED_WAVE_ELEVEN_IDS,...ISLAND_TAILORED_WAVE_TWELVE_IDS,...ISLAND_TAILORED_WAVE_THIRTEEN_IDS,...ISLAND_TAILORED_WAVE_FOURTEEN_IDS,...ISLAND_TAILORED_WAVE_FIFTEEN_IDS,...ISLAND_TAILORED_WAVE_SIXTEEN_IDS,...ISLAND_TAILORED_WAVE_SEVENTEEN_IDS,...ISLAND_TAILORED_WAVE_EIGHTEEN_IDS,...ISLAND_TAILORED_WAVE_NINETEEN_IDS,...ISLAND_TAILORED_WAVE_TWENTY_IDS] as const;
export type IslandGarmentLook=typeof ISLAND_GARMENT_LOOKS[number];
export const isIslandGarmentLook=(value:unknown):value is IslandGarmentLook=>
 typeof value==='string'&&(ISLAND_GARMENT_LOOKS as readonly string[]).includes(value);
