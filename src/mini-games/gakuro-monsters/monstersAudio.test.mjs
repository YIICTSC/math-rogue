// node --test src/mini-games/gakuro-monsters/monstersAudio.test.mjs
import assert from 'node:assert/strict'
import { after, afterEach, test } from 'node:test'
import { createServer } from 'vite'

// Real shared service; only the device, file transport and decoder are simulated.
// Keep the exercise independent of the app router, speakers and a user's save.
const server = await createServer({
  configFile: false, appType: 'custom', logLevel: 'silent',
  server: { middlewareMode: true, watch: null, hmr: false },
  optimizeDeps: { noDiscovery: true },
  define: { 'import.meta.env.VITE_WEB_PERFORMANCE_MODE': '"false"', 'import.meta.env.VITE_APP_PLATFORM': '"web"' },
})
const { audioService: audio } = await server.ssrLoadModule('/src/services/audioService.ts')
const { monstersTrack: track, openMonstersAudio: open, captureReceipt } =
  await server.ssrLoadModule('/src/mini-games/gakuro-monsters/monstersAudio.ts')

const running = new Set()
const requests = []
const tick = () => new Promise(resolve => setImmediate(resolve))
let decoding
const bus = () => ({ connect() {}, gain: { cancelScheduledValues() {}, setTargetAtTime() {} } })
class Context {
  state = 'running'
  currentTime = 0
  sampleRate = 8000
  addEventListener() {}
  createGain = bus
  createDelay() { return { ...bus(), delayTime: {} } }
  createBiquadFilter() { return { ...bus(), frequency: {} } }
  createBuffer(_channels, length) { return { length, getChannelData: () => [] } }
  async decodeAudioData(path) { if (decoding) await decoding; return { path, duration: 60 } }
  createBufferSource() {
    return {
      connect() {}, disconnect() {},
      start() {
        // resumeGameAudio primes a suspended device with a one-sample silent buffer.
        running.add(this)
        if (this.buffer.length === 1) queueMicrotask(() => { running.delete(this); this.onended?.() })
      },
      stop(at) { if (!at) running.delete(this) },
    }
  }
  async suspend() { this.state = 'suspended' }
  async resume() { this.state = 'running' }
}
const originalFetch = globalThis.fetch
globalThis.window = { AudioContext: Context }
globalThis.fetch = async path => {
  requests.push(path)
  return { ok: true, arrayBuffer: async () => path }
}
after(async () => {
  delete globalThis.window
  globalThis.fetch = originalFetch
  await server.close()
})

function idle() {
  assert.equal(audio.getCurrentBgmPlayback(), null)
  assert.equal(running.size, 0)
  assert.equal(audio.bgmScenes.size, 0)
  assert.equal(audio.timerID, null)
  assert.equal(audio.activeBgmHtmlAudios.size + audio.activeHtmlSfx.size + audio.activeSfxSources.size, 0)
}
function music(type, filename = '/bgm/' + type + '.mp3') {
  assert.equal(audio.getCurrentBgmType(), type)
  assert.equal(audio.bgmScenes.size, 1)
  assert.equal([...running].filter(s => s.loop).length, 1)
  assert.ok([...running].some(s => s.loop && new URL(s.buffer.path, 'https://local.test/').pathname.endsWith(filename)))
}
function settings() {
  return [audio.getBgmMode(), audio.getBgmTheme(), audio.getBgmVolume(), audio.getSfxVolume(), audio.getVoiceVolume()]
}
afterEach(async () => {
  await tick()
  idle()
  audio.setBgmMode('NEW')
})

test('resolve screens including study over a duel and a night field', () => {
  const scene = { page: 'field', region: 'forest', time: 'night' }
  for (const page of ['field', 'diel', 'watchlife', 'net', 'journal', 'dex', 'observe', 'route']) {
    assert.equal(track({ ...scene, page }), 'rest')
  }
  assert.equal(track({ ...scene, time: 'day' }), 'field:forest')
  assert.equal(track({ page: 'battle', battle: { school: 'waterCaptain' } }), 'boss')
  assert.equal(track({ page: 'battle', battle: { school: 'captain' } }), 'boss')
  assert.equal(track({ page: 'battle', battle: { school: 'member' } }), 'battle')
  assert.equal(track({ page: 'battle', battle: { cup: { round: 7 } } }), 'final_boss')
  assert.equal(track({ page: 'battle', battle: { tower: { floor: 5 } }, study: true }), 'math')
  assert.equal(track({ page: 'result', battle: { outcome: 'caught' } }), 'reward')
  assert.equal(track({ ...scene, page: 'result', battle: { outcome: 'escape' } }), 'rest')
})

