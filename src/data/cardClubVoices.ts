import declarationLines from './tableDeclarationLines.json';
import recommendedLines from './recommendedDeclarationLines.json';
import recommendedDurations from './recommendedDeclarationVoiceMs.json';
const RECOMMENDED_DECLARATION_MS: Readonly<Record<string,number>> = recommendedDurations;
import type { DeclarationLine } from '../mini-games/shared/tableDeclarations';

export type CardClubVoiceEvent = 'start' | 'play' | 'win' | 'lose' | 'turn' | 'table-start' | DeclarationLine;
export const CARD_CLUB_VOICE_HEROES=["high-school-warrior", "high-school-caretaker", "high-school-assassin", "high-school-mage", "high-school-dodgeball", "high-school-bard", "high-school-librarian", "high-school-chef", "high-school-gardener", "magic-akari", "magic-shizuku", "magic-hiyori", "magic-tsubasa", "magic-rei", "magic-madoka", "magic-koharu", "magic-mirai", "magic-sera", "magic-ren", "magic-soma", "magic-minato", "magic-riku", "magic-yamato", "magic-leon", "magic-elliot", "magic-sakuya"] as const;
export const CARD_CLUB_VOICE_MS:Record<string,number>={
  "high-school-warrior/start": 2640,
  "high-school-warrior/play": 3160,
  "high-school-warrior/win": 3000,
  "high-school-warrior/lose": 3080,
  "high-school-caretaker/start": 2000,
  "high-school-caretaker/play": 1360,
  "high-school-caretaker/win": 2680,
  "high-school-caretaker/lose": 2560,
  "high-school-assassin/start": 3100,
  "high-school-assassin/play": 3000,
  "high-school-assassin/win": 3640,
  "high-school-assassin/lose": 2720,
  "high-school-mage/start": 3080,
  "high-school-mage/play": 3240,
  "high-school-mage/win": 2640,
  "high-school-mage/lose": 3280,
  "high-school-dodgeball/start": 1680,
  "high-school-dodgeball/play": 1760,
  "high-school-dodgeball/win": 1640,
  "high-school-dodgeball/lose": 2040,
  "high-school-bard/start": 3760,
  "high-school-bard/play": 3480,
  "high-school-bard/win": 3880,
  "high-school-bard/lose": 3400,
  "high-school-librarian/start": 2920,
  "high-school-librarian/play": 3160,
  "high-school-librarian/win": 3040,
  "high-school-librarian/lose": 2760,
  "high-school-chef/start": 3800,
  "high-school-chef/play": 5820,
  "high-school-chef/win": 4440,
  "high-school-chef/lose": 4720,
  "high-school-gardener/start": 2400,
  "high-school-gardener/play": 2280,
  "high-school-gardener/win": 2120,
  "high-school-gardener/lose": 2560,
  "magic-akari/start": 2840,
  "magic-akari/play": 2560,
  "magic-akari/win": 3360,
  "magic-akari/lose": 2520,
  "magic-shizuku/start": 2440,
  "magic-shizuku/play": 2280,
  "magic-shizuku/win": 3080,
  "magic-shizuku/lose": 2760,
  "magic-hiyori/start": 3360,
  "magic-hiyori/play": 3800,
  "magic-hiyori/win": 2600,
  "magic-hiyori/lose": 3360,
  "magic-tsubasa/start": 2440,
  "magic-tsubasa/play": 2480,
  "magic-tsubasa/win": 2720,
  "magic-tsubasa/lose": 2880,
  "magic-rei/start": 2600,
  "magic-rei/play": 1760,
  "magic-rei/win": 2600,
  "magic-rei/lose": 2720,
  "magic-madoka/start": 2720,
  "magic-madoka/play": 2160,
  "magic-madoka/win": 2640,
  "magic-madoka/lose": 3000,
  "magic-koharu/start": 2760,
  "magic-koharu/play": 2520,
  "magic-koharu/win": 2440,
  "magic-koharu/lose": 2880,
  "magic-mirai/start": 2880,
  "magic-mirai/play": 2120,
  "magic-mirai/win": 2480,
  "magic-mirai/lose": 2920,
  "magic-sera/start": 4080,
  "magic-sera/play": 3640,
  "magic-sera/win": 3840,
  "magic-sera/lose": 3800,
  "magic-ren/start": 3600,
  "magic-ren/play": 2960,
  "magic-ren/win": 3640,
  "magic-ren/lose": 3240,
  "magic-soma/start": 3080,
  "magic-soma/play": 2960,
  "magic-soma/win": 3200,
  "magic-soma/lose": 3040,
  "magic-minato/start": 2840,
  "magic-minato/play": 2920,
  "magic-minato/win": 3200,
  "magic-minato/lose": 3520,
  "magic-riku/start": 3700,
  "magic-riku/play": 3240,
  "magic-riku/win": 3100,
  "magic-riku/lose": 3760,
  "magic-yamato/start": 2520,
  "magic-yamato/play": 2720,
  "magic-yamato/win": 3040,
  "magic-yamato/lose": 3320,
  "magic-leon/start": 2760,
  "magic-leon/play": 3000,
  "magic-leon/win": 2560,
  "magic-leon/lose": 2800,
  "magic-elliot/start": 4320,
  "magic-elliot/play": 2240,
  "magic-elliot/win": 4220,
  "magic-elliot/lose": 3320,
  "magic-sakuya/start": 3040,
  "magic-sakuya/play": 3240,
  "magic-sakuya/win": 3440,
  "magic-sakuya/lose": 3120
};
export function cardClubVoice(hero:string,event:CardClubVoiceEvent){
 if(['turn','domino','bomb','five-shi','twenty','table-start'].includes(event)&&CARD_CLUB_VOICE_HEROES.some(id=>id===hero))
  return {path:`sfx/traditional-table-voices/${hero}/${event}.mp3`,maxDurationMs:4200};
 if(Object.hasOwn(recommendedLines,event)&&CARD_CLUB_VOICE_HEROES.some(id=>id===hero)){
  const ms=RECOMMENDED_DECLARATION_MS[hero+'/'+event];
  return ms?{path:`sfx/card-club-recommended-declarations/${hero}/${event}.ogg`,maxDurationMs:ms+500}:null;
 }
 if(Object.hasOwn(declarationLines,event)&&CARD_CLUB_VOICE_HEROES.some(id=>id===hero))
  return {path:`sfx/table-declarations/${hero}/${event}.mp3`,maxDurationMs:2600};
 const ms=CARD_CLUB_VOICE_MS[hero+'/'+event];return ms?{path:`sfx/card-club-voices/${hero}/${event}.ogg`,maxDurationMs:ms+500}:null;
}

