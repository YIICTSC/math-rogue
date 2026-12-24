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
const { monstersTrack: track, monstersAceCue: ace, openMonstersAudio: open, captureReceipt } =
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


// Every dedicated cue has a real screen / saved-state transition through the
// same resolver used by useMonstersAudio, not a playback-only filename table.
const dedicatedCases = [
  [{page:'title'}, 'menu', '01-title'],
  [{page:'route', region:'school'}, 'school_psyche', '02-field'],
  [{page:'battle', battle:{}}, 'battle', '03-battle'],
  [{page:'battle', battle:{school:'rival'}}, 'mid_boss', '04-rival'],
  [{page:'field', region:'school'}, 'school_psyche', '05-school'],
  [{page:'field', region:'forest', time:'day'}, 'map', '06-forest'],
  [{page:'field', region:'water'}, 'map', '07-water'],
  [{page:'field', region:'mine'}, 'dungeon_music', '08-mine'],
  [{page:'field', region:'city'}, 'map', '09-city'],
  [{page:'field', region:'volcano'}, 'map', '10-volcano'],
  [{page:'field', region:'snow'}, 'rest', '11-snow'],
  [{page:'field', region:'stars'}, 'star_tide_sky', '12-stars'],
  [{page:'field', region:'dragon'}, 'dungeon_roof', '13-dragon'],
  [{page:'field', region:'forest', time:'night'}, 'rest', '14-forest-night'],
  [{page:'lab', region:'school'}, 'dungeon_science', '15-lab'],
  [{page:'cup', region:'school'}, 'event', '16-school-cup'],
  [{page:'shop', region:'school'}, 'shop', '17-shop'],
  [{page:'quiz', study:true, battle:{cup:{round:7}}}, 'math', '18-study'],
  [{page:'battle', battle:{tower:{floor:5}}}, 'boss', '19-boss'],
  [{page:'battle', battle:{cup:{round:7}}}, 'final_boss', '20-final-boss'],
  [{page:'result',battle:{outcome:'caught'}}, 'reward', '21-capture'],
  [{page:'result',battle:{outcome:'victory'}}, 'reward', '22-victory'],
  [{page:'result',battle:{outcome:'defeat'}}, 'game_over', '23-defeat'],
  [{page:'ending'}, 'victory', '24-ending'],
]
test('dedicated NEW scope resolves all 24 distinct cues from game state', async () => {
  audio.setBgmMode('NEW')
  const before = settings()
  const listeners = audio.nativePocketSettingsListeners.size
  const visit = open(track(dedicatedCases[0][0]), ace(dedicatedCases[0][0]))
  try {
    const ids = new Set()
    for (const [screen, type, expected] of dedicatedCases) {
      assert.equal(ace(screen), expected)
      ids.add(ace(screen))
      visit.update(track(screen), ace(screen))
      await tick()
      music(type, '/bgm-new/monsters/ace/' + expected + '.mp3')
      assert.equal(audio.getCurrentBgmPlayback().options.newModeAsset, 'bgm-new/monsters/ace/' + expected + '.mp3')
      assert.equal(audio.nativePocketSettingsListeners.size, listeners + 1)
    }
    assert.equal(ids.size, 24)
    assert.deepEqual(settings(), before)
    for (const page of ['observe','net','journal','dex','diel','watchlife']) {
      assert.equal(ace({page,region:'forest',time:'night'}), '14-forest-night')
    }
    assert.equal(ace({page:'battle',battle:{cup:{round:3}}}), '16-school-cup')
    assert.equal(ace({page:'battle',battle:{school:'waterCaptain'}}), '19-boss')
    assert.equal(ace({page:'battle',battle:{trial:{}}}), '19-boss')
    assert.equal(ace({page:'battle',battle:{rival:true}}), '04-rival')
    assert.equal(ace({page:'result',region:'forest',time:'night',battle:{outcome:'escape'}}), '14-forest-night')
  } finally { visit.close() }
  await tick()
  assert.equal(audio.nativePocketSettingsListeners.size, listeners)
})

