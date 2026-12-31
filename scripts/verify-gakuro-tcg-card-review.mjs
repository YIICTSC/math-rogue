import {verifyReviewWave51} from './verify-placement-tcg-review-wave51.mjs';
import {verifyReviewWave50} from './verify-placement-tcg-review-wave50.mjs';
import {verifyReviewWave49} from './verify-placement-tcg-review-wave49.mjs';
import {verifyReviewWave48} from './verify-placement-tcg-review-wave48.mjs';
import {verifyReviewWave47} from './verify-placement-tcg-review-wave47.mjs';
import {verifyReviewWave46} from './verify-placement-tcg-review-wave46.mjs';
import {verifyReviewWave45} from './verify-placement-tcg-review-wave45.mjs';
import {verifyReviewWave44} from './verify-placement-tcg-review-wave44.mjs';
import {verifyReviewWave43} from './verify-placement-tcg-review-wave43.mjs';
import {verifyReviewWave42} from './verify-placement-tcg-review-wave42.mjs';
import {verifyReviewWave41} from './verify-placement-tcg-review-wave41.mjs';
import {verifyReviewWave40} from './verify-placement-tcg-review-wave40.mjs';
import {verifyReviewWave39} from './verify-placement-tcg-review-wave39.mjs';
import {verifyReviewWave38} from './verify-placement-tcg-review-wave38.mjs';
import {verifyReviewWave37} from './verify-placement-tcg-review-wave37.mjs';
import {verifyReviewWave36} from './verify-placement-tcg-review-wave36.mjs';
import {verifyReviewWave35} from './verify-placement-tcg-review-wave35.mjs';
import {verifyReviewWave34} from './verify-placement-tcg-review-wave34.mjs';
import {verifyReviewWave33} from './verify-placement-tcg-review-wave33.mjs';
import {verifyReviewWave32} from './verify-placement-tcg-review-wave32.mjs';
import {verifyReviewWave31} from './verify-placement-tcg-review-wave31.mjs';
import {verifyReviewWave30} from './verify-placement-tcg-review-wave30.mjs';
import {verifyReviewWave29} from './verify-placement-tcg-review-wave29.mjs';
import {verifyReviewWave28} from './verify-placement-tcg-review-wave28.mjs';
import {verifyReviewWave27} from './verify-placement-tcg-review-wave27.mjs';
import {verifyReviewWave26} from './verify-placement-tcg-review-wave26.mjs';
import {verifyReviewWave25} from './verify-placement-tcg-review-wave25.mjs';
import {verifyReviewWave24} from './verify-placement-tcg-review-wave24.mjs';
import {verifyReviewWave23} from './verify-placement-tcg-review-wave23.mjs';
import {verifyReviewWave22} from './verify-placement-tcg-review-wave22.mjs';
import {verifyReviewWave21} from './verify-placement-tcg-review-wave21.mjs';
import {verifyReviewWave20} from './verify-placement-tcg-review-wave20.mjs';
import {verifyReviewWave19} from './verify-placement-tcg-review-wave19.mjs';
import {verifyReviewWave18} from './verify-placement-tcg-review-wave18.mjs';
import {verifyReviewWave17} from './verify-placement-tcg-review-wave17.mjs';
import {verifyReviewWave16} from './verify-placement-tcg-review-wave16.mjs';
import {verifyReviewWave15} from './verify-placement-tcg-review-wave15.mjs';
import {verifyReviewWave14} from './verify-placement-tcg-review-wave14.mjs';
import {verifyReviewWave13} from './verify-placement-tcg-review-wave13.mjs';
import {verifyReviewWave12} from './verify-placement-tcg-review-wave12.mjs';
import {verifyReviewWave11} from './verify-placement-tcg-review-wave11.mjs';
import {verifyReviewWave10} from './verify-placement-tcg-review-wave10.mjs';
import { verifyReviewWave9 } from './verify-placement-tcg-review-wave9.mjs';
import { verifyReviewWave8 } from './verify-placement-tcg-review-wave8.mjs';
import { verifyReviewWave7 } from './verify-placement-tcg-review-wave7.mjs';
import { verifyReviewWave6 } from './verify-placement-tcg-review-wave6.mjs';
import { verifyReviewWave5 } from './verify-placement-tcg-review-wave5.mjs';
import { verifyReviewWave4 } from './verify-placement-tcg-review-wave4.mjs';
import { verifyReviewWave3 } from './verify-placement-tcg-review-wave3.mjs';
import { verifyStarterReview } from './verify-placement-tcg-starter-review.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { gzipSync, gunzipSync } from 'node:zlib';