// The magic main game uses its attack bank on decisive blows. Prefer lines
// that also read naturally after a strong play at the card table.
const MAGIC_SCORE_VARIANTS: Readonly<Record<string, readonly number[]>> = {
  akari:[1,2,3], shizuku:[1,2], hiyori:[1,3], tsubasa:[1,3], rei:[1,3],
  madoka:[1,3], koharu:[2,3], mirai:[1,2,3], sera:[2,3], ren:[1,3],
  soma:[1,3], minato:[1,3], riku:[2,3], yamato:[1,3], leon:[1,3],
  elliot:[1,3], sakuya:[2,3],
};

export function cardClubScoreVoice(hero:string, random:()=>number=Math.random){
  if(!CARD_CLUB_VOICE_HEROES.some(id=>id===hero))return null;
  const highSchool=hero.startsWith('high-school-');
  const id=hero.replace(/^(high-school|magic)-/,'');
  const variants=highSchool?[1,2,3,4,5]:MAGIC_SCORE_VARIANTS[id];
  if(!variants?.length)return null;
  const variant=variants[Math.floor(random()*variants.length)];
  const voice=highSchool?`finish-${variant}`:`attack-${variant}`;
  return {path:`sfx/${highSchool?'high-school':'magic'}-voices/${id.toUpperCase()}/${voice}.ogg`,voice,maxDurationMs:3600};
}
