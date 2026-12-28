import { TECHNIQUE_IDS, techniqueFor, type Technique } from './battleTechniques';
import { borrowedCreature } from './fieldTactics';
import { note, type Adventure, type Encounter } from './state';

export const CALLING_PRACTICE_GOAL = 6;
export const callingPracticeCount = (s: Adventure) => s.callingPractice ?? 0;
export const callingPracticeMastered = (s: Adventure) => callingPracticeCount(s) >= CALLING_PRACTICE_GOAL;
export const callingSignature = (s: Adventure) => TECHNIQUE_IDS.find(id => techniqueFor(id)?.calling === s.character.calling);

/**
 * Practice belongs to the hero's actual profession technique, not the held
 * weapon. Recovery, guarding and repeated casts never generate credits alone:
 * credits are granted once at an encounter's successful resolution.
 */
export function recordCallingPractice(s: Adventure, battle: Encounter, technique: Technique | undefined, hit: number) {
  if (!technique?.calling || technique.calling !== s.character.calling ||
      (technique.attack && hit <= 0) || borrowedCreature(battle) >= 0) return;
  if (battle.callingPractice === 'bonus') return;
  battle.callingPractice = 'performed';
  if (!callingPracticeMastered(s) || battle.combo >= 4) return;
  battle.combo++;
  battle.callingPractice = 'bonus';
  note(s, ['職業技の実践が連携を生んだ。連携＋1（この戦闘で一度）。',
    'Your practiced calling technique builds combo +1 (once this encounter).'], 'good');
}

export function finishCallingPractice(s: Adventure, battle: Encounter, method: 'fight'|'parley'|'bypass') {
  if (method === 'bypass' || battle.callingPractice === undefined || callingPracticeMastered(s)) return;
  delete battle.callingPractice; // The resolution cannot grant the same practice credit twice.
  const count = callingPracticeCount(s)+1;
  s.callingPractice = count;
  note(s, count === CALLING_PRACTICE_GOAL
    ? ['職業技の実践を修了した！ 今後の職業技で連携を1度伸ばせる。',
      'Calling practice mastered! Your calling technique can now build one extra combo per encounter.']
    : ['職業技の実践を振り返った。'+count+'/'+CALLING_PRACTICE_GOAL,
      'Reflected on your calling technique. '+count+'/'+CALLING_PRACTICE_GOAL], 'good');
}
