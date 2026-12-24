// Own score selection for the single "Knowledge Travelers and the Lost World" campaign.
// Keeping the original cue selection separately preserves OLD, STUDY and OSCILLATOR.
// Do not modify PIXEL_RPG_MUSIC (other games, e.g. RE:CHRONICLE, share those legacy keys).
import { currentRegion, type Adventure, type Scene } from './adventure';
import type { Battle } from './battle';
import { area, isAir, WORLD_ID } from './world';
import type { PixelRpgTrack } from './music';
import type { BgmPlaybackOptions } from '../../services/audioService';

export type PixelRpgMusicBeat = 'lost-world-opening' | 'chapter-cleared';
type MusicOverlay =
  | {type:'dialog';scenes:Scene[];ending?:boolean;musicBeat?:PixelRpgMusicBeat}
  | {type:'journal';tab:string}
  | {type:'shop';service:string}
  | {type:'study';data:{mode:string}}
  | {type:'house-invitation'|'house-match'|'lesson'|'travel'|'exit'};
type TitlePanel = 'hero'|'new'|'load'|'replace'|'help'|undefined;
export type PixelRpgScore = {type:PixelRpgTrack; options:BgmPlaybackOptions};
type ScoreArc = 'knowledge-traveler'|'lost-world';
type ScoreCue = '01-title'|'02-field'|'03-battle'|'04-ending';

export const PIXEL_RPG_ACE_TRACKS = {
  'knowledge-traveler':{
    '01-title':'世界へ踏み出す朝','02-field':'風と草原の地図','03-battle':'勇気の一手','04-ending':'学びの先にある景色',
  },
  'lost-world':{
    '01-title':'失われた記憶の地平','02-field':'忘れられた大地','03-battle':'失われし光を求めて','04-ending':'世界が息を吹き返す日',
  },
} as const;
export const pixelRpgAceAsset = (arc:ScoreArc,cue:ScoreCue) =>
  `bgm-new/${arc}/ace/${cue}.mp3` as const;

// The first keeper dialogue and chapter progress are real gameplay transitions.
// No save fields, translated display-text matching, or extra game entry are needed.
export function pixelRpgDialogBeat(previous:Adventure,next:Adventure):PixelRpgMusicBeat|undefined {
  if (previous.stage===5&&next.stage===5&&currentRegion(next)===5&&!previous.flags.includes('met-5')&&next.flags.includes('met-5'))return 'lost-world-opening';
  if (previous.stage<5&&next.stage===previous.stage+1)return 'chapter-cleared';
}

export function pixelRpgLegacyMusic(state:Adventure|undefined,battle:Battle|undefined,overlay:MusicOverlay|undefined,panel:TitlePanel):PixelRpgTrack{
  if(overlay?.type==='dialog'){
    if(overlay.ending)return 'pixel-rpg-ending';
    if(overlay.scenes[0]?.speaker[1].startsWith('Prologue'))return 'pixel-rpg-opening';
    if(overlay.scenes.some(s=>s.hero))return 'pixel-rpg-reunion';
    if(state?.stage===5)return 'pixel-rpg-sorrow';
    return 'pixel-rpg-main';
  }
  if(battle){
    if(battle.outcome==='win')return 'pixel-rpg-victory';
    if(battle.outcome==='loss')return 'pixel-rpg-defeat';
    if(battle.encounter.boss)return battle.encounter.region>=5?'pixel-rpg-final':'pixel-rpg-boss';
    return battle.encounter.variant===3||battle.encounter.hidden?'pixel-rpg-strong':'pixel-rpg-battle';
  }
  if(!state)return panel==='hero'?'pixel-rpg-main':'pixel-rpg-title';
  if(overlay?.type==='journal'&&overlay.tab==='job'||overlay?.type==='shop'&&overlay.service==='guild')return 'pixel-rpg-job';
  if(overlay?.type==='study'&&overlay.data.mode==='seal')return 'pixel-rpg-treasure';
  if(state.vehicle==='submarine')return 'pixel-rpg-underwater';
  if(isAir(state.vehicle))return 'pixel-rpg-airship';
  if(state.vehicle!=='foot')return 'pixel-rpg-sea';
  const a=area(state.map);
  if(a.region===6||state.map===WORLD_ID&&currentRegion(state)===6)return 'pixel-rpg-post';
  if(a.place==='world')return 'pixel-rpg-world';
  if(a.place==='dungeon')return a.climate==='tide'?'pixel-rpg-underwater':a.climate==='sky'?'pixel-rpg-sky':'pixel-rpg-cave';
  if(a.place==='wild')return a.climate==='sky'?'pixel-rpg-sky':'pixel-rpg-forest';
  if(a.climate==='machine')return state.map.includes('/library')?'pixel-rpg-castle':'pixel-rpg-city';
  if(a.climate==='crystal')return 'pixel-rpg-academy';
  if(a.climate==='tide')return 'pixel-rpg-sea';
  if(a.climate==='sky')return 'pixel-rpg-sky';
  return 'pixel-rpg-village';
}

export function pixelRpgMusicFor(state:Adventure|undefined,battle:Battle|undefined,overlay:MusicOverlay|undefined,panel:TitlePanel):PixelRpgScore {
  const type=pixelRpgLegacyMusic(state,battle,overlay,panel);
  const score=(arc:ScoreArc,cue:ScoreCue):PixelRpgScore=>({type,options:{newModeAsset:pixelRpgAceAsset(arc,cue)}});
  const legacy:PixelRpgScore={type,options:{}};
  if(!state)return score('knowledge-traveler','01-title');
  const arc:ScoreArc=currentRegion(state)>=5?'lost-world':'knowledge-traveler';
  if(overlay?.type==='dialog'){
    if(overlay.ending)return score('lost-world','04-ending');
    if(overlay.musicBeat==='lost-world-opening')return score('lost-world','01-title');
    if(overlay.musicBeat==='chapter-cleared')return score('knowledge-traveler','04-ending');
    if(type==='pixel-rpg-opening')return score('knowledge-traveler','01-title');
  }
  if(battle){
    const {encounter,outcome}=battle;
    const battleArc:ScoreArc=(encounter.rush!==undefined?currentRegion(state):encounter.region)>=5?'lost-world':'knowledge-traveler';
    if(outcome==='win'){
      if(encounter.boss&&encounter.rush===undefined&&encounter.region===state.stage&&state.stage<=5)
        return score(battleArc,'04-ending');
      return legacy;
    }
    if(outcome==='loss'||outcome==='escape')return legacy;
    return score(battleArc,'03-battle');
  }
  // Existing education, victory/defeat, special shop/treasure cues remain
  // available; field exploration and ordinary narrative gain the new score.
  if(type==='pixel-rpg-job'||type==='pixel-rpg-treasure')return legacy;
  return score(arc,'02-field');
}