test('OLD regional and reward continuity; switching global modes refreshes the current NEW cue only', async () => {
  audio.setBgmMode('OLD')
  const field={page:'field',region:'forest',time:'day'}, route={...field,page:'route'}
  const caught={page:'result',battle:{outcome:'caught'}}, victory={page:'result',battle:{outcome:'victory'}}
  const night={...field,time:'night'}
  const study={page:'quiz',study:true}
  const listeners=audio.nativePocketSettingsListeners.size
  const visit=open(track(field),ace(field))
  const change=async screen => { visit.update(track(screen),ace(screen)); await tick() }
  try {
    await tick()
    music('map','/bgm-new/magic-female/map.mp3')
    let source=audio.currentSource
    let start=requests.length
    await change(route)
    assert.equal(audio.currentSource,source,'OLD map is not restarted by semantic cue change')
    assert.equal(requests.length,start)
    assert.equal(audio.getCurrentBgmPlayback().options.newModeAsset,undefined)
    audio.setBgmMode('NEW')
    await tick()
    music('map','/bgm-new/monsters/ace/02-field.mp3')
    source=audio.currentSource
    audio.setBgmVolume(.57)
    audio.setSfxVolume(.19)
    assert.equal(audio.currentSource,source,'volume notifications never restart the dedicated track')
    await change(field)
    music('map','/bgm-new/monsters/ace/06-forest.mp3')
    source=audio.currentSource
    await change({...field,page:'journal'})
    assert.equal(audio.currentSource,source,'NEW journal preserves the regional track')
    audio.setBgmMode('OLD')
    await tick()
    music('map','/bgm-new/magic-female/map.mp3')
    await change(caught)
    music('reward')
    source=audio.currentSource
    start=requests.length
    await change(victory)
    assert.equal(audio.currentSource,source,'OLD capture/victory keep the single stock reward bed')
    assert.equal(requests.length,start)
    audio.setBgmMode('NEW')
    await tick()
    music('reward','/bgm-new/monsters/ace/22-victory.mp3')
    audio.setBgmMode('STUDY')
    await tick()
    assert.equal([...running].filter(s=>s.loop).length,0)
    await change(night)
    await change(study)
    await tick()
    assert.equal([...running].filter(s=>s.loop).length,0)
    assert.equal(audio.getCurrentBgmPlayback().options.newModeAsset,undefined)
    audio.setBgmMode('NEW')
    await tick()
    music('math','/bgm-new/monsters/ace/18-study.mp3')
    audio.setBgmMode('OSCILLATOR')
    await tick()
    music('math')
    assert.equal(audio.getCurrentBgmPlayback().options.newModeAsset,undefined)
    audio.setBgmMode('NEW')
    await tick()
    music('math','/bgm-new/monsters/ace/18-study.mp3')
  } finally { visit.close() }
  await tick()
  assert.equal(audio.nativePocketSettingsListeners.size,listeners)
})

test('all nine OLD route overlays retain the actual legacy track with the dedicated resolver active', async () => {
  audio.setBgmMode('OLD')
  const original=settings()
  const fields=[
    ['school','school_psyche','/bgm/school_psyche.mp3'],
    ['forest','map','/bgm-new/magic-female/map.mp3'],
    ['water','map','/bgm-new/star-tide/map.mp3'],
    ['mine','dungeon_music','/bgm/dungeon_music.mp3'],
    ['city','map','/bgm-new/high-school/map.mp3'],
    ['volcano','map','/bgm/magic-male/map.mp3'],
    ['snow','rest','/bgm/magic-female/rest.mp3'],
    ['stars','star_tide_sky','/bgm-new/star-tide/star_tide_sky.mp3'],
    ['dragon','dungeon_roof','/bgm/dungeon_roof.mp3'],
    ['forest','rest','/bgm/rest.mp3','night'],
  ]
  const first={page:'field',region:'school'}
  const visit=open(track(first),ace(first))
  const start=requests.length
  try{
    for(const [region,type,filename,time] of fields){
      const field={page:'field',region,time}
      visit.update(track(field),ace(field))
      await tick()
      music(type,filename)
      const source=audio.currentSource,n=requests.length
      assert.equal(audio.getCurrentBgmPlayback().options.newModeAsset,undefined)
      for(const page of ['route','journal','observe','net','dex','field']){
        const scene={...field,page}
        visit.update(track(scene),ace(scene))
        await tick()
        assert.equal(audio.currentSource,source,'continuous legacy bed '+region+' '+page)
        assert.equal(requests.length,n,'no repeat load '+region+' '+page)
      }
    }
    assert(!requests.slice(start).some(url=>url.includes('/monsters/ace/')))
    assert.deepEqual(settings(),original)
  }finally{visit.close()}
})

