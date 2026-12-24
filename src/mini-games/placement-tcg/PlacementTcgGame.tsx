import { useRecentMiniGameGameplay } from '../../components/recentMiniGameLaunch';
import {debugRewardsUnlocked} from '../../point-exchange/debug';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LanguageMode } from '../../types';
import type { AnswerMode, AssignmentAnswerResult, AssignmentPayload, AttackEffectKey, GameMode } from '../../types';
import ResilientAssetImage from '../../components/ResilientAssetImage';
import MiniGameProblemChallenge from '../../components/MiniGameProblemChallenge';
import { assetUrl } from '../../utils/assetPaths';
import { getPlacementTcgIllustrationPaths } from './placementTcgIllustrationPaths';
import { trans } from '../../utils/textUtils';
import { getPlacementDestinations, type PlacementDestination } from './placementTcgTargets';
import { usePlacementTcgBgm } from './placementTcgBgm';
import './placementTcgTargets.css';
import { audioService } from '../../services/audioService';
import { storageService } from '../../services/storageService';
import {
  PLACEMENT_TCG_CARDS,
  PLACEMENT_TCG_CARD_MAP,
  PLACEMENT_TCG_EDITION_DECKS,
  type PlacementCardDefinition,
  type PlacementCardVoiceProfile,
  type PlacementTcgEdition,
} from './placementTcgCards';
import {
  getPlacementInspectTerms,
  type PlacementInspectTerm,
} from './placementTcgInspectTerms';
import {
  addRewardsAndAdvance,
  attackPlacementLane,
  clearPlacementRun,
  createNewPlacementRun,
  createPlacementBattle,
  createRewardPack,
  enterPlacementTcgEndless,
  endPlayerTurn,
  getCurrentOpponent,
  getUnitAttack,
  getUnitMaxHealth,
  loadPlacementRun,
  loadPlacementTcgCollection,
  playPlacementCard,
  runCpuTurn,
  savePlacementRun,
  savePlacementTcgDeck,
  stagePlacementRewardPack,
  type PlacementBattle,
  type PlacementActionCue,
  type PlacementLane,
  type PlacementRun,
  type PlacementTcgCollection,
  type PlacementSideKey,
} from './placementTcgEngine';
import {
  getPlacementOpponentPortraitStyle,
  type PlacementTcgOpponent,
} from './placementTcgOpponents';

interface PlacementTcgGameProps {
  onBack: () => void;
  onFinish?: (result: 'WIN' | 'LOSE') => void;
  isUiPreview?: boolean;
  languageMode?: LanguageMode;
  problemMode?: GameMode;
  problemModePool?: string[];
  answerMode?: AnswerMode;
  assignment?: AssignmentPayload | null;
  onAnswerResult?: (result: AssignmentAnswerResult) => void;
}

const KIND_LABEL: Record<PlacementCardDefinition['kind'], string> = {
  UNIT: 'UNIT',
  SUPPORT: 'SUPPORT',
  EVENT: 'EVENT',
};

const REWARD_TIER_RANK: Record<PlacementCardDefinition['tier'], number> = {
  STARTER: 0,
  COMMON: 1,
  UNCOMMON: 2,
  RARE: 3,
};

const isRareReward = (card: PlacementCardDefinition | null) =>
  Boolean(card && REWARD_TIER_RANK[card.tier] >= REWARD_TIER_RANK.RARE);

const LANE_NAMES = ['LEFT', 'CENTER', 'RIGHT'];

const copy = (languageMode: LanguageMode | undefined, jp: string, hira: string, en: string) =>
  languageMode === 'ENGLISH' ? en : languageMode === 'HIRAGANA' ? hira : jp;

const placementReason = (message: string | undefined, languageMode?: LanguageMode) => {
  switch (message) {
    case 'ユニット枠が埋まっています。': return copy(languageMode, 'ユニット枠が満員', 'ユニットわくが まんいん', 'Unit slot full');
    case 'サポート枠が埋まっています。': return copy(languageMode, 'サポート枠が満員', 'サポートわくが まんいん', 'Support slot full');
    case 'この効果の対象がいません。': return copy(languageMode, '対象がいません', 'たいしょうが いません', 'No valid target');
    case 'SPが足りません。': return copy(languageMode, 'SP不足', 'SPぶそく', 'Not enough SP');
    case '相手のターンです。': return copy(languageMode, '相手のターン', 'あいてのターン', "Opponent's turn");
    case '勝敗が決まっています。': return copy(languageMode, '対戦終了', 'たいせんしゅうりょう', 'Duel complete');
    default: return copy(languageMode, '配置できません', 'はいちできません', 'Unavailable');
  }
};

const laneTitle = (index: number, languageMode?: LanguageMode) =>
  copy(languageMode, ['左レーン', '中央レーン', '右レーン'][index], ['ひだりレーン', 'まんなかレーン', 'みぎレーン'][index], ['Left lane', 'Center lane', 'Right lane'][index]);

const localizedTcgText = (value: string, languageMode?: LanguageMode) => {
  if (!languageMode || languageMode === 'JAPANESE') return value;
  if (languageMode === 'ENGLISH') return trans(value, 'ENGLISH');
  return trans(value, 'HIRAGANA')
    .replace(/退場/g, 'たいじょう')
    .replace(/各ターン/g, 'かくターン')
    .replace(/相手/g, 'あいて')
    .replace(/各/g, 'かく')
    .replace(/同じ/g, 'おなじ')
    .replace(/最初/g, 'さいしょ')
    .replace(/受ける/g, 'うける')
    .replace(/選び/g, 'えらび')
    .replace(/選ん/g, 'えらん')
    .replace(/直接/g, 'ちょくせつ')
    .replace(/最大/g, 'さいだい')
    .replace(/増え/g, 'ふえ')
    .replace(/消費/g, 'しょうひ')
    .replace(/必要/g, 'ひつよう')
    .replace(/対象/g, 'たいしょう')
    .replace(/効果/g, 'こうか')
    .replace(/発動/g, 'はつどう')
    .replace(/手札/g, 'てふだ')
    .replace(/配置先/g, 'はいちさき')
    .replace(/選択/g, 'せんたく')
    .replace(/開始/g, 'かいし')
    .replace(/終了/g, 'しゅうりょう')
    .replace(/勝利/g, 'しょうり')
    .replace(/敗北/g, 'はいぼく')
    .replace(/対戦/g, 'たいせん')
    .replace(/戦/g, 'せん')
    .replace(/枚/g, 'まい')
    .replace(/体/g, 'たい')
    .replace(/点/g, 'てん')
    .replace(/数/g, 'すう')
    .replace(/取る/g, 'とる')
    .replace(/使う/g, 'つかう')
    .replace(/選ぶ/g, 'えらぶ')
    .replace(/戻す/g, 'もどす')
    .replace(/与える/g, 'あたえる')
    .replace(/減らす/g, 'へらす');
};

const localizedCardName = (card: PlacementCardDefinition, languageMode?: LanguageMode) =>
  trans(card.name, languageMode || 'JAPANESE');

const getCard = (cardId: string): PlacementCardDefinition | null =>
  PLACEMENT_TCG_CARD_MAP.get(cardId) || null;

const attackSoundForCard = (card: PlacementCardDefinition | null): AttackEffectKey => {
  switch (card?.effect) {
    case 'PIERCE': return 'projectile';
    case 'THORNS': return 'shockwave';
    case 'RUSH': return 'slash';
    default: return 'impact';
  }
};

const playPlacementEffectSound = (card: PlacementCardDefinition | null) => {
  if (!card) {
    audioService.playBattleSound('select');
    return;
  }
  switch (card.effect) {
    case 'DEPLOY_DAMAGE':
    case 'EVENT_DAMAGE':
      audioService.playAttackEffectSound('fire');
      break;
    case 'EVENT_STUN':
    case 'EVENT_BREAK':
    case 'EVENT_BOUNCE':
      audioService.playBattleSound('debuff');
      break;
    case 'EVENT_MOVE':
      audioService.playAttackEffectSound('wind');
      break;
    case 'EVENT_HEAL':
    case 'EVENT_BUFF':
    case 'EVENT_ENERGY':
    case 'EVENT_SHIELD':
    case 'DEPLOY_HEAL':
      audioService.playBattleSound('buff');
      break;
    case 'EVENT_DRAW':
      audioService.playBattleSound('select');
      break;
    default:
      audioService.playBattleSound('select');
  }
};

type PlacementVoiceAction = 'DEPLOY' | 'ATTACK' | 'DEFEAT' | 'FINISH';

const playPlacementCardVoice = (profile: PlacementCardVoiceProfile | undefined, action: PlacementVoiceAction): Promise<boolean> => {
  if (!profile) return Promise.resolve(false);
  if (profile.type === 'HIGH_SCHOOL_HERO') {
    const mapped = action === 'DEPLOY' ? 'summon' : action === 'ATTACK' ? 'attack' : action === 'FINISH' ? 'finish' : 'defeat';
    return audioService.playHighSchoolVoice(profile.id, mapped, 3);
  }
  if (profile.type === 'MAGIC_HERO') {
    // The attack already uses its special-card line, so victory must not repeat a generic attack line.
    if (action === 'FINISH') return Promise.resolve(false);
    // Deploy uses the normal attack voice; an actual card attack uses one of the special-card voices.
    const mapped = action === 'DEPLOY' ? 'attack' : action === 'ATTACK' ? 'spell' : 'damage';
    const spellIndex = action === 'ATTACK' ? Math.floor(Math.random() * 3) + 1 : undefined;
    return audioService.playMagicVoice(profile.id, mapped, 3, spellIndex, profile.transformed);
  }
  const mapped = action === 'DEPLOY' ? 'spawn' : action === 'ATTACK' || action === 'FINISH' ? 'attack' : 'defeat';
  return audioService.playHumanoidEnemyVoice(profile.theme, profile.name, mapped);
};

