import { ProblemSetTabs, examLabel, examClass } from './ProblemSetTabs';
import { ATLAS_CATEGORIES } from '../data/atlasCatalog';
import { PROFESSIONAL_CATEGORIES } from '../data/studyUnitCatalog';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { readPoints } from '../point-exchange/store';
import { checkUnitRotation, configuredUnitGrade, inferredUnitGrade, readUnitRotation, writeUnitRotation } from '../utils/unitRotation';
import { AnswerMode, GameMode, LanguageMode } from '../types';
import {
  Brain, Book, Languages, FlaskConical, Globe, MapPin,
  Home, ArrowLeft, GraduationCap
} from 'lucide-react';
import { audioService } from '../services/audioService';
import { storageService } from '../services/storageService';
import { SUBJECT_CATEGORIES, SubjectCategoryConfig, SubjectCategoryType } from '../subjectConfig';
import { ENGLISH_GRADE_UNITS } from '../englishUnitConfig';
import { NATIVE_ENGLISH_GRADE_UNITS, NativeEnglishSubjectId } from '../nativeEnglishUnitConfig';
import { SCIENCE_GRADE_UNITS, getScienceGradeMode } from '../scienceUnitConfig';
import { SOCIAL_GRADE_UNITS, getSocialGradeMode } from '../socialUnitConfig';
import { trans, transProblemSubjectName } from '../utils/textUtils';
import { assetUrl } from '../utils/assetPaths';
import { saveAnswerModePreference } from '../utils/answerMode';
import { getInitialProblemSetView, type ProblemSetView } from '../utils/localePreferences';
import { formatProblemSelectionUnitName } from '../utils/problemUnitName';
import type { VisualThemeId } from '../data/visualThemes';
import { KOKUGO_GRADE_UNITS, MATH_GRADE_UNITS, UPPER_PROBLEM_CATEGORIES } from '../data/studyUnitCatalog';
export { UPPER_PROBLEM_CATEGORIES } from '../data/studyUnitCatalog';

interface ModeSelectionScreenProps {
  onSelectMode: (mode: GameMode, modePool?: string[], answerMode?: AnswerMode) => void;
  onBack: () => void;
  languageMode: LanguageMode;
  modeMasteryMap?: Record<string, boolean>;
  modeCorrectCounts?: Record<string, number>;
  visualTheme?: VisualThemeId;
  fixedAnswerMode?: AnswerMode;
  bypassUnitRotation?: boolean;
}

interface SelectableUnitOption {
  id: string;
  name: string;
  mode?: string;
  modes?: string[];
}

const UNIT_MASTERY_TARGET = 100;
export const UPPER_KANJI_SUB_MODE_IDS = new Set(['K10', 'K11', 'K12']);
const HARD_KANJI_SUB_MODE_IDS = new Set([
  'HK_JUKUJIKUN',
  'HK_FLORA',
  'HK_ATEJI',
  'HK_PLACE',
  'HK_KOKUJI',
  'HK_CLASSICS',
  'HK_YOJI',
  'HK_HISTORY',
  'HK_MIXED',
]);
export const NATIVE_ENGLISH_PROBLEM_CATEGORIES: SubjectCategoryConfig[] = [
  {
    id: 'NATIVE_ELA',
    name: 'ELA',
    color: 'indigo',
    uiType: 'grade_term',
    subModes: [{ id: 'NE_ELA', name: 'English Language Arts', mode: GameMode.NATIVE_ELA_G1 }],
  },
  {
    id: 'NATIVE_MATH',
    name: 'Math',
    color: 'emerald',
    uiType: 'grade_term',
    subModes: [{ id: 'NE_MATH', name: 'Math', mode: GameMode.NATIVE_MATH_G1 }],
  },
  {
    id: 'NATIVE_SCIENCE',
    name: 'Science',
    color: 'amber',
    uiType: 'grade_term',
    subModes: [{ id: 'NE_SCIENCE', name: 'Science', mode: GameMode.NATIVE_SCIENCE_G1 }],
  },
  {
    id: 'NATIVE_SOCIAL',
    name: 'Social Studies',
    color: 'orange',
    uiType: 'grade_term',
    subModes: [{ id: 'NE_SOCIAL', name: 'Social Studies', mode: GameMode.NATIVE_SOCIAL_G1 }],
  },
  {
    id: 'NATIVE_JAPANESE',
    name: 'Japanese',
    color: 'rose',
    uiType: 'grade_term',
    subModes: [{ id: 'NE_JAPANESE', name: 'Japanese', mode: GameMode.NATIVE_JAPANESE_G1 }],
  },
];

export const CATEGORY_LABELS: Record<SubjectCategoryType, string> = {
  MATH: '計算',
  MATH_GRADES: '算数・数学',
  KOKUGO_GRADES: '国語',
  KANJI: '漢字',
  KANKEN: '漢検',
  HARD_KANJI: '難読漢字',
  LIFE: '生活',
  SCIENCE: '理科',
  SOCIAL: '社会',
  ENGLISH: '英語',
  SUMMARY: 'まとめ',
  MAP_PREF: '地図・日本',
  IT_INFO: 'ICT・情報',
  UPPER_MODERN: '現代文・語彙',
  UPPER_CLASSICS: '古典',
  UPPER_ENGLISH: '英語',
  UPPER_INFORMATION: '情報',
  UPPER_TRIVIA: '雑学',
  UPPER_MATH: '数学',
  UPPER_SCIENCE: '理科',
  UPPER_SOCIETY: '地歴・公民',
  UPPER_ESSAY: '小論文・探究',
  ATLAS_FAUNA: '動物と行動',
  ATLAS_FLORA: '植物と菌類',
  ATLAS_OBJECT: '身近な物と発明',
  ATLAS_LING: '世界の文字と言語',
  ATLAS_EARTH: '地球と天気',
  ATLAS_SPACE: '宇宙と探査',
  ATLAS_BODY: '人体と感覚',
  ATLAS_MEAL: '食べ物と料理',
  ATLAS_TRANSIT: '乗り物と建築',
  ATLAS_MEDIA: '情報とメディア',
  ATLAS_CRAFT: '暮らしと伝統文化',
  ATLAS_PLAY: 'スポーツと遊び',
  ATLAS_ART: '文化と思想',
  ATLAS_SCI: '周期表',
  ATLAS_KAN: '常用漢字辞典',
  ATLAS_JP: '日本地名辞典',
  ATLAS_WORLD: '世界の国・地域',
  ATLAS_LANG1: '世界の言葉 1',
  ATLAS_LANG2: '世界の言葉 2',
  ATLAS_LANG3: '世界の言葉 3',
  ATLAS_LANG4: '世界の言葉 4',
  ATLAS_LANG5: '世界の言葉 5',
  ATLAS_HIST: '歴史年表',
  ATLAS_PHYS: '科学と単位',
  PRO_PHARM: '薬剤師・登録販売者',
  PRO_HEALTH: '医療・福祉',
  PRO_FOOD: '食品衛生・調理',
  PRO_ELEC: '電気・設備・保安',
  PRO_BUILD: '建設・不動産',
  PRO_CRAFT: '製造・整備・安全',
  PRO_MOVE: '運輸・物流・観光',
  PRO_LAW: '法律・労務',
  PRO_FIN: '会計・経営・金融',
  PRO_INFO: 'IT・通信',
  PRO_EDU: '教育・相談支援',
  PRO_SERVICE: '生活・接客サービス',
  PRO_GREEN: '農林水産・環境',
  UPPER_ARTS: '高校・芸術と表現',
  UPPER_WELL: '高校・保健体育と家庭',
  UPPER_CAREER: '高校・専門教科',
  UPPER_HUM: '大学・人文と教育',
  UPPER_SOC: '大学・社会と経営',
  UPPER_STEM: '大学・理学と数理',
  UPPER_TECH: '大学・工学と情報',
  UPPER_MED: '大学・医歯薬と保健',
  UPPER_ENV: '大学・農学と環境',
  UPPER_GLOBAL: '高校・大学の外国語',
  UPPER_PRACTICAL: '生活実用',
  NATIVE_ELA: 'ELA',
  NATIVE_MATH: 'Math',
  NATIVE_SCIENCE: 'Science',
  NATIVE_SOCIAL: 'Social Studies',
  NATIVE_JAPANESE: 'Japanese',
};