test('overlapping semantic owners retain a single setting listener and the visible new cue', async () => {
  audio.setBgmMode('NEW')
  const count=audio.nativePocketSettingsListeners.size
  const forest={page:'field',region:'forest'}, water={page:'field',region:'water'}
  const a=open(track(forest),ace(forest)),b=open(track(water),ace(water))
  try{
    await tick()
    music('map','/bgm-new/monsters/ace/07-water.mp3')
    assert.equal(audio.nativePocketSettingsListeners.size,count+1)
    a.update(track({page:'ending'}),ace({page:'ending'}));await tick()
    music('map','/bgm-new/monsters/ace/07-water.mp3')
    audio.setBgmMode('OLD');await tick()
    music('map','/bgm-new/star-tide/map.mp3')
    audio.setBgmMode('NEW');await tick()
    music('map','/bgm-new/monsters/ace/07-water.mp3')
    a.close();await tick()
    music('map','/bgm-new/monsters/ace/07-water.mp3')
  } finally { a.close();b.close() }
  await tick()
  assert.equal(audio.nativePocketSettingsListeners.size,count)
})


test('actual monster encounters, settled capture/victory/defeat and championship state choose the intended cues', async () => {
  const bio=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/biology.ts')
  const quiz=await server.ssrLoadModule('/src/mini-games/gakuro-monsters/postBattleQuiz.ts')
  const started=bio.start('ember')
  const normal=bio.encounter(started,'silk')
  assert.equal(ace({page:'battle',battle:normal}), '03-battle')
  const captain=bio.encounter(started,'wing','captain')
  assert.equal(ace({page:'battle',battle:captain}), '19-boss')
  const qualified=bio.start('ember')
  for(const id of ['silk','leaf','glint','spore','ripple','reed','mole','geode','spark','coil','spring','cinder','fluff','floe','wisp','veil','scale','fang'])bio.observe(qualified,id,true)
  Object.assign(qualified,{dew:true,gates:true,cave:true,circuit:true,thermal:true,ice:true,runes:true,relic:true,
    wins:['member','captain','waterMember','waterCaptain','mineMember','mineCaptain','cityMember','cityCaptain','volcanoMember','volcanoCaptain','snowMember','snowCaptain','starsMember','starsCaptain','dragonMember','dragonCaptain']})
  assert(bio.valid(qualified)&&bio.eligible(qualified))
  const rival=bio.startRival(qualified,'mio')
  assert(rival?.rival);assert.equal(ace({page:'battle',battle:rival}), '04-rival')
  const earlyCup=bio.startCup(qualified)
  assert.equal(earlyCup?.cup?.round,0);assert.equal(ace({page:'battle',battle:earlyCup}), '16-school-cup')
  const last=structuredClone(qualified);last.cup=7;assert(bio.valid(last))
  const final=bio.startCup(last)
  assert.equal(final?.cup?.round,7);assert.equal(ace({page:'battle',battle:final}), '20-final-boss')
  // A real loss against the champion; no fake result page or direct outcome edit.
  for(let i=0;i<120&&!final.outcome;i++)bio.endTurn(last,final)
  assert.equal(final.outcome,'defeat')
  const lost=structuredClone(last);bio.settle(lost,final)
  assert.equal(quiz.battleExperience(last,lost).length,0)
  assert.equal(ace({page:'result',battle:final}), '23-defeat')
  // A genuine field capture resolved by the game engine and its normal receipt.
  const survey=bio.start('ember');bio.observe(survey,'silk',true)
  const caught=bio.swingNet(survey,'silk',1,1,0,'bug',0)
  assert.equal(caught?.outcome,'caught')
  const withFriend=structuredClone(survey);bio.settle(withFriend,caught)
  assert.equal(withFriend.roster.length,survey.roster.length+1)
  assert(captureReceipt(survey,withFriend,caught,true))
  assert.equal(ace({page:'result',region:'school',battle:caught}), '21-capture')
  // An ordinary played hand, then the real post-battle XP settlement.
  const trained=bio.start('ember');Object.assign(trained.roster[0],{xp:30,battleWins:2,bond:2})
  assert(bio.valid(trained))
  const duel=bio.encounter(trained,'silk')
  for(let i=0;i<90&&!duel.outcome;i++){
    const ally=bio.ally(duel)
    const index=ally.hand.findIndex((n,k)=>bio.cost(ally.cards[n],duel)<=duel.energy&&bio.preview(trained,duel,k).attack)
    if(index===-1)bio.endTurn(trained,duel)
    else bio.playCard(trained,duel,index)
  }
  assert.equal(duel.outcome,'victory')
  const after=structuredClone(trained);bio.settle(after,duel)
  assert(quiz.battleExperience(trained,after).length>0)
  assert.equal(ace({page:'quiz',study:true,battle:duel}), '18-study')
  assert.equal(ace({page:'result',battle:duel}), '22-victory')
  const champion=structuredClone(qualified);champion.cup=8;assert(bio.eligible(champion)&&bio.valid(champion))
  assert.equal(ace({page:'ending',region:champion.region}), '24-ending')
})
