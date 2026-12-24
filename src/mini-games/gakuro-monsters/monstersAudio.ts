import { useCallback, useLayoutEffect, useRef } from 'react'
import { audioService, type BgmPlaybackOptions } from '../../services/audioService'
import type { Battle, DielTime, Region, Save } from './biology'

type Screen = {
  page: string
  region?: Region
  time?: DielTime
  study?: boolean
  battle?: Partial<Pick<Battle, 'school' | 'cup' | 'tower' | 'outcome' | 'rival' | 'trial'>> | null
}

const classicElementary = { mode: 'OLD', theme: 'elementary' } as const
type MusicType = Parameters<typeof audioService.playBGM>[0]
type Selection = { type: MusicType; options: BgmPlaybackOptions }
const fieldMusic = {
  school: { type: 'school_psyche', options: classicElementary },
  forest: { type: 'map', options: { mode: 'NEW', theme: 'magic-female' } },
  water: { type: 'map', options: { mode: 'NEW', theme: 'star-tide' } },
  mine: { type: 'dungeon_music', options: classicElementary },
  city: { type: 'map', options: { mode: 'NEW', theme: 'high-school' } },
  volcano: { type: 'map', options: { mode: 'OLD', theme: 'magic-male' } },
  snow: { type: 'rest', options: { mode: 'OLD', theme: 'magic-female' } },
  stars: { type: 'star_tide_sky', options: { mode: 'NEW', theme: 'star-tide' } },
  dragon: { type: 'dungeon_roof', options: classicElementary },
} as const satisfies Record<Region, Selection>
type FieldTrack = `field:${Region}`
type ClassicTrack = 'menu' | 'map' | 'rest' | 'shop' | 'dungeon_science' | 'dungeon_library' | 'event' |
  'math' | 'battle' | 'mid_boss' | 'boss' | 'final_boss' | 'reward' | 'victory' | 'game_over'
type Track = ClassicTrack | FieldTrack

// Only the global NEW choice selects the dedicated score. The existing
// per-region and elementary archive choices stay the exact fallback.
export type MonstersAceCue =
  | '01-title' | '02-field' | '03-battle' | '04-rival' | '05-school'
  | '06-forest' | '07-water' | '08-mine' | '09-city' | '10-volcano'
  | '11-snow' | '12-stars' | '13-dragon' | '14-forest-night' | '15-lab'
  | '16-school-cup' | '17-shop' | '18-study' | '19-boss' | '20-final-boss'
  | '21-capture' | '22-victory' | '23-defeat' | '24-ending'
const fieldScore = {
  school: '05-school', forest: '06-forest', water: '07-water', mine: '08-mine',
  city: '09-city', volcano: '10-volcano', snow: '11-snow', stars: '12-stars', dragon: '13-dragon',
} as const satisfies Record<Region, MonstersAceCue>
type Score = { track: Track; ace?: MonstersAceCue }
function playback({ track, ace }: Score): Selection {
  const legacy = track.startsWith('field:') ? fieldMusic[track.slice(6) as Region]
    : { type: track as ClassicTrack, options: classicElementary }
  return ace ? { ...legacy, options: { ...legacy.options, newModeAsset: `bgm-new/monsters/ace/${ace}.mp3` } } : legacy
}

// Study is an overlay, not a page. Each regional bed persists in its
// notebook, observation, capture and route screens. No sound-only clues.
export function monstersTrack({ page, region, time, study, battle }: Screen): Track {
  if (study) return 'math'
  switch (page) {
    case 'title': case 'onlineBattle': case 'intro': case 'confirm': return 'menu'
    case 'shop': return 'shop'
    case 'lab': case 'workshop': return 'dungeon_science'
    case 'classroom': return 'dungeon_library'
    case 'school': case 'cup': return 'event'
    case 'ending': return 'victory'
    case 'battle':
      if (battle?.cup?.round === 7) return 'final_boss'
      if (battle?.tower?.floor === 5 || battle?.trial || battle?.school?.toLowerCase().endsWith('captain')) return 'boss'
      if (battle?.rival || battle?.school === 'rival' || battle?.cup) return 'mid_boss'
      return 'battle'
    case 'result':
      if (battle?.outcome === 'victory' || battle?.outcome === 'caught') return 'reward'
      if (battle?.outcome === 'defeat') return 'game_over'
      break
  }
  if (!region) return 'menu'
  return region === 'forest' && time === 'night' ? 'rest' : `field:${region}`
}

// The travel map has no single habitat, so its NEW theme is the shared field
// cue. The old regional bed remains continuous there. Observation, journal,
// and aiming retain the regional cue (including the forest at night).
export function monstersAceCue(screen: Screen): MonstersAceCue {
  const track = monstersTrack(screen)
  if (screen.study) return '18-study'
  if (screen.page === 'route') return '02-field'
  if (screen.page === 'ending') return '24-ending'
  if (screen.page === 'result') {
    if (screen.battle?.outcome === 'caught') return '21-capture'
    if (screen.battle?.outcome === 'victory') return '22-victory'
    if (screen.battle?.outcome === 'defeat') return '23-defeat'
  }
  if (screen.page === 'battle') {
    if (track === 'final_boss') return '20-final-boss'
    if (track === 'boss') return '19-boss'
    if (screen.battle?.cup) return '16-school-cup'
    if (track === 'mid_boss') return '04-rival'
    return '03-battle'
  }
  switch (track) {
    case 'menu': return '01-title'
    case 'shop': return '17-shop'
    case 'dungeon_science': case 'dungeon_library': return '15-lab'
    case 'event': return '16-school-cup'
    case 'math': return '18-study'
    case 'rest': return '14-forest-night'
  }
  return screen.region ? fieldScore[screen.region] : '02-field'
}

