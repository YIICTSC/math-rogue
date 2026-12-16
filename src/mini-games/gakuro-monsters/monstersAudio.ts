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

function playback(track: Track): Selection {
  if (track.startsWith('field:')) return fieldMusic[track.slice(6) as Region]
  return { type: track as ClassicTrack, options: classicElementary }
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
const owners = new Map<symbol, Track>()
let scope: ReturnType<typeof audioService.acquireBgmScene> | undefined
let current: Track | undefined
let queued = false
let activeCue: Cue | undefined

function silenceCue() {
  if (activeCue) audioService.stopQuizShowSound(sounds[activeCue])
  activeCue = undefined
}

function sync() {
  const track = [...owners.values()].at(-1)
  if (track === current) return
  silenceCue()
  current = track
  if (!track) {
    scope?.()
    scope = undefined
  } else if (scope) {
    const next = playback(track)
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
export function openMonstersAudio(track: Track) {
  const owner = Symbol('monsters')
  const visible = () => [...owners.keys()].at(-1) === owner
  silenceCue()
  owners.set(owner, track)
  sync()
  return {
    update(next: Track) {
      if (!owners.has(owner)) return
      owners.set(owner, next)
      sync()
    },
    cue(cue: Cue) {
      if (!visible()) return
      const inScene = cue === 'netCaught' ? current === 'map' || current === 'rest' || !!current?.startsWith('field:')
        : cue === 'captured' ? current === 'reward' : current === 'math'
      if (!inScene) return
      silenceCue()
      const channel = audioService.getRhythmAudioState()
      if (!channel.active || !channel.sfxVolume) return
      activeCue = cue
      audioService.playQuizShowSound(sounds[cue], 'mp3')
    },
    close() {
      if (visible()) silenceCue()
      if (owners.delete(owner)) sync()
    },
  }
}

// Use once at the game boundary. Trigger optional feedback only for explicit
// actions, never by replaying a save or observing a page during render.
export function useMonstersAudio(screen: Screen) {
  const ref = useRef<ReturnType<typeof openMonstersAudio> | null>(null)
  const track = monstersTrack(screen)
  useLayoutEffect(() => {
    if (ref.current) ref.current.update(track)
    else ref.current = openMonstersAudio(track)
  }, [track])
  useLayoutEffect(() => () => {
    ref.current?.close()
    ref.current = null
  }, [])
  return useCallback((cue: Cue) => ref.current?.cue(cue), [])
}