const SUBMODE_LABELS: Record<string, string> = {
  ADD_1DIGIT: '1けたのたし算',
  ADD_1DIGIT_CARRY: 'たし算（くりあがり）',
  SUB_1DIGIT: '1けたのひき算',
  SUB_1DIGIT_BORROW: 'ひき算（くりさがり）',
  ADDITION: '2けたのたし算',
  SUBTRACTION: '2けたのひき算',
  MULTIPLICATION: 'かけ算',
  DIVISION: 'わり算',
  MIXED: 'ミックス',
  K1: '小1漢字',
  K2: '小2漢字',
  K3: '小3漢字',
  K4: '小4漢字',
  K5: '小5漢字',
  K6: '小6漢字',
  K7: '中1漢字',
  K8: '中2漢字',
  K9: '中3漢字',
  K10: '高校基礎',
  K11: '高校標準',
  K12: '高校発展',
  K_MIXED: 'ミックス',
  KK10: '漢検10級',
  KK9: '漢検9級',
  KK8: '漢検8級',
  KK7: '漢検7級',
  KK6: '漢検6級',
  KK5: '漢検5級',
  KK4: '漢検4級',
  KK3: '漢検3級',
  KK_PRE2: '漢検準2級',
  KK2: '漢検2級',
  KK_PRE1: '漢検準1級',
  KK1: '漢検1級',
  KK_MIXED: 'ミックス',
  HK_JUKUJIKUN: '超難読 熟字訓',
  HK_FLORA: '動植物 極',
  HK_ATEJI: '当て字・外来語 極',
  HK_PLACE: '地名・国名 難読',
  HK_KOKUJI: '国字・和製漢字',
  HK_CLASSICS: '仏教・神道・古典語',
  HK_YOJI: '四字熟語 極',
  HK_HISTORY: '古典表記・歴史語彙',
  HK_MIXED: 'ミックス',
  E_ES: '小学校英語',
  E_J1: '中1英語',
  E_J2: '中2英語',
  E_J3: '中3英語',
  E_MIXED: 'ミックス',
  C1: '会話 Lv1',
  C2: '会話 Lv2',
  C3: '会話 Lv3',
  C4: '会話 Lv4',
  C5: '会話 Lv5',
  MS: '地図記号',
  PF: '都道府県',
  PC: '県庁所在地',
  IT_WIN: 'Windows',
  IT_IPAD: 'iPad',
  IT_CHROME: 'Chromebook',
  IT_NET: 'スマホ・ネット',
  IT_LIT: '情報リテラシー',
  IT_PROG: 'プログラミング',
  IT_SEC: 'モラル・セキュリティ',
  NE_ELA: 'English Language Arts',
  NE_MATH: 'Math',
  NE_SCIENCE: 'Science',
  NE_SOCIAL: 'Social Studies',
  NE_JAPANESE: 'Japanese',
  UPPER_MODERN_VOCAB: '評論語彙・読解語',
  UPPER_CLASSICS: '古文・漢文基礎',
  UPPER_ENGLISH: '高校英語基礎',
  UPPER_INFORMATION: '情報I・ネット活用',
  UPPER_TRIVIA: '一般常識・科学雑学',
  HOBBY_BOARD_GAMES: 'ボードゲーム',
  HOBBY_TRPG: 'TRPG',
  HOBBY_CARD_GAMES: 'カードゲーム',
  HOBBY_SHOGI: '将棋',
  HOBBY_GO: '囲碁',
  HOBBY_CHESS: 'チェス',
  HOBBY_MAHJONG: '麻雀',
  HOBBY_FISHING: '釣り',
  HOBBY_CAMPING: 'キャンプ',
  HOBBY_HIKING: '登山',
  HOBBY_PHOTOGRAPHY: '写真',
  HOBBY_VIDEO: '動画制作',
  HOBBY_MUSIC_LISTENING: '音楽鑑賞',
  HOBBY_INSTRUMENTS: '楽器演奏',
  HOBBY_GARDENING: '園芸',
  HOBBY_COOKING: '料理',
  HOBBY_BAKING: 'お菓子作り',
  HOBBY_HANDICRAFT: '手芸',
  HOBBY_PLASTIC_MODELS: 'プラモデル',
  HOBBY_RAILWAY: '鉄道',
  HOBBY_BICYCLE: '自転車',
  HOBBY_ASTRONOMY: '天体観測',
  HOBBY_INSECTS: '昆虫観察',
  HOBBY_AQUARIUM_FISH: '水族館・魚',
  HOBBY_ZOO_ANIMALS: '動物園・動物',
  UPPER_MATH_NUM_EXPR: '数と式',
  UPPER_MATH_QUADRATIC: '二次関数',
  UPPER_MATH_GEOMETRY: '図形と計量',
  UPPER_MATH_PROB_STATS: '確率・統計',
  UPPER_MATH_TRIGONOMETRY: '三角関数',
  UPPER_MATH_SEQUENCE: '数列',
  UPPER_MATH_VECTOR: 'ベクトル',
  UPPER_MATH_CALCULUS: '微分・積分基礎',
  UPPER_SCIENCE_PHYSICS: '物理基礎',
  UPPER_SCIENCE_CHEMISTRY: '化学基礎',
  UPPER_SCIENCE_BIOLOGY: '生物基礎',
  UPPER_SCIENCE_EARTH: '地学基礎',
  UPPER_SCIENCE_MECHANICS: '力学演習',
  UPPER_SCIENCE_ELECTROMAGNETISM: '電磁気',
  UPPER_SCIENCE_ORGANIC: '有機化学',
  UPPER_SCIENCE_GENETICS: '遺伝・進化',
  UPPER_SOCIETY_JAPAN_HISTORY: '日本史基礎',
  UPPER_SOCIETY_WORLD_HISTORY: '世界史基礎',
  UPPER_SOCIETY_GEOGRAPHY: '地理基礎',
  UPPER_SOCIETY_CIVICS: '公民・政治経済',
  UPPER_SOCIETY_MODERN_JAPAN: '近現代日本史',
  UPPER_SOCIETY_MODERN_WORLD: '近現代世界史',
  UPPER_SOCIETY_GIS_MAP: '地図・GIS',
  UPPER_SOCIETY_ETHICS_PUBLIC: '倫理・公共',
  UPPER_ESSAY_VOCAB: '小論文語彙',
  UPPER_ESSAY_LOGIC: '論点整理',
  UPPER_ESSAY_DATA_READING: '資料読解',
  UPPER_ESSAY_RESEARCH: '探究・研究法',
  UPPER_ESSAY_ISSUE_FINDING: '課題発見',
  UPPER_ESSAY_DATA_ANALYSIS: 'データ分析',
  UPPER_ESSAY_PRESENTATION: 'プレゼン・発表',
  UPPER_ESSAY_REPORT_WRITING: 'レポート作法',
  UPPER_PRACTICAL_MONEY: 'お金・金融',
  UPPER_PRACTICAL_LAW: '法律・契約',
  UPPER_PRACTICAL_HEALTH: '健康・医療リテラシー',
  UPPER_PRACTICAL_SAFETY: '防災・安全',
  UPPER_PRACTICAL_TAX_SOCIAL: '税金・社会保険',
  UPPER_PRACTICAL_WORK_CAREER: '労働・進路',
  UPPER_PRACTICAL_HOUSING_CONTRACT: '住まい・契約',
  UPPER_PRACTICAL_NET_SAFETY: 'ネット生活安全',
  UPPER_MATH_EXP_LOG: '指数・対数',
  UPPER_MATH_COMPLEX: '複素数平面',
  UPPER_MATH_ADV_PROB: '場合の数発展',
  UPPER_MATH_STAT_INFERENCE: '統計的推測',
  UPPER_MATH_MATH_HISTORY: '数学史・活用',
  UPPER_SCIENCE_ENVIRONMENT: '環境科学',
  UPPER_SCIENCE_ASTRONOMY: '天文・宇宙',
  UPPER_SCIENCE_LAB: '実験・探究',
  UPPER_SCIENCE_MEDICAL: '医療・生命科学',
  UPPER_SCIENCE_ENGINEERING: '科学技術',
  UPPER_SOCIETY_LAW_RIGHTS: '法と人権',
  UPPER_SOCIETY_ECONOMICS_ADV: '経済発展',
  UPPER_SOCIETY_INTL_RELATIONS: '国際関係',
  UPPER_SOCIETY_REGIONAL_STUDIES: '地域研究',
  UPPER_SOCIETY_CURRENT_AFFAIRS: '現代社会課題',
  UPPER_ESSAY_DEBATE: 'ディベート',
  UPPER_ESSAY_DESIGN_THINKING: 'デザイン思考',
  UPPER_ESSAY_MEDIA_LITERACY: 'メディア読解',
  UPPER_ESSAY_ACADEMIC_WORDS: '学術語彙',
  UPPER_ESSAY_INTERVIEW_FIELD: '聞き取り調査',
  UPPER_PRACTICAL_COOK_NUTRITION: '料理・栄養',
  UPPER_PRACTICAL_COMMUNICATION: 'コミュニケーション',
  UPPER_PRACTICAL_DIGITAL_PRODUCTIVITY: 'デジタル効率化',
  UPPER_PRACTICAL_CHILD_WELFARE: '福祉・子育て',
  UPPER_PRACTICAL_ENTREPRENEURSHIP: '起業・企画',
  UPPER_MATH_LINEAR_ALGEBRA: '線形代数入門',
  UPPER_MATH_ANALYTIC_GEOMETRY: '解析幾何',
  UPPER_MATH_OPTIMIZATION: '最適化',
  UPPER_MATH_DISCRETE: '離散数学',
  UPPER_MATH_FINANCE: '金融数学',
  UPPER_SCIENCE_THERMODYNAMICS: '熱とエネルギー',
  UPPER_SCIENCE_WAVES_OPTICS: '波動・光学',
  UPPER_SCIENCE_INORGANIC: '無機化学',
  UPPER_SCIENCE_ECOLOGY_ADV: '生態・進化発展',
  UPPER_SCIENCE_GEO_WEATHER: '地質・気象発展',
  UPPER_SOCIETY_ANCIENT_WORLD: '古代文明',
  UPPER_SOCIETY_MEDIEVAL_WORLD: '中世世界',
  UPPER_SOCIETY_CULTURE_HISTORY: '文化史',
  UPPER_SOCIETY_POLITICAL_THOUGHT: '政治思想',
  UPPER_SOCIETY_JAPAN_GEOGRAPHY: '日本地理',
  UPPER_ESSAY_CREATIVE_WRITING: '表現技法',
  UPPER_ESSAY_POLICY_PROPOSAL: '政策提案',
  UPPER_ESSAY_SOURCE_CRITIQUE: '資料批判',
  UPPER_ESSAY_CAREER_ADMISSION: '志望理由・面接',
  UPPER_ESSAY_STATEMENT_LOGIC: '文章論理',
  UPPER_PRACTICAL_TIME_MANAGEMENT: '時間管理',
  UPPER_PRACTICAL_EMERGENCY_FIRSTAID: '応急手当',
  UPPER_PRACTICAL_CONSUMER_TROUBLE: '消費者トラブル',
  UPPER_PRACTICAL_PUBLIC_SERVICES: '公共サービス',
  UPPER_PRACTICAL_RELATIONSHIP: '人間関係・メンタル',
  UPPER_MATH_DERIVATIVE_APP: '微分応用',
  UPPER_MATH_INTEGRAL_APP: '積分応用',
  UPPER_MATH_PROOF_ADV: '証明発展',
  UPPER_MATH_FUNCTION_MIX: '関数総合',
  UPPER_MATH_DATA_SCIENCE: 'データサイエンス基礎',
  UPPER_SCIENCE_ATOMIC_QUANTUM: '原子・量子',
  UPPER_SCIENCE_MATERIALS: '材料科学',
  UPPER_SCIENCE_FOOD: '食品科学',
  UPPER_SCIENCE_OCEAN: '海洋科学',
  UPPER_SCIENCE_DISASTER: '防災科学',
  UPPER_SOCIETY_WORLD_GEO_ADV: '世界地理発展',
  UPPER_SOCIETY_JAPAN_POLITICS: '日本政治',
  UPPER_SOCIETY_LOCAL_GOV: '地方自治',
  UPPER_SOCIETY_MEDIA_SOCIAL: 'メディア社会',
  UPPER_SOCIETY_ENV_POLICY: '環境政策',
  UPPER_ESSAY_LOGIC_PUZZLE: '論理パズル',
  UPPER_ESSAY_BOOK_READING: '課題図書読解',
  UPPER_ESSAY_SUMMARY: '要約トレーニング',
  UPPER_ESSAY_COMPARATIVE_CULTURE: '比較文化論',
  UPPER_ESSAY_PROJECT_MANAGEMENT: 'プロジェクト管理',
  UPPER_PRACTICAL_BUDGET_ADV: '家計管理発展',
  UPPER_PRACTICAL_INVESTMENT: '投資リテラシー',
  UPPER_PRACTICAL_TRAVEL_TRANSPORT: '交通・旅行',
  UPPER_PRACTICAL_CEREMONY_MANNERS: '冠婚葬祭マナー',
  UPPER_PRACTICAL_CARE_NURSING: '介護・看護入門',
};