const sounds = { captured: 'reveal', netCaught: 'reveal', correct: 'correct', incorrect: 'incorrect' } as const
type Cue = keyof typeof sounds

// A transient receipt, never rebuilt from a save or from seeing the result page.
// Count the whole roster: the seventh friend goes to the reserve, not the squad.
export function captureReceipt(before: Save, after: Save, battle: Battle, saved: boolean) {
  if (!saved || battle.outcome !== 'caught' || after.roster.length !== before.roster.length + 1 ||
      after.roster.at(-1)?.id !== battle.id) return null
  let claimed = false
  return (shown: Battle | null, snapshot: Save | null, page: 'net' | 'result') => {
    if (claimed || shown !== battle || snapshot !== after || page !== (battle.sweep ? 'net' : 'result')) return
    claimed = true
    return page === 'net' ? 'netCaught' as const : 'captured' as const
  }
}

// One service scope even if React overlaps two instances. Multiple scopes could
// snapshot one another and restore a game track instead of the original host.
const owners = new Map<symbol, Score>()
let scope: ReturnType<typeof audioService.acquireBgmScene> | undefined
let current: Score | undefined
let unsubscribeSettings: (() => void) | undefined
let queued = false
let activeCue: Cue | undefined

function silenceCue() {
  if (activeCue) audioService.stopQuizShowSound(sounds[activeCue])
  activeCue = undefined
}

function sync() {
  const requested = [...owners.values()].at(-1)
  const nextScore = requested && {
    track: requested.track,
    // While OLD/STUDY (or the legacy oscillator setting) is selected, a
    // semantic-only cue change must not restart the existing regional bed.
    ace: audioService.getBgmMode() === 'NEW' ? requested.ace : undefined,
  }
  if (nextScore?.track === current?.track && nextScore?.ace === current?.ace) return
  if (nextScore?.track !== current?.track) silenceCue()
  current = nextScore
  if (!nextScore) {
    scope?.()
    scope = undefined
  } else if (scope) {
    const next = playback(nextScore)
    scope.update(next.type, next.options)
  } else if (!queued) {
    // Coalesce the StrictMode setup/cleanup probe. An immediate exit cancels
    // the request, while an already playing scope is always released inline.
    queued = true
    queueMicrotask(() => {
      queued = false
      if (current) {
        const next = playback(current)
        scope = audioService.acquireBgmScene(next.type, next.options, 25)
      }
    })
  }
}

// All owners share the game's one slot. A stale owner cannot steal it back,
// play feedback after unmount, or release a later instance's music.
export function openMonstersAudio(track: Track, ace?: MonstersAceCue) {
  const owner = Symbol('monsters')
  const visible = () => [...owners.keys()].at(-1) === owner
  silenceCue()
  owners.set(owner, { track, ace })
  // The existing global audio-settings notifier fires on every mode switch,
  // even OLD <-> NEW. Subscribe only while Monsters owns a scene. Volume or
  // mute notifications leave the selected score untouched.
  unsubscribeSettings ??= audioService.subscribeNativePocketAudioSettings(sync)
  sync()
  return {
    update(next: Track, nextAce?: MonstersAceCue) {
      if (!owners.has(owner)) return
      owners.set(owner, { track: next, ace: nextAce })
      sync()
    },
    cue(cue: Cue) {
      if (!visible()) return
      const track = current?.track
      const inScene = cue === 'netCaught' ? track === 'map' || track === 'rest' || !!track?.startsWith('field:')
        : cue === 'captured' ? track === 'reward' : track === 'math'
      if (!inScene) return
      silenceCue()
      const channel = audioService.getRhythmAudioState()
      if (!channel.active || !channel.sfxVolume) return
      activeCue = cue
      audioService.playQuizShowSound(sounds[cue], 'mp3')
    },
    close() {
      if (visible()) silenceCue()
      if (owners.delete(owner)) {
        if (owners.size === 0) {
          unsubscribeSettings?.()
          unsubscribeSettings = undefined
        }
        sync()
      }
    },
  }
}

// Use once at the game boundary. Trigger optional feedback only for explicit
// actions, never by replaying a save or observing a page during render.
export function useMonstersAudio(screen: Screen) {
  const ref = useRef<ReturnType<typeof openMonstersAudio> | null>(null)
  const track = monstersTrack(screen)
  const ace = monstersAceCue(screen)
  useLayoutEffect(() => {
    if (ref.current) ref.current.update(track, ace)
    else ref.current = openMonstersAudio(track, ace)
  }, [track, ace])
  useLayoutEffect(() => () => {
    ref.current?.close()
    ref.current = null
  }, [])
  return useCallback((cue: Cue) => ref.current?.cue(cue), [])
}
