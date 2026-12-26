import type { SubjectCategoryType } from '../subjectConfig';
import type { LanguageMode } from '../types';
import { trans } from './textUtils';

const JAPANESE_CURRICULUM_UNIT_CATEGORIES = new Set<SubjectCategoryType>([
  'MATH',
  'MATH_GRADES',
  'KOKUGO_GRADES',
  'KANJI',
  'KANKEN',
  'HARD_KANJI',
  'LIFE',
  'SCIENCE',
  'SOCIAL',
  'ENGLISH',
  'SUMMARY',
  'MAP_PREF',
  'IT_INFO',
  'UPPER_MODERN',
  'UPPER_CLASSICS',
  'UPPER_ENGLISH',
  'UPPER_INFORMATION',
  'UPPER_TRIVIA',
  'UPPER_MATH',
  'UPPER_SCIENCE',
  'UPPER_SOCIETY',
  'UPPER_ESSAY',
  'ATLAS_FAUNA',
  'ATLAS_FLORA',
  'ATLAS_OBJECT',
  'ATLAS_LING',
  'ATLAS_EARTH',
  'ATLAS_SPACE',
  'ATLAS_BODY',
  'ATLAS_MEAL',
  'ATLAS_TRANSIT',
  'ATLAS_MEDIA',
  'ATLAS_CRAFT',
  'ATLAS_PLAY',
  'ATLAS_ART',
  'ATLAS_SCI',
  'ATLAS_KAN',
  'ATLAS_JP',
  'ATLAS_WORLD',
  'ATLAS_LANG1',
  'ATLAS_LANG2',
  'ATLAS_LANG3',
  'ATLAS_LANG4',
  'ATLAS_LANG5',
  'ATLAS_HIST',
  'ATLAS_PHYS',
  'PRO_PHARM',
  'PRO_HEALTH',
  'PRO_FOOD',
  'PRO_ELEC',
  'PRO_BUILD',
  'PRO_CRAFT',
  'PRO_MOVE',
  'PRO_LAW',
  'PRO_FIN',
  'PRO_INFO',
  'PRO_EDU',
  'PRO_SERVICE',
  'PRO_GREEN',
  'UPPER_ARTS',
  'UPPER_WELL',
  'UPPER_CAREER',
  'UPPER_HUM',
  'UPPER_SOC',
  'UPPER_STEM',
  'UPPER_TECH',
  'UPPER_MED',
  'UPPER_ENV',
  'UPPER_GLOBAL',
  'UPPER_PRACTICAL',
]);

const NATIVE_ENGLISH_UNIT_CATEGORIES = new Set<SubjectCategoryType>([
  'NATIVE_ELA',
  'NATIVE_MATH',
  'NATIVE_SCIENCE',
  'NATIVE_SOCIAL',
  'NATIVE_JAPANESE',
]);

const hasJapaneseScript = (value: string) => /[\u3040-\u30ff\u3400-\u9fff]/.test(value);

export const shouldKeepJapaneseProblemUnitName = (
  name: string,
  categoryId?: SubjectCategoryType,
) => {
  if (categoryId && NATIVE_ENGLISH_UNIT_CATEGORIES.has(categoryId)) return false;
  if (categoryId && JAPANESE_CURRICULUM_UNIT_CATEGORIES.has(categoryId)) return true;
  return hasJapaneseScript(name);
};

// The two player-facing problem selection screens intentionally show the
// curriculum's original Japanese unit label in every language mode. Subject
// names, controls, and explanatory copy continue to use the selected locale.
export const formatProblemSelectionUnitName = (name: string) => name;

export const formatProblemUnitName = (
  name: string,
  languageMode: LanguageMode,
  categoryId?: SubjectCategoryType,
) => {
  if (languageMode !== 'ENGLISH') return name;
  // Daily assignments compose labels from independently translated category and
  // unit names. Translate each segment so the generic sentence fallback cannot
  // swallow an entire composite label.
  return name
    .split(/(\s*[/：:]\s*)/)
    .map((segment) => {
      if (/^\s*[/：:]\s*$/.test(segment)) {
        return segment.includes('/') ? ' / ' : ': ';
      }
      return segment
        .split(/\s+/)
        .filter(Boolean)
        .map((part) => trans(part, languageMode))
        .join(' ');
    })
    .join('')
    .replace(/\s{2,}/g, ' ')
    .trim();
};