const getCategoryIcon = (id: SubjectCategoryType) => {
  switch (id) {
    case 'MATH': return <Brain size={20} />;
    case 'KOKUGO_GRADES': return <Book size={20} />;
    case 'KANJI': return <Book size={20} />;
    case 'KANKEN': return <Book size={20} />;
    case 'HARD_KANJI': return <Book size={20} />;
    case 'ENGLISH': return <Languages size={20} />;
    case 'NATIVE_ELA': return <Book size={20} />;
    case 'NATIVE_MATH': return <Brain size={20} />;
    case 'NATIVE_SCIENCE': return <FlaskConical size={20} />;
    case 'NATIVE_SOCIAL': return <Globe size={20} />;
    case 'NATIVE_JAPANESE': return <Languages size={20} />;
    case 'UPPER_ENGLISH': return <Languages size={20} />;
    case 'UPPER_MODERN': return <Book size={20} />;
    case 'UPPER_CLASSICS': return <Book size={20} />;
    case 'UPPER_INFORMATION': return <Brain size={20} />;
    case 'UPPER_TRIVIA': return <GraduationCap size={20} />;
    case 'UPPER_MATH': return <Brain size={20} />;
    case 'UPPER_SCIENCE': return <FlaskConical size={20} />;
    case 'UPPER_SOCIETY': return <Globe size={20} />;
    case 'UPPER_ESSAY': return <Book size={20} />;
    case 'ATLAS_FAUNA':
    case 'ATLAS_FLORA':
    case 'ATLAS_OBJECT':
    case 'ATLAS_LING':
    case 'ATLAS_EARTH':
    case 'ATLAS_SPACE':
    case 'ATLAS_BODY':
    case 'ATLAS_MEAL':
    case 'ATLAS_TRANSIT':
    case 'ATLAS_MEDIA':
    case 'ATLAS_CRAFT':
    case 'ATLAS_PLAY':
    case 'ATLAS_ART':
    case 'ATLAS_SCI':
    case 'ATLAS_KAN':
    case 'ATLAS_JP':
    case 'ATLAS_WORLD':
    case 'ATLAS_LANG1':
    case 'ATLAS_LANG2':
    case 'ATLAS_LANG3':
    case 'ATLAS_LANG4':
    case 'ATLAS_LANG5':
    case 'ATLAS_HIST':
    case 'ATLAS_PHYS':
      return <Book size={20} />;
    case 'PRO_PHARM':
    case 'PRO_HEALTH':
    case 'PRO_FOOD':
    case 'PRO_ELEC':
    case 'PRO_BUILD':
    case 'PRO_CRAFT':
    case 'PRO_MOVE':
    case 'PRO_LAW':
    case 'PRO_FIN':
    case 'PRO_INFO':
    case 'PRO_EDU':
    case 'PRO_SERVICE':
    case 'PRO_GREEN':
    case 'UPPER_ARTS':
    case 'UPPER_WELL':
    case 'UPPER_CAREER':
    case 'UPPER_HUM':
    case 'UPPER_SOC':
    case 'UPPER_STEM':
    case 'UPPER_TECH':
    case 'UPPER_MED':
    case 'UPPER_ENV':
    case 'UPPER_GLOBAL': return <GraduationCap size={20} />;
    case 'UPPER_PRACTICAL': return <Home size={20} />;
    case 'LIFE': return <Home size={20} />;
    case 'SCIENCE': return <FlaskConical size={20} />;
    case 'SOCIAL': return <Globe size={20} />;
    case 'SUMMARY': return <GraduationCap size={20} />;
    case 'MAP_PREF': return <MapPin size={20} />;
    default: return <Home size={20} />;
  }
};

const getCategoryClasses = (color: string) => {
  switch (color) {
    case 'emerald': return { bg: 'bg-emerald-600', hover: 'hover:bg-emerald-500', text: 'text-emerald-400', border: 'border-emerald-900' };
    case 'cyan': return { bg: 'bg-cyan-600', hover: 'hover:bg-cyan-500', text: 'text-cyan-400', border: 'border-cyan-900' };
    case 'indigo': return { bg: 'bg-indigo-600', hover: 'hover:bg-indigo-500', text: 'text-indigo-400', border: 'border-indigo-900' };
    case 'amber': return { bg: 'bg-amber-600', hover: 'hover:bg-amber-500', text: 'text-amber-400', border: 'border-amber-900' };
    case 'orange': return { bg: 'bg-orange-600', hover: 'hover:bg-orange-500', text: 'text-orange-400', border: 'border-orange-900' };
    case 'rose': return { bg: 'bg-rose-600', hover: 'hover:bg-rose-500', text: 'text-rose-400', border: 'border-rose-900' };
    default: return { bg: 'bg-slate-600', hover: 'hover:bg-slate-500', text: 'text-slate-400', border: 'border-slate-900' };
  }
};

const getDisplayGradeLabel = (grade: number, languageMode: LanguageMode) =>
  languageMode === 'ENGLISH'
    ? (grade <= 6 ? `Grade ${grade}` : `JH ${grade - 6}`)
    : languageMode === 'JAPANESE'
      ? (grade <= 6 ? `${grade}年` : `中${grade - 6}`)
      : (grade <= 6 ? `${grade}ねん` : `ちゅう${grade - 6}`);

const getDisplayTermLabel = (term: number, languageMode: LanguageMode) =>
  languageMode === 'ENGLISH' ? `Term ${term}` : languageMode === 'JAPANESE' ? `${term}学期` : `${term}がっき`;

const getKanjiGradeMode = (grade: number): string => `KANJI_${grade}`;

