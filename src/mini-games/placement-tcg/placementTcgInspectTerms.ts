import {
  getPlacementEffectTerms,
  type PlacementEffectProgram,
  type PlacementEffectTermDefinition,
} from './placementTcgEffectDsl';

export interface PlacementInspectTerm extends PlacementEffectTermDefinition {
  hiragana?: { label: string; description: string };
}

const targetTerm = (
  key: string,
  label: [jp: string, en: string, hira: string],
  description: [jp: string, en: string, hira: string],
): PlacementInspectTerm => ({
  key: 'BREAK_SUPPORT_TARGET:' + key,
  category: 'TARGET',
  label: { jp: label[0], en: label[1] },
  description: { jp: description[0], en: description[1] },
  hiragana: { label: label[2], description: description[2] },
});

const supportTargets: Partial<Record<string, PlacementInspectTerm>> = {
  ENEMY_ANY: targetTerm('ENEMY_ANY', ['敵サポート1枚', 'One enemy Support', 'てきサポート1まい'],
    ['左から最初に見つかった敵サポートを選びます。敵ユニットは対象ではありません。',
      'Selects the first enemy Support from the left, not an enemy unit.',
      'ひだりから さいしょに みつかった てきサポートを えらびます。てきユニットは たいしょうでは ありません。']),
  ENEMY_ALL: targetTerm('ENEMY_ALL', ['敵サポートすべて', 'All enemy Supports', 'てきサポートすべて'],
    ['敵側に置かれたすべてのサポートが対象です。敵ユニットは対象ではありません。',
      'Targets every enemy Support, not enemy units.',
      'てきがわに おかれた すべての サポートが たいしょうです。てきユニットは たいしょうでは ありません。']),
  ENEMY_SAME_LANE: targetTerm('ENEMY_SAME_LANE', ['同じレーンの敵サポート', 'Enemy Support in this lane', 'おなじレーンの てきサポート'],
    ['同じレーンの敵側サポートが対象です。', 'Targets the enemy Support in this lane.',
      'おなじレーンの てきがわサポートが たいしょうです。']),
  SUPPORT_SAME_LANE: targetTerm('SUPPORT_SAME_LANE', ['同じレーンの味方サポート', 'Allied Support in this lane', 'おなじレーンの みかたサポート'],
    ['同じレーンの味方側サポートが対象です。', 'Targets the allied Support in this lane.',
      'おなじレーンの みかたがわサポートが たいしょうです。']),
};

// Resolve targets per step so mixed cards retain their actual unit and mark terms.
export const getPlacementInspectTerms = (program: PlacementEffectProgram): PlacementInspectTerm[] => {
  if (!program.steps.some(step => step.action === 'BREAK_SUPPORT')) return getPlacementEffectTerms(program);
  const terms = new Map<string, PlacementInspectTerm>();
  for (const step of program.steps) {
    for (const definition of getPlacementEffectTerms({ ...program, steps: [step] })) {
      const item = step.action === 'BREAK_SUPPORT' && definition.category === 'TARGET'
        ? supportTargets[definition.key] ?? definition
        : definition;
      terms.set(item.key, item);
    }
  }
  return [...terms.values()];
};