const cardAssetSource = (asset: string) => asset.startsWith('data:') || asset.startsWith('http') ? asset : assetUrl(asset);

export const CardArt: React.FC<{ card: PlacementCardDefinition; compact?: boolean; combat?: boolean; languageMode?: LanguageMode }> = ({ card, compact, combat, languageMode }) => (
  <div className={'placement-tcg-card-art ' + (compact ? 'is-compact' : '')}>
    <ResilientAssetImage
      sources={[
        combat && card.attackArtAsset ? cardAssetSource(card.attackArtAsset) : null,
        card.artAsset ? cardAssetSource(card.artAsset) : null,
        ...getPlacementTcgIllustrationPaths(card.sourceCardId, card.name),
      ]}
      alt={localizedCardName(card, languageMode)}
      className="placement-tcg-card-sprite"
      style={{ objectPosition: card.artObjectPosition || '50% 50%' }}
      fallback={<div className="placement-tcg-card-art-fallback">{localizedCardName(card, languageMode).slice(0, 1)}</div>}
    />
    <div className="placement-tcg-art-scan" />
  </div>
);

const CardFace: React.FC<{
  card: PlacementCardDefinition;
  selected?: boolean;
  disabled?: boolean;
  languageMode?: LanguageMode;
  onSelect?: (element: HTMLDivElement, keyboardLike: boolean) => void;
  onInspect?: () => void;
  reward?: boolean;
}> = ({ card, selected, disabled, languageMode, onSelect, onInspect, reward }) => {
  const cardName = localizedCardName(card, languageMode);
  return (
  <div
    className={[
      'placement-tcg-card',
      'kind-' + card.kind.toLowerCase(),
      'tier-' + card.tier.toLowerCase(),
      selected ? 'is-selected' : '',
      disabled ? 'is-disabled' : '',
      reward ? 'is-reward' : '',
    ].join(' ')}
    role={onSelect ? 'button' : undefined}
    tabIndex={onSelect ? 0 : undefined}
    aria-pressed={onSelect ? Boolean(selected) : undefined}
    data-tcg-hand-card={onSelect ? '' : undefined}
    onClick={event => onSelect?.(event.currentTarget, event.detail === 0)}
    onKeyDown={event => {
      if (!onSelect || event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      onSelect(event.currentTarget, true);
    }}
  >
    <div className="placement-tcg-card-topline">
      <span className="placement-tcg-card-cost">{card.spCost}</span>
      <span className="placement-tcg-card-kind">{KIND_LABEL[card.kind]}</span>
      {onInspect && (
        <button
          type="button"
          className="placement-tcg-inspect-button"
          aria-label={copy(languageMode, cardName + 'の詳細', cardName + 'のしょうさい', cardName + ' details')}
          onClick={event => {
            event.stopPropagation();
            onInspect();
          }}
        >
          i
        </button>
      )}
    </div>
    <CardArt card={card} languageMode={languageMode} />
    <div className="placement-tcg-card-name">{cardName}</div>
    <div className="placement-tcg-card-rules">
      {languageMode === 'ENGLISH' ? card.rulesText.en : localizedTcgText(card.rulesText.jp, languageMode)}
    </div>
    <div className="placement-tcg-card-stats">
      {card.kind === 'UNIT' && <><span>ATK {card.attack}</span><span>HP {card.health}</span></>}
      {card.kind === 'SUPPORT' && <span>DUR {card.durability}</span>}
      {card.kind === 'EVENT' && <span>ONE SHOT</span>}
    </div>
  </div>
  );
};

const UnitChip: React.FC<{
  lane: PlacementLane;
  laneIndex: number;
  owner: PlacementSideKey;
  languageMode?: LanguageMode;
  canAttack?: boolean;
  onClick?: () => void;
  onInspect: (card: PlacementCardDefinition) => void;
}> = ({ lane, laneIndex, owner, languageMode, canAttack, onClick, onInspect }) => {
  const card = lane.unit ? getCard(lane.unit.cardId) : null;
  if (!lane.unit || !card) {
    return <div className="placement-tcg-empty-unit"><span>UNIT SLOT</span></div>;
  }
  const maxHealth = getUnitMaxHealth(lane, laneIndex);
  const attack = getUnitAttack(lane, laneIndex);
  return (
    <button
      type="button"
      className={[
        'placement-tcg-unit-chip',
        owner,
        canAttack ? 'can-attack' : '',
        lane.unit.stunned ? 'is-stunned' : '',
      ].join(' ')}
      onClick={onClick}
      onContextMenu={event => {
        event.preventDefault();
        onInspect(card);
      }}
      aria-label={localizedCardName(card, languageMode) + (canAttack ? copy(languageMode, 'で攻撃', 'でこうげき', ' attack') : '')}
    >
      <CardArt card={card} compact combat languageMode={languageMode} />
      <div className="placement-tcg-unit-copy">
        <strong>{localizedCardName(card, languageMode)}</strong>
        <span>{lane.unit.stunned ? 'STUN' : lane.unit.ready ? 'READY' : 'REST'}</span>
      </div>
      <div className="placement-tcg-unit-stats">
        <span className="attack">⚔ {attack}</span>
        <span className="health">♥ {Math.max(0, lane.unit.health)}/{maxHealth}</span>
        {lane.unit.shield > 0 && <span className="shield">◆ {lane.unit.shield}</span>}
      </div>
    </button>
  );
};

const SupportChip: React.FC<{
  lane: PlacementLane;
  languageMode?: LanguageMode;
  onInspect: (card: PlacementCardDefinition) => void;
}> = ({ lane, languageMode, onInspect }) => {
  const card = lane.support ? getCard(lane.support.cardId) : null;
  if (!lane.support || !card) return <div className="placement-tcg-empty-support">SUPPORT</div>;
  return (
    <button
      type="button"
      className="placement-tcg-support-chip"
      onClick={() => onInspect(card)}
    >
      <span>{localizedCardName(card, languageMode)}</span>
      <b>DUR {lane.support.durability}</b>
    </button>
  );
};

const LifeGauge: React.FC<{ label: string; life: number; tone: 'cyan' | 'red' }> = ({ label, life, tone }) => (
  <div className={'placement-tcg-life ' + tone}>
    <div><span>{label}</span><b>{Math.max(0, life)} / 20</b></div>
    <div className="placement-tcg-life-track">
      <i style={{ width: Math.max(0, Math.min(100, life * 5)) + '%' }} />
    </div>
  </div>
);

const RulesPanel: React.FC<{ languageMode?: LanguageMode; onClose: () => void }> = ({ languageMode, onClose }) => (
  <div className="placement-tcg-modal-backdrop" role="dialog" aria-modal="true">
    <section className="placement-tcg-modal placement-tcg-rules-modal">
      <button type="button" className="placement-tcg-modal-close" onClick={onClose}>×</button>
      <p className="placement-tcg-eyebrow">TACTICAL FIELD MANUAL</p>
      <h2>{copy(languageMode, '配置型TCG ルール', 'はいちがたTCG ルール', 'Placement TCG Rules')}</h2>
      <div className="placement-tcg-rule-grid">
        <article><b>{copy(languageMode, '01 / 配置', '01 / はいち', '01 / DEPLOY')}</b><p>{copy(languageMode, '手札を選択し、3レーンのいずれかを選択。ユニットとサポートは各レーン1枚ずつです。', 'てふだをえらび、3レーンのどれかをえらびます。ユニットとサポートはそれぞれ1まいです。', 'Choose a card, then choose one of three lanes. Each lane holds one unit and one support.')}</p></article>
        <article><b>{copy(languageMode, '02 / 攻撃', '02 / こうげき', '02 / ATTACK')}</b><p>{copy(languageMode, 'READYの味方ユニットを押すと正面へ攻撃。敵がいなければ相手ライフへ直接攻撃します。', 'READYのなかまユニットをおすとまえへこうげき。てきがいなければあいてのライフへちょくせつこうげきします。', 'Click a READY unit to attack forward. If no enemy is present, hit the opponent life directly.')}</p></article>
        <article><b>{copy(languageMode, '03 / SP', '03 / SP', '03 / SP')}</b><p>{copy(languageMode, 'カード使用でSPを消費。最大SPはターンごとに増え、開始時に全回復します。', 'カードをつかうとSPをつかいます。さいだいSPはターンごとにふえ、はじめにぜんかいふくします。', 'Cards spend SP. Maximum SP increases each turn and fully refreshes at the start.')}</p></article>
        <article><b>{copy(languageMode, '04 / 勝ち抜き', '04 / かちぬき', '04 / GAUNTLET')}</b><p>{copy(languageMode, 'ランダムなライバル9人を倒し、10戦目の校長を撃破。勝利ごとに新カードを1枚獲得します。', 'ランダムなライバル9にんをたおし、10せんめのこうちょうをげきは。かちごとにあたらしいカードを1まいえらびます。', 'Defeat nine random rivals, then the principal in battle ten. Each win lets you add one new card.')}</p></article>
      </div>
      <button type="button" className="placement-tcg-primary-button" onClick={onClose}>{copy(languageMode, 'DUELへ戻る', 'DUELへもどる', 'RETURN TO DUEL')}</button>
    </section>
  </div>
);

const InspectPanel: React.FC<{
  card: PlacementCardDefinition;
  languageMode?: LanguageMode;
  onClose: () => void;
}> = ({ card, languageMode, onClose }) => {
  const [activeTerm, setActiveTerm] = useState<PlacementInspectTerm | null>(null);
  const terms = useMemo(() => getPlacementInspectTerms(card.effectProgram), [card.effectProgram]);
  const termText = (term: PlacementInspectTerm, field: 'label' | 'description') => {
    const value = term[field];
    if (languageMode === 'ENGLISH') return value.en;
    if (languageMode === 'HIRAGANA') return term.hiragana?.[field] ?? trans(value.jp, 'HIRAGANA');
    return value.jp;
  };
  const categoryLabel = (category: PlacementInspectTerm['category']) => {
    const labels = {
      TRIGGER: { jp: '発動タイミング', hira: 'はつどうタイミング', en: 'TRIGGER' },
      ACTION: { jp: '処理', hira: 'しょり', en: 'ACTION' },
      TARGET: { jp: '対象', hira: 'たいしょう', en: 'TARGET' },
      CONDITION: { jp: '条件', hira: 'じょうけん', en: 'CONDITION' },
      RESET: { jp: '発動回数', hira: 'はつどうかいすう', en: 'LIMIT' },
    }[category];
    return languageMode === 'ENGLISH' ? labels.en : languageMode === 'HIRAGANA' ? labels.hira : labels.jp;
  };
  return (
    <>
      <div className="placement-tcg-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
        <section className="placement-tcg-modal placement-tcg-inspect-modal" onClick={event => event.stopPropagation()}>
          <button type="button" className="placement-tcg-modal-close" onClick={onClose}>×</button>
          <CardFace card={card} languageMode={languageMode} />
          <div className="placement-tcg-inspect-copy">
            <p className="placement-tcg-eyebrow">{card.tier} // {card.kind}</p>
            <h2>{card.name}</h2>
            <p>{languageMode === 'ENGLISH' ? card.rulesText.en : languageMode === 'HIRAGANA' ? trans(card.rulesText.jp, 'HIRAGANA') : card.rulesText.jp}</p>
            <div className="placement-tcg-effect-terms">
              <p className="placement-tcg-effect-terms-title">{copy(languageMode, '効果用語', 'こうかようご', 'EFFECT TERMS')}</p>
              {terms.map(term => (
                <button
                  type="button"
                  key={term.key}
                  className="placement-tcg-term-chip"
                  onClick={() => setActiveTerm(term)}
                >
                  <span>{termText(term, 'label')}</span>
                  <small>{categoryLabel(term.category)}</small>
                </button>
              ))}
            </div>
            <dl>
              <div><dt>COST</dt><dd>{card.spCost} SP</dd></div>
              <div><dt>ART SOURCE</dt><dd>{card.artSourceType === 'CHARACTER_ART'
                ? copy(languageMode, '本編キャラクター立ち絵', 'ほんぺんキャラクターたちえ', 'MAIN GAME CHARACTER ART')
                : copy(languageMode, '本編カードイラスト', 'ほんぺんカードイラスト', 'MAIN GAME CARD ART')}</dd></div>
              <div><dt>CARD ID</dt><dd>{card.id}</dd></div>
            </dl>
          </div>
        </section>
      </div>
      {activeTerm && (
        <div className="placement-tcg-term-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setActiveTerm(null)}>
          <section className="placement-tcg-term-modal" onClick={event => event.stopPropagation()}>
            <button type="button" className="placement-tcg-modal-close" onClick={() => setActiveTerm(null)}>×</button>
            <p className="placement-tcg-eyebrow">{categoryLabel(activeTerm.category)}</p>
            <h3>{termText(activeTerm, 'label')}</h3>
            <p>{termText(activeTerm, 'description')}</p>
            <button type="button" className="placement-tcg-secondary-button" onClick={() => setActiveTerm(null)}>
              {copy(languageMode, '詳細へ戻る', 'しょうさいへもどる', 'BACK TO CARD')}
            </button>
          </section>
        </div>
      )}
    </>
  );
};

const LaneFxOverlay: React.FC<{
  cue: PlacementActionCue | null;
  owner: PlacementSideKey;
  laneIndex: number;
  languageMode?: LanguageMode;
}> = ({ cue, owner, laneIndex, languageMode }) => {
  if (!cue || cue.laneIndex !== laneIndex) return null;
  const card = getCard(cue.cardId);
  const isAttack = cue.type === 'ATTACK';
  const isActor = cue.side === owner;
  // A cue records the action and chosen lane, not every effect target or
  // net damage. An event marker denotes use on the acting side only.
  if (!isAttack && (!isActor || !card)) return null;
  const tone = isAttack ? (isActor ? 'attack' : 'impact') : 'deploy';
  const label = isAttack
    ? isActor
      ? `⚔ ${copy(languageMode, '攻撃値', 'こうげきち', 'ATK')} ${cue.amount}`
      : cue.direct
        ? copy(languageMode, 'ライフへ攻撃', 'ライフへ こうげき', 'ATTACK ON LIFE')
        : copy(languageMode, 'ユニットへ攻撃', 'ユニットへ こうげき', 'ATTACK ON UNIT')
    : card?.kind === 'EVENT'
      ? copy(languageMode, 'イベント使用', 'イベント しよう', 'EVENT PLAYED')
      : card?.kind === 'SUPPORT'
        ? copy(languageMode, 'サポート配置', 'サポート はいち', 'SUPPORT PLACED')
        : copy(languageMode, 'ユニット配置', 'ユニット はいち', 'UNIT PLACED');
  return (
    <div key={cue.id} className={'placement-tcg-lane-fx ' + tone} aria-hidden="true">
      <b>{label}</b>
    </div>
  );
};

const DuelBoard: React.FC<{
  battle: PlacementBattle;
  languageMode?: LanguageMode;
  selectedCard: PlacementCardDefinition | null;
  destinations: readonly PlacementDestination[];
  activeCue: PlacementActionCue | null;
  onLane: (laneIndex: number) => void;
  onAttack: (laneIndex: number) => void;
  onInspect: (card: PlacementCardDefinition) => void;
}> = ({ battle, languageMode, selectedCard, destinations, activeCue, onLane, onAttack, onInspect }) => (
  <div className="placement-tcg-board">
    <div className="placement-tcg-lane-labels">
      {LANE_NAMES.map((name, index) => <span key={name}>0{index + 1} // {name}</span>)}
    </div>
    <div className="placement-tcg-board-half enemy">
      {battle.cpu.lanes.map((lane, laneIndex) => (
        <div className="placement-tcg-lane" key={'enemy-' + laneIndex}>
          <SupportChip lane={lane} languageMode={languageMode} onInspect={onInspect} />
          <UnitChip lane={lane} laneIndex={laneIndex} owner="cpu" languageMode={languageMode} onInspect={onInspect} />
          <LaneFxOverlay cue={activeCue} owner="cpu" laneIndex={laneIndex} languageMode={languageMode} />
        </div>
      ))}
    </div>
    <div className="placement-tcg-midline">
      <span>ENEMY TERRITORY</span><i /><b>TACTICAL LINK</b><i /><span>YOUR TERRITORY</span>
    </div>
    <div className="placement-tcg-board-half player"
      role={selectedCard ? 'group' : undefined}
      aria-label={selectedCard ? copy(languageMode, '配置先', 'はいちさき', 'Placement destinations') : undefined}>
      {battle.player.lanes.map((lane, laneIndex) => {
        const canAttack = !selectedCard && battle.turn === 'PLAYER' && Boolean(lane.unit?.ready && !lane.unit?.stunned);
        const destination = selectedCard ? destinations[laneIndex] : undefined;
        const label = laneTitle(laneIndex, languageMode);
        const action = selectedCard?.kind === 'EVENT'
          ? copy(languageMode, '使う', 'つかう', 'Use')
          : copy(languageMode, '置く', 'おく', 'Place');
        const reason = destination && !destination.ok ? placementReason(destination.message, languageMode) : undefined;
        return (
          <div
            className={'placement-tcg-lane' + (destination ? (destination.ok ? ' is-targetable' : ' is-unavailable') : '')}
            key={'player-' + laneIndex}
          >
            <div className="placement-tcg-lane-contents" inert={Boolean(destination)}>
              <UnitChip
                lane={lane}
                laneIndex={laneIndex}
                owner="player"
                languageMode={languageMode}
              canAttack={canAttack}
              onClick={() => {
                if (!selectedCard) onAttack(laneIndex);
              }}
              onInspect={onInspect}
            />
            <SupportChip lane={lane} languageMode={languageMode} onInspect={onInspect} />
            </div>
            {destination && <button type="button" className="placement-tcg-lane-choice"
              data-tcg-placement-lane={laneIndex} aria-disabled={!destination.ok}
              aria-label={`${label}：${reason || action}`}
              onClick={() => { if (destination.ok) onLane(laneIndex); }}>
              <span className="placement-tcg-lane-choice-label">{label}</span>
              <span className="placement-tcg-lane-choice-action"><i aria-hidden="true">{destination.ok ? '+' : '×'}</i>{reason || action}</span>
            </button>}
            <LaneFxOverlay cue={activeCue} owner="player" laneIndex={laneIndex} languageMode={languageMode} />
          </div>
        );
      })}
    </div>
  </div>
);

type StartManager = 'DECK' | 'COLLECTION' | null;

const StartOverlay: React.FC<{
  savedRun: PlacementRun | null;
  languageMode?: LanguageMode;
  onStart: (continueSaved: boolean, edition?: PlacementTcgEdition, endless?:boolean) => void;
  onBack: () => void;
  manager: StartManager;
  setManager: (manager: StartManager) => void;
}> = ({ savedRun, languageMode, onStart, onBack, manager, setManager }) => {
  const [edition, setEdition] = useState<PlacementTcgEdition>('ELEMENTARY');
  const [collection, setCollection] = useState<PlacementTcgCollection>(() => loadPlacementTcgCollection());
  const [workingDeck, setWorkingDeck] = useState<string[]>(() => [...collection.decks.ELEMENTARY]);
  const [deckNotice, setDeckNotice] = useState('');
  const [inspectCard, setInspectCard] = useState<PlacementCardDefinition | null>(null);
  const cardPressTimer = useRef<number | null>(null);
  const longPressTriggered = useRef(false);
  const editionLabel: Record<PlacementTcgEdition, string> = {
    ELEMENTARY: copy(languageMode, '小学生編', 'しょうがくせいへん', 'ELEMENTARY'),
    HIGH_SCHOOL: copy(languageMode, '高校編', 'こうこうへん', 'HIGH SCHOOL'),
    MAGIC: copy(languageMode, 'マジック編', 'マジックへん', 'MAGIC'),
  };
  const switchEdition = (next: PlacementTcgEdition) => {
    setEdition(next);
    setWorkingDeck([...(collection.decks[next] || PLACEMENT_TCG_EDITION_DECKS[next])]);
    setDeckNotice('');
  };
  const unlocked = new Set(collection.unlockedCardIds);
  const deckCounts = workingDeck.reduce<Record<string, number>>((counts, cardId) => {
    counts[cardId] = (counts[cardId] || 0) + 1;
    return counts;
  }, {});
  // Starter decks remain edition-specific, but every card earned from any run is a
  // shared collection card and can be added to any edition deck.
  const managerCards = PLACEMENT_TCG_CARDS;
  const beginCardPress = (card: PlacementCardDefinition) => {
    longPressTriggered.current = false;
    if (cardPressTimer.current !== null) window.clearTimeout(cardPressTimer.current);
    cardPressTimer.current = window.setTimeout(() => {
      longPressTriggered.current = true;
      setInspectCard(card);
    }, 520);
  };
  const endCardPress = () => {
    if (cardPressTimer.current !== null) {
      window.clearTimeout(cardPressTimer.current);
      cardPressTimer.current = null;
    }
  };
  const runCardTap = (action: () => void) => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return;
    }
    action();
  };
  const inspectFromContextMenu = (event: React.MouseEvent, card: PlacementCardDefinition) => {
    event.preventDefault();
    if (!unlocked.has(card.id)) return;
    endCardPress();
    longPressTriggered.current = true;
    setInspectCard(card);
  };
  const saveDeck = () => {
    if (!savePlacementTcgDeck(edition, workingDeck)) {
      setDeckNotice(copy(languageMode, '20〜30枚・同名3枚までで編成してください。', '20〜30まい・おなじカード3まいまででへんせいしてください。', 'Use 20–30 cards, up to 3 copies each.'));
      return;
    }
    const next = loadPlacementTcgCollection();
    setCollection(next);
    setDeckNotice(copy(languageMode, 'デッキを保存しました。', 'デッキをほぞんしました。', 'DECK SAVED'));
  };

  if (manager) return (
    <div className="placement-tcg-manager">
      <header>
        <button type="button" onClick={() => setManager(null)}>← TITLE</button>
        <div><span>TACTICAL DATABASE</span><b>{manager === 'DECK' ? 'DECK EDITOR' : 'CARD COLLECTION'}</b></div>
        <strong>{manager === 'DECK' ? `${workingDeck.length} / 30` : `${collection.unlockedCardIds.length} / ${PLACEMENT_TCG_CARDS.length}`}</strong>
      </header>
      <nav className="placement-tcg-edition-tabs">
        {(Object.keys(editionLabel) as PlacementTcgEdition[]).map(key => (
          <button type="button" key={key} className={edition === key ? 'active' : ''} onClick={() => switchEdition(key)}>{editionLabel[key]}</button>
        ))}
      </nav>
      {manager === 'DECK' && (
        <div className="placement-tcg-deck-summary">
          <span>{copy(languageMode, 'デッキ内カードを押すと1枚外し、下の所持カードを押すと追加します。', 'デッキのカードをおすとはずし、したのカードをおすとついかします。', 'Tap deck cards to remove; tap owned cards below to add.')}</span>
          <button type="button" onClick={() => setWorkingDeck([...PLACEMENT_TCG_EDITION_DECKS[edition]])}>RESET</button>
          <button type="button" onClick={saveDeck}>SAVE DECK</button>
          {deckNotice && <b>{deckNotice}</b>}
        </div>
      )}
      {manager === 'DECK' && (
        <section className="placement-tcg-deck-strip">
          {workingDeck.map((cardId, index) => {
            const card = getCard(cardId);
            return card ? <button
              type="button"
              key={`${cardId}-${index}`}
              onClick={() => runCardTap(() => setWorkingDeck(cards => cards.filter((_, cardIndex) => cardIndex !== index)))}
              onPointerDown={() => unlocked.has(card.id) && beginCardPress(card)}
              onPointerUp={endCardPress}
              onPointerLeave={endCardPress}
              onPointerCancel={endCardPress}
              onContextMenu={event => inspectFromContextMenu(event, card)}
              aria-label={localizedCardName(card, languageMode)}
            ><CardArt card={card} compact languageMode={languageMode} /><span>{localizedCardName(card, languageMode)}</span></button> : null;
          })}
        </section>
      )}
      <section className="placement-tcg-collection-grid">
        {managerCards.map(card => {
          const isUnlocked = unlocked.has(card.id);
          const count = deckCounts[card.id] || 0;
          const atDeckLimit = workingDeck.length >= 30 || count >= 3;
          return (
            <button
              type="button"
              key={card.id}
              className={`${isUnlocked ? '' : 'locked'} ${manager === 'DECK' && atDeckLimit ? 'at-limit' : ''}`}
              aria-disabled={!isUnlocked || (manager === 'DECK' && atDeckLimit)}
              onClick={() => runCardTap(() => {
                if (manager === 'DECK' && isUnlocked && !atDeckLimit) setWorkingDeck(cards => [...cards, card.id]);
              })}
              onPointerDown={() => isUnlocked && beginCardPress(card)}
              onPointerUp={endCardPress}
              onPointerLeave={endCardPress}
              onPointerCancel={endCardPress}
              onContextMenu={event => inspectFromContextMenu(event, card)}
            >
              <CardArt card={card} compact languageMode={languageMode} />
              <span>{isUnlocked ? localizedCardName(card, languageMode) : 'LOCKED'}</span>
              <small>{card.kind} // {manager === 'DECK' ? `IN DECK ×${count}` : card.tier}</small>
            </button>
          );
        })}
      </section>
      {inspectCard && <InspectPanel card={inspectCard} languageMode={languageMode} onClose={() => setInspectCard(null)} />}
    </div>
  );

  return <div className="placement-tcg-start-overlay">
    <div className="placement-tcg-start-mark">LR // TCG</div>
    <p className="placement-tcg-eyebrow">AFTER SCHOOL CARD PROTOCOL</p>
    <h1>TACTICAL<br /><em>CLASSROOM</em></h1>
    <p className="placement-tcg-start-lead">
      {copy(languageMode, '3つのレーンを制圧し、9人のライバルと最後に待つ校長を撃破せよ。\n      学習ローグのカードイラストを使った、独立ルールの配置型TCG。', '3つのレーンをせいあつし、9にんのライバルとさいごにまつこうちょうをげきはせよ。\n      がくしゅうローグのカードイラストをつかった、どくりつルールのはいちがたTCG。', 'Control three lanes, defeat nine rivals, and take down the principal waiting at the end.\n      A standalone placement TCG using Learning Rogue card art.')}
    </p>
    <div className="placement-tcg-start-specs">
      <span><b>{PLACEMENT_TCG_CARDS.length}</b> CARDS</span>
      <span><b>10</b> BATTLES</span>
      <span><b>∞</b> ENDLESS</span>
    </div>
    <div className="placement-tcg-edition-tabs is-title">
      {(Object.keys(editionLabel) as PlacementTcgEdition[]).map(key => (
        <button type="button" key={key} className={edition === key ? 'active' : ''} onClick={() => switchEdition(key)}>{editionLabel[key]}<small>{collection.decks[key].length} CARDS</small></button>
      ))}
    </div>
    <div className="placement-tcg-start-actions">
      {savedRun && (
        <button type="button" className="placement-tcg-primary-button" onClick={() => onStart(true, savedRun.edition)}>
          {savedRun.pendingRewardCardIds?.length
            ? savedRun.pendingRewardStage === 'QUIZ'
              ? copy(languageMode, 'CONTINUE // クリア問題', 'つづける // クリアもんだい', 'CONTINUE // CLEAR QUIZ')
              : savedRun.pendingRewardStage === 'PACK'
              ? copy(languageMode, 'CONTINUE // パック開封', 'つづける // パックかいふう', 'CONTINUE // OPEN PACK')
              : copy(languageMode, 'CONTINUE // デッキ構築', 'つづける // デッキこうちく', 'CONTINUE // DECK BUILD')
            : savedRun.mode === 'ENDLESS'
              ? `CONTINUE // ENDLESS ${savedRun.endlessFloor}`
              : copy(languageMode, `CONTINUE // 第${savedRun.battleIndex + 1}戦`, `つづける // ${savedRun.battleIndex + 1}せんめ`, `CONTINUE // BATTLE ${savedRun.battleIndex + 1}`)}
        </button>
      )}
      <button type="button" className="placement-tcg-secondary-button" onClick={() => onStart(false, edition)}>
        NEW RUN // {editionLabel[edition]}
      </button>
      <>{debugRewardsUnlocked() && <button type="button" className="placement-tcg-secondary-button" onClick={()=>onStart(false,edition,true)}>ENDLESS MODE →</button>}</><button type="button" className="placement-tcg-secondary-button" onClick={() => setManager('DECK')}>DECK EDITOR</button>
      <button type="button" className="placement-tcg-secondary-button" onClick={() => setManager('COLLECTION')}>CARD COLLECTION</button>
      <button type="button" className="placement-tcg-text-button" onClick={onBack}>{copy(languageMode, 'ミニゲーム選択へ戻る', 'ミニゲームせんたくへもどる', 'BACK TO MINI-GAMES')}</button>
    </div>
  </div>;
};

const playRewardRevealSound = (card: PlacementCardDefinition | null) => {
  if (!card) return;
  if (isRareReward(card)) {
    audioService.playBattleSound('explosion');
    window.setTimeout(() => audioService.playBattleSound('win'), 180);
    return;
  }
  audioService.playBattleSound(card.tier === 'UNCOMMON' ? 'buff' : 'select');
};

type RewardPackPhase = 'SEALED' | 'OPENING' | 'REVEAL' | 'DECK';

const RewardOverlay: React.FC<{
  choices: string[];
  runDeck: string[];
  languageMode?: LanguageMode;
  onClaim: () => void;
  onContinue: (deck: string[]) => boolean;
  phase: RewardPackPhase;
  setPhase: (phase: RewardPackPhase) => void;
}> = ({ choices, runDeck, languageMode, onClaim, onContinue, phase, setPhase }) => {
  const [revealedCount, setRevealedCount] = useState(0);
  const [workingDeck, setWorkingDeck] = useState<string[]>(() => [...runDeck]);
  const [deckNotice, setDeckNotice] = useState('');
  const claimedRef = useRef(false);
  const soundedRevealRef = useRef(0);
  const onClaimRef = useRef(onClaim);
  onClaimRef.current = onClaim;
  const cards = choices.map(getCard).filter((card): card is PlacementCardDefinition => Boolean(card));
  const latestCard = revealedCount > 0 ? cards[Math.min(revealedCount, cards.length) - 1] || null : null;
  const revealComplete = phase === 'REVEAL' && cards.length > 0 && revealedCount >= cards.length;
  const hasRareReveal = isRareReward(latestCard);
  const collection = loadPlacementTcgCollection();
  const availableIds = new Set([...collection.unlockedCardIds, ...choices]);
  const availableCards = PLACEMENT_TCG_CARDS.filter(card => availableIds.has(card.id));
  const deckCounts = workingDeck.reduce<Record<string, number>>((counts, cardId) => {
    counts[cardId] = (counts[cardId] || 0) + 1;
    return counts;
  }, {});

  useEffect(() => {
    if (phase !== 'OPENING') return;
    const burstTimer = window.setTimeout(() => audioService.playBattleSound('explosion'), 360);
    const revealTimer = window.setTimeout(() => {
      setPhase('REVEAL');
      setRevealedCount(cards.length > 0 ? 1 : 0);
    }, 760);
    return () => {
      window.clearTimeout(burstTimer);
      window.clearTimeout(revealTimer);
    };
  }, [phase, cards.length]);

  useEffect(() => {
    if (phase !== 'REVEAL' || revealedCount <= 0) return;
    if (soundedRevealRef.current < revealedCount) {
      soundedRevealRef.current = revealedCount;
      playRewardRevealSound(latestCard);
    }
    if (revealedCount >= cards.length) {
      if (!claimedRef.current) {
        claimedRef.current = true;
        onClaimRef.current();
      }
      return;
    }
    const timer = window.setTimeout(() => setRevealedCount(count => Math.min(cards.length, count + 1)), 560);
    return () => window.clearTimeout(timer);
  }, [phase, revealedCount, cards.length, latestCard?.id]);

  const openPack = () => {
    if (phase !== 'SEALED') return;
    audioService.playBattleSound('select');
    setPhase('OPENING');
  };

  const addCardToDeck = (cardId: string) => {
    const count = deckCounts[cardId] || 0;
    if (workingDeck.length >= 30 || count >= 3) return;
    setWorkingDeck(deck => [...deck, cardId]);
    setDeckNotice('');
  };

  const removeCardFromDeck = (index: number) => {
    setWorkingDeck(deck => deck.filter((_, cardIndex) => cardIndex !== index));
    setDeckNotice('');
  };

  const addRewardCards = () => {
    let next = [...workingDeck];
    for (const cardId of choices) {
      if (next.length >= 30) break;
      const count = next.filter(id => id === cardId).length;
      if (count < 3) next.push(cardId);
    }
    setWorkingDeck(next);
    setDeckNotice('');
  };

  const continueWithDeck = () => {
    if (workingDeck.length < 20 || workingDeck.length > 30) {
      setDeckNotice(copy(languageMode, 'デッキは20〜30枚で編成してください。', 'デッキは20〜30まいでへんせいしてください。', 'Build a deck with 20–30 cards.'));
      return;
    }
    if (!onContinue(workingDeck)) {
      setDeckNotice(copy(languageMode, '同名カードは3枚までです。', 'おなじカードは3まいまでです。', 'Use no more than 3 copies of the same card.'));
    }
  };

  const rareParticles = hasRareReveal
    ? Array.from({ length: 16 }, (_, index) => (
      <i
        key={index}
        className="placement-tcg-reward-particle"
        style={{ '--reward-particle': index } as React.CSSProperties}
      />
    ))
    : null;

  return (
    <div className={`placement-tcg-modal-backdrop reward pack-${phase.toLowerCase()} ${hasRareReveal ? 'has-rare-reveal' : ''}`} role="dialog" aria-modal="true">
      <section className={`placement-tcg-reward-panel placement-tcg-pack-panel ${hasRareReveal ? 'rare-impact' : ''}`}>
        {phase !== 'DECK' && <div className="placement-tcg-pack-radiance" aria-hidden="true" />}
        {rareParticles}
        {phase === 'SEALED' || phase === 'OPENING' ? (
          <div className="placement-tcg-pack-opening-stage">
            <p className="placement-tcg-eyebrow">BATTLE CLEAR // CARD PACK ACQUIRED</p>
            <h2>{copy(languageMode, 'クリアパックを開封', 'クリアパックをかいふう', 'OPEN CLEAR PACK')}</h2>
            <p>{copy(languageMode, '報酬カードは5枚すべて獲得できます。パックを開けてカードを確認しよう。', 'ほうしゅうカードは5まいすべてもらえます。パックをあけてカードをかくにんしよう。', 'All five reward cards are yours. Open the pack and reveal them.')}</p>
            <button
              type="button"
              className={`placement-tcg-booster-pack ${phase === 'OPENING' ? 'is-opening' : ''}`}
              onClick={openPack}
              disabled={phase === 'OPENING'}
            >
              <span className="placement-tcg-pack-foil" />
              <small>LEARNING ROGUE</small>
              <b>TACTICAL<br />CARD PACK</b>
              <em>5 CARDS</em>
              <strong>{phase === 'OPENING' ? 'OPENING...' : copy(languageMode, 'タップして開封', 'タップしてかいふう', 'TAP TO OPEN')}</strong>
            </button>
            <div className={`placement-tcg-pack-flash ${phase === 'OPENING' ? 'is-active' : ''}`} aria-hidden="true" />
          </div>
        ) : phase === 'REVEAL' ? (
          <div className="placement-tcg-pack-reveal-stage">
            <p className="placement-tcg-eyebrow">PACK OPEN // {revealedCount} / {cards.length}</p>
            <h2>{hasRareReveal ? 'RARE CARD!!' : copy(languageMode, 'カード獲得', 'カードかくとく', 'CARD ACQUIRED')}</h2>
            <p>{revealComplete
              ? copy(languageMode, '5枚すべて獲得しました。続けてデッキを組み替えられます。', '5まいすべてもらいました。つづけてデッキをくみかえられます。', 'All five cards acquired. You can rebuild your deck before the next duel.')
              : copy(languageMode, 'カードがパックから飛び出しています…', 'カードがパックからとびだしています…', 'Cards are bursting out of the pack...')}
            </p>
            <div className="placement-tcg-reward-cards is-pack-reveal">
              {cards.map((card, index) => (
                <div
                  key={card.id}
                  className={`placement-tcg-reward-card-slot tier-${card.tier.toLowerCase()} ${index < revealedCount ? 'is-revealed' : ''} ${index === revealedCount - 1 ? 'is-latest' : ''}`}
                  aria-hidden={index >= revealedCount}
                >
                  <span className="placement-tcg-reward-tier">{card.tier === 'RARE' ? '★ RARE ★' : card.tier}</span>
                  <CardFace card={card} languageMode={languageMode} reward />
                </div>
              ))}
            </div>
            {revealComplete && (
              <button type="button" className="placement-tcg-primary-button placement-tcg-pack-next" onClick={() => setPhase('DECK')}>
                {copy(languageMode, '5枚を受け取り デッキ構築へ →', '5まいをうけとり デッキこうちくへ →', 'BUILD DECK WITH REWARDS →')}
              </button>
            )}
          </div>
        ) : (
          <div className="placement-tcg-pack-deck-builder">
            <header className="placement-tcg-pack-deck-header">
              <div>
                <p className="placement-tcg-eyebrow">5 CARDS ACQUIRED // RUN DECK EDIT</p>
                <h2>{copy(languageMode, '次の対戦に向けてデッキ構築', 'つぎのたいせんにむけてデッキこうちく', 'BUILD YOUR NEXT DECK')}</h2>
              </div>
              <strong>{workingDeck.length} / 30</strong>
            </header>
            <div className="placement-tcg-pack-deck-toolbar">
              <span>{copy(languageMode, 'デッキ内カードを押すと外し、所持カードを押すと追加します。20〜30枚・同名3枚まで。', 'デッキのカードをおすとはずし、もっているカードをおすとついかします。20〜30まい・おなじカード3まいまで。', 'Tap deck cards to remove and owned cards to add. Use 20–30 cards, up to 3 copies each.')}</span>
              <button type="button" onClick={() => setWorkingDeck([...runDeck])}>RESET</button>
              <button type="button" onClick={addRewardCards}>+ 5 REWARDS</button>
              <button type="button" className="placement-tcg-primary-button" onClick={continueWithDeck}>{copy(languageMode, '保存して次の対戦へ', 'ほぞんしてつぎのたいせんへ', 'SAVE & NEXT DUEL')}</button>
            </div>
            {deckNotice && <b className="placement-tcg-pack-deck-notice">{deckNotice}</b>}
            <section className="placement-tcg-pack-current-deck">
              <div className="placement-tcg-pack-section-title">
                <b>RUN DECK</b><span>{copy(languageMode, '押すと1枚外す', 'おすと1まいはずす', 'Tap to remove')}</span>
              </div>
              <div className="placement-tcg-deck-strip">
                {workingDeck.map((cardId, index) => {
                  const card = getCard(cardId);
                  return card ? (
                    <button type="button" key={`${cardId}-${index}`} onClick={() => removeCardFromDeck(index)} title={localizedCardName(card, languageMode)}>
                      <CardArt card={card} compact languageMode={languageMode} />
                      <span>{localizedCardName(card, languageMode)}</span>
                    </button>
                  ) : null;
                })}
              </div>
            </section>
            <section className="placement-tcg-pack-owned-cards">
              <div className="placement-tcg-pack-section-title">
                <b>OWNED CARDS</b><span>{copy(languageMode, '今回の5枚にはNEW表示', 'こんかいの5まいにはNEWひょうじ', 'New pack cards are marked NEW')}</span>
              </div>
              <div className="placement-tcg-collection-grid">
                {availableCards.map(card => {
                  const count = deckCounts[card.id] || 0;
                  const atLimit = workingDeck.length >= 30 || count >= 3;
                  const isNew = choices.includes(card.id);
                  return (
                    <button
                      type="button"
                      key={card.id}
                      className={`${atLimit ? 'at-limit' : ''} ${isNew ? 'is-pack-new' : ''}`}
                      disabled={atLimit}
                      onClick={() => addCardToDeck(card.id)}
                    >
                      {isNew && <em className="placement-tcg-pack-new-badge">NEW</em>}
                      <CardArt card={card} compact languageMode={languageMode} />
                      <span>{localizedCardName(card, languageMode)}</span>
                      <small>{card.tier} // IN DECK ×{count}</small>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </section>
    </div>
  );
};

const CompletionOverlay: React.FC<{
  languageMode?: LanguageMode;
  onFinish: () => void;
  onNewRun: () => void;
  onEndless: () => void;
}> = ({ languageMode, onFinish, onNewRun, onEndless }) => (
  <div className="placement-tcg-modal-backdrop reward" role="dialog" aria-modal="true">
    <section className="placement-tcg-completion-panel">
      <div className="placement-tcg-completion-seal">10 / 10</div>
      <p className="placement-tcg-eyebrow">ALL RIVALS DEFEATED</p>
      <h2>{copy(languageMode, '校長撃破', 'こうちょうげきは', 'PRINCIPAL DEFEATED')}<br /><em>TACTICAL MASTER</em></h2>
      <p>{copy(languageMode, '全10戦を制覇しました。新しいRUNでは、別の9人が対戦相手として選ばれます。', 'ぜん10せんをせいはしました。あたらしいRUNでは、べつの9にんがたいせんあいてとしてえらばれます。', 'You cleared all ten battles. A new run selects nine different rivals.')}</p>
      <button type="button" className="placement-tcg-primary-button" onClick={onEndless}>ENDLESS MODE →</button>
      <button type="button" className="placement-tcg-primary-button" onClick={onFinish}>{copy(languageMode, '結果へ進む', 'けっかへすすむ', 'CONTINUE TO RESULTS')}</button>
      <button type="button" className="placement-tcg-secondary-button" onClick={onNewRun}>{copy(languageMode, '別のライバルで再挑戦', 'べつのライバルでさいちょうせん', 'RETRY WITH NEW RIVALS')}</button>
    </section>
  </div>
);

const PlacementTcgGame: React.FC<PlacementTcgGameProps> = ({ onBack, onFinish, languageMode, problemMode = 'MIXED' as GameMode, problemModePool, answerMode = 'CHOICE', assignment, onAnswerResult, isUiPreview }) => {
  const [savedRunAtOpen] = useState<PlacementRun | null>(() => loadPlacementRun());
  const [run, setRun] = useState<PlacementRun | null>(null);
  const [battle, setBattle] = useState<PlacementBattle | null>(null);
  const [manager, setManager] = useState<StartManager>(null);
  useRecentMiniGameGameplay(Boolean(battle));
  const endless = run ?? savedRunAtOpen;
  const completedFloor = endless?.mode === 'ENDLESS'
    ? endless.endlessFloor - (battle?.winner === 'player' || endless.pendingRewardStage === 'QUIZ' || endless.pendingRewardStage === 'PACK' ? 0 : 1)
    : 0;
  useEffect(() => {
    if (!isUiPreview) recordMiniGameScore('tcg_endless_wins', completedFloor);
  }, [completedFloor, isUiPreview]);
  const [selectedHandIndex, setSelectedHandIndex] = useState<number | null>(null);
  const battleLogRef = useRef<HTMLDialogElement>(null);
  const battleLogTriggerRef = useRef<HTMLButtonElement>(null);
  const battleLogEntriesRef = useRef<HTMLOListElement>(null);
  const battleLogTitle = copy(languageMode, '対戦ログ', 'たいせんログ', 'Battle log');
  const closeBattleLog = () => battleLogRef.current?.close();
  const openBattleLog = () => {
    const dialog = battleLogRef.current;
    if (!dialog || dialog.open) return;
    // Touch browsers need an explicit return point as a tap need not focus a button.
    battleLogTriggerRef.current?.focus({ preventScroll: true });
    dialog.showModal();
    if (battleLogEntriesRef.current) battleLogEntriesRef.current.scrollTop = 0;
  };

  useEffect(() => {
    const compact = window.matchMedia('(max-width: 960px), (orientation: landscape) and (max-height: 600px)');
    const closeOnWideLayout = () => {
      if (!compact.matches) battleLogRef.current?.close();
    };
    compact.addEventListener('change', closeOnWideLayout);
    return () => compact.removeEventListener('change', closeOnWideLayout);
  }, []);

  useEffect(() => {
    // A CPU turn may end the match while the log is open; the result takes precedence.
    if (battle?.winner) battleLogRef.current?.close();
  }, [battle?.winner]);

  const placementRootRef = useRef<HTMLElement | null>(null);
  const placementOriginRef = useRef<HTMLDivElement | null>(null);
  const placementFocusIntent = useRef<'TARGET' | 'RETURN' | 'NEXT' | null>(null);
  const [inspectCard, setInspectCard] = useState<PlacementCardDefinition | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [notice, setNotice] = useState('');
  const [rewardChoices, setRewardChoices] = useState<string[]>([]);
  const [rewardPhase, setRewardPhase] = useState<RewardPackPhase>('SEALED');
  const [rewardAdvanceRun, setRewardAdvanceRun] = useState<PlacementRun | null>(null);
  const [complete, setComplete] = useState(false);
  const [showMissionQuiz, setShowMissionQuiz] = useState(false);
  const [activeCue, setActiveCue] = useState<PlacementActionCue | null>(null);
  const [finisherCard, setFinisherCard] = useState<PlacementCardDefinition | null>(null);
  const cueTimerRef = useRef<number | null>(null);
  const placementVoiceQueueRef = useRef<Promise<boolean>>(Promise.resolve(false));
  const seenCueRef = useRef<number | null>(null);
  const seenWinnerRef = useRef<PlacementSideKey | null>(null);
  const discoveredPlacementCardsRef = useRef(new Set<string>());
  const queuePlacementCardVoice = useCallback((profile: PlacementCardVoiceProfile | undefined, action: PlacementVoiceAction) => {
    placementVoiceQueueRef.current = placementVoiceQueueRef.current
      .catch(() => false)
      .then(() => playPlacementCardVoice(profile, action))
      .catch(() => false);
  }, []);
  const markPlacementCardsDiscovered = (cardIds: string[]) => {
    cardIds.forEach(cardId => {
      if (!cardId || discoveredPlacementCardsRef.current.has(cardId)) return;
      discoveredPlacementCardsRef.current.add(cardId);
      storageService.markMiniGameDiscovered('LEARNING_TCG', `learning-tcg-${cardId}`);
    });
  };

  useEffect(() => {
    const visibleIds = [
      ...(battle?.player.hand || []),
      ...(battle?.player.lanes || []).flatMap(lane => [lane.unit?.cardId, lane.support?.cardId].filter((id): id is string => Boolean(id))),
      ...(battle?.cpu.lanes || []).flatMap(lane => [lane.unit?.cardId, lane.support?.cardId].filter((id): id is string => Boolean(id))),
      ...(battle?.lastAction ? [battle.lastAction.cardId, ...(battle.lastAction.defeatedCardIds || [])] : []),
      ...rewardChoices,
    ];
    markPlacementCardsDiscovered(visibleIds);
  }, [battle?.player.hand, battle?.player.lanes, battle?.cpu.lanes, battle?.lastAction, rewardChoices]);

  usePlacementTcgBgm(!run || !battle
    ? manager === 'DECK' ? 'TITLE_DECK' : 'TITLE'
    : complete
      ? 'VICTORY'
      : rewardChoices.length > 0
        ? rewardPhase === 'DECK' ? 'REWARD_DECK' : 'REWARD'
        : run.mode === 'GAUNTLET' && run.battleIndex === 9
          ? 'BOSS'
          : 'BATTLE');

  const opponent: PlacementTcgOpponent | null = useMemo(
    () => run ? getCurrentOpponent(run) : null,
    [run],
  );

  const selectedCard = battle && selectedHandIndex !== null && battle.turn === 'PLAYER' && !battle.winner
    ? getCard(battle.player.hand[selectedHandIndex])
    : null;
  const destinations = useMemo(() =>
    battle && selectedHandIndex !== null && selectedCard
      ? getPlacementDestinations(battle, selectedHandIndex)
      : [],
  [battle, selectedHandIndex, selectedCard]);
  const hasDestination = destinations.some(destination => destination.ok);

  useEffect(() => {
    const root = placementRootRef.current;
    const intent = placementFocusIntent.current;
    if (!root || !intent) return;
    const shown = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector))
      .find(element => element.getClientRects().length > 0);
    if (intent === 'TARGET' && selectedCard) {
      placementFocusIntent.current = null;
      const next = shown('[data-tcg-placement-lane][aria-disabled="false"]') || shown('[data-tcg-placement-cancel]');
      next?.focus({ preventScroll: true });
    } else if (intent !== 'TARGET' && !selectedCard) {
      placementFocusIntent.current = null;
      const previous = placementOriginRef.current;
      placementOriginRef.current = null;
      if (battle?.winner) return;
      const next = intent === 'RETURN' && previous?.isConnected
        ? previous
        : shown('[data-tcg-hand-card]:not(.is-disabled)') || shown('[data-tcg-end-turn]:not(:disabled)');
      next?.focus({ preventScroll: true });
    }
  }, [selectedCard, destinations, battle?.winner]);

  const cancelPlacement = () => {
    if (!selectedCard) return;
    placementFocusIntent.current = 'RETURN';
    setSelectedHandIndex(null);
    setNotice('');
  };
  const endCurrentTurn = () => {
    if (!battle) return;
    placementOriginRef.current = null;
    placementFocusIntent.current = null;
    setSelectedHandIndex(null);
    setNotice('');
    setBattle(endPlayerTurn(battle));
  };
  const renderCancel = () => selectedCard && <button type="button"
    className="placement-tcg-placement-cancel"
    data-tcg-placement-cancel
    data-gamepad-back
    onClick={cancelPlacement}
  >{copy(languageMode, '配置をやめる', 'はいちを やめる', 'Cancel placement')}</button>;

  const showCue = (cue: PlacementActionCue) => {
    if (cueTimerRef.current !== null) window.clearTimeout(cueTimerRef.current);
    setActiveCue(cue);
    cueTimerRef.current = window.setTimeout(() => {
      setActiveCue(current => current?.id === cue.id ? null : current);
      cueTimerRef.current = null;
    }, cue.type === 'ATTACK' ? 900 : 760);
  };

  useEffect(() => () => {
    if (cueTimerRef.current !== null) window.clearTimeout(cueTimerRef.current);
  }, []);

  useEffect(() => {
    const cue = battle?.lastAction;
    if (!cue || seenCueRef.current === cue.id) return;
    seenCueRef.current = cue.id;
    const card = getCard(cue.cardId);
    if (cue.type === 'ATTACK') {
      audioService.playAttackEffectSound(attackSoundForCard(card), cue.direct ? 1 : 2);
      queuePlacementCardVoice(card?.voiceProfile, 'ATTACK');
    } else {
      playPlacementEffectSound(card);
      queuePlacementCardVoice(card?.voiceProfile, 'DEPLOY');
    }
    cue.defeatedCardIds?.forEach(cardId => queuePlacementCardVoice(getCard(cardId)?.voiceProfile, 'DEFEAT'));
    showCue(cue);
  }, [battle?.lastAction, queuePlacementCardVoice]);

  useEffect(() => {
    if (!battle?.winner) {
      seenWinnerRef.current = null;
      return;
    }
    if (seenWinnerRef.current === battle.winner) return;
    seenWinnerRef.current = battle.winner;
    audioService.playBattleSound(battle.winner === 'player' ? 'win' : 'lose');
    if (battle.winner === 'player' && battle.lastAction?.side === 'player') {
      const card = getCard(battle.lastAction.cardId);
      setFinisherCard(card);
      queuePlacementCardVoice(card?.voiceProfile, 'FINISH');
      window.setTimeout(() => setFinisherCard(current => current?.id === card?.id ? null : current), 1650);
    }
  }, [battle?.winner, queuePlacementCardVoice]);

  const beginBattle = (nextRun: PlacementRun) => {
    setRun(nextRun);
    setBattle(createPlacementBattle(nextRun.deck, nextRun.battleIndex, nextRun.seed + nextRun.battleIndex * 313));
    setActiveCue(null);
    seenCueRef.current = null;
    seenWinnerRef.current = null;
    setSelectedHandIndex(null);
    setRewardChoices([]);
    setRewardPhase('SEALED');
    setRewardAdvanceRun(null);
    setComplete(false);
    setFinisherCard(null);
    savePlacementRun(nextRun);
  };

  const startRun = (continueSaved: boolean, edition: PlacementTcgEdition = 'ELEMENTARY', endless=false) => {
    const nextRun = continueSaved && savedRunAtOpen ? savedRunAtOpen : createNewPlacementRun(edition);
    if (!continueSaved) clearPlacementRun();
    beginBattle(endless&&debugRewardsUnlocked()?{...nextRun,mode:'ENDLESS',battleIndex:10,endlessFloor:1}:nextRun);
    if (continueSaved && nextRun.pendingRewardCardIds?.length) {
      setRewardChoices([...nextRun.pendingRewardCardIds]);
      if (nextRun.pendingRewardStage === 'DECK') setRewardPhase('DECK');
      setRewardAdvanceRun(nextRun.pendingRewardStage === 'DECK' ? nextRun : null);
      setShowMissionQuiz(nextRun.pendingRewardStage === 'QUIZ');
    }
  };

  useEffect(() => {
    if (!battle || battle.turn !== 'CPU' || battle.winner) return;
    const timer = window.setTimeout(() => setBattle(current => current ? runCpuTurn(current) : current), 650);
    return () => window.clearTimeout(timer);
  }, [battle?.turn, battle?.winner, battle?.turnNumber]);

  useEffect(() => {
    if (!battle?.winner || !run) return;
    setSelectedHandIndex(null);
    setShowMissionQuiz(false);
    if (battle.winner === 'player') {
      setShowMissionQuiz(true);
      if (run.mode === 'GAUNTLET' && run.battleIndex >= 9) {
        setComplete(true);
      } else {
        const rewardPack = createRewardPack(run);
        setRewardChoices(rewardPack);
        savePlacementRun(stagePlacementRewardPack(run, rewardPack, 'QUIZ'));
      }
    }
  }, [battle?.winner, run]);

  const completeMissionQuiz = () => {
    setShowMissionQuiz(false);
    if (!run || rewardChoices.length === 0 || rewardAdvanceRun) return;
    savePlacementRun(stagePlacementRewardPack(run, rewardChoices, 'PACK'));
  };

  const deploySelected = (laneIndex: number) => {
    if (!battle || selectedHandIndex === null) return;
    const result = playPlacementCard(battle, 'player', selectedHandIndex, laneIndex);
    if (!result.ok) {
      setNotice(result.message || copy(languageMode, '配置できません。', 'はいちできません。', 'Cannot deploy that card.'));
      return;
    }
    placementFocusIntent.current = 'NEXT';
    setBattle(result.battle);
    setSelectedHandIndex(null);
    setNotice('');
  };

  const attack = (laneIndex: number) => {
    if (!battle) return;
    const result = attackPlacementLane(battle, 'player', laneIndex);
    if (!result.ok) {
      setNotice(result.message || copy(languageMode, '攻撃できません。', 'こうげきできません。', 'Cannot attack.'));
      return;
    }
    setBattle(result.battle);
    setNotice('');
  };

  const claimRewardPack = () => {
    if (!run || rewardAdvanceRun || rewardChoices.length === 0) return;
    const nextRun = addRewardsAndAdvance(run, rewardChoices);
    setRewardAdvanceRun(nextRun);
    savePlacementRun(nextRun);
  };

  const continueWithRewardDeck = (deck: string[]): boolean => {
    if (!rewardAdvanceRun) return false;
    if (!savePlacementTcgDeck(rewardAdvanceRun.edition, deck)) return false;
    beginBattle({
      ...rewardAdvanceRun,
      deck: [...deck],
      pendingRewardCardIds: undefined,
      pendingRewardStage: undefined,
    });
    return true;
  };

  const retry = () => {
    if (run) beginBattle(run);
  };

  if (!run || !battle || !opponent) {
    return (
    <main className="placement-tcg-shell is-start">
        <div className="placement-tcg-bg" style={{ backgroundImage: 'url("' + assetUrl('sprites/backgrounds/mini-games/learning-tcg.png') + '")' }} />
        <StartOverlay savedRun={savedRunAtOpen} languageMode={languageMode} onStart={startRun} onBack={onBack}
          manager={manager} setManager={setManager} />
      </main>
    );
  }

  const expression: 0 | 1 | 2 = battle.winner === 'player' ? 2 : battle.cpu.life <= 8 ? 1 : 0;

  return (
    <main ref={placementRootRef} className="placement-tcg-shell placement-tcg-battle-shell" onKeyDown={event => {
      if (event.key !== 'Escape' || battleLogRef.current?.open || !selectedCard || inspectCard || showRules || rewardChoices.length > 0 || showMissionQuiz) return;
      event.preventDefault();
      event.stopPropagation();
      cancelPlacement();
    }}>
      <div className="sr-only" role="status">{selectedCard ? `${localizedCardName(selectedCard, languageMode)}。 ${hasDestination
        ? copy(languageMode, '配置先を選択してください。', 'はいちさきを えらんでください。', 'Choose a placement destination.')
        : copy(languageMode, '使えるレーンがありません。', 'つかえるレーンが ありません。', 'No legal lane.')}` : ''}</div>
      <div className="placement-tcg-bg" style={{ backgroundImage: 'url("' + assetUrl('sprites/backgrounds/mini-games/learning-tcg.png') + '")' }} />
      <header className="placement-tcg-header">
        <button type="button" className="placement-tcg-back" onClick={onBack}>← EXIT</button>
        <div className="placement-tcg-title">
          <span>LEARNING ROGUE // MINI GAME</span>
          <b>TACTICAL CLASSROOM</b>
        </div>
        <div className="placement-tcg-progress">
          <span>{run.mode === 'ENDLESS' ? 'ENDLESS' : 'BATTLE'}</span>
          <b>{run.mode === 'ENDLESS' ? `FLOOR ${String(run.endlessFloor).padStart(2, '0')}` : `${String(run.battleIndex + 1).padStart(2, '0')} / 10`}</b>
        </div>
        <button type="button" className="placement-tcg-rules-button" onClick={() => setShowRules(true)}>RULES</button>
      </header>

      <div className="placement-tcg-layout">
        <aside className="placement-tcg-opponent-panel">
          <p className="placement-tcg-eyebrow">{run.mode === 'ENDLESS' ? `ENDLESS FLOOR ${String(run.endlessFloor).padStart(2, '0')}` : run.battleIndex === 9 ? 'FINAL BOSS' : 'RIVAL ' + String(run.battleIndex + 1).padStart(2, '0')}</p>
          <div className="placement-tcg-portrait-frame">
            <div className="placement-tcg-portrait" style={getPlacementOpponentPortraitStyle(opponent, expression)} />
            <div className="placement-tcg-portrait-scan" />
          </div>
          <h2>{localizedTcgText(opponent.name, languageMode)}</h2>
          <LifeGauge label="CPU LIFE" life={battle.cpu.life} tone="red" />
          <div className="placement-tcg-resource-row">
            <span>CPU SP</span><b>{battle.cpu.sp} / {battle.cpu.maxSp}</b>
          </div>
          <div className="placement-tcg-resource-row">
            <span>HAND / DECK</span><b>{battle.cpu.hand.length} / {battle.cpu.deck.length}</b>
          </div>
          <div className="placement-tcg-turn-indicator">
            <i className={battle.turn === 'CPU' ? 'active red' : ''} />
            {battle.turn === 'CPU' ? 'CPU THINKING...' : 'STANDBY'}
          </div>
        </aside>

        <section className="placement-tcg-field">
          <div className="placement-tcg-field-status">
            <span>TURN {String(battle.turnNumber).padStart(2, '0')}</span>
            <b className={battle.turn === 'PLAYER' ? 'player' : 'cpu'}>{battle.turn} PHASE</b>
            <span>{selectedCard ? `${localizedCardName(selectedCard, languageMode)} // ${copy(languageMode, '配置先を選択', 'はいちさきをせんたく', 'SELECT DEPLOY LANE')}` : copy(languageMode, 'カードを選択、またはREADYユニットで攻撃', 'カードをえらぶか、READYユニットでこうげき', 'SELECT A CARD OR ATTACK WITH A READY UNIT')}</span>
          </div>
          <DuelBoard
            battle={battle}
            languageMode={languageMode}
            selectedCard={selectedCard}
            destinations={destinations}
            activeCue={activeCue}
            onLane={deploySelected}
            onAttack={attack}
            onInspect={setInspectCard}
          />
          {notice && <button type="button" className="placement-tcg-notice" onClick={() => setNotice('')}>{notice}</button>}
        </section>

        <aside className="placement-tcg-player-panel">
          <p className="placement-tcg-eyebrow">STUDENT DUELIST</p>
          <LifeGauge label="YOUR LIFE" life={battle.player.life} tone="cyan" />
          <div className="placement-tcg-sp-display">
            <span>SKILL POINT</span>
            <b>{battle.player.sp}</b>
            <small>/ {battle.player.maxSp} SP</small>
          </div>
          <div className="placement-tcg-resource-row">
            <span>DECK / DISCARD</span><b>{battle.player.deck.length} / {battle.player.discard.length}</b>
          </div>
          <button
            type="button"
            className="placement-tcg-end-button" data-tcg-end-turn
            disabled={battle.turn !== 'PLAYER' || Boolean(battle.winner)}
            onClick={endCurrentTurn}
          >
            END TURN <span>→</span>
          </button>
          {renderCancel()}
          <div className="placement-tcg-log">
            <b>ACTION LOG</b>
            {battle.log.map((entry, index) => <p key={index}>{localizedTcgText(entry, languageMode)}</p>)}
          </div>
        </aside>
      </div>

      <section className="placement-tcg-hand-zone">
        <div className="placement-tcg-hand-meta">
          <span>YOUR HAND</span>
          <b>{battle.player.hand.length} / 9</b>
        </div>
        <div className="placement-tcg-hand">
          {battle.player.hand.map((cardId, index) => {
            const card = getCard(cardId);
            if (!card) return null;
            return (
              <CardFace
                key={cardId + '-' + index}
                card={card}
                languageMode={languageMode}
                selected={selectedHandIndex === index}
                disabled={battle.turn !== 'PLAYER' || card.spCost > battle.player.sp}
                onSelect={(element, keyboardLike) => {
                  if (battle.turn !== 'PLAYER' || battle.winner || card.spCost > battle.player.sp) return;
                  if (selectedHandIndex === index) { cancelPlacement(); return; }
                  audioService.playBattleSound('select');
                  placementOriginRef.current = element;
                  placementFocusIntent.current = keyboardLike ? 'TARGET' : null;
                  setSelectedHandIndex(index);
                  setNotice('');
                }}
                onInspect={() => setInspectCard(card)}
              />
            );
          })}
        </div>
      </section>

      <footer className="placement-tcg-mobile-actions" data-tcg-action-footer>
        <span>LIFE <b>{battle.player.life}</b></span>
        <span>SP <b>{battle.player.sp}</b> / {battle.player.maxSp}</span>
        <button
          ref={battleLogTriggerRef}
          type="button"
          className="placement-tcg-log-trigger"
          aria-haspopup="dialog"
          aria-controls="placement-tcg-mobile-log"
          disabled={Boolean(battle.winner)}
          onClick={openBattleLog}
        >{battleLogTitle}</button>
        {renderCancel()}
        <button type="button" data-tcg-end-turn disabled={battle.turn !== 'PLAYER' || Boolean(battle.winner)} onClick={endCurrentTurn}>
          {copy(languageMode, 'ターン終了', 'ターンしゅうりょう', 'End turn')} →
        </button>
      </footer>

      <dialog
        ref={battleLogRef}
        id="placement-tcg-mobile-log"
        className="placement-tcg-log-dialog"
        aria-labelledby="placement-tcg-mobile-log-title"
        data-gamepad-modal
        data-gamepad-initial-scope="placement-tcg-mobile-log"
        onKeyDown={event => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          event.stopPropagation();
          closeBattleLog();
        }}
      >
        <header className="placement-tcg-log-dialog-header">
          <h2 id="placement-tcg-mobile-log-title">{battleLogTitle}</h2>
          <button type="button" autoFocus data-gamepad-back data-gamepad-initial-choice onClick={closeBattleLog}>
            {copy(languageMode, '閉じる', 'とじる', 'Close')}
          </button>
        </header>
        <ol ref={battleLogEntriesRef} className="placement-tcg-log-entries" tabIndex={0}
          aria-label={copy(languageMode, '最近の対戦記録（新しい順）', 'さいきんの たいせんきろく（あたらしい じゅん）', 'Recent battle events (newest first)')}>
          {battle.log.map((entry, index) => <li key={index}>{localizedTcgText(entry, languageMode)}</li>)}
        </ol>
      </dialog>

      {battle.winner === 'cpu' && (
        <div className="placement-tcg-modal-backdrop" role="dialog" aria-modal="true">
          <section className="placement-tcg-defeat-panel">
            <p className="placement-tcg-eyebrow">DUEL LOST // RETRY AVAILABLE</p>
            <h2>DEFEAT</h2>
            <p>{copy(languageMode, 'デッキと対戦順は維持されます。盤面を組み直して再挑戦できます。', 'デッキとたいせんじゅんはそのままです。はいちをくみなおしてさいちょうせんできます。', 'Your deck and battle order stay the same. Rebuild the field and try again.')}</p>
            <button type="button" className="placement-tcg-primary-button" onClick={retry}>RETRY BATTLE</button>
            <button type="button" className="placement-tcg-text-button" onClick={onBack}>{copy(languageMode, 'ミニゲーム選択へ戻る', 'ミニゲームせんたくへもどる', 'BACK TO MINI-GAMES')}</button>
          </section>
        </div>
      )}
      {rewardChoices.length > 0 && (
        <RewardOverlay
          choices={rewardChoices}
          runDeck={rewardAdvanceRun?.deck || run.deck}
          languageMode={languageMode}
          onClaim={claimRewardPack}
          onContinue={continueWithRewardDeck}
          phase={rewardPhase}
          setPhase={setRewardPhase}
        />
      )}
      {showMissionQuiz && (
        <div className="fixed inset-0 z-[120] overflow-y-auto bg-slate-950/95 p-2 sm:p-4" data-gamepad-modal="true">
          <MiniGameProblemChallenge
            mode={problemMode}
            modePool={problemModePool}
            answerMode={answerMode}
            assignment={assignment}
            onAnswerResult={onAnswerResult}
            onComplete={completeMissionQuiz}
            languageMode={languageMode}
            rewardHint={languageMode === 'ENGLISH' ? 'Mission clear quiz complete' : 'ミッションクリア問題を完了しました'}
          />
        </div>
      )}
      {complete && (
          <CompletionOverlay
            languageMode={languageMode}
          onFinish={() => onFinish ? onFinish('WIN') : onBack()}
          onNewRun={() => beginBattle(createNewPlacementRun(run.edition))}
          onEndless={() => beginBattle(enterPlacementTcgEndless(run))}
        />
      )}
      {finisherCard && (
        <div className="placement-tcg-finisher" aria-hidden="true">
          <CardArt card={finisherCard} combat languageMode={languageMode} />
          <div><span>FINAL ATTACK</span><b>{localizedCardName(finisherCard, languageMode)}</b><em>FINISH</em></div>
        </div>
      )}
      {showRules && <RulesPanel languageMode={languageMode} onClose={() => setShowRules(false)} />}
      {inspectCard && <InspectPanel card={inspectCard} languageMode={languageMode} onClose={() => setInspectCard(null)} />}
    </main>
  );
};

export default PlacementTcgGame;
import { recordMiniGameScore } from '../../services/miniGameRankingRecords';