const getGradeSummaryModes = (grade: number): string[] => {
  const modes = [
    ...(MATH_GRADE_UNITS[grade] || []).flatMap((unit) => unit.modes || (unit.mode ? [unit.mode] : [])),
    ...(KOKUGO_GRADE_UNITS[grade] || []).flatMap((unit) => unit.modes || (unit.mode ? [unit.mode] : [])),
    getKanjiGradeMode(grade),
    ...(ENGLISH_GRADE_UNITS[grade] || []).map((unit) => unit.mode),
    ...(SCIENCE_GRADE_UNITS[grade] || []).map((unit) => unit.mode),
    ...(SOCIAL_GRADE_UNITS[grade] || []).map((unit) => unit.mode),
  ];

  return Array.from(new Set(modes.filter(Boolean)));
};

const getGradeSummaryUnit = (grade: number): SelectableUnitOption => ({
  id: `GRADE_SUMMARY_${grade}`,
  name: '総まとめ（全教科+漢字）',
  modes: getGradeSummaryModes(grade),
});

const isNativeEnglishCategory = (categoryId: SubjectCategoryType): categoryId is NativeEnglishSubjectId =>
  categoryId === 'NATIVE_ELA' ||
  categoryId === 'NATIVE_MATH' ||
  categoryId === 'NATIVE_SCIENCE' ||
  categoryId === 'NATIVE_SOCIAL' ||
  categoryId === 'NATIVE_JAPANESE';

export const getCurrentUnitsForCategory = (categoryId: SubjectCategoryType, grade: number): SelectableUnitOption[] => {
  if (categoryId === 'SUMMARY') {
    const summaryUnit = getGradeSummaryUnit(grade);
    return summaryUnit.modes && summaryUnit.modes.length > 0 ? [summaryUnit] : [];
  }
  if (isNativeEnglishCategory(categoryId)) return (NATIVE_ENGLISH_GRADE_UNITS[categoryId][grade] || []).map((unit) => ({ ...unit, modes: [unit.mode] }));
  if (categoryId === 'ENGLISH') return (ENGLISH_GRADE_UNITS[grade] || []).map((unit) => ({ ...unit, modes: [unit.mode] }));
  if (categoryId === 'LIFE') return (SCIENCE_GRADE_UNITS[grade] || []).filter((unit) => unit.mode.startsWith('LIFE_')).map((unit) => ({ ...unit, modes: [unit.mode] }));
  if (categoryId === 'SCIENCE') return (SCIENCE_GRADE_UNITS[grade] || []).filter((unit) => unit.mode.startsWith('SCIENCE_')).map((unit) => ({ ...unit, modes: [unit.mode] }));
  if (categoryId === 'SOCIAL') return (SOCIAL_GRADE_UNITS[grade] || []).map((unit) => ({ ...unit, modes: [unit.mode] }));
  if (categoryId === 'KOKUGO_GRADES') return (KOKUGO_GRADE_UNITS[grade] || []).map((unit) => ({ ...unit, modes: unit.modes || (unit.mode ? [unit.mode] : []) }));
  if (categoryId === 'MATH_GRADES') return (MATH_GRADE_UNITS[grade] || []).map((unit) => ({ ...unit, modes: unit.modes || (unit.mode ? [unit.mode] : []) }));
  return [];
};

export const getAllSelectableUnits = (): SelectableUnitOption[] => [
  ...Array.from({ length: 9 }, (_, index) => getGradeSummaryUnit(index + 1)),
  ...Object.values(NATIVE_ENGLISH_GRADE_UNITS).flatMap((gradeUnits) => Object.values(gradeUnits).flat()).map((unit) => ({ ...unit, modes: [unit.mode] })),
  ...Object.values(ENGLISH_GRADE_UNITS).flat().map((unit) => ({ ...unit, modes: [unit.mode] })),
  ...Object.values(SCIENCE_GRADE_UNITS).flat().map((unit) => ({ ...unit, modes: [unit.mode] })),
  ...Object.values(SOCIAL_GRADE_UNITS).flat().map((unit) => ({ ...unit, modes: [unit.mode] })),
  ...Object.values(KOKUGO_GRADE_UNITS).flat().map((unit) => ({ ...unit, modes: unit.modes || (unit.mode ? [unit.mode] : []) })),
  ...Object.values(MATH_GRADE_UNITS).flat().map((unit) => ({ ...unit, modes: unit.modes || (unit.mode ? [unit.mode] : []) })),
];

export const getSelectableGrades = (categoryId: SubjectCategoryType): number[] => {
  if (isNativeEnglishCategory(categoryId)) {
    return Object.keys(NATIVE_ENGLISH_GRADE_UNITS[categoryId])
      .map(Number)
      .sort((a, b) => a - b);
  }
  if (categoryId === 'LIFE') return [1, 2];
  if (categoryId === 'SCIENCE') return [3, 4, 5, 6, 7, 8, 9];
  if (categoryId === 'ENGLISH' || categoryId === 'SOCIAL') return [3, 4, 5, 6, 7, 8, 9];
  return [1, 2, 3, 4, 5, 6, 7, 8, 9];
};