test('StrictMode probe, overlapping owners, back and late callbacks never reacquire a stale scene', async () => {
  const count = requests.length
  const probe = open('menu')
  probe.close()
  await tick()
  assert.equal(requests.length, count)
  idle()
  const a = open('map')
  const b = open('rest')
  await tick()
  music('rest')
  a.update('boss')
  b.update('rest')
  await tick()
  assert.equal(requests.length, count + 1)
  b.close()
  await tick()
  music('boss')
  const c = open('math')
  a.close()
  await tick()
  music('math')
  c.close()
  c.update('menu')
  a.cue('correct')
  c.close()
  idle()
})

test('late decode cannot restart a scene after returning to the silent game list', async () => {
  let resume
  decoding = new Promise(resolve => { resume = resolve })
  const count = requests.length
  const visit = open('battle')
  await tick()
  visit.update('shop')
  await tick()
  assert.equal(requests.length, count + 2)
  assert.equal(running.size, 0)
  visit.close()
  idle()
  resume()
  decoding = undefined
  await tick()
  idle()
})

test('study round trip restores previous game and host tracks; channels are not reset', async () => {
  audio.setBgmMode('OLD')
  await audio.setBgmTheme('magic')
  audio.setBgmVolume(.43)
  audio.setSfxVolume(.26)
  audio.setVoiceVolume(.78)
  const before = settings()
  await audio.playBGM('event', false, { theme: 'elementary' })
  const host = audio.getCurrentBgmPlayback()
  const visit = open('battle')
  await tick()
  music('battle')
  assert.ok(audio.currentSource.buffer.path.includes('bgm/battle.mp3'))
  visit.update('math')
  await tick()
  music('math')
  assert.deepEqual(settings(), before)
  visit.update('battle')
  await tick()
  music('battle')
  visit.close()
  await tick()
  assert.deepEqual(audio.getCurrentBgmPlayback(), host)
  assert.deepEqual(settings(), before)
  assert.equal(running.size, 1)
  audio.stopBGM() // the test host, not the game, owns the restored track
})

test('Monsters study opts in to bundled MP3 on both cold playback paths', async () => {
  audio.setBgmMode('STUDY')
  const origOpus = audio.supportsWebOpusAudio
  const html = audio.playHtmlSfx
  const origPaths = audio.getSfxPlaybackPaths
  const paths = []
  // Model an Opus browser while the surrounding suite runs in native mode.
  audio.supportsWebOpusAudio = () => true
  audio.getSfxPlaybackPaths = name => [`/web-audio/sfx/${name}.ogg`, `/sfx/${name}.mp3`]
  audio.playHtmlSfx = async (_, urls) => { paths.push(urls); return true }
  const visit = open('math')
  try {
    await tick()
    const start = requests.length
    for (const cue of ['correct', 'incorrect']) {
      visit.cue(cue)
      await tick()
      assert.equal(paths.at(-1).length, 1)
      assert.ok(paths.at(-1)[0].endsWith('/sfx/quiz-show/' + cue + '.mp3'))
      assert.equal(requests.at(-1), paths.at(-1)[0])
    }
    assert.equal(paths.length, 2)
    assert.equal(requests.length - start, 2)
    visit.close()
    visit.cue('correct')
    // The shared non-opt-in API must still use its original path order.
    delete audio.sfxBuffers['quiz-show/correct']
    audio.playQuizShowSound('correct')
    await tick()
    assert.equal(paths.length, 3)
    assert.equal(paths[2][0], '/web-audio/sfx/quiz-show/correct.ogg')
    assert.equal(requests.at(-1), paths[2][0])
    audio.stopQuizShowSound('correct')
    delete audio.sfxBuffers['quiz-show/correct']
    delete audio.sfxBuffers['quiz-show/incorrect']
  } finally {
    visit.close()
    audio.supportsWebOpusAudio = origOpus
    audio.getSfxPlaybackPaths = origPaths
    audio.playHtmlSfx = html
  }
})