// Snapshot the actual runtime definitions, not a second hand-maintained card list.
const BASELINE = '81b4569f21dd1e917c8dffe8dba44ee7fc4057ea';
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const tracked = new Set(execFileSync('git', ['ls-files', '-z', '--', 'public'], { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0').filter(Boolean));
const unicodeNames = new Map([...tracked].map(path => [path.normalize('NFC'), path]));
const fixturePath = new URL('../docs/gakuro-tcg-card-inventory.json.gz', import.meta.url);
const individual = JSON.parse(await readFile(new URL('../docs/gakuro-tcg-card-reviewed.json', import.meta.url), 'utf8'));
const ownModule = (file) => '/src/mini-games/placement-tcg/' + file + '.ts';
const vite = await createServer({ root, configFile: false, optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' });
const artCheck = (path) => {
  if (!path) return null;
  if (path.startsWith('data:')) return { declared: '[inlined character art]', resolved: '[inlined character art]', status: 'INLINE' };
  const site = new URL(path, 'http://fixture.invalid/');
  if (site.origin !== 'http://fixture.invalid') return { declared: path, resolved: null, status: 'EXTERNAL_UNCHECKED' };
  const publicPath = 'public' + decodeURIComponent(site.pathname);
  const match = tracked.has(publicPath) ? publicPath : unicodeNames.get(publicPath.normalize('NFC'));
  return { declared: site.pathname, resolved: match ?? null, status: match ? match === publicPath ? 'EXACT' : 'UNICODE_ALIAS' : 'MISSING' };
};
const present = (a) => a && ['EXACT', 'UNICODE_ALIAS', 'INLINE'].includes(a.status);
const concrete = (a) => present(a) && !a.resolved?.includes('unknown-card') && !a.resolved?.includes('unknown-enemy');
const tally = (list) => Object.fromEntries([...Map.groupBy(list, x => x)].map(([k, v]) => [k, v.length]).sort(([a], [b]) => a.localeCompare(b, 'en')));
const archetypeTags = (card) => {
  const tags = new Set();
  const actionTag = {
    DAMAGE: '除去', HEAL: '回復', DRAW: '手札補充', GAIN_SP: '資源獲得', BUFF_ATTACK: '味方強化', BUFF_HEALTH: '味方強化',
    SHIELD: '防御', STUN: '行動制限', MOVE: '位置調整', BREAK_SUPPORT: 'サポート対策', LIFE_DRAIN: '吸収',
    MARK: '連鎖の準備', REORDER_HAND: '手札更新', DISCARD: '手札消費',
  };
  for (const step of card.effectProgram.steps) tags.add(actionTag[step.action]);
  if (card.effect === 'RUSH') tags.add('速攻');
  if (card.effect === 'PIERCE') tags.add('貫通');
  if (card.effect === 'EVENT_BOUNCE') tags.add('手札戻し');
  return [...tags];
};
try {
  const cards = await vite.ssrLoadModule(ownModule('placementTcgCards'));
  const effects = await vite.ssrLoadModule(ownModule('placementTcgUniqueEffects'));
  const engine = await vite.ssrLoadModule(ownModule('placementTcgEngine'));
  const { PLACEMENT_TCG_REVIEWED_RULES: reviewedRules } = await vite.ssrLoadModule(ownModule('placementTcgReviewedRules'));
  const { getCardIllustrationPaths } = await vite.ssrLoadModule('/src/utils/cardIllustration.ts');
  const { PLACEMENT_TCG_CARDS: catalog, PLACEMENT_TCG_CARD_MAP: byId, PLACEMENT_TCG_EDITION_DECKS: starters,
    PLACEMENT_TCG_LEGACY_CARD_ID_MAP: aliases, PLACEMENT_TCG_REWARD_POOL: rewards } = cards;
  const { PLACEMENT_TCG_UNIQUE_EFFECT_PROGRAMS: programs } = effects;
  const checkpoints = new Set(individual.map(r => r.cardId));
  const starterEvidence = new Map([
    ...verifyStarterReview(engine, byId, starters, reviewedRules),
    ...verifyReviewWave3(engine, byId, starters, reviewedRules),
  ]);
  const wave4Evidence = verifyReviewWave4(engine, byId, starters, reviewedRules);
  assert.deepEqual(new Map(individual.filter(row => row.testId.startsWith('WAVE4_')).map(row => [row.testId, row.cardId])), wave4Evidence);
  const wave5Evidence = verifyReviewWave5(engine, byId, starters, reviewedRules);
  assert.deepEqual(new Map(individual.filter(row => row.testId.startsWith('WAVE5_')).map(row => [row.testId, row.cardId])), wave5Evidence);
  const wave6Evidence = verifyReviewWave6(engine, byId, starters, reviewedRules);
  assert.deepEqual(new Map(individual.filter(row => row.testId.startsWith('WAVE6_')).map(row => [row.testId, row.cardId])), wave6Evidence);
  const { reviewed: wave7Evidence, pending: wave7Pending, repro: wave7Repro } = verifyReviewWave7(engine, byId, starters, reviewedRules);
  assert.deepEqual(new Map(individual.filter(row => row.testId.startsWith('WAVE7_')).map(row => [row.testId, row.cardId])), wave7Evidence);
  const {result:wave10Evidence,observations:wave10Observations}=verifyReviewWave10(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE10_')).map(row=>[row.testId,row.cardId])),wave10Evidence);
  const reconciledMovement=new Set(wave10Evidence.values());
  assert.equal(reconciledMovement.size,7);
  assert([...reconciledMovement].every(id=>[...wave7Pending.values()].includes(id)));
  const pendingWave7 = JSON.parse(await readFile(new URL('../docs/gakuro-tcg-card-wave7-open.json', import.meta.url), 'utf8'));
  assert.deepEqual(new Map(pendingWave7.map(row => [row.testId,row.cardId])),
    new Map([...wave7Pending].filter(([,id])=>!reconciledMovement.has(id))));
  assert(pendingWave7.every(row => !checkpoints.has(row.cardId) && row.status === 'PENDING_RULE_DECISION'));
  assert.deepEqual(pendingWave7.map(r=>[r.cardId,r.testId,r.seed]),
    wave7Repro.filter(r=>!reconciledMovement.has(r.cardId)).map(r=>[r.cardId,r.testId,r.seed]));
  const wave10Output=process.argv.find(value=>value.startsWith('--export-wave10-repro='));
  if(wave10Output)await writeFile(wave10Output.slice('--export-wave10-repro='.length),JSON.stringify(wave10Observations,null,2)+'\n',{flag:'wx'});
  const wave7Output = process.argv.find(value => value.startsWith('--export-wave7-repro='));
  if (wave7Output) await writeFile(wave7Output.slice('--export-wave7-repro='.length), JSON.stringify(wave7Repro, null, 2)+'\n', {flag:'wx'});
  const {result:wave8Evidence, observation:wave8Observation} = verifyReviewWave8(engine, byId, starters, reviewedRules);
  assert.deepEqual(new Map(individual.filter(row => row.testId.startsWith('WAVE8_')).map(row => [row.testId, row.cardId])), wave8Evidence);
  const wave8Output = process.argv.find(value => value.startsWith('--export-wave8-repro='));
  if (wave8Output) await writeFile(wave8Output.slice('--export-wave8-repro='.length), JSON.stringify(wave8Observation, null, 2)+'\n', {flag:'wx'});
  const {result:wave9Evidence,observations:wave9Observations}=verifyReviewWave9(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE9_')).map(row=>[row.testId,row.cardId])),wave9Evidence);
  const wave9Output=process.argv.find(value=>value.startsWith('--export-wave9-repro='));
  if(wave9Output) await writeFile(wave9Output.slice('--export-wave9-repro='.length),JSON.stringify(wave9Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave11Evidence,observations:wave11Observations}=verifyReviewWave11(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE11_')).map(row=>[row.testId,row.cardId])),wave11Evidence);
  const wave11Output=process.argv.find(value=>value.startsWith('--export-wave11-repro='));
  if(wave11Output)await writeFile(wave11Output.slice('--export-wave11-repro='.length),JSON.stringify(wave11Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave51Evidence,pending:wave51Pending,observations:wave51Observations}=verifyReviewWave51(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE51_')).map(row=>[row.testId,row.cardId])),wave51Evidence);
  assert.deepEqual(new Set(wave51Pending.values()), new Set(pendingWave7.map(row => row.cardId)), 'runtime coverage is not a resolved rule decision');
  const wave51Output=process.argv.find(value=>value.startsWith('--export-wave51-repro='));
  if(wave51Output) await writeFile(wave51Output.slice('--export-wave51-repro='.length),JSON.stringify(wave51Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave50Evidence,observations:wave50Observations}=verifyReviewWave50(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE50_')).map(row=>[row.testId,row.cardId])),wave50Evidence);
  const wave50Output=process.argv.find(value=>value.startsWith('--export-wave50-repro='));
  if(wave50Output) await writeFile(wave50Output.slice('--export-wave50-repro='.length),JSON.stringify(wave50Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave49Evidence,observations:wave49Observations}=verifyReviewWave49(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE49_')).map(row=>[row.testId,row.cardId])),wave49Evidence);
  const wave49Output=process.argv.find(value=>value.startsWith('--export-wave49-repro='));
  if(wave49Output) await writeFile(wave49Output.slice('--export-wave49-repro='.length),JSON.stringify(wave49Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave48Evidence,observations:wave48Observations}=verifyReviewWave48(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE48_')).map(row=>[row.testId,row.cardId])),wave48Evidence);
  const wave48Output=process.argv.find(value=>value.startsWith('--export-wave48-repro='));
  if(wave48Output) await writeFile(wave48Output.slice('--export-wave48-repro='.length),JSON.stringify(wave48Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave47Evidence,observations:wave47Observations}=verifyReviewWave47(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE47_')).map(row=>[row.testId,row.cardId])),wave47Evidence);
  const wave47Output=process.argv.find(value=>value.startsWith('--export-wave47-repro='));
  if(wave47Output) await writeFile(wave47Output.slice('--export-wave47-repro='.length),JSON.stringify(wave47Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave46Evidence,observations:wave46Observations}=verifyReviewWave46(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE46_')).map(row=>[row.testId,row.cardId])),wave46Evidence);
  const wave46Output=process.argv.find(value=>value.startsWith('--export-wave46-repro='));
  if(wave46Output) await writeFile(wave46Output.slice('--export-wave46-repro='.length),JSON.stringify(wave46Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave45Evidence,observations:wave45Observations}=verifyReviewWave45(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE45_')).map(row=>[row.testId,row.cardId])),wave45Evidence);
  const wave45Output=process.argv.find(value=>value.startsWith('--export-wave45-repro='));
  if(wave45Output) await writeFile(wave45Output.slice('--export-wave45-repro='.length),JSON.stringify(wave45Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave44Evidence,observations:wave44Observations}=verifyReviewWave44(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE44_')).map(row=>[row.testId,row.cardId])),wave44Evidence);
  const wave44Output=process.argv.find(value=>value.startsWith('--export-wave44-repro='));
  if(wave44Output) await writeFile(wave44Output.slice('--export-wave44-repro='.length),JSON.stringify(wave44Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave43Evidence,observations:wave43Observations}=verifyReviewWave43(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE43_')).map(row=>[row.testId,row.cardId])),wave43Evidence);
  const wave43Output=process.argv.find(value=>value.startsWith('--export-wave43-repro='));
  if(wave43Output) await writeFile(wave43Output.slice('--export-wave43-repro='.length),JSON.stringify(wave43Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave42Evidence,observations:wave42Observations}=verifyReviewWave42(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE42_')).map(row=>[row.testId,row.cardId])),wave42Evidence);
  const wave42Output=process.argv.find(value=>value.startsWith('--export-wave42-repro='));
  if(wave42Output) await writeFile(wave42Output.slice('--export-wave42-repro='.length),JSON.stringify(wave42Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave41Evidence,observations:wave41Observations}=verifyReviewWave41(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE41_')).map(row=>[row.testId,row.cardId])),wave41Evidence);
  const wave41Output=process.argv.find(value=>value.startsWith('--export-wave41-repro='));
  if(wave41Output) await writeFile(wave41Output.slice('--export-wave41-repro='.length),JSON.stringify(wave41Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave40Evidence,observations:wave40Observations}=verifyReviewWave40(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE40_')).map(row=>[row.testId,row.cardId])),wave40Evidence);
  const wave40Output=process.argv.find(value=>value.startsWith('--export-wave40-repro='));
  if(wave40Output) await writeFile(wave40Output.slice('--export-wave40-repro='.length),JSON.stringify(wave40Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave39Evidence,observations:wave39Observations}=verifyReviewWave39(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE39_')).map(row=>[row.testId,row.cardId])),wave39Evidence);
  const wave39Output=process.argv.find(value=>value.startsWith('--export-wave39-repro='));
  if(wave39Output) await writeFile(wave39Output.slice('--export-wave39-repro='.length),JSON.stringify(wave39Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave38Evidence,observations:wave38Observations}=verifyReviewWave38(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE38_')).map(row=>[row.testId,row.cardId])),wave38Evidence);
  const wave38Output=process.argv.find(value=>value.startsWith('--export-wave38-repro='));
  if(wave38Output) await writeFile(wave38Output.slice('--export-wave38-repro='.length),JSON.stringify(wave38Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave37Evidence,observations:wave37Observations}=verifyReviewWave37(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE37_')).map(row=>[row.testId,row.cardId])),wave37Evidence);
  const wave37Output=process.argv.find(value=>value.startsWith('--export-wave37-repro='));
  if(wave37Output) await writeFile(wave37Output.slice('--export-wave37-repro='.length),JSON.stringify(wave37Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave36Evidence,observations:wave36Observations}=verifyReviewWave36(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE36_')).map(row=>[row.testId,row.cardId])),wave36Evidence);
  const wave36Output=process.argv.find(value=>value.startsWith('--export-wave36-repro='));
  if(wave36Output) await writeFile(wave36Output.slice('--export-wave36-repro='.length),JSON.stringify(wave36Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave35Evidence,observations:wave35Observations}=verifyReviewWave35(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE35_')).map(row=>[row.testId,row.cardId])),wave35Evidence);
  const wave35Output=process.argv.find(value=>value.startsWith('--export-wave35-repro='));
  if(wave35Output) await writeFile(wave35Output.slice('--export-wave35-repro='.length),JSON.stringify(wave35Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave34Evidence,observations:wave34Observations}=verifyReviewWave34(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE34_')).map(row=>[row.testId,row.cardId])),wave34Evidence);
  const wave34Output=process.argv.find(value=>value.startsWith('--export-wave34-repro='));
  if(wave34Output) await writeFile(wave34Output.slice('--export-wave34-repro='.length),JSON.stringify(wave34Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave33Evidence,observations:wave33Observations}=verifyReviewWave33(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE33_')).map(row=>[row.testId,row.cardId])),wave33Evidence);
  const wave33Output=process.argv.find(value=>value.startsWith('--export-wave33-repro='));
  if(wave33Output) await writeFile(wave33Output.slice('--export-wave33-repro='.length),JSON.stringify(wave33Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave32Evidence,observations:wave32Observations}=verifyReviewWave32(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE32_')).map(row=>[row.testId,row.cardId])),wave32Evidence);
  const wave32Output=process.argv.find(value=>value.startsWith('--export-wave32-repro='));
  if(wave32Output) await writeFile(wave32Output.slice('--export-wave32-repro='.length),JSON.stringify(wave32Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave31Evidence,observations:wave31Observations}=verifyReviewWave31(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE31_')).map(row=>[row.testId,row.cardId])),wave31Evidence);
  const wave31Output=process.argv.find(value=>value.startsWith('--export-wave31-repro='));
  if(wave31Output) await writeFile(wave31Output.slice('--export-wave31-repro='.length),JSON.stringify(wave31Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave30Evidence,observations:wave30Observations}=verifyReviewWave30(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE30_')).map(row=>[row.testId,row.cardId])),wave30Evidence);
  const wave30Output=process.argv.find(value=>value.startsWith('--export-wave30-repro='));
  if(wave30Output) await writeFile(wave30Output.slice('--export-wave30-repro='.length),JSON.stringify(wave30Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave29Evidence,observations:wave29Observations}=verifyReviewWave29(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE29_')).map(row=>[row.testId,row.cardId])),wave29Evidence);
  const wave29Output=process.argv.find(value=>value.startsWith('--export-wave29-repro='));
  if(wave29Output) await writeFile(wave29Output.slice('--export-wave29-repro='.length),JSON.stringify(wave29Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave28Evidence,observations:wave28Observations}=verifyReviewWave28(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE28_')).map(row=>[row.testId,row.cardId])),wave28Evidence);
  const wave28Output=process.argv.find(value=>value.startsWith('--export-wave28-repro='));
  if(wave28Output) await writeFile(wave28Output.slice('--export-wave28-repro='.length),JSON.stringify(wave28Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave27Evidence,observations:wave27Observations}=verifyReviewWave27(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE27_')).map(row=>[row.testId,row.cardId])),wave27Evidence);
  const wave27Output=process.argv.find(value=>value.startsWith('--export-wave27-repro='));
  if(wave27Output) await writeFile(wave27Output.slice('--export-wave27-repro='.length),JSON.stringify(wave27Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave26Evidence,observations:wave26Observations}=verifyReviewWave26(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE26_')).map(row=>[row.testId,row.cardId])),wave26Evidence);
  const wave26Output=process.argv.find(value=>value.startsWith('--export-wave26-repro='));
  if(wave26Output) await writeFile(wave26Output.slice('--export-wave26-repro='.length),JSON.stringify(wave26Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave25Evidence,observations:wave25Observations}=verifyReviewWave25(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE25_')).map(row=>[row.testId,row.cardId])),wave25Evidence);
  const wave25Output=process.argv.find(value=>value.startsWith('--export-wave25-repro='));
  if(wave25Output) await writeFile(wave25Output.slice('--export-wave25-repro='.length),JSON.stringify(wave25Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave24Evidence,observations:wave24Observations}=verifyReviewWave24(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE24_')).map(row=>[row.testId,row.cardId])),wave24Evidence);
  const wave24Output=process.argv.find(value=>value.startsWith('--export-wave24-repro='));
  if(wave24Output) await writeFile(wave24Output.slice('--export-wave24-repro='.length),JSON.stringify(wave24Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave23Evidence,observations:wave23Observations}=verifyReviewWave23(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE23_')).map(row=>[row.testId,row.cardId])),wave23Evidence);
  const wave23Output=process.argv.find(value=>value.startsWith('--export-wave23-repro='));
  if(wave23Output) await writeFile(wave23Output.slice('--export-wave23-repro='.length),JSON.stringify(wave23Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave22Evidence,observations:wave22Observations}=verifyReviewWave22(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE22_')).map(row=>[row.testId,row.cardId])),wave22Evidence);
  const wave22Output=process.argv.find(value=>value.startsWith('--export-wave22-repro='));
  if(wave22Output)await writeFile(wave22Output.slice('--export-wave22-repro='.length),JSON.stringify(wave22Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave21Evidence,observations:wave21Observations}=verifyReviewWave21(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE21_')).map(row=>[row.testId,row.cardId])),wave21Evidence);
  const wave21Output=process.argv.find(value=>value.startsWith('--export-wave21-repro='));
  if(wave21Output)await writeFile(wave21Output.slice('--export-wave21-repro='.length),JSON.stringify(wave21Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave20Evidence,observations:wave20Observations}=verifyReviewWave20(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE20_')).map(row=>[row.testId,row.cardId])),wave20Evidence);
  const wave20Output=process.argv.find(value=>value.startsWith('--export-wave20-repro='));
  if(wave20Output) await writeFile(wave20Output.slice('--export-wave20-repro='.length),JSON.stringify(wave20Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave19Evidence,observations:wave19Observations}=verifyReviewWave19(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE19_')).map(row=>[row.testId,row.cardId])),wave19Evidence);
  const wave19Output=process.argv.find(value=>value.startsWith('--export-wave19-repro='));
  if(wave19Output) await writeFile(wave19Output.slice('--export-wave19-repro='.length),JSON.stringify(wave19Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave18Evidence,observations:wave18Observations}=verifyReviewWave18(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE18_')).map(row=>[row.testId,row.cardId])),wave18Evidence);
  const wave18Output=process.argv.find(value=>value.startsWith('--export-wave18-repro='));
  if(wave18Output)await writeFile(wave18Output.slice('--export-wave18-repro='.length),JSON.stringify(wave18Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave17Evidence,observations:wave17Observations}=verifyReviewWave17(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE17_')).map(row=>[row.testId,row.cardId])),wave17Evidence);
  const wave17Output=process.argv.find(value=>value.startsWith('--export-wave17-repro='));
  if(wave17Output)await writeFile(wave17Output.slice('--export-wave17-repro='.length),JSON.stringify(wave17Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave16Evidence,observations:wave16Observations}=verifyReviewWave16(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE16_')).map(row=>[row.testId,row.cardId])),wave16Evidence);
  const wave16Output=process.argv.find(value=>value.startsWith('--export-wave16-repro='));
  if(wave16Output)await writeFile(wave16Output.slice('--export-wave16-repro='.length),JSON.stringify(wave16Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave15Evidence,observations:wave15Observations}=verifyReviewWave15(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE15_')).map(row=>[row.testId,row.cardId])),wave15Evidence);
  const wave15Output=process.argv.find(value=>value.startsWith('--export-wave15-repro='));
  if(wave15Output)await writeFile(wave15Output.slice('--export-wave15-repro='.length),JSON.stringify(wave15Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave14Evidence,observations:wave14Observations}=verifyReviewWave14(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE14_')).map(row=>[row.testId,row.cardId])),wave14Evidence);
  const wave14Output=process.argv.find(value=>value.startsWith('--export-wave14-repro='));
  if(wave14Output)await writeFile(wave14Output.slice('--export-wave14-repro='.length),JSON.stringify(wave14Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave13Evidence,observations:wave13Observations}=verifyReviewWave13(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE13_')).map(row=>[row.testId,row.cardId])),wave13Evidence);
  const wave13Output=process.argv.find(value=>value.startsWith('--export-wave13-repro='));
  if(wave13Output)await writeFile(wave13Output.slice('--export-wave13-repro='.length),JSON.stringify(wave13Observations,null,2)+'\n',{flag:'wx'});
  const {result:wave12Evidence,observations:wave12Observations}=verifyReviewWave12(engine,byId,starters,reviewedRules);
  assert.deepEqual(new Map(individual.filter(row=>row.testId.startsWith('WAVE12_')).map(row=>[row.testId,row.cardId])),wave12Evidence);
  const wave12Output=process.argv.find(value=>value.startsWith('--export-wave12-repro='));
  if(wave12Output)await writeFile(wave12Output.slice('--export-wave12-repro='.length),JSON.stringify(wave12Observations,null,2)+'\n',{flag:'wx'});
  const curatedCopyIds = new Set(Object.keys(reviewedRules));
  assert.deepEqual(new Set(individual.filter(row => row.implementation === 'RULES_COPY_VERIFIED').map(row => row.cardId)), curatedCopyIds);
  const allStarterIds = new Set(Object.values(starters).flat());
  assert.equal(checkpoints.size, individual.length, 'review IDs must be unique');
  assert.equal(catalog.length, 584);
  assert.equal(byId.size, 584);
  assert.equal(Object.keys(programs).length, 584);
  assert.equal(aliases.size, 200);
  assert.deepEqual(new Set(rewards), new Set(byId.keys()));
  for (const row of individual) {
    assert(byId.has(row.cardId), row.cardId);
    for (const field of ['currentBehavior', 'finding', 'role', 'combo', 'identity', 'proposal', 'balance', 'visual', 'sfx', 'voice', 'testId']) {
      assert.equal(typeof row[field], 'string', row.cardId + ' ' + field);
      assert(row[field].length, row.cardId + ' ' + field);
    }
    if (starterEvidence.has(row.testId)) {
      assert.equal(row.cardId, starterEvidence.get(row.testId), 'starter review cites another card’s runtime test');
      assert(allStarterIds.has(row.cardId), row.cardId + ' is not a base starter');
    }
    assert.equal(row.implementation, curatedCopyIds.has(row.cardId) ? 'RULES_COPY_VERIFIED' : /^(START|END)_TURN_MOVE_DOUBLE_ACTIVATION$/.test(row.testId) ? 'S5_ENGINE_FIX_VERIFIED' : 'NOT_CHANGED');
    assert.equal(row.main, 'NOT_APPLIED');
  }
  for (const [legacy, current] of aliases) {
    assert(legacy !== current && byId.has(current));
    assert.equal(cards.normalizePlacementTcgCardId(legacy), current);
  }
  const canonical = new Set();
  const rows = catalog.map((card) => {
    const program = card.effectProgram;
    assert.equal(program.normalizedSignature, programs[card.id]?.normalizedSignature, card.id);
    assert(!canonical.has(program.normalizedSignature), card.id);
    canonical.add(program.normalizedSignature);
    const mainArt = artCheck(card.artAsset);
    const attackArt = artCheck(card.attackArtAsset);
    const fallbackPaths = getCardIllustrationPaths(card.sourceCardId, card.name, [card.name]).map(artCheck);
    const authored = concrete(mainArt) ? mainArt : fallbackPaths.find(concrete) ?? null;
    const onlyGeneric = !authored && fallbackPaths.some(present);
    const roleInStarterDeck = Object.keys(starters).filter(edition => starters[edition].includes(card.id));
    const current = ({ id: card.id, name: card.name, sourceCardId: card.sourceCardId,
      edition: card.edition, element: null, affiliation: null,
      character: card.artSourceType === 'CHARACTER_ART' ? card.name : null,
      kind: card.kind, tier: card.tier,
      stats: { spCost: card.spCost, attack: card.attack ?? null, health: card.health ?? null, durability: card.durability ?? null },
      art: { sourceType: card.artSourceType, main: mainArt, attack: attackArt,
        fallbackPaths, firstSpecificTracked: authored?.resolved ?? null,
        status: concrete(mainArt) ? 'CHARACTER_ASSET' : authored ? card.artSourceType === 'CARD_ART' ? 'SOURCE_CARD_ART' : 'CHARACTER_FALLS_BACK_TO_CARD_ART'
          : onlyGeneric ? 'GENERIC_ONLY' : 'NO_TRACKED_ART',
        crop: card.artObjectPosition ?? null, textureRef: card.textureRef },
      voice: card.voiceProfile ?? null,
      legacy: { key: card.effect, amount: card.amount },
      program: { ...program, source: 'EXPLICIT' },
      rulesText: card.rulesText,
      inferredRoleTags: archetypeTags(card), starterDecks: roleInStarterDeck, inRewardPool: true,
      reviewStatus: checkpoints.has(card.id) ? 'INDIVIDUAL_RUNTIME_VERIFIED' : [...wave51Pending.values()].includes(card.id) ? 'RUNTIME_VERIFIED_PENDING_RULE_DECISION' : 'INVENTORIED_NOT_REVIEWED',
    });
    return current;
  });
  const inventory = { schemaVersion: 1, baselineCommit: BASELINE, source: 'LEARNING_TCG / placement-tcg (not Lost World)', summary: {
    catalog: rows.length, individuallyReviewedAndTested: individual.length, remainingReviews: rows.length - individual.length, runtimeCoverage: individual.length + wave51Pending.size, pendingRuleDecisions: wave51Pending.size,
    legacyAliases: aliases.size, byEditionAndKind: tally(rows.map(r => r.edition + ':' + r.kind)),
    byTier: tally(rows.map(r => r.tier)), byTrigger: tally(rows.map(r => r.program.trigger)),
    byArtStatus: tally(rows.map(r => r.art.status)), byCharacterMainAssetStatus: tally(rows.filter(r => r.art.main).map(r => r.art.main.status)),
    byAttackAssetStatus: tally(rows.filter(r => r.art.attack).map(r => r.art.attack.status)),
    distinctAttackArt: rows.filter(r => concrete(r.art.attack) && r.art.main?.resolved !== r.art.attack.resolved).length,
    voiceProfiles: rows.filter(r => r.voice).length,
    normalizationAffected: rows.filter(r => r.art.main?.status === 'UNICODE_ALIAS' || r.art.attack?.status === 'UNICODE_ALIAS'
      || r.art.fallbackPaths.some(p => p.status === 'UNICODE_ALIAS')).length,
  }, starterDecks: starters, legacyCardIds: Object.fromEntries(aliases), cards: rows };
  const { cards: _inlineRows, ...header } = inventory;
  // One complete card per line makes future individual review diffs easy to spot.
  const exportText = JSON.stringify(header, null, 2).slice(0, -2) + ',\n  "cards": [\n'
    + rows.map(row => '    ' + JSON.stringify(row)).join(',\n') + '\n  ]\n}\n';
  await verifyRuntime(engine, byId, starters, aliases, individual, new Map([...starterEvidence, ...wave4Evidence, ...wave5Evidence, ...wave6Evidence, ...wave7Evidence, ...wave8Evidence, ...wave9Evidence, ...wave10Evidence, ...wave11Evidence, ...wave12Evidence, ...wave13Evidence, ...wave14Evidence, ...wave15Evidence, ...wave16Evidence, ...wave17Evidence, ...wave18Evidence, ...wave19Evidence, ...wave20Evidence, ...wave21Evidence, ...wave22Evidence, ...wave23Evidence, ...wave24Evidence, ...wave25Evidence, ...wave26Evidence, ...wave27Evidence, ...wave28Evidence, ...wave29Evidence, ...wave30Evidence, ...wave31Evidence, ...wave32Evidence, ...wave33Evidence, ...wave34Evidence, ...wave35Evidence, ...wave36Evidence, ...wave37Evidence, ...wave38Evidence, ...wave39Evidence, ...wave40Evidence, ...wave41Evidence, ...wave42Evidence, ...wave43Evidence, ...wave44Evidence, ...wave45Evidence, ...wave46Evidence, ...wave47Evidence, ...wave48Evidence, ...wave49Evidence, ...wave50Evidence, ...wave51Evidence]));
  const plainSnapshot = async () => gunzipSync(await readFile(fixturePath)).toString('utf8');
  const exportArg = process.argv.find(value => value.startsWith('--export='));
  if (exportArg) await writeFile(exportArg.slice('--export='.length), exportText, { flag: 'wx' });
  if (process.argv.includes('--write')) {
    const previous = await plainSnapshot().catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (previous) {
      const saved = JSON.parse(previous);
      const historicalIdentity = row => [row.id, row.name, row.edition, row.kind, row.art.sourceType === 'CARD_ART' ? row.sourceCardId : row.character];
      const replacements = cards.PLACEMENT_TCG_SUPPORT_ART_REPLACEMENTS;
      assert.equal(rows.length, saved.cards.length);
      for (let i = 0; i < rows.length; i += 1) {
        const before = saved.cards[i], after = rows[i];
        const newSource = before.kind === 'SUPPORT' ? replacements[before.sourceCardId] : undefined;
        if (!newSource) {
          assert.deepEqual(historicalIdentity(after), historicalIdentity(before), 'card ID/identity/order drift');
          continue;
        }
        // Explicit visual-only migration: old saved TCG IDs, stats, programs, rules,
        // reward availability and starter deck memberships must all remain stable.
        assert.equal(after.sourceCardId, newSource);
        assert.equal(after.art.sourceType, 'CARD_ART');
        const normalize = ({ name, sourceCardId, art, ...mechanics }) => mechanics;
        assert.deepEqual(normalize(after), normalize(before), before.id + ' visual migration changed mechanics');
      }
      assert.deepEqual(inventory.legacyCardIds, saved.legacyCardIds, 'legacy alias drift');
    }
    await writeFile(fixturePath, gzipSync(exportText, { level: 9 }));
  } else {
    const previous = await plainSnapshot();
    assert(previous === exportText, 'live card catalog differs from tracked audit: inspect differences and update only after confirming existing IDs and data');
  }
  console.log(JSON.stringify(inventory.summary, null, 2));
  console.log('PASS card/alias/legacy save and individual baseline runtime checks');
} finally {
  await vite.close();
}

async function verifyRuntime(engine, byId, starters, aliases, reviewed, starterEvidence) {
  const c = id => { const card=byId.get('MTCG_'+id); assert(card, id); return card; };
  const makeUnit = (card, uid, extra = {}) => ({
    uid, cardId: card.id, health: card.health ?? 1, attackBonus: 0, healthBonus: 0,
    shield: 0, ready: true, stunned: false, ...extra,
  });
  const makeSupport = (card, uid) => ({ uid, cardId: card.id, durability: card.durability ?? 2 });
  const blank = (seed) => {
    const b = engine.createPlacementBattle(starters.ELEMENTARY, 0, seed);
    for (const side of [b.player, b.cpu]) {
      side.lanes = Array.from({ length: 3 }, () => ({ unit: null, support: null }));
      side.hand = []; side.deck = []; side.discard = [];
      side.sp = 5; side.maxSp = 5;
    }
    return b;
  };
  const attacked = (b, side, target) => {
    const result=engine.attackPlacementLane(b, side, target);
    assert(result.ok, result.message);
    return result.battle;
  };
  const played = (b, side, index, lane) => {
    const result=engine.playPlacementCard(b, side, index, lane);
    assert(result.ok, result.message);
    return result.battle;
  };
  const standard=c('ELEMENTARY_HERO_WARRIOR'), defender=c('ELEMENTARY_HERO_CARETAKER');
  const evidence=new Set(starterEvidence.keys());
  {
    const b=blank(1601);
    b.player.hand=[standard.id];b.player.deck=[defender.id];b.cpu.lanes[0].unit=makeUnit(defender,'target',{health:12});
    const deployed=played(b,'player',0,0);
    assert.equal(deployed.cpu.lanes[0].unit.health,11,'legacy deploy damage remains active');
    assert.equal(deployed.player.lanes[0].unit.ready,false,'no Rush');
    deployed.player.lanes[0].unit.ready=true;
    deployed.cpu.lanes[0].unit=null;
    const beforeSp=deployed.player.sp;
    const after=attacked(deployed,'player',0);
    assert.equal(after.player.hand[0],defender.id);assert.equal(after.player.sp,beforeSp+1);
    assert.equal(after.cpu.life,b.cpu.life-standard.attack);
    evidence.add('WARRIOR_LEGACY_DEPLOY_DIRECT_PROGRAM');
  }
  {
    const dodger=c('ELEMENTARY_HERO_DODGEBALL'), b=blank(1602);
    b.player.lanes[0].unit=makeUnit(standard,'attacker',{health:100});
    b.cpu.lanes[0].unit=makeUnit(dodger,'shielded-dodger',{health:50,shield:20});
    const after=attacked(b,'player',0);
    const unit=after.cpu.lanes[0].unit;
    assert.equal(unit.health,50,'all damage prevented');
    assert.equal(unit.shield,20-standard.attack+1,'DAMAGED still grants shield at 0 HP damage');
    assert.equal(unit.timedAttackBonuses[0].amount,1,'DAMAGED attack buff still fires');
    assert(after.log.some(line=>line===dodger.name+'：固有効果'));
    evidence.add('DODGEBALL_BLOCKED_HIT_TRIGGERS_DAMAGED');
  }
  {
    const gardener=c('ELEMENTARY_HERO_GARDENER'), ward=c('SUPPORT_HYOJU_RIFLE'), b=blank(1603);
    assert.equal(ward.effect,'DAMAGE_WARD');assert.equal(ward.amount,2);
    b.player.lanes[0].unit=makeUnit(gardener,'gardener',{health:20,attackBonus:4-gardener.attack});
    b.cpu.lanes[0].unit=makeUnit(defender,'guarded',{health:3,attackBonus:-defender.attack});
    b.cpu.lanes[0].support=makeSupport(ward,'guard');
    const after=attacked(b,'player',0);
    assert.equal(after.cpu.lanes[0].unit.health,1,'ward prevents defeat from 4 damage against 3 HP');
    assert.equal(after.cpu.life,b.cpu.life-1,'observed: Pierce uses pre-ward attack, damaging Life even without defeat');
    assert.equal(after.cpu.lanes[0].support.durability, ward.durability-1);
    evidence.add('GARDENER_PIERCE_LEAKS_WITH_WARD');
    b.cpu.lanes[0].unit.shield=10;
    const fullyShielded=attacked(b,'player',0);
    assert.equal(fullyShielded.cpu.lanes[0].unit.health,3);
    assert.equal(fullyShielded.cpu.lanes[0].support.durability,ward.durability-1,'observed: ward spends durability even with 0 damage after shield');
    evidence.add('HYOJU_WARD_SPENT_AFTER_SHIELD');
  }
  {
    const support=c('SUPPORT_GON_GITSUNE'), b=blank(1604);
    assert.equal(support.effect,'HEALTH_AURA');assert.equal(support.amount,2);
    b.cpu.sp=1;b.player.hand=[support.id];
    b.player.lanes[0].unit=makeUnit(standard,'same');b.player.lanes[1].unit=makeUnit(standard,'other');
    const after=played(b,'player',0,0);
    assert.equal(after.player.lanes[0].unit.health,standard.health+2,'current HP gains DSL buff, not permanent max-health aura');
    assert.equal(engine.getUnitMaxHealth(after.player.lanes[0],0),standard.health+4);
    assert.equal(engine.getUnitMaxHealth(after.player.lanes[1],1),standard.health+2);
    evidence.add('GON_MAX_HP_PASSIVE_PLUS_TEMPORARY');
  }
  {
    const event=c('EVENT_KOKUGO_SYUJI'), b=blank(1605);
    b.player.sp=8;b.player.hand=[event.id,event.id];
    b.cpu.lanes[0].unit=makeUnit(defender,'auto',{health:12});
    b.cpu.lanes[2].unit=makeUnit(defender,'chosen',{health:12});
    const invalid=engine.playPlacementCard(b,'player',0,1);
    assert.equal(invalid.ok,false); assert.strictEqual(invalid.battle,b); assert.equal(b.player.sp,8);
    const first=played(b,'player',0,2);
    assert.equal(first.cpu.lanes[0].unit.health,11,'auto-selected leftmost unit gets DSL damage');
    assert.equal(first.cpu.lanes[2].unit.health,10,'selected lane separately gets legacy damage');
    assert(first.cpu.lanes[0].unit.stunned && first.cpu.lanes[2].unit.stunned);
    const second=played(first,'player',0,2);
    assert.equal(second.cpu.lanes[0].unit.health,11,'event copies share once-per-battle memory');
    assert.equal(second.cpu.lanes[2].unit.health,8,'legacy still resolves for the second copy');
    evidence.add('SYUJI_SELECTED_VS_AUTOMATIC_AND_SHARED_LIMIT');
  }
  {
    const vacation=c('HIGH_SCHOOL_HERO_WARRIOR_VACATION'), b=blank(1606);
    b.player.hand=[vacation.id];b.player.sp=8;b.cpu.sp=8-vacation.spCost;
    b.cpu.lanes[1].unit=makeUnit(defender,'survivor',{health:40,attackBonus:-defender.attack});
    const deployed=played(b,'player',0,1);
    assert.equal(deployed.player.lanes[1].unit.ready,true);
    const after=attacked(deployed,'player',1);
    assert.equal(after.player.sp,deployed.player.sp+1);
    assert.equal(after.cpu.lanes[1].unit.health,40-vacation.attack-2,'later step checks SP after the preceding gain');
    evidence.add('VACATION_WARRIOR_RUSH_AND_SERIAL_SP');
  }

  for (const [id, side, evidenceId] of [
    ['ELEMENTARY_ENEMY_090','player','END_TURN_MOVE_DOUBLE_ACTIVATION'],
    ['MAGIC_ENEMY_033','cpu','START_TURN_MOVE_DOUBLE_ACTIVATION'],
  ]) {
    const wanderer=c(id), b=blank(1608);
    b[side].lanes[0].unit=makeUnit(wanderer,'moved-instance');
    const after=engine.endPlayerTurn(b);
    assert.equal(after[side].lanes[0].unit,null);
    assert.equal(after[side].lanes[1].unit?.uid,'moved-instance','the unit moves exactly one lane during the boundary');
    assert.equal(after.log.filter(line=>line===wanderer.name+'：固有効果').length,1,'the moving instance is dispatched once during a single owner turn boundary');
    assert.deepEqual(Object.entries(after.effectMemory).filter(([key])=>key.endsWith(':mark')).map(([,marks])=>marks),[1]);
    evidence.add(evidenceId);
  }

  // No player data or browser: synthesize v1 and v2 envelopes in a private in-memory Storage.
  const storage = new Map();
  const savedDescriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>storage.get(key)??null,
    setItem:(key,value)=>storage.set(key,value),removeItem:key=>storage.delete(key)}});
  try {
    const [old, current]=[...aliases][0];
    const draft=[...starters.ELEMENTARY];draft[0]=old;
    const v1={version:1,deck:draft,opponentIds:['fixture-opponent'],battleIndex:2,wins:2,seed:1607,rewardHistory:[old]};
    storage.set('learning_rogue_placement_tcg_run_v1',JSON.stringify(v1));
    const migrated=engine.loadPlacementRun();
    assert.equal(migrated.version,2);assert.equal(migrated.deck[0],current);assert.equal(migrated.deck.length,20);
    assert.equal(migrated.wins,2);assert.equal(migrated.battleIndex,2);
    assert.deepEqual(migrated.rewardHistory,[old],'observed: raw historic IDs aren’t normalized by the run loader');
    engine.savePlacementRun({...migrated,pendingRewardCardIds:[old,defender.id],pendingRewardStage:'PACK'});
    const persisted=engine.loadPlacementRun();
    assert.equal(persisted.pendingRewardStage,'PACK');assert.deepEqual(persisted.pendingRewardCardIds,[current,defender.id]);
    storage.set(engine.PLACEMENT_TCG_COLLECTION_KEY,JSON.stringify({unlockedCardIds:[old,old],decks:{ELEMENTARY:draft},highestEndlessFloor:4}));
    const collection=engine.loadPlacementTcgCollection();
    assert.equal(collection.decks.ELEMENTARY[0],current);assert.equal(collection.decks.ELEMENTARY.length,20);
    assert.equal(collection.unlockedCardIds.filter(x=>x===current).length,1);
    assert.equal(collection.highestEndlessFloor,4);
    const rejected=engine.savePlacementTcgDeck('ELEMENTARY',Array(20).fill(current));
    assert.equal(rejected,false,'3-per-ID cap prevents filling a 20-card deck with one card');
    assert.equal(engine.loadPlacementTcgCollection().decks.ELEMENTARY.length,20,'rejection does not mutate the old save');
  } finally {
    if(savedDescriptor) Object.defineProperty(globalThis,'localStorage',savedDescriptor);
    else delete globalThis.localStorage;
  }
  assert.deepEqual(new Set(reviewed.map(r=>r.testId)),evidence);
}