const ModeSelectionScreen: React.FC<ModeSelectionScreenProps> = ({
  onSelectMode,
  onBack,
  languageMode,
  modeMasteryMap = {},
  modeCorrectCounts = {},
  visualTheme = 'elementary',
  fixedAnswerMode,
  bypassUnitRotation = false,
}) => {
  const rotation = useRef<ReturnType<typeof readUnitRotation> | null>(null);
  const masteryDialog = useRef<HTMLDialogElement>(null);
  const [reviewBreak, setReviewBreak] = useState<{ name: string; remaining: number } | null>(null);
  const studentGrade = configuredUnitGrade(storageService.getStudentProfile().grade || '');
  useEffect(() => {
    if (reviewBreak && !masteryDialog.current?.open) masteryDialog.current?.showModal();
  }, [reviewBreak]);
  const closeReviewBreak = () => { masteryDialog.current?.close(); setReviewBreak(null); };
  const L = (ja: string, en: string, hi: string) => languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? hi : ja;
  const [selectedCategory, setSelectedCategory] = useState<SubjectCategoryConfig>(SUBJECT_CATEGORIES[0]);
  const [selectedSubModeId, setSelectedSubModeId] = useState<string>(SUBJECT_CATEGORIES[0].subModes[0]?.id || '');
  const [selectedGrade, setSelectedGrade] = useState<number>(3);
  const [selectedTerm, setSelectedTerm] = useState<number>(1);
  const [selectedMathGrade, setSelectedMathGrade] = useState<number>(1);
  const [selectedMathUnitIds, setSelectedMathUnitIds] = useState<string[]>([]);
  const [problemSetView, setProblemSetView] = useState<ProblemSetView>(() => getInitialProblemSetView(storageService.getProblemSetView()));
  const displayedCategories = useMemo<SubjectCategoryConfig[]>(() => {
    const kanjiCategory = SUBJECT_CATEGORIES.find((cat) => cat.id === 'KANJI');
    if (problemSetView === 'nativeEnglish') {
      return NATIVE_ENGLISH_PROBLEM_CATEGORIES;
    }
    if (problemSetView === 'atlas') return ATLAS_CATEGORIES;
    if (problemSetView === 'professional') return PROFESSIONAL_CATEGORIES;
    if (problemSetView === 'upper') {
      return kanjiCategory
        ? [
            { ...kanjiCategory, subModes: kanjiCategory.subModes.filter((sub) => UPPER_KANJI_SUB_MODE_IDS.has(sub.id)) },
            ...UPPER_PROBLEM_CATEGORIES,
          ]
        : UPPER_PROBLEM_CATEGORIES;
    }
    return SUBJECT_CATEGORIES.map((cat) => (
      cat.id === 'KANJI'
        ? { ...cat, subModes: cat.subModes.filter((sub) => !UPPER_KANJI_SUB_MODE_IDS.has(sub.id)) }
        : cat.id === 'KANKEN'
        ? { ...cat, name: '漢検', subModes: cat.subModes.filter((sub) => !HARD_KANJI_SUB_MODE_IDS.has(sub.id)) }
        : cat
    ));
  }, [problemSetView]);
  const changeProblemSetView = (view: ProblemSetView) => {
    setProblemSetView(view);
    storageService.saveProblemSetView(view);
  };
  const defaultDisplayedCategory = displayedCategories[0] || SUBJECT_CATEGORIES[0];
  const isUnitCategory = selectedCategory.id === 'MATH_GRADES' || selectedCategory.id === 'KOKUGO_GRADES' || selectedCategory.id === 'ENGLISH' || selectedCategory.id === 'LIFE' || selectedCategory.id === 'SCIENCE' || selectedCategory.id === 'SOCIAL' || selectedCategory.id === 'SUMMARY' || isNativeEnglishCategory(selectedCategory.id);
  const [answerMode, setAnswerMode] = useState<AnswerMode>(fixedAnswerMode || 'CHOICE');
  const canSelectAnswerMode = selectedCategory.id === 'MATH' || selectedCategory.id === 'UPPER_MATH' || selectedCategory.id === 'KANJI' || selectedCategory.id === 'KANKEN' || selectedCategory.id === 'HARD_KANJI';
  const canSelectWritingAnswerMode = selectedCategory.id === 'KANJI' || selectedCategory.id === 'KANKEN' || selectedCategory.id === 'HARD_KANJI';

  useEffect(() => {
    if (!canSelectWritingAnswerMode && answerMode === 'WRITING') setAnswerMode('CHOICE');
  }, [answerMode, canSelectWritingAnswerMode]);

  useEffect(() => {
    const nextCategory = displayedCategories.find((cat) => cat.id === selectedCategory.id) || defaultDisplayedCategory;
    if (nextCategory !== selectedCategory) {
      setSelectedCategory(nextCategory);
      setSelectedSubModeId(nextCategory.subModes[0]?.id || '');
      return;
    }
    if (!nextCategory.subModes.some((sub) => sub.id === selectedSubModeId)) {
      setSelectedSubModeId(nextCategory.subModes[0]?.id || '');
    }
  }, [defaultDisplayedCategory, displayedCategories, selectedCategory, selectedSubModeId]);

  const canReview = (mode: string, name: string, grade?: number) => {
    if (bypassUnitRotation) return true;
    const current = rotation.current || readUnitRotation();
    const actualGrade = grade ?? inferredUnitGrade(mode);
    const next = checkUnitRotation(current, readPoints(false).unitCorrectCounts, mode, !!studentGrade && studentGrade === actualGrade);
    rotation.current = next.state;
    if (next.state !== current) writeUnitRotation(next.state);
    if (!next.remaining) return true;
    setReviewBreak({ name, remaining: next.remaining });
    return false;
  };

  const handleSelect = (mode: string, modePool?: string[]) => {
    const fallback = selectedCategory.subModes.find(sub => sub.mode === mode)?.name || mode;
    const units = getAllSelectableUnits();
    for (const pick of (modePool?.length ? modePool : [mode])) {
      const name = units.find(unit => unit.id.indexOf('GRADE_SUMMARY_') !== 0
        && (unit.mode === pick || unit.modes?.includes(pick)))?.name || (pick === mode ? fallback : pick);
      if (!canReview(pick, formatProblemSelectionUnitName(name))) return;
    }
    audioService.playSound('select');
    const selectedAnswerMode = fixedAnswerMode || (canSelectAnswerMode ? answerMode : 'CHOICE');
    if (!fixedAnswerMode) saveAnswerModePreference(selectedAnswerMode);
    onSelectMode(mode as GameMode, modePool, selectedAnswerMode);
  };

  const isMastered = (mode: string) => !!modeMasteryMap[mode];
  const getCategoryLabel = (id: SubjectCategoryType) => transProblemSubjectName(CATEGORY_LABELS[id] || id, languageMode);
  const getSubLabel = (_id: string, fallback: string, _categoryId: SubjectCategoryType = selectedCategory.id) => formatProblemSelectionUnitName(fallback);
  const getUnitLabel = (name: string, _categoryId: SubjectCategoryType = selectedCategory.id) => formatProblemSelectionUnitName(name);
  const getUnitCorrectCount = (unit: { mode?: string; modes?: string[] }) => {
    if (unit.modes && unit.modes.length > 0) {
      return unit.modes.reduce((total, mode) => total + (modeCorrectCounts[mode] || 0), 0);
    }
    if (unit.mode) return modeCorrectCounts[unit.mode] || 0;
    return 0;
  };
  const getModeCorrectCount = (mode: string) => modeCorrectCounts[mode] || 0;
  const getProgressPercent = (correctCount: number) => Math.min(100, Math.max(0, (correctCount / UNIT_MASTERY_TARGET) * 100));

  const clearSelectedUnits = () => {
    setSelectedMathUnitIds([]);
    audioService.playSound('select');
  };

  const renderMasteryPrefix = (mode: string) => {
    if (!isMastered(mode)) return null;
    return <span className="text-red-500 font-black font-sans mr-1">◎</span>;
  };

  const renderProgressSubModeButton = (
    sub: { id: string; name: string; mode: string },
    options: {
      selected?: boolean;
      onClick: () => void;
      className?: string;
      theme?: ReturnType<typeof getCategoryClasses>;
    },
  ) => {
    const correctCount = getModeCorrectCount(sub.mode);
    const progressPercent = getProgressPercent(correctCount);
    const isSelected = !!options.selected;
    const selectedClass = options.theme && isSelected
      ? `${options.theme.bg} border-white text-white`
      : '';

    return (
      <button
        key={sub.id}
        onClick={options.onClick}
        className={`group relative ${examClass(sub.mode)} min-h-[3.1rem] w-full overflow-hidden rounded-lg border px-2 py-1.5 pr-14 text-left text-[10px] font-bold leading-snug transition-colors md:text-xs sm:pr-16 ${
          selectedClass || options.className || 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'
        }`}
      >
        <span
          className={`absolute inset-y-0 left-0 transition-[width] duration-300 ${isSelected ? 'bg-white/18' : 'bg-emerald-500/30 group-hover:bg-emerald-400/35'}`}
          style={{ width: `${progressPercent}%` }}
          aria-hidden="true"
        />
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.08),transparent_36%,rgba(0,0,0,0.22))]" aria-hidden="true" />
        <span className="relative z-10 block pr-1" data-allow-japanese="true">
          {renderMasteryPrefix(sub.mode)}
          {examLabel(sub.mode, getSubLabel(sub.id, sub.name), languageMode)}
        </span>
        <span className="absolute bottom-1.5 left-2 z-10 h-1 w-[calc(100%-4.5rem)] overflow-hidden rounded-full bg-black/45 sm:w-[calc(100%-5rem)]">
          <span
            className={`block h-full rounded-full ${progressPercent >= 100 ? 'bg-yellow-300' : 'bg-emerald-300'}`}
            style={{ width: `${progressPercent}%` }}
          />
        </span>
        <span className="absolute right-1 top-1 z-10 rounded-full bg-black/55 border border-white/15 px-1 py-0.5 text-[7px] sm:right-1.5 sm:top-1.5 sm:px-1.5 sm:text-[8px] md:text-[9px] font-mono leading-none text-white/90">
          {correctCount}/{UNIT_MASTERY_TARGET}
        </span>
      </button>
    );
  };

  const handleCategorySelect = (cat: SubjectCategoryConfig) => {
    setSelectedCategory(cat);
    setSelectedSubModeId(cat.subModes[0]?.id || '');
    if (isNativeEnglishCategory(cat.id) && !getSelectableGrades(cat.id).includes(selectedMathGrade)) {
      setSelectedMathGrade(1);
    }
    if (cat.id === 'ENGLISH' && selectedMathGrade < 3) {
      setSelectedMathGrade(3);
    }
    audioService.playSound('select');
  };

  const renderAnswerModeSelector = () => {
    if (!canSelectAnswerMode || fixedAnswerMode) return null;

    return (
      <div className="rounded-lg border border-slate-700 bg-slate-950/60 p-2">
        <div className="mb-1 text-[10px] font-bold text-slate-400">{trans('答え方', languageMode)}</div>
        <div className={`grid ${canSelectWritingAnswerMode ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5`}>
          {(canSelectWritingAnswerMode ? [
            ['CHOICE', '4択'],
            ['INPUT', '入力'],
            ['WRITING', '書き'],
          ] : [
            ['CHOICE', '4択'],
            ['INPUT', '入力'],
          ] as const).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setAnswerMode(mode);
                saveAnswerModePreference(mode);
                audioService.playSound('select');
              }}
              className={`rounded border px-2 py-1.5 text-xs font-black transition-colors ${answerMode === mode ? 'border-yellow-300 bg-yellow-500 text-slate-950' : 'border-slate-600 bg-slate-800 text-slate-200 hover:border-slate-400'}`}
            >
              {trans(label, languageMode)}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const selectedSubMode = selectedCategory.subModes.find((sub) => sub.id === selectedSubModeId) || selectedCategory.subModes[0];

  const getModeSelectionPreview = () => {
    if (isUnitCategory) {
      const allUnitsAcrossAllCategories = getAllSelectableUnits();
      const selectedUnits = allUnitsAcrossAllCategories.filter((u) => selectedMathUnitIds.includes(u.id));

      const modePool = Array.from(new Set(selectedUnits.flatMap((u) => u.modes || (u.mode ? [u.mode] : []))));
      const representativeMode = (selectedUnits[0]?.modes?.[0] || selectedUnits[0]?.mode || GameMode.MATH_G1_1) as string;
      const detailLabel = selectedUnits.length === 1
        ? getUnitLabel(selectedUnits[0].name)
        : selectedUnits.length > 0
        ? `${trans('ミックス選択', languageMode)} (${selectedUnits.length}${trans('単元', languageMode)})`
        : trans('単元未選択', languageMode);

      return {
        mode: representativeMode,
        modePool,
        canStart: selectedUnits.length > 0,
        label: `${getCategoryLabel(selectedCategory.id)} / ${detailLabel}`,
      };
    }

    if (selectedCategory.uiType === 'english_mixed') {
      if (selectedSubModeId === 'ENGLISH_MIXED') {
        return {
          mode: GameMode.ENGLISH_MIXED as string,
          canStart: true,
          label: `${getCategoryLabel(selectedCategory.id)} / ${trans('ミックス', languageMode)}`,
        };
      }
    }

    if (selectedCategory.uiType === 'grade_term') {
      const mode = (() => {
        if (selectedCategory.id === 'LIFE') return `LIFE_${selectedGrade}_${selectedTerm}`;
        if (selectedCategory.id === 'SCIENCE') return `SCIENCE_${selectedGrade}_${selectedTerm}`;
        if (selectedCategory.id === 'SOCIAL') return `SOCIAL_${selectedGrade}_${selectedTerm}`;
        return selectedSubMode?.mode || selectedCategory.subModes[0]?.mode;
      })() as string;

      return {
        mode,
        canStart: !!mode,
        label: `${getCategoryLabel(selectedCategory.id)} / ${getDisplayGradeLabel(selectedGrade, languageMode)} / ${getDisplayTermLabel(selectedTerm, languageMode)}`,
      };
    }

    if (selectedSubMode) {
      return {
        mode: selectedSubMode.mode as string,
        canStart: true,
        label: `${getCategoryLabel(selectedCategory.id)} / ${getSubLabel(selectedSubMode.id, selectedSubMode.name)}`,
      };
    }

    return {
      mode: '',
      canStart: false,
      label: `${getCategoryLabel(selectedCategory.id)} / ${trans('未選択', languageMode)}`,
    };
  };

  const selectionPreview = getModeSelectionPreview();

  const renderModeSelectionPanel = () => {
    const theme = getCategoryClasses(selectedCategory.color);

    if (isUnitCategory) {
      const gradeUnits = getCurrentUnitsForCategory(selectedCategory.id, selectedMathGrade);
      const grades = getSelectableGrades(selectedCategory.id);

      return (
        <div className="space-y-3">
          <div>
            <div className="text-[10px] text-gray-400 mb-1">{trans('学年', languageMode)}</div>
            <div className="grid grid-cols-9 sm:grid-cols-5 gap-1">
              {grades.map((grade) => (
                <button
                  key={grade}
                  onClick={() => {
                    setSelectedMathGrade(grade);
                    // Do not clear selected units when switching grades to allow cross-grade mix
                    audioService.playSound('select');
                  }}
                  className={`px-0.5 py-1 rounded border text-[9px] sm:text-[10px] font-bold leading-none transition-colors ${selectedMathGrade === grade ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'}`}
                >
                  {getDisplayGradeLabel(grade, languageMode)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="text-[10px] text-gray-400">{trans('単元', languageMode)}</div>
              <button
                type="button"
                onClick={clearSelectedUnits}
                disabled={selectedMathUnitIds.length === 0}
                className={`rounded border px-2 py-0.5 text-[9px] font-bold transition-colors ${selectedMathUnitIds.length > 0 ? 'border-slate-500 text-slate-200 hover:bg-slate-700' : 'border-slate-700 text-slate-500 cursor-not-allowed opacity-60'}`}
              >
                {trans('選択解除', languageMode)}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2 max-h-[48vh] overflow-y-auto custom-scrollbar pr-1">
              {gradeUnits.map((unit) => {
                const isSelected = selectedMathUnitIds.includes(unit.id);
                const correctCount = getUnitCorrectCount(unit);
                const progressPercent = Math.min(100, Math.max(0, (correctCount / UNIT_MASTERY_TARGET) * 100));
                return (
                  <button
                    key={unit.id}
                    onClick={() => {
                      if (!isSelected && selectedCategory.id !== 'SUMMARY' &&
                        !(unit.modes?.length ? unit.modes : unit.mode ? [unit.mode] : [])
                          .every(mode => canReview(mode, getUnitLabel(unit.name), selectedMathGrade))) return;
                      setSelectedMathUnitIds((prev) => prev.includes(unit.id)
                        ? prev.filter((id) => id !== unit.id)
                        : [...prev, unit.id]);
                      audioService.playSound('select');
                    }}
                    className={`group relative min-h-[3.1rem] w-full overflow-hidden rounded-lg border px-2 py-1.5 pr-14 text-left text-[10px] font-bold leading-snug transition-colors sm:min-h-[3.4rem] sm:px-2.5 sm:py-2 sm:pr-16 sm:text-xs ${isSelected ? `${theme.bg} border-white text-white` : 'bg-slate-800 border-slate-600 text-gray-200 hover:border-slate-400'}`}
                  >
                    <span
                      className={`absolute inset-y-0 left-0 transition-[width] duration-300 ${isSelected ? 'bg-white/18' : 'bg-emerald-500/30 group-hover:bg-emerald-400/35'}`}
                      style={{ width: `${progressPercent}%` }}
                      aria-hidden="true"
                    />
                    <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.08),transparent_36%,rgba(0,0,0,0.22))]" aria-hidden="true" />
                    <span className="relative z-10 block pr-1" data-allow-japanese="true">{getUnitLabel(unit.name)}</span>
                    <span className="absolute bottom-1.5 left-2 z-10 h-1 w-[calc(100%-4.5rem)] overflow-hidden rounded-full bg-black/45 sm:left-2.5 sm:w-[calc(100%-5rem)]">
                      <span
                        className={`block h-full rounded-full ${progressPercent >= 100 ? 'bg-yellow-300' : 'bg-emerald-300'}`}
                        style={{ width: `${progressPercent}%` }}
                      />
                    </span>
                    <span className="absolute right-1 top-1 z-10 rounded-full bg-black/55 border border-white/15 px-1 py-0.5 text-[7px] sm:right-1.5 sm:top-1.5 sm:px-1.5 sm:text-[8px] font-mono leading-none text-white/90">
                      {correctCount}/{UNIT_MASTERY_TARGET}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
    }

    if (selectedCategory.uiType === 'grade_term') {
      const grades = selectedCategory.id === 'LIFE' ? [1, 2] : [3, 4, 5, 6, 7, 8, 9];

      return (
        <div className="space-y-3">
          <div>
            <div className="text-[10px] text-gray-400 mb-1">{trans('学年', languageMode)}</div>
            <div className="grid grid-cols-5 gap-1.5">
              {grades.map((grade) => (
                <button
                  key={grade}
                  onClick={() => { setSelectedGrade(grade); audioService.playSound('select'); }}
                  className={`p-1.5 rounded border text-[10px] font-bold transition-colors ${selectedGrade === grade ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'}`}
                >
                  {getDisplayGradeLabel(grade, languageMode)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-gray-400 mb-1">{trans('学期', languageMode)}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((term) => (
                <button
                  key={term}
                  onClick={() => { setSelectedTerm(term); audioService.playSound('select'); }}
                  className={`p-1.5 rounded border text-[10px] font-bold transition-colors ${selectedTerm === term ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'}`}
                >
                  {getDisplayTermLabel(term, languageMode)}
                </button>
              ))}
            </div>
          </div>
          {selectedCategory.id === 'SOCIAL' && (
            <div>
              <div className="text-[10px] text-gray-400 mb-1">{trans('単独モード', languageMode)}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {selectedCategory.subModes.filter((sub) => !sub.id.includes('SO')).map((sub) => (
                  renderProgressSubModeButton(sub, {
                    selected: selectedSubModeId === sub.id,
                    theme,
                    onClick: () => {
                      setSelectedSubModeId(sub.id);
                      audioService.playSound('select');
                    },
                  })
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (selectedCategory.uiType === 'english_mixed') {
      const words = selectedCategory.subModes.filter((sub) => sub.id.startsWith('E_'));
      const convs = selectedCategory.subModes.filter((sub) => sub.id.startsWith('C'));
      return (
        <div className="space-y-3">
          <div>
            <div className="text-[10px] text-gray-400 mb-1">{trans('単語', languageMode)}</div>
            <div className="grid grid-cols-2 gap-1.5">
              {words.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => { setSelectedSubModeId(sub.id); audioService.playSound('select'); }}
                  className={`p-2 rounded-lg border text-[10px] font-bold transition-colors ${selectedSubModeId === sub.id ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'}`}
                >
                  <span data-allow-japanese="true">{getSubLabel(sub.id, sub.name)}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-gray-400 mb-1">{trans('会話', languageMode)}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {convs.map((sub) => (
                <button
                  key={sub.id}
                  onClick={() => { setSelectedSubModeId(sub.id); audioService.playSound('select'); }}
                  className={`p-2 rounded-lg border text-[10px] font-bold transition-colors ${selectedSubModeId === sub.id ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'}`}
                >
                  <span data-allow-japanese="true">{getSubLabel(sub.id, sub.name)}</span>
                </button>
              ))}
              <button
                onClick={() => { setSelectedSubModeId('ENGLISH_MIXED'); audioService.playSound('select'); }}
                className={`p-2 rounded-lg border text-[10px] font-bold transition-colors ${selectedSubModeId === 'ENGLISH_MIXED' ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-300 hover:bg-slate-600'}`}
              >
                <span data-allow-japanese="true">{trans('ミックス', languageMode)}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {renderAnswerModeSelector()}
        <div className={`grid ${selectedCategory.id === 'KANJI' || selectedCategory.id === 'KANKEN' || selectedCategory.id === 'HARD_KANJI' ? 'grid-cols-3' : 'grid-cols-2'} gap-2`}>
          {selectedCategory.subModes.map((sub) => renderProgressSubModeButton(sub, {
            selected: selectedSubModeId === sub.id,
            theme,
            onClick: () => {
              if (!canReview(sub.mode, getSubLabel(sub.id, sub.name))) return;
              setSelectedSubModeId(sub.id);
              audioService.playSound('select');
            },
          }))}
        </div>
      </div>
    );
  };

  const renderCategoryContent = (cat: SubjectCategoryConfig) => {
    const theme = getCategoryClasses(cat.color);

    if (cat.uiType === 'grid') {
      return (
        <div className="space-y-3">
          {renderAnswerModeSelector()}
          <div className={`grid ${cat.id === 'KANJI' || cat.id === 'KANKEN' || cat.id === 'HARD_KANJI' ? 'grid-cols-3' : 'grid-cols-2'} gap-1.5`}>
            {cat.subModes.map(sub => (
              <button
                key={sub.id}
                onClick={() => handleSelect(sub.mode)}
                className="bg-slate-800 border border-slate-600 p-1.5 rounded hover:border-white transition-colors text-[10px] md:text-xs font-bold truncate"
              >
                {renderMasteryPrefix(sub.mode)}
                <span data-allow-japanese="true">{getSubLabel(sub.id, sub.name, cat.id)}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (cat.uiType === 'grade_term') {
      if (cat.id === 'MATH_GRADES' || cat.id === 'KOKUGO_GRADES' || cat.id === 'ENGLISH' || cat.id === 'LIFE' || cat.id === 'SCIENCE' || cat.id === 'SOCIAL') {
        const isKokugo = cat.id === 'KOKUGO_GRADES';
        const isEnglish = cat.id === 'ENGLISH';
        const isLife = cat.id === 'LIFE';
        const isScience = cat.id === 'SCIENCE';
        const isSocial = cat.id === 'SOCIAL';
        const gradeUnits = isEnglish
          ? (ENGLISH_GRADE_UNITS[selectedMathGrade] || [])
          : (isLife || isScience)
          ? (isLife
            ? (SCIENCE_GRADE_UNITS[selectedMathGrade] || []).filter((unit) => unit.mode.startsWith('LIFE_'))
            : (SCIENCE_GRADE_UNITS[selectedMathGrade] || []).filter((unit) => unit.mode.startsWith('SCIENCE_')))
          : isSocial
          ? (SOCIAL_GRADE_UNITS[selectedMathGrade] || [])
          : isKokugo
          ? (KOKUGO_GRADE_UNITS[selectedMathGrade] || [])
          : (MATH_GRADE_UNITS[selectedMathGrade] || []);
        const allUnitsAcrossGrades = [
          ...Object.values(ENGLISH_GRADE_UNITS).flat(),
          ...Object.values(SCIENCE_GRADE_UNITS).flat().filter((unit) => isLife ? unit.mode.startsWith('LIFE_') : unit.mode.startsWith('SCIENCE_')),
          ...Object.values(SOCIAL_GRADE_UNITS).flat(),
          ...Object.values(KOKUGO_GRADE_UNITS).flat(),
          ...Object.values(MATH_GRADE_UNITS).flat()
        ];

        const selectedUnits = allUnitsAcrossGrades.filter((u) => selectedMathUnitIds.includes(u.id));
        const defaultMode = GameMode.MATH_G1_1;
        const selectedMode = (selectedUnits[0] && ('mode' in selectedUnits[0] ? selectedUnits[0].mode : ('modes' in selectedUnits[0] && selectedUnits[0].modes ? selectedUnits[0].modes[0] : defaultMode))) as string;
        const modePool = [...new Set(selectedUnits.flatMap((u) => {
          const modes: string[] = [];
          if ('mode' in u && u.mode) modes.push(u.mode as string);
          if ('modes' in u && u.modes && Array.isArray(u.modes)) modes.push(...u.modes);
          return modes;
        }))];
        const canStartUnits = selectedUnits.length > 0;
        return (
          <div className="space-y-3">
            <div className="flex items-start gap-2">
              <span className="text-[10px] text-gray-500 whitespace-nowrap mt-1">{trans('学年', languageMode)}</span>
              <div className="flex-1 grid grid-cols-9 sm:grid-cols-5 gap-1">
                {(isEnglish ? [3, 4, 5, 6, 7, 8, 9] : isSocial ? [3, 4, 5, 6, 7, 8, 9] : [1, 2, 3, 4, 5, 6, 7, 8, 9]).map(g => (
                  <button
                    key={g}
                    onClick={() => {
                      setSelectedMathGrade(g);
                      // Do not clear.
                    }}
                    className={`px-0.5 py-1 rounded text-[9px] md:text-[10px] font-bold leading-none border transition-colors ${selectedMathGrade === g ? `${theme.bg} border-white text-white` : 'bg-slate-700 border-slate-600 text-gray-400'}`}
                  >
                    {getDisplayGradeLabel(g, languageMode)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="text-[10px] text-gray-500 whitespace-nowrap">{trans('単元', languageMode)}</div>
                <button
                  type="button"
                  onClick={clearSelectedUnits}
                  disabled={selectedMathUnitIds.length === 0}
                  className={`rounded border px-2 py-0.5 text-[9px] font-bold transition-colors ${selectedMathUnitIds.length > 0 ? 'border-slate-500 text-slate-200 hover:bg-slate-700' : 'border-slate-700 text-slate-500 cursor-not-allowed opacity-60'}`}
                >
                  {trans('選択解除', languageMode)}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                {gradeUnits.map(unit => {
                  const isSelected = selectedMathUnitIds.includes(unit.id);
                  const correctCount = getUnitCorrectCount(unit);
                  const progressPercent = Math.min(100, Math.max(0, (correctCount / UNIT_MASTERY_TARGET) * 100));
                  return (
                    <button
                      key={unit.id}
                      onClick={() => {
                        setSelectedMathUnitIds((prev) => {
                          if (prev.includes(unit.id)) {
                            return prev.filter((id) => id !== unit.id);
                          }
                          return [...prev, unit.id];
                        });
                      }}
                      className={`group relative min-h-[3.1rem] w-full overflow-hidden rounded border px-2 py-1.5 pr-14 text-left text-[10px] font-bold leading-snug transition-colors md:text-xs sm:pr-16 ${isSelected ? `${theme.bg} border-white text-white` : 'bg-slate-800 border-slate-600 text-gray-300 hover:border-slate-400'}`}
                    >
                      <span
                        className={`absolute inset-y-0 left-0 transition-[width] duration-300 ${isSelected ? 'bg-white/18' : 'bg-emerald-500/30 group-hover:bg-emerald-400/35'}`}
                        style={{ width: `${progressPercent}%` }}
                        aria-hidden="true"
                      />
                      <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.08),transparent_36%,rgba(0,0,0,0.22))]" aria-hidden="true" />
                      <span className="relative z-10 block pr-1" data-allow-japanese="true">{getUnitLabel(unit.name, cat.id)}</span>
                      <span className="absolute bottom-1.5 left-2 z-10 h-1 w-[calc(100%-4.5rem)] overflow-hidden rounded-full bg-black/45 sm:w-[calc(100%-5rem)]">
                        <span
                          className={`block h-full rounded-full ${progressPercent >= 100 ? 'bg-yellow-300' : 'bg-emerald-300'}`}
                          style={{ width: `${progressPercent}%` }}
                        />
                      </span>
                      <span className="absolute right-1 top-1 z-10 rounded-full bg-black/55 border border-white/15 px-1 py-0.5 text-[7px] sm:right-1.5 sm:top-1.5 sm:px-1.5 sm:text-[8px] md:text-[9px] font-mono leading-none text-white/90">
                        {correctCount}/{UNIT_MASTERY_TARGET}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button
              onClick={() => {
                if (!canStartUnits) return;
                handleSelect(selectedMode, modePool.length > 0 ? modePool : undefined);
              }}
              disabled={!canStartUnits}
              className={`w-full p-2 rounded font-bold text-xs shadow-lg transition-all text-white ${canStartUnits ? `${theme.bg} ${theme.hover}` : 'bg-slate-700 cursor-not-allowed opacity-50'}`}
            >
              {renderMasteryPrefix(selectedMode)}
              {trans('この単元ミックスで開始', languageMode)}
            </button>
            {!canStartUnits && (
              <div className="text-[10px] text-amber-300">
                {gradeUnits.length > 0 ? trans('単元を1つ以上選ぶと開始できます', languageMode) : trans('この学年の単元はまだ未実装です', languageMode)}
              </div>
            )}
          </div>
        );
      }
    }

    if (cat.uiType === 'english_mixed') {
      const words = cat.subModes.filter(s => s.id.startsWith('E_'));
      const convs = cat.subModes.filter(s => s.id.startsWith('C'));
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {words.map(sub => (
              <button key={sub.id} onClick={() => handleSelect(sub.mode)} className="bg-slate-800 border border-slate-600 p-1.5 rounded hover:border-indigo-400 text-[10px] font-bold">
                {renderMasteryPrefix(sub.mode)}
                <span data-allow-japanese="true">{getSubLabel(sub.id, sub.name, cat.id)}</span>
              </button>
            ))}
          </div>
          <div className="h-px bg-slate-700 my-1"></div>
          <div className="grid grid-cols-3 gap-1.5">
            {convs.map(sub => (
              <button key={sub.id} onClick={() => handleSelect(sub.mode)} className="bg-pink-900/40 border border-pink-500/50 p-1 rounded hover:bg-pink-800 text-[10px] font-bold">
                {renderMasteryPrefix(sub.mode)}
                <span data-allow-japanese="true">{getSubLabel(sub.id, sub.name, cat.id)}</span>
              </button>
            ))}
            <button onClick={() => handleSelect(GameMode.ENGLISH_MIXED)} className="bg-indigo-900/60 border border-indigo-500 p-1 rounded hover:bg-indigo-800 text-[10px] font-bold">
              {renderMasteryPrefix(GameMode.ENGLISH_MIXED)}
              <span data-allow-japanese="true">{trans('ミックス', languageMode)}</span>
            </button>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      data-gamepad-initial-scope={`mode-selection-${problemSetView}-${selectedCategory.id}`}
      className="main-mode-selection-screen w-full h-full bg-slate-950 bg-cover bg-center flex flex-col text-white overflow-hidden relative"
      style={{
        backgroundImage: `url(${assetUrl(visualTheme === 'magic'
          ? 'sprites/backgrounds/learning-rogue/magic-selection-entrance.webp'
          : 'sprites/backgrounds/learning-rogue/selection-entrance.webp')})`
      }}
    >
      <div className="absolute inset-0 bg-slate-950/65 pointer-events-none" />
      {reviewBreak && <dialog ref={masteryDialog} onCancel={event => { event.preventDefault(); closeReviewBreak(); }}
        data-gamepad-modal aria-labelledby="unit-review-title"
        className="m-auto w-[min(90vw,28rem)] rounded-2xl border border-emerald-400 bg-slate-950 p-6 text-white shadow-xl backdrop:bg-black/70">
        <h2 id="unit-review-title" className="mb-2 text-xl font-black">{L('この単元はマスターしているよ！', 'You’ve mastered this unit!', 'このたんげんはマスターしているよ！')}</h2>
        <p className="mb-2 text-emerald-300" data-allow-japanese="true">{reviewBreak.name}</p>
        <p className="mb-5">{L(
          `次は別の単元にチャレンジ！ ほかの1つの単元であと${reviewBreak.remaining}問正解すると、また選べるよ。`,
          `Try another unit! Get ${reviewBreak.remaining} more correct answers in another single unit to choose this one again.`,
          `つぎはべつのたんげんにチャレンジ！ ほかの1つのたんげんであと${reviewBreak.remaining}もんせいかいすると、またえらべるよ。`,
        )}</p>
        <button type="button" autoFocus onClick={closeReviewBreak} className="w-full rounded-lg bg-emerald-400 px-4 py-3 font-black text-slate-950">
          {L('別の単元を選ぶ', 'Choose another unit', 'べつのたんげんをえらぶ')}
        </button>
      </dialog>}
      <div className="study-picker relative z-10 w-full max-w-6xl mx-auto flex flex-col flex-1 min-h-0 overflow-hidden">
        <ProblemSetTabs onPick={(cat,unit)=>{ handleCategorySelect(cat); setSelectedSubModeId(unit.id); }} view={problemSetView} languageMode={languageMode} onChange={view => {
          changeProblemSetView(view);
          audioService.playSound('select');
        }} />
        <div className="study-heading text-center border-b border-slate-800 p-4 shrink-0">
          <h2 className="text-2xl md:text-3xl font-bold text-yellow-400 tracking-widest">{trans('モード選択', languageMode)}</h2>
          {problemSetView === 'upper' && (
            <div className="mt-1 text-[10px] font-bold text-cyan-200">{trans('高校生以上の問題', languageMode)}</div>
          )}
          {problemSetView === 'nativeEnglish' && (
            <div className="mt-1 text-[10px] font-bold text-indigo-200">{trans('英語圏児童向けの問題', languageMode)}</div>
          )}
        </div>

        <div className="study-layout mode-selection-layout flex-grow grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-hidden min-h-0">
          <div className="mode-category-list lg:col-span-2 grid grid-cols-3 sm:grid-cols-5 lg:flex lg:flex-col gap-1 lg:gap-1.5 pb-1 lg:pb-0 overflow-y-auto lg:overflow-x-visible custom-scrollbar shrink-0">
            {displayedCategories.map((cat, categoryIndex) => (
              <button
                key={cat.id}
                data-gamepad-initial-choice={categoryIndex === 0 ? true : undefined}
                onClick={() => handleCategorySelect(cat)}
                className={`mode-category-button flex items-center justify-center lg:justify-start gap-2 px-2 py-1.5 sm:p-2.5 lg:p-3 rounded-lg lg:rounded-xl border-2 transition-all shrink-0 min-h-[2.5rem] sm:min-h-[3rem] lg:min-h-0 ${selectedCategory.id === cat.id ? 'bg-yellow-900/35 border-yellow-400 text-white shadow-[0_0_10px_rgba(250,204,21,0.18)]' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'}`}
              >
                <div className={`${selectedCategory.id === cat.id ? 'text-yellow-300' : 'text-slate-500'} scale-75 lg:scale-100 hidden lg:flex items-center justify-center h-4 lg:h-auto`}>
                  {getCategoryIcon(cat.id)}
                </div>
                <span className="font-bold text-sm sm:text-base lg:text-sm text-center lg:text-left leading-tight w-full whitespace-normal break-words">
                  {getCategoryLabel(cat.id)}
                </span>
              </button>
            ))}
          </div>

          <div className="study-units mode-selection-units lg:col-span-7 flex flex-col min-h-0">
            <h3 className="text-[10px] md:text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-tight shrink-0">
              {trans('単元', languageMode)} / {trans('種目', languageMode)}
            </h3>
            <div className="bg-black/40 p-3 rounded-xl border border-slate-800 flex-grow overflow-y-auto custom-scrollbar shadow-inner min-h-[160px]">
              {renderModeSelectionPanel()}
            </div>
          </div>

          <div className="study-summary mode-selection-summary lg:col-span-3 flex flex-col gap-3 overflow-y-auto custom-scrollbar shrink-0">
            <div className="bg-black/40 rounded-xl border border-slate-800 p-3">
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mb-2">{trans('選択中', languageMode)}</div>
              <div className="text-sm font-bold text-yellow-300" data-allow-japanese="true">{selectionPreview.label}</div>
            </div>
            {isUnitCategory && (
              <div className="bg-black/40 rounded-xl border border-slate-800 p-3 text-xs text-slate-300">
                {trans('学年', languageMode)}: {getDisplayGradeLabel(selectedMathGrade, languageMode)}
                <br />
                {trans('選択単元数', languageMode)}: {selectedMathUnitIds.length}
              </div>
            )}
            {canSelectAnswerMode && (
              <div className="bg-black/40 rounded-xl border border-slate-800 p-3 text-xs text-slate-300">
                {trans('答え方', languageMode)}: <span className="font-bold text-white">{trans(answerMode === 'CHOICE' ? '4択' : answerMode === 'WRITING' ? '書き' : '入力', languageMode)}</span>
              </div>
            )}
            {selectedCategory.uiType === 'grade_term' && !isUnitCategory && (
              <div className="bg-black/40 rounded-xl border border-slate-800 p-3 text-xs text-slate-300">
                {trans('学年', languageMode)}: {getDisplayGradeLabel(selectedGrade, languageMode)}
                <br />
                {trans('学期', languageMode)}: {getDisplayTermLabel(selectedTerm, languageMode)}
              </div>
            )}
            <button
              onClick={() => {
                if (!selectionPreview.canStart || !selectionPreview.mode) return;
                handleSelect(selectionPreview.mode, selectionPreview.modePool);
              }}
              disabled={!selectionPreview.canStart}
              className={`study-start w-full py-3 rounded-xl font-bold text-base transition-all ${selectionPreview.canStart ? 'bg-yellow-500 hover:bg-yellow-400 text-slate-950 shadow-[0_4px_0_rgb(161,98,7)] active:translate-y-1 active:shadow-none' : 'bg-slate-700 text-slate-400 opacity-60 cursor-not-allowed'}`}
            >
              {selectionPreview.canStart ? trans('この条件で開始', languageMode) : trans('単元を選択してください', languageMode)}
            </button>
            {!selectionPreview.canStart && (
              <div className="text-[10px] text-amber-300">
                {isUnitCategory
                  ? trans('単元を1つ以上選ぶと開始できます', languageMode)
                  : trans('開始条件を確認してください', languageMode)}
              </div>
            )}
            <button onClick={onBack} className="study-back mt-auto text-slate-400 hover:text-white flex items-center gap-2 transition-colors py-1 text-xs">
              <ArrowLeft size={14} /> {trans('戻る', languageMode)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModeSelectionScreen;
