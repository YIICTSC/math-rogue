import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const base = process.env.VOICE_AUDIT_TEST_ROOT ?? '.';
const read = path => readFileSync(`${base}/${path}`, 'utf8');
const ui = read('src/components/DebugMenuScreen.tsx');
const audio = read('src/services/audioService.ts');
const profiles = read('src/data/humanoidEnemyVoiceLines.ts');
assert.match(read('src/config/runtime.ts'), /DEBUG_FEATURES_ENABLED = import\.meta\.env\.VITE_ENABLE_DEBUG_FEATURES === 'true'/);
assert.match(read('src/App.tsx'), /DEBUG_FEATURES_ENABLED && gameState\.screen === GameScreen\.DEBUG_MENU && \(\s*<div[^>]*>\s*<DebugMenuScreen/);
const compile = (source, fileName) => {
  const result = ts.transpileModule(source, { fileName, reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } });
  assert.deepEqual(result.diagnostics, []);
  return result.outputText;
};
compile(ui, 'DebugMenuScreen.tsx');
compile(audio, 'audioService.ts');
const context = {
  exports: {},
  require: path => {
    assert.equal(path, './visualThemes');
    return { getThemedHumanoidEnemyVariant: target => ({ imageIndex: target.imageIndex }) };
  },
};
vm.runInNewContext(compile(profiles, 'humanoidEnemyVoiceLines.ts'), context);
const { HUMANOID_ENEMY_VOICE_PROFILES: normal, VACATION_HUMANOID_ENEMY_VOICE_PROFILES: vacation,
    getHumanoidEnemyVoiceProfile } = context.exports;
assert.equal(normal.length, 75);
assert.equal(vacation.length, 75);
let lastPlay;
const duration = audio.includes('getHumanoidEnemyVoiceDurationMs(profile, safeAction, maxDurationMs)')
  ? await import('../src/data/humanoidEnemyVoiceDuration.ts')
  : {};
const methodSrc = audio.slice(audio.indexOf('  public playHumanoidEnemyVoice('), audio.indexOf('  public async playMagicEventVoice('));
const methodsContext = {
  getHumanoidEnemyVoiceProfile, assetUrl: path => '/math-rogue/' + path,
  getHumanoidEnemyVoiceDurationMs: duration.getHumanoidEnemyVoiceDurationMs,
  observe: (...args) => { lastPlay = args; return Promise.resolve(true); },
};
const service = vm.runInNewContext(compile(`
  class Service {
    ctx = true;
    sfxGain = true;
    isMuted = false;
    sfxPlaybackGenerations = new Map();
    init() {}
    playVoiceFile(...args) { return observe(...args); }
    ${methodSrc}
  }
  new Service();
`, 'audio-methods.ts'), methodsContext);
const voiced = new Set();
for (const profile of [...normal, ...vacation]) {
  const mode = profile.voiceSet ?? 'standard';
  for (const action of ['spawn', 'attack', 'defense', 'skill', 'damage', 'defeat']) {
    assert.ok(profile.lines[action], `${mode}/${profile.id}/${action}`);
    assert.equal(await service.playHumanoidEnemyVoiceProfile(profile, action), true);
    const [key, urls, limit] = lastPlay;
    assert.equal(key, `enemy-voice-${mode}-${profile.theme}-${profile.id}-${action}`);
    const root = mode === 'vacation' ? 'enemy-voices-vacation' : 'enemy-voices';
    assert.equal(urls[0], `/math-rogue/sfx/${root}/${profile.theme}/${profile.id}/${action}.ogg`);
    assert.equal(limit, duration.getHumanoidEnemyVoiceDurationMs?.(profile, action, 2600)
      ?? (mode === 'vacation' ? 7500 : 2600));
    assert.ok(!voiced.has(urls[0]));
    voiced.add(urls[0]);
  }
}
assert.equal(voiced.size, 900);
for (const profile of normal) {
  assert.equal(await service.playHumanoidEnemyVoice(profile.theme, profile.name, 'spawn'), true);
  assert.match(lastPlay[1][0], /\/enemy-voices\//);
}
service.isMuted = true;
lastPlay = null;
assert.equal(await service.playHumanoidEnemyVoiceProfile(vacation[0], 'spawn'), false);
assert.equal(lastPlay, null);
assert.match(ui, /enemyVoiceAuditMode === 'vacation' \? VACATION_HUMANOID_ENEMY_VOICE_PROFILES : HUMANOID_ENEMY_VOICE_PROFILES/);
assert.match(ui, /\[enemyVoiceAuditMode, enemyVoiceAuditTheme\]/);
assert.match(ui, /enemyVoiceGenderOverrides\[enemyVoiceAuditKey\(profile\)\]/);
assert.match(ui, /profile\.voiceSet \?\? 'standard'}:\$\{profile\.theme}:\$\{profile\.id}/);
assert.match(ui, /speakerId\\tstatus\\tvoiceSet/);
assert.match(ui, /playHumanoidEnemyVoiceProfile\(profile, action\.key\)/);
assert.match(ui, /profile\.theme, 'idle', 'VACATION'/);
assert.match(ui, /activeTab === 'ENEMY_VOICE_AUDIT'/);
console.log('Debug enemy voice audit: 75 Standard + 75 Vacation profiles, 900 exact OGG routes, 75 normal fallbacks and mute verified.');