test('a saved catch can be announced once at its own reveal, including a full squad', async () => {
  const bio = await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
  const before = bio.start('ember')
  bio.record(before, 'silk')
  for (let i = 0; i < 6; i++) {
    const battle = i === 2 ? bio.swingNet(before, 'silk', 1, 1, 0, 'basic', 0) : bio.encounter(before, 'silk')
    if (!i) battle.outcome = 'caught' // quick net
    else if (!battle.sweep) bio.castNet(before, battle, 0)
    const after = structuredClone(before)
    bio.settle(after, battle)
    const where = battle.sweep ? 'net' : 'result'
    const receipt = captureReceipt(before, after, battle, true)
    assert.ok(receipt)
    assert.equal(receipt(structuredClone(battle), after, where), undefined)
    assert.equal(receipt(battle, structuredClone(after), where), undefined)
    assert.equal(receipt(battle, after, battle.sweep ? 'result' : 'net'), undefined)
    assert.equal(receipt(battle, after, where), battle.sweep ? 'netCaught' : 'captured')
    assert.equal(receipt(battle, after, where), undefined)
    assert.equal(receipt(battle, after, 'result'), undefined)
    assert.equal(captureReceipt(before, after, battle, false), null)
    assert.equal(captureReceipt(before, before, battle, true), null)
    assert.equal(captureReceipt(before, after, { ...battle, id: 'leaf' }, true), null)
    for (const outcome of [undefined, 'escape', 'defeat', 'victory']) {
      assert.equal(captureReceipt(before, after, { ...battle, outcome }, true), null)
    }
    Object.assign(before, after)
  }
  assert.equal(before.squad.length, 6)
  assert.equal(before.roster.length, 7)
  assert.equal(before.squad.includes(6), false)
})

test('capture uses the same MP3 channel; superseding a reveal cancels delayed playback', async () => {
  audio.setBgmMode('STUDY')
  const origOpus = audio.supportsWebOpusAudio
  const html = audio.playHtmlSfx
  const sources = []
  let resolve
  audio.supportsWebOpusAudio = () => true
  audio.playHtmlSfx = (_, paths) => new Promise(done => {
    sources.push(paths)
    resolve = done
  })
  try {
    for (const scene of ['map', 'rest', 'reward']) {
      delete audio.sfxBuffers['quiz-show/reveal']
      const visit = open(scene)
      const aimed = scene !== 'reward'
      const cue = aimed ? 'netCaught' : 'captured'
      const n = sources.length
      visit.cue(aimed ? 'captured' : 'netCaught')
      audio.isMuted = true
      visit.cue(cue)
      audio.isMuted = false
      assert.equal(sources.length, n)
      visit.cue(cue)
      await tick()
      assert.equal(sources.length, n + 1)
      assert.equal(sources[n].length, 1)
      assert.ok(sources[n][0].endsWith('/sfx/quiz-show/reveal.mp3'))
      assert.equal(requests.at(-1), sources[n][0])
      if (scene === 'map') visit.update('reward')
      else visit.close()
      resolve(false)
      await tick()
      assert.equal(running.size, 0)
      visit.close()
      visit.cue(cue)
      const fresh = open(scene)
      assert.equal(running.size, 0)
      fresh.cue(cue)
      assert.equal(running.size, 1)
      fresh.close()
      idle()
    }
  } finally {
    audio.isMuted = false
    audio.supportsWebOpusAudio = origOpus
    audio.playHtmlSfx = html
  }
})

test('BGM none still permits scoped answer feedback; SFX off leaves BGM alone', async () => {
  audio.setBgmMode('STUDY')
  const before = settings()
  const visit = open('math')
  await tick()
  assert.equal(running.size, 0)
  await audio.preloadSfx(['quiz-show/correct', 'quiz-show/incorrect', 'quiz-show/reveal'])
  visit.cue('correct')
  visit.cue('incorrect')
  assert.equal(running.size, 1)
  assert.deepEqual(settings(), before)
  visit.update('map')
  assert.equal(running.size, 0)
  audio.setBgmMode('NEW')
  audio.setSfxVolume(0)
  visit.update('reward')
  await tick()
  visit.cue('captured')
  music('reward')
  assert.equal(running.size, 1)
  audio.setSfxVolume(.33)
  visit.cue('captured')
  assert.equal(running.size, 2)
  visit.close()
  idle()
  assert.equal(audio.getSfxVolume(), .33)
})

