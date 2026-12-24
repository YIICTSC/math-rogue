import type{audioService,BgmPlaybackOptions}from'../../services/audioService';
import type{Campaign}from'./types';
import{mainSite,siteForLocation}from'./scenes';
type Track={type:Parameters<typeof audioService.playBGM>[0];options:BgmPlaybackOptions};
const song=(type:Track['type'],mode:'OLD'|'NEW'='NEW',theme:BgmPlaybackOptions['theme']='elementary'):Track=>({type,options:{mode,theme}});
export const LANTERN_ACE_TRACKS={
 title:'01-title',field:'02-field',camp:'03-camp',story:'04-story',support:'05-support',
 early:'06-battle-early',mid:'07-battle-mid',late:'08-battle-late',boss:'09-boss',final:'10-final-boss',
 victory:'11-victory',defeat:'12-defeat',study:'13-study',ending:'14-ending',
} as const;
const ace=(cue:keyof typeof LANTERN_ACE_TRACKS,legacy:Track):Track=>({
 type:legacy.type,options:{...legacy.options,newModeAsset:`bgm-new/lantern-war/ace/${LANTERN_ACE_TRACKS[cue]}.mp3`},
});
const region={default:song('map','NEW','high-school'),snow:song('rest','OLD','magic-male'),drydock:song('paper_plane_vacation'),canal:song('event','NEW','high-school'),marsh:song('event','OLD','magic-male')};
export function lanternMusic(entered:boolean,s:Campaign|null):Track{
 if(!entered||!s)return ace('title',song('menu','NEW','magic'));
 if(s.studyPending)return ace('study',song('math','NEW','magic-female'));
 if(s.phase==='ending')return ace('ending',song('reward','NEW','magic-female'));
 if(s.phase==='result')return s.battle?.result==='win'?ace('victory',song('victory','NEW','magic-female')):ace('defeat',song('game_over','OLD'));
 if(s.phase==='camp')return ace('camp',song('rest','OLD'));
 const site=s.phase==='field'?siteForLocation(s.worldLocation||'main-'+s.chapter):s.phase==='story'&&s.storyKind==='side'&&s.fieldQuest?siteForLocation(s.fieldQuest):mainSite(s.battle?.chapter??s.chapter);
 if(s.phase==='story'){
  if(s.storyKind==='support')return ace('support',song('event','OLD','magic-female'));
  return ace('story',site.climate==='snow'?song('event','OLD','magic-male'):site.climate==='marsh'?song('event','OLD','magic-male'):s.chapter>=16?song('event','NEW','magic-male'):song('event','NEW',s.chapter%2?'magic-female':'high-school'));
 }
 if(s.phase==='battle'){
  const c=s.battle?.chapter??s.chapter,endless=s.battle?.endless;
  // Endless missions use chapter 18 as a template, not the story finale.
  if(endless)return ace(endless.objective==='boss'?'boss':'late',song('final_boss','NEW','magic-male'));
  if(c===17)return ace('final',song('final_boss','NEW','magic-male'));
  if(c===4||c===10||c===16)return ace('boss',song('boss','NEW','magic-female'));
  return c>=12?ace('late',song('battle','NEW','magic-male')):c>=6?ace('mid',song('battle','NEW','magic-female')):ace('early',song('battle','NEW','high-school'));
 }
 return ace('field',site.background.includes('library')?song('dungeon_library','OLD'):site.theme===3?song('map','NEW','magic-male'):region[site.climate]);
}
