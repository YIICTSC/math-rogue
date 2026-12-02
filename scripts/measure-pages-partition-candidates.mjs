import { readdirSync, statSync, readFileSync } from 'node:fs';
import { resolve, relative, sep, join } from 'node:path';
import assert from 'node:assert/strict';

// Measurement only. Never creates a deployable subset and never moves assets.
const root = resolve(process.argv[2] || 'dist');
const manifest = JSON.parse(readFileSync(join(root, 'web-asset-manifest.json'), 'utf8'));
const manifestPaths = new Map();
for (const pack of Object.values(manifest.packs)) {
  for (const file of pack.files) {
    assert(typeof file.path === 'string' && !manifestPaths.has(file.path), 'Duplicate or missing manifest path');
    manifestPaths.set(file.path, file.size);
  }
}
const classroomAudio = new Set('menu map school_psyche dungeon_gym dungeon_science dungeon_music dungeon_library dungeon_roof dungeon_boss battle boss mid_boss final_boss poker_shop poker_play survivor_metal paper_plane_setup paper_plane_battle paper_plane_vacation shop event rest reward math relic_select victory game_over'.split(' '));
const candidateGroups = {
  campaignCharacters: ['sprites/high-school/', 'sprites/magic/', 'sfx/magic-event-voices/', 'sfx/high-school-voices/', 'sfx/enemy-voices-vacation/'],
  optionalPresentations: ['sprites/endings/', 'sprites/endless-endings/', 'sprites/lantern-war/', 'sprites/dialogue/', 'sprites/point-exchange/', 'sfx/lantern-war/'],
  modeMedia: ['sprites/rpg/', 'sprites/dungeons', 'sprites/star-tide/', 'sprites/paper-plane/', 'sprites/kocho/', 'sprites/flight-school/', 'sprites/school-adventure/', 'sprites/go-home-dash/', 'sprites/academy-sports/', 'sprites/pixel-rpg/', 'sprites/sports-cutins/', 'models/', 'card-illustrations/', 'sfx/dungeons', 'sfx/paper-plane-voices/', 'sfx/kocho', 'sfx/star-tide/', 'sfx/flight-radio/', 'sfx/sports/'],
};
const title = new Set(['sprites/high-school/title-background.webp', 'sprites/magic/title-background.webp', 'sprites/learning-rogue-title-background.webp']);
const browserAudio = /^(web-audio\/)?bgm(?:-new)?\//;
const trialGroups = {
  speechDecor:['sfx/table-declarations/','sfx/poker-rivals/','sfx/protagonist-voice-audition/','sfx/academy-broadcast/','sfx/traditional-table-voices/','sfx/card-club-voices/','sfx/go-home-dash/'],
  animationAndSpeech:['sfx/technique-cuts/','sprites/ultimate-cutins/'],
  gameSceneArt:['sprites/backgrounds/mini-games/','sprites/mahjong/','sprites/shogi/','sprites/kocho-field/','sprites/after-school-poker/'],
  lateCampaignArt:['sprites/endless-bosses/','sprites/backgrounds/learning-rogue/endless-'],
};
const keepFromTrial = new Set([
  ...['chess','go','learning-tcg','mahjong','school-trpg','shogi','stone-glow'].map(n=>'sprites/backgrounds/mini-games/badges/'+n+'.png'),
  ...['high-school-caretaker','high-school-warrior','magic-minato','magic-rei'].map(n=>'sprites/after-school-poker/portraits/'+n+'.webp'),
  'sfx/traditional-table-voices/high-school-warrior/table-start.mp3',
]);
const keepFirstUse = /(^|\/)(icons?|logos?|pwa|menus?|selection|entrance|tutorial)([\/_.-]|$)/i;
const trial = {};
const observedProtection = {};
const summary = {};
const mismatch = [];
const seen = new Set();
const ext = /\.([^.\/]+)$/;
function group(path, b) {
  if (!manifestPaths.has(path)) return 'keptUnclassified';
  if (manifestPaths.get(path) !== b) {
    mismatch.push(path);
    return 'keptSizeMismatch';
  }
  if (title.has(path) || /\/(?:title(?:[-_][^\/]*)?|[^\/]*banner[^\/]*)\.[a-z0-9]+$/i.test(path)) return 'keptTitleAndBanners';
  if (browserAudio.test(path)) {
    const stem = path.split('/').at(-1).replace(ext, '');
    return classroomAudio.has(stem) ? 'keptClassroomTrack' : 'audioCandidate';
  }
  return Object.entries(candidateGroups).find(([, prefixes]) => prefixes.some(p => path.startsWith(p)))?.[0] || 'keptManifestOther';
}
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) { walk(full); continue; }
    assert(entry.isFile(), 'Expected regular file only: ' + full);
    const path = relative(root, full).split(sep).join('/');
    const b = statSync(full).size;
    seen.add(path);
    const g = group(path, b);
    const out = summary[g] ??= { bytes: 0, files: 0 };
    out.bytes += b;
    out.files++;
    if (keepFromTrial.has(path)) observedProtection[path] = b;
    if (g !== 'keptManifestOther' || keepFromTrial.has(path) || keepFirstUse.test(path)) continue;
    const name = Object.entries(trialGroups).find(([, prefixes])=>prefixes.some(p=>path.startsWith(p)))?.[0];
    if(name) {
      const t=trial[name]??={files:0,bytes:0};
      t.files++;
      t.bytes+=b;
    }
  }
}
walk(root);
const sum = groups => groups.reduce((n, name) => n + (summary[name]?.bytes ?? 0), 0);
const total = sum(Object.keys(summary));
const moveWithAllBgmRetained = sum(Object.keys(candidateGroups));
const furtherAudioCandidates = sum(['audioCandidate']);
const retainedIfAllBgmKept = total - moveWithAllBgmRetained;
const retainedIfNamedTracksKept = retainedIfAllBgmKept - furtherAudioCandidates;
const limit = 1_000_000_000, target = 850_000_000;
const outcome = retained => ({ retained, belowPublishedLimit: retained <= limit, belowTarget: retained <= target, gapToTarget: Math.max(0, retained - target) });
const missing = [...manifestPaths.keys()].filter(p => !seen.has(p));
console.log(JSON.stringify({
  audit: 'exact post-cleanup bytes; candidate scenarios are estimates, not a validated runtime partition',
  inputCommit: process.env.AUDIT_INPUT_SHA || null,
  manifestVersion: manifest.contentVersion,
  total, fileCount: seen.size, summary, limit, target,
  additionalReadOnlyTrial:{
    groups:trial,
    bytes:Object.values(trial).reduce((n,row)=>n+row.bytes,0),
    retainedScreensObservedProtection:observedProtection,
    expectedProtectionPaths:keepFromTrial.size,
    notice:'These paths only sized from exact dist. They were not moved or accepted for production.',
  },
  allBgmRetained: outcome(retainedIfAllBgmKept),
  namedClassroomBgmRetained: outcome(retainedIfNamedTracksKept),
  manifestMissingAfterCleanup: { count: missing.length, sample: missing.slice(0, 12) },
  manifestSizeMismatchesKept: { count: mismatch.length, sample: mismatch.slice(0, 12) },
}, null, 2));