test('higher priority silence and a muted host remain owned by the host', async () => {
  const silence = audio.acquireBgmScene('menu', { mode: 'STUDY' }, 100)
  const visit = open('map')
  await tick()
  assert.equal(audio.getCurrentBgmType(), 'menu')
  assert.equal(running.size, 0)
  visit.close()
  assert.equal(audio.bgmScenes.size, 1)
  silence()
  idle()
  audio.setBgmMode('STUDY')
  const muted = open('math')
  await tick()
  assert.equal(running.size, 0)
  muted.close()
  assert.equal(audio.getBgmMode(), 'STUDY')
})

test('preserve the host pause state and restore only the last visible owner', async () => {
  await audio.playBGM('map', true, { theme: 'elementary' })
  await audio.pauseBGM()
  const host = audio.getCurrentBgmPlayback()
  assert.equal(host.paused, true)
  const a = open('map')
  await tick()
  const b = open('battle')
  await tick()
  music('battle')
  a.close()
  b.close()
  await tick()
  assert.deepEqual(audio.getCurrentBgmPlayback(), host)
  audio.stopBGM()
})

test('repeated entry and late handles leave no scenes or feedback behind', async () => {
  const before = settings()
  for (let i = 0; i < 24; i++) {
    const visit = open('map')
    await tick()
    visit.update('math')
    await tick()
    visit.cue('correct')
    const other = open('math')
    assert.equal(running.size, 1)
    visit.cue('incorrect')
    assert.equal(running.size, 1)
    visit.close()
    other.close()
    other.cue('incorrect')
    other.update('reward')
    await tick()
    idle()
  }
  assert.deepEqual(settings(), before)
})

test('old elementary is scoped for title, labs, battles, rewards and defeat', async () => {
  const cases = [
    [{ page: 'title' }, 'menu'], [{ page: 'shop' }, 'shop'],
    [{ page: 'lab' }, 'dungeon_science'], [{ page: 'classroom' }, 'dungeon_library'],
    [{ page: 'school' }, 'event'], [{ page: 'battle', battle: { school: 'rival' } }, 'mid_boss'],
    [{ page: 'battle', battle: { cup: { round: 4 } } }, 'mid_boss'],
    [{ page: 'battle', battle: { tower: { floor: 5 } } }, 'boss'],
    [{ page: 'battle', battle: { cup: { round: 7 } } }, 'final_boss'],
    [{ page: 'result', battle: { outcome: 'defeat' } }, 'game_over'],
    [{ page: 'ending' }, 'victory'],
  ]
  const before = settings()
  const visit = open(track(cases[0][0]))
  for (const [screen, type] of cases) {
    const selected = track(screen)
    assert.equal(selected, type)
    visit.update(selected)
    await tick()
    music(type)
  }
  assert.deepEqual(settings(), before)
  visit.close()
})

test('nine geographic soundtracks span the library, keep overlays continuous and respect BGM off', async () => {
  const fields = [
    ['school', 'school_psyche', '/bgm/school_psyche.mp3'],
    ['forest', 'map', '/bgm-new/magic-female/map.mp3'],
    ['water', 'map', '/bgm-new/star-tide/map.mp3'],
    ['mine', 'dungeon_music', '/bgm/dungeon_music.mp3'],
    ['city', 'map', '/bgm-new/high-school/map.mp3'],
    ['volcano', 'map', '/bgm/magic-male/map.mp3'],
    ['snow', 'rest', '/bgm/magic-female/rest.mp3'],
    ['stars', 'star_tide_sky', '/bgm-new/star-tide/star_tide_sky.mp3'],
    ['dragon', 'dungeon_roof', '/bgm/dungeon_roof.mp3'],
  ]
  audio.setBgmMode('OLD')
  const preferences = settings()
  const visit = open(track({ page: 'field', region: 'school' }))
  for (const [region, type, path] of fields) {
    const field = track({ page: 'field', region })
    visit.update(field)
    await tick()
    music(type, path)
    const source = audio.currentSource
    for (const page of ['journal', 'observe', 'net', 'route']) {
      visit.update(track({ page, region }))
      await tick()
      assert.equal(audio.currentSource, source)
    }
  }
  await audio.preloadSfx(['quiz-show/reveal'])
  visit.update(track({ page: 'net', region: 'water' }))
  await tick()
  visit.cue('netCaught')
  assert.equal(running.size, 2)
  assert.deepEqual(settings(), preferences)
  audio.setBgmMode('STUDY')
  await tick()
  assert.equal([...running].filter(source => source.loop).length, 0)
  visit.update(track({ page: 'field', region: 'stars' }))
  await tick()
  assert.equal([...running].filter(source => source.loop).length, 0)
  visit.close()
})
