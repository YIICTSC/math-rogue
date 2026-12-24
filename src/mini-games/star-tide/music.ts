import type { audioService, BgmPlaybackOptions } from '../../services/audioService';

export type StarMusicTrack = {
  type: Parameters<typeof audioService.playBGM>[0];
  options: BgmPlaybackOptions;
};

const legacy = (type: StarMusicTrack['type'], mode: 'OLD' | 'NEW' = 'NEW', theme: BgmPlaybackOptions['theme'] = 'elementary'): StarMusicTrack =>
  ({ type, options: { mode, theme } });
const star = (type: StarMusicTrack['type']) => legacy(type, 'NEW', 'star-tide');
/** Keep the original scene assignment as the fallback, without changing global settings. */
const ace = (id: string, fallback: StarMusicTrack): StarMusicTrack =>
  ({ ...fallback, options: { ...fallback.options, newModeAsset: `bgm-new/star-tide/ace/${id}.mp3` } });
const numbered = (n: number) => String(n).padStart(2, '0');

// The region and story indexes are chapter ids, not the order in which the
// player chooses to visit the islands. All twelve are independently scored.
export const STAR_REGION_MUSIC = Array.from({ length: 12 }, (_, chapter) =>
  ace(`${numbered(17 + chapter)}-field-${numbered(chapter + 1)}`, star('map')));
const previousDungeons = [
  legacy('dungeon_music', 'OLD'), legacy('dungeon_library'), legacy('dungeon_science', 'OLD'),
  legacy('dungeon_science'), legacy('dungeon_library', 'OLD'), legacy('school_psyche'),
  legacy('event', 'OLD', 'magic-male'), legacy('dungeon_music', 'OLD'), legacy('dungeon_music'),
  legacy('dungeon_roof'), legacy('event', 'NEW', 'magic-male'), legacy('relic_select', 'NEW', 'magic-female'),
] as const;
export const STAR_DUNGEON_MUSIC = previousDungeons.map((fallback, chapter) =>
  ace(`${numbered(29 + chapter)}-dungeon-${numbered(chapter + 1)}`, fallback));
const previousStories = [
  legacy('event', 'OLD'), legacy('event', 'NEW', 'magic-female'), legacy('event', 'NEW', 'high-school'),
  legacy('event', 'OLD', 'high-school'), legacy('rest', 'OLD', 'magic-male'), legacy('event', 'NEW', 'magic-male'),
  legacy('event', 'OLD', 'magic-male'), legacy('event', 'NEW', 'magic-female'), legacy('event', 'NEW', 'high-school'),
  legacy('event', 'NEW', 'magic-female'), legacy('event', 'OLD', 'magic-male'), legacy('relic_select', 'NEW', 'magic-female'),
] as const;
export const STAR_STORY_MUSIC = previousStories.map((fallback, chapter) =>
  ace(`${numbered(41 + chapter)}-story-${numbered(chapter + 1)}`, fallback));

export const STAR_MUSIC = {
  title: ace('01-title', star('menu')),
  opening: ace('02-prologue', legacy('event', 'OLD', 'magic-male')),
  glider: ace('03-departure', star('star_tide_sky')),
  sky: ace('04-sky', star('star_tide_sky')),
  camp: ace('05-camp', legacy('rest', 'OLD')),
  study: ace('06-study', legacy('math', 'NEW', 'magic-female')),
  victory: ace('07-victory', legacy('victory', 'NEW', 'magic-female')),
  ending: ace('08-ending', star('reward')),
  community: ace('09-community-ending', star('reward')),
  finalBoss: ace('10-final-boss', star('boss')),
} as const;
export const STAR_BATTLE_MUSIC = [
  ace('11-battle-early', star('battle')),
  ace('12-battle-mid', star('battle')),
  ace('13-battle-late', star('battle')),
] as const;
export const STAR_BOSS_MUSIC = [
  ace('14-boss-early', star('boss')),
  ace('15-boss-mid', star('boss')),
  ace('16-boss-late', star('boss')),
] as const;

export type StarMusicContext = {
  page: 'title' | 'play' | 'journal' | 'story' | 'talk' | 'ending' | 'glider' | 'opening';
  chapter: number;
  room: number;
  question?: boolean;
  sky?: boolean;
  camp?: boolean;
  battle?: boolean;
  boss?: boolean;
  victory?: boolean;
  community?: boolean;
  journalFromEnding?: boolean;
};

export function starMusicFor(c: StarMusicContext): StarMusicTrack {
  const chapter = Number.isFinite(c.chapter) ? Math.max(0, Math.min(11, Math.trunc(c.chapter))) : 0;
  const tier = Math.floor(chapter / 4);
  if (c.page === 'title') return STAR_MUSIC.title;
  if (c.page === 'opening') return STAR_MUSIC.opening;
  if (c.page === 'ending' || c.page === 'journal' && c.journalFromEnding) return c.community ? STAR_MUSIC.community : STAR_MUSIC.ending;
  if (c.page === 'glider') return STAR_MUSIC.glider;
  if (c.page === 'story' || c.page === 'talk') return STAR_STORY_MUSIC[chapter];
  if (c.question && c.page === 'play') return STAR_MUSIC.study;
  if (c.victory) return STAR_MUSIC.victory;
  if (c.boss) return chapter === 11 ? STAR_MUSIC.finalBoss : STAR_BOSS_MUSIC[tier];
  if (c.battle) return STAR_BATTLE_MUSIC[tier];
  if (c.sky) return STAR_MUSIC.sky;
  if (c.camp) return STAR_MUSIC.camp;
  return c.room >= 8 ? STAR_DUNGEON_MUSIC[chapter] : STAR_REGION_MUSIC[chapter];
}
