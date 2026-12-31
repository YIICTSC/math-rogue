import {HomesteadField} from './HomesteadField';
import {homesteadActive} from './homestead';
import {BusinessAccountsPanel} from './BusinessAccountsPanel';
import {cityFacilityKind} from './cityVenueModel';
import {RegionalMaterialStock} from './RegionalMaterialStock';
import {MATERIAL_NAMES,MATERIAL_GRADE,materialOrigin} from './regionalMaterials';
import {townAt as materialTownAt} from './world';
import {outpostVisitHere} from './roadsideOutposts';
import {TutorialClearing} from './TutorialClearing';
import {tutorialActive} from './clearingTutorialModel';
import { JournalLog, useJournalNotifications } from './JournalLog';
import {RegionExpeditionView} from './RegionExpedition';
import {regionFollowupCopy,regionFollowupStatus} from './expeditionRegions';
import {REGION_DEFS,REGION_WORK_COPY,regionWorkReportTargets} from './expeditionRegions';
import type {LifeDestination} from './townDaybook';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  Compass,
  Dice5,
  Heart,
  HeartHandshake,
  Home,
  Map,
  Plus,
  Sparkles,
  Swords,
  Utensils,
  X,
} from 'lucide-react';
import type {
  AnswerMode,
  AssignmentAnswerResult,
  AssignmentPayload,
  GameMode,
  LanguageMode,
} from '../../../types';
import AdventureProblemSheet from '../../shared/AdventureProblemSheet';
import type { FrontierBgmScene } from '../frontierSoundtrack';
import {
  AFFIXES,
  CALLINGS,
  DECLARATIONS,
  GOODS,
  MASTERWORKS,
  SLOT_NAMES,
  STATS,
  STAT_IDS,
  type Stat,
  type Text,
} from './content';
import DelveView, { Supplies } from './Delve.tsx';
import type { BattleCue } from './battleFeedback';
import { CharacterParameters, PARAMETERS_TITLE } from './CharacterParameters';
import { declarationDifficulty } from './delve';
import {shelterTrailHere} from './shelter';
import {riverTrailHere} from './riverCrossing';
import {travelerTrailHere} from './traveler';
import {ecologyTrailHere} from './ecology';
import {landmarkTrailHere} from './landmarks';
import {surfaceTripHere} from './outdoor';
import { FieldNotes } from './FieldworkPanel';
import { ADDRESS_NAMES } from './frontierContent';
import { FieldStatus, FrontierPanel, type FieldView } from './FrontierPanel';
import { twoHanded } from './frontierState';
import { BADGES, badgeProgress, type BadgeId } from './guild';
import { gearName, gearType, gearValue, SLOT_IDS } from './inventory';
import { GearTemperPanel } from './GearTemperPanel';
import { GearServicePanel } from './GearServicePanel';
import { GearSalvagePanel } from './GearSalvagePanel';
import { quickSalvageOre } from './gearSalvage';
import { GearComparison, GearSymbol, GearToolbar, selectGear, selectMaterials, type GearSort, type GearLayout } from './GearInventoryControls';
import { ExpeditionBoard, JourneyCollection } from './JourneyPanel';
import { LifePanel, PeoplePanel, TownOverview, WorldMap, type TrailSession } from './Town';
import { checkBonus, equipped, hoursUntilMeal, hungerPenalty, maxFocus, maxHp, scoreFor, xpGoal, type Adventure } from './state';
import type { SaveResult } from './save';
import ScreenDialog from './ScreenDialog';
import PanelNavigation from './PanelNavigation';
import { addressKey, dayAt, hourAt, townAt, weatherAt, type Address } from './world';
import { art, DiceResult, Portrait, type Local, type Send } from './ui';

export interface PlayProps {
  state: Adventure;
  battleCue?: BattleCue | null;
  onMusicScene: (scene: FrontierBgmScene) => void;
  send: Send;
  t: Local;
  language: LanguageMode;
  mode: GameMode;
  modePool?: string[];
  answerMode?: AnswerMode;
  assignment?: AssignmentPayload | null;
  onAnswerResult?: (result: AssignmentAnswerResult) => void;
  back: () => void;
  saveResult: SaveResult;
  retrySave: () => void;
}

const NAV = {
  town: { name: ['探索', 'Explore', 'たんさく'], icon: Compass },
  map: { name: ['地図', 'Map', 'ちず'], icon: Map },
  life: { name: ['暮らし', 'Town life', 'くらし'], icon: Home },
  people: { name: ['交流', 'People', 'こうりゅう'], icon: HeartHandshake },
  gear: { name: ['持ち物', 'Gear', 'もちもの'], icon: Backpack },
  journal: { name: ['旅日誌', 'Journal', 'たびにっし'], icon: BookOpen },
} satisfies Record<string, { name: Text; icon: typeof Compass }>;
type Tab = keyof typeof NAV;
const JOURNAL_VIEWS = {
  journal: ['旅の日誌', 'Travel notes', 'たびの にっし'],
  routes: ['遠征', 'Expeditions', 'えんせい'],
  collection: ['図鑑', 'Collections', 'ずかん'],
  survey: ['調査録', 'Survey', 'ちょうさろく'],
  frontier: ['野外手帳', 'Field guide', 'やがい てちょう'],
} satisfies Record<string, Text>;
type JournalView = keyof typeof JOURNAL_VIEWS;

const SAVE_COPY: Record<Exclude<SaveResult, 'saved'>, Text> = {
  changed: [
    '別の画面でセーブが更新されました。この画面の進行は一時データです。',
    'This save changed in another window. Progress here is temporary.',
  ],
  full: [
    '記録欄がいっぱいです。この冒険はまだ保存されていません。',
    'No save slots are free. This adventure has not been saved yet.',
  ],
  unavailable: [
    'セーブできませんでした。進行を残すには、保存を再試行してください。',
    'Could not save. Retry saving to keep your progress.',
  ],
};

function CharacterStatus({ s, t, back, showStats }: { s: Adventure; t: Local; back: () => void; showStats: () => void }) {
  const day = dayAt(s.time),
    hour = String(hourAt(s.time)).padStart(2, '0');
  const penalty = hungerPenalty(s);
  return (
    <header className="sa-top sa-status">
      <button type="button" onClick={back}>
        <ArrowLeft size={18} />
        {t(['タイトルへ', 'Title', 'タイトルへ'])}
      </button>
      <button className="sa-hero-status sa-hero-parameters" type="button" onClick={showStats}
        aria-label={t(PARAMETERS_TITLE)} title={t(PARAMETERS_TITLE)}>
        <Portrait id={s.character.portrait} />
        <span title={s.character.name}>
          <strong>{s.character.name}</strong>
          <small>
            Lv. {s.level} · {t(CALLINGS[s.character.calling].name)}
            {s.character.addressedAs && s.character.addressedAs !== 'name' && ' · ' + t(ADDRESS_NAMES[s.character.addressedAs])}
          </small>
        </span>
        <ChartNoAxesColumnIncreasing size={15} aria-hidden="true" />
      </button>
      <div className="sa-health" aria-label={t(['主人公の状態', 'Character status'])}>
        <span>
          <Heart size={15} />
          HP{' '}
          <b>
            {s.hp}/{maxHp(s)}
          </b>
          <progress value={s.hp} max={maxHp(s)} aria-label="HP" />
        </span>
        <span>
          <Sparkles size={15} />
          {t(['集中', 'Focus'])}{' '}
          <b>
            {s.focus}/{maxFocus(s)}
          </b>
          <progress value={s.focus} max={maxFocus(s)} aria-label={t(['集中', 'Focus'])} />
        </span>
      </div>
      <div className="sa-clock">
        <strong>{s.gold} G</strong>
        <span>
          {t(['日', 'Day'])} {day} · {hour}:00
        </span>
        <small>
          {t(weatherAt(s.location, s.time))} · {t(['疲労', 'Fatigue'])} {s.fatigue}/9
        </small>
        <small className="sa-hunger" data-hungry={penalty > 0 || undefined}
          title={t(['一日一食。食事を抜くと判定と回復に影響します。', 'Eat once per day. Missing meals impairs checks and recovery.', 'いちにち いっしょく。ぬくと はんていと かいふくに えいきょうします。'])}>
          <Utensils size={13} aria-hidden="true" />
          {penalty
            ? t(['空腹 · 判定', 'Hungry · checks', 'くうふく · はんてい']) + ' −' + penalty
            : t(['食事まで', 'Meal due in', 'しょくじまで']) + ' ' + hoursUntilMeal(s) + 'h'}
        </small>
      </div>
    </header>
  );
}

const GEAR_PANELS = {
  equipment: ['装備', 'Equipment', 'そうび'],
  growth: ['能力と成長', 'Growth', 'のうりょくと せいちょう'],
  materials: ['素材と道具', 'Materials', 'そざいと どうぐ'],
} satisfies Record<string, Text>;

export function GearPanel({ s, send, t }: { s: Adventure; send: Send; t: Local }) {
  const [panel, setPanel] = useState<keyof typeof GEAR_PANELS>('equipment');
  const [filter, setFilter] = useState<'all' | 'weapon' | 'coat' | 'charm'>('all');
  const [query,setQuery]=useState('');
  const [materialQuery,setMaterialQuery]=useState('');
  const [sort,setSort]=useState<GearSort>('recent');
  const [layout,setLayout]=useState<GearLayout>('list');
  const visibleGear=selectGear(s,filter,query,sort);
  const visibleMaterials=selectMaterials(s,materialQuery);
  const offhand = s.gear.find((gear) => gear.id === s.frontier.offhand);
  const canPair = !twoHanded(equipped(s, 'weapon')?.weapon);
  return (
    <div className="sa-workspace">
      <PanelNavigation
        labels={GEAR_PANELS}
        current={panel}
        select={setPanel}
        t={t}
        name={['持ち物の項目', 'Gear panels', 'もちものの こうもく']}
      />
      <div className="sa-workspace-body sa-stack" key={panel}>
        {panel === 'equipment' && (
          <section className="sa-panel">
            <h2>{t(['装備中', 'Equipped', 'そうびちゅう'])}</h2>
            <dl className="sa-equipment">
              {SLOT_IDS.map((slot) => {
                const gear = equipped(s, slot);
                return (
                  <div key={slot}>
                    <dt>{t(SLOT_NAMES[slot])}</dt>
                    <dd>{gear ? t(gearName(gear)) + ' +' + gear.power : '–'}</dd>
                  </div>
                );
              })}
              <div>
                <dt>{t(['逆手', 'Off hand', 'ぎゃくて'])}</dt>
                <dd>{offhand ? t(gearName(offhand)) + ' +' + offhand.power : '–'}</dd>
              </div>
            </dl>
          </section>
        )}
        {panel === 'growth' && (
          <section className="sa-panel">
            <h2>{t(['能力と成長', 'Attributes and growth'])}</h2>
            <div className="sa-section-row">
              <b>
                Lv. {s.level} · XP {s.xp}/{xpGoal(s.level)}
              </b>
              <span className="sa-gold">
                {t(['成長ポイント', 'Growth points'])} {s.talent}
              </span>
            </div>
            <div className="sa-action-list">
              {STAT_IDS.map((stat) => (
                <div key={stat} className="sa-section-row">
                  <div>
                    <strong>
                      {t(STATS[stat])} {scoreFor(s, stat)}
                    </strong>
                    <small className="sa-hint">
                      {' '}
                      · {t(['判定補正', 'Check bonus'])} {checkBonus(s, stat) >= 0 ? '+' : ''}
                      {checkBonus(s, stat)}
                    </small>
                  </div>
                  <button
                    type="button"
                    disabled={!s.talent || s.character.stats[stat] >= 12}
                    onClick={() => send({ type: 'train', stat })}
                    aria-label={t(['伸ばす', 'Train']) + ' · ' + t(STATS[stat])}
                  >
                    <Plus size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
        {panel === 'materials' && (
          <section className="sa-panel">
            <h2>{t(['素材と道具', 'Supplies and materials'])}</h2>
            <Supplies state={s} send={send} t={t} />
            <RegionalMaterialStock s={s} send={send} t={t}/>
            <label className="sa-gear-material-search"><span>{t(['素材を検索','Find materials','そざいを さがす'])}</span><input data-material-search type="search" value={materialQuery} onChange={event=>setMaterialQuery(event.target.value)}/></label>
            <div className="sa-goods-grid">
              {!visibleMaterials.length&&<p>{t(['一致する素材はありません','No matching materials','いっちする そざいは ありません'])}</p>}
              {visibleMaterials.map((id) => (
                <span key={id} data-material={id}>
                  {t(GOODS[id].name)} <b>×{s.goods[id]}</b>
                </span>
              ))}
            </div>
          </section>
        )}
        {panel === 'equipment' && (
          <section className="sa-panel">
            <div className="sa-section-row">
              <h2>
                {t(['装備袋', 'Gear bag'])} <small>{s.gear.length}/120</small>
              </h2>
            </div>
            <GearToolbar filter={filter} setFilter={setFilter} query={query} setQuery={setQuery} sort={sort} setSort={setSort} layout={layout} setLayout={setLayout} count={visibleGear.length} total={s.gear.length} t={t}/>
            <div className="sa-gear-list" data-layout={layout}>
              {!visibleGear.length&&<p>{t(['一致する装備はありません','No matching gear','いっちする そうびは ありません'])}</p>}
              {visibleGear
                .map((gear) => {
                  const worn = s.equipment[gear.slot] === gear.id;
                  const loaned = Object.values(s.frontier.lent).includes(gear.id);
                  const paired = gear.id === s.frontier.offhand;
                  const masterwork = gear.masterwork && MASTERWORKS[gear.masterwork];
                  return (
                    <div className="sa-gear" key={gear.id} data-rarity={gear.rarity} data-id={gear.id}>
                      <div className="sa-gear-summary">
                        {masterwork ? (
                          <img src={art('expedition/' + masterwork.art)} alt="" loading="lazy" />
                        ) : <GearSymbol slot={gear.slot}/>}
                        <span>
                          <strong>
                            {t(gearName(gear))} +{gear.power}
                          </strong>
                          <p>
                            {t(gearType(gear))}
                            {gear.affix && ' · ' + t(AFFIXES[gear.affix].hint)}
                          </p>
                          {masterwork && <small className="sa-gold">{t(masterwork.hint)}</small>}
                          {gear.material&&<small className="sa-gold" data-gear-quality={gear.id}>{t(MATERIAL_NAMES[materialTownAt(gear.material.place).biome])} · {t(MATERIAL_GRADE[gear.material.grade])} · {t(materialOrigin(gear.material))} · +{gear.material.grade}</small>}
                        </span>
                      </div>
                      {!loaned&&!paired&&!worn&&<GearComparison s={s} gear={gear} t={t}/>}
                      {loaned ? (
                        <small>
                          {t(['仲間が装備中', 'Loaned to a companion', 'なかまに かしだしちゅう'])}
                        </small>
                      ) : paired ? (
                        <button
                          type="button"
                          onClick={() =>
                            send({ type: 'field', operation: { kind: 'offhand', id: null } })
                          }
                        >
                          {t(['逆手から外す', 'Remove from off hand', 'ぎゃくてから はずす'])}
                        </button>
                      ) : worn ? (
                        <small>{t(['装備中', 'Equipped'])}</small>
                      ) : (
                        <div className="sa-inline">
                          <button
                            type="button"
                            onClick={() => send({ type: 'equip', id: gear.id })}
                          >
                            {t(['装備', 'Equip'])}
                          </button>
                          {gear.slot === 'weapon' && canPair && !twoHanded(gear.weapon) && (
                            <button
                              type="button"
                              onClick={() =>
                                send({ type: 'field', operation: { kind: 'offhand', id: gear.id } })
                              }
                            >
                              {t(['逆手に持つ', 'Equip in off hand', 'ぎゃくてに もつ'])}
                            </button>
                          )}
                          <button
                            type="button"
                            title={t(['回収する鉱石','Ore recovered','もらえる こうせき']) + ' ×' + quickSalvageOre(gear)}
                            onClick={() => send({ type: 'salvage', id: gear.id })}
                          >
                            {t(['分解', 'Salvage'])}
                          </button>
                          <button
                            type="button"
                            onClick={() => send({ type: 'sell-gear', id: gear.id })}
                          >
                            {t(['売却', 'Sell'])} {gearValue(gear)} G
                          </button>
                        </div>
                      )}
                      <GearTemperPanel s={s} gear={gear} send={send} t={t} />
                      <GearServicePanel s={s} gear={gear} send={send} t={t}/>
                      <GearSalvagePanel s={s} gear={gear} send={send} t={t} />
                    </div>
                  );
                })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function TravelJournal({ s, send, t, notifications, showReportResident, showReportMap }: { s: Adventure; send: Send; t: Local; notifications: ReturnType<typeof useJournalNotifications>;showReportResident:(id:string)=>void;showReportMap:(address:Address)=>void }) {
  const [draft, setDraft] = useState('');
  const metrics: Array<[Text, number]> = [
    [['世界', 'Realms'], Object.keys(s.gates).length],
    [['訪れた町', 'Towns visited'], Object.keys(s.knownTowns).length],
    [['発見した名所', 'Landmarks discovered'], s.counters.landmarks],
    [['友達', 'Friends'], Object.values(s.friends).filter((person) => person.trust >= 4).length],
    [['終えた依頼', 'Commissions fulfilled'], s.counters.contracts],
    [['仕事', 'Jobs done'], s.counters.jobs],
    [['収穫', 'Garden plots harvested'], s.counters.harvests],
    [['製作', 'Items made'], s.counters.crafted],
    [['勝利', 'Battles won'], s.counters.combats],
    [['話し合いで解決', 'Conflicts resolved by parley'], s.counters.pacified],
    [['通行の証', 'Guardian passages earned'], s.counters.guardians],
    [['最深階', 'Deepest floor cleared'], Math.max(0, ...Object.values(s.deepest))],
  ];
  return (
    <div className="sa-town-grid">
      <div className="sa-stack">
        <BusinessAccountsPanel s={s} t={t} send={send}/>
        <section className="sa-panel">
          <h2>{t(['自分の目標', 'Personal goals', 'じぶんの もくひょう'])}</h2>
          <form
            className="sa-inline"
            onSubmit={(event) => {
              event.preventDefault();
              if (send({ type: 'goal', text: draft })) setDraft('');
            }}
          >
            <input
              value={draft}
              maxLength={100}
              onChange={(event) => setDraft(event.target.value)}
              autoComplete="off"
              aria-label={t(['自分の目標', 'Personal goal'])}
              placeholder={t(['例・海辺に庭付きの家を持つ', 'e.g. Own a house by the sea'])}
            />
            <button className="sa-primary" type="submit" disabled={!draft.trim()}>
              {t(['書き留める', 'Add goal'])}
            </button>
          </form>
          <ul className="sa-goals">
            {s.goals.map((goal) => (
              <li key={goal.id} data-complete={goal.complete || undefined}>
                <span>{goal.text}</span>
                {goal.complete ? (
                  <small>{t(['達成', 'Complete'])}</small>
                ) : (
                  <button
                    type="button"
                    onClick={() => send({ type: 'complete-goal', id: goal.id })}
                  >
                    {t(['達成を記録', 'Mark complete'])}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="sa-panel">
          <h2>{t(['旅の称号', 'Adventurer titles', 'たびの しょうごう'])}</h2>
          <div className="sa-badges">
            {(Object.keys(BADGES) as BadgeId[]).map((id) => {
              const badge = BADGES[id];
              const { rank, current, target } = badgeProgress(s, id);
              return (
                <div key={id}>
                  <span>
                    <strong>{t(badge.name)}</strong>
                    <small>{t(badge.goal)}</small>
                    <small>
                      {t(['次の段', 'Next rank'])} {rank} · {Math.min(current, target)}/{target}
                    </small>
                  </span>
                  <button
                    type="button"
                    disabled={current < target}
                    onClick={() => send({ type: 'badge', id })}
                  >
                    {t(['報酬', 'Claim'])}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
        <section className="sa-panel">
          <h2>{t(['これまでの旅', 'Travel record'])}</h2>
          <dl className="sa-metrics">
            {metrics.map(([label, count]) => (
              <div key={label[1]}>
                <dt>{t(label)}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <div className="sa-stack">
      {s.regionWorks&&Object.keys(s.regionWorks).length>0&&<section className="sa-panel" data-region-report-journal>
        <h2>{t(['探検整備の記録','Expedition work records','たんけん せいびの きろく'])}</h2>
        {(['glacier','sporegrove'] as const).map(kind=>{
          const work=s.regionWorks?.[kind];if(!work)return null;
          const targets=regionWorkReportTargets(kind,work),recipient=targets.find(r=>r.id===work.report?.residentId);
          return <article key={kind} className="sa-memory" data-region-report-record={kind} data-region-report-status={recipient?'reported':work.certifiedAt!==undefined?'ready':'pending'}>
            <h3>{t(REGION_DEFS[kind].name)} · {t(REGION_WORK_COPY[kind][work.choice].title)}</h3>
            <p>{t(materialTownAt(work.place).name)} · {t(['設置日','Installed day','せっちび'])} {Math.floor(work.installedAt/24)+1}</p>
            {recipient?<><p>{t(['報告先','Reported to','ほうこくさき'])} {t(recipient.name)} · {t(['日','Day','にち'])} {Math.floor(work.report!.at/24)+1}</p>
              <small>{t(recipient.role==='reader'?['次の探検では未調査の地形や資源へ。','Next: unsurveyed terrain and resources.','つぎは まだ しらべていない ちけいや しげんへ。']:['次の探検では整備を帰還や補給の計画に活用しよう。','Next: use your work to plan a safe return or resupply.','つぎは せいびを かえりみちや ほきゅうの けいかくに いかそう。'])}</small>
              <p data-region-followup-journal={regionFollowupStatus(work)}>{t(regionFollowupCopy(kind,work))} · {t(work.followup?.publishedAt!==undefined?['案内完成','Guide published','あんない かんせい']:work.followup?['帰還済み・案内作成待ち','Returned · publish guide','きかんずみ・あんないまち']:['翌日以降の現地調査','Survey on a later day','あすから げんちちょうさ'])}</p>
              {work.followup?.publishedAt===undefined&&(addressKey(work.place)===addressKey(s.location)?<button type="button" data-region-followup-guide-resident onClick={()=>showReportResident(recipient.id)}>{t(recipient.name)}</button>:<button type="button" data-region-report-origin onClick={()=>showReportMap(work.place)}>{t(['元の町を地図で見る','Find the original town on map','もとの まちを ちずで みる'])}</button>)}</>:
            work.certifiedAt!==undefined?<><p>{t(['確認済み。元の町の住民へ報告しよう。','Verified. Report in the original town.','かくにんずみ。もとの まちの じゅうみんに ほうこくしよう。'])}</p>
              {addressKey(work.place)===addressKey(s.location)?<div className="sa-action-list">{targets.map(r=><button key={r.id} type="button" data-region-report-guide={r.id} onClick={()=>showReportResident(r.id)}>{t(r.name)} · {t(r.role==='reader'?['記録係','Recorder','きろくがかり']:['現場担当','Field specialist','げんば たんとう'])}</button>)}</div>:<button type="button" data-region-report-origin onClick={()=>showReportMap(work.place)}>{t(['元の町を地図で見る','Find the original town on map','もとの まちを ちずで みる'])}</button>}</>:
            <p>{t(['翌日以降に整備を実際に使い、元の町へ帰還しよう。','Use the work on a later expedition and return to the original town.','あすから せいびを つかい、もとの まちへ かえろう。'])}</p>}
          </article>;
        })}
      </section>}
      <section className="sa-panel">
        <h2>{t(['最近のできごと', 'Recent events'])}</h2>
        <JournalLog {...notifications} t={t} />
      </section>
      </div>
    </div>
  );
}

function Declaration({
  s,
  send,
  t,
  close,
}: {
  s: Adventure;
  send: Send;
  t: Local;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [statement, setStatement] = useState('');
  const [stat, setStat] = useState<Stat>(CALLINGS[s.character.calling].stat);
  const [inspiration, setInspiration] = useState(false);
  useEffect(() => {
    const windowDialog = dialog.current;
    windowDialog?.showModal();
    return () => windowDialog?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="sa-dialog"
      aria-labelledby="sa-declare-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.currentTarget === event.target) close();
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (send({ type: 'declare', statement, stat, inspiration })) close();
        }}
      >
        <div className="sa-section-row">
          <h2 id="sa-declare-title">{t(['自由宣言', 'Declare an action', 'じゆうせんげん'])}</h2>
          <button type="button" onClick={close} aria-label={t(['閉じる', 'Close'])}>
            <X size={18} />
          </button>
        </div>
        <label className="sa-field">
          <span>{t(['何を試す？', 'What will you try?'])}</span>
          <textarea
            required
            autoFocus
            value={statement}
            maxLength={120}
            rows={2}
            onChange={(event) => setStatement(event.target.value)}
            placeholder={t(
              s.delve
                ? ['例・守護者に通路の由来を尋ねる', 'e.g. Ask the guardian who built this passage']
                : ['例・工匠の荷物を広場まで運ぶ', 'e.g. Carry the smith’s supplies to the square'],
            )}
          />
        </label>
        <div className="sa-approaches" role="group" aria-label={t(['試すやり方', 'Approach'])}>
          {STAT_IDS.map((id) => (
            <button type="button" key={id} aria-pressed={stat === id} onClick={() => setStat(id)}>
              <strong>{t(DECLARATIONS[id].name)}</strong>
              <small>
                {t(STATS[id])} · {t(s.delve ? DECLARATIONS[id].dungeon : DECLARATIONS[id].town)}
              </small>
            </button>
          ))}
        </div>
        <p className="sa-hint">
          {t([
            '宣言文を旅日誌に記録し、選んだやり方で結果を判定します。',
            'Your statement goes in the journal. The approach you choose determines the mechanical result.',
          ])}
        </p>
        <div className="sa-section-row">
          <label className="sa-checkbox">
            <input
              type="checkbox"
              checked={inspiration}
              disabled={!s.inspiration}
              onChange={(event) => setInspiration(event.target.checked)}
            />
            {t(['ひらめきを使う', 'Spend Inspiration'])} ({s.inspiration})
          </label>
          <span className="sa-gold">
            DC {declarationDifficulty(s, stat)} · {checkBonus(s, stat) >= 0 ? '+' : ''}
            {checkBonus(s, stat)}
          </span>
        </div>
        {inspiration && (
          <p className="sa-hint">
            {t(['2個振って、大きい出目を使います。', 'Roll twice and keep the higher result.'])}
          </p>
        )}
        <button className="sa-primary sa-begin" type="submit" disabled={!statement.trim()}>
          <Dice5 size={18} />
          {t(['ダイスを振る', 'Roll the dice', 'ダイスを ふる'])}
        </button>
      </form>
    </dialog>
  );
}

function FallenJournal({ s, t, back }: { s: Adventure; t: Local; back: () => void }) {
  return (
    <section className="sa-panel sa-fallen">
      <header>
        <Portrait id={s.character.portrait} />
        <div>
          <h1>{t(['旅の終わり', 'The journey ends', 'たびの おわり'])}</h1>
          <p>{s.character.name} · {t(townAt(s.location).name)} · {t(['日', 'Day', 'にち'])} {dayAt(s.time)} · Lv. {s.level}</p>
        </div>
      </header>
      <h2>{t(['最後の足跡', 'Final journal entries', 'さいごの あしあと'])}</h2>
      <ol>
        {s.journal.slice(0, 10).map((entry, index) => <li key={index}>{t(entry.text)}</li>)}
      </ol>
      <button className="sa-primary" type="button" onClick={back}>{t(['タイトルへ', 'Title', 'タイトルへ'])}</button>
    </section>
  );
}

export default function AdventurePlay(props: PlayProps) {
  const {
    state: s,
    battleCue,
    onMusicScene,
    t,
    send,
    back,
    saveResult,
    retrySave,
    language,
    mode,
    modePool,
    answerMode,
    assignment,
    onAnswerResult,
  } = props;
  const [tab, setTab] = useState<Tab>(()=>outpostVisitHere(s)||surfaceTripHere(s)||landmarkTrailHere(s)||ecologyTrailHere(s)||travelerTrailHere(s)||shelterTrailHere(s)||riverTrailHere(s)?'map':'town');
  const [townEntry,setTownEntry]=useState(0);
  const [cityDestination,setCityDestination]=useState<string>();
  const [townArrivalEpoch,advanceTownArrival]=useState(0);
  const [pendingTownArrival,setPendingTownArrival]=useState<number|null>(null);
  const trailSession=useRef<TrailSession|null>(null);
  const rememberTrail=useCallback((session:TrailSession|null)=>{trailSession.current=session;},[]);
  const arriveAtTown=(direction:number)=>{rememberTrail(null);setPendingTownArrival(null);setTownEntry(direction);setCityDestination(undefined);advanceTownArrival(n=>n+1);setTab('town');};
  // Tutorial is optional saved state; its one-time completion is a new town arrival.
  const tutorialStage=(s as typeof s&{tutorial?:{stage?:string}}).tutorial?.stage;
  const previousTutorial=useRef(tutorialStage);
  useEffect(()=>{if(previousTutorial.current&&previousTutorial.current!=='complete'&&tutorialStage==='complete')arriveAtTown(0);previousTutorial.current=tutorialStage},[tutorialStage]);
  const previousExpedition=useRef(Boolean(s.regionExpedition));
  const previousDelve=useRef(Boolean(s.delve||battleCue?.ending));
  useEffect(()=>{
    const arrived=previousExpedition.current&&!s.regionExpedition||previousDelve.current&&!s.delve&&!battleCue?.ending;
    previousExpedition.current=Boolean(s.regionExpedition);previousDelve.current=Boolean(s.delve||battleCue?.ending);
    if(arrived&&!battleCue?.ending&&s.fallenAt===null&&!surfaceTripHere(s)&&!landmarkTrailHere(s)&&!ecologyTrailHere(s)&&!travelerTrailHere(s)&&!shelterTrailHere(s)&&!riverTrailHere(s))arriveAtTown(pendingTownArrival??0);
  },[s.regionExpedition,s.delve,s.fallenAt,battleCue?.ending,pendingTownArrival]);
  const [peopleDistricts,setPeopleDistricts]=useState(false);
  const [reportGuide,setReportGuide]=useState<string>();
  const [lifeDestination,setLifeDestination]=useState<LifeDestination>();
  const [mapDestination,setMapDestination]=useState<Address>();
  const [journalView, setJournalView] = useState<JournalView>('journal');
  const [fieldView, setFieldView] = useState<FieldView>('sites');
  const [declare, setDeclare] = useState(false);
  const [lesson, setLesson] = useState(false);
  // A lesson started beside a real resident is an overlay on that visit.
  // Keep the city/room mounted (and inert) so returning does not teleport the
  // player to the entrance. The older Town life lesson path remains unchanged.
  const [lessonFromCity,setLessonFromCity]=useState(false);
  const startCityLesson=()=>{setLessonFromCity(true);setLesson(true)};
  const closeLesson=()=>{setLesson(false);setLessonFromCity(false)};
  const [fieldCamp, setFieldCamp] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [stats, setStats] = useState<string | null>(null);
  const ending = battleCue?.ending;
  const homestead=homesteadActive(s);
  const training=tutorialActive(s)||homestead;
  const fallen = s.fallenAt !== null && !ending;
  const delving = Boolean(s.delve || ending);
  const frontierGuide = tab === 'journal' && journalView === 'frontier';
  const showingEnding = frontierGuide && fieldView === 'sites' && !!s.frontier.ending
    && Object.values(s.frontier.chapters).filter(Boolean).length === 6;
  // Battle outro animations keep their battle music, then reveal results only
  // on the corresponding completed/dropped journey screen.
  const bgm: FrontierBgmScene = lesson ? 'study' : s.delve?.encounter && !fallen || ending ? 'battle'
    : fallen ? delving ? 'resultDelve' : 'resultTown'
    : delving ? fieldCamp ? 'fieldCamp' : 'delve'
    : showingEnding ? 'resultTown'
    : homestead || tab === 'life' || frontierGuide && fieldView === 'camp' ? 'townCamp' : 'town';
  useEffect(() => onMusicScene(bgm), [bgm, onMusicScene]);
  const notifications = useJournalNotifications(s);
  const latest = s.journal[0];
  const recentCheck = s.journal.slice(0, 3).find((entry) => entry.check)?.check;
  const main = useRef<HTMLDivElement>(null);
  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [tab, journalView, delving, lesson]);
  const openDeclaration = () => setDeclare(true);
  const showMap = () => {setMapDestination(undefined);setTab('map');};
  const showGuideMap=(address:Address)=>{rememberTrail(null);setMapDestination(address);setTab('map');};
  const showReportResident=(id:string)=>{rememberTrail(null);setReportGuide(id);setPeopleDistricts(false);setTab('people');};
  const showLife=(destination?:LifeDestination)=>{rememberTrail(null);setLifeDestination(destination);setTab('life');};
  const guideCity=(id:string)=>{
    const role=['smith','reader','keeper','grower'].includes(id)?([0,1,2,3].map(n=>('site-'+n) as `site-${number}`).find(v=>cityFacilityKind(s,v)===id)??id):id;
    rememberTrail(null);setCityDestination(role);advanceTownArrival(n=>n+1);setTab('town');
  };
  const showRoutes = () => {
    setJournalView('routes');
    setTab('journal');
  };
  const showField = (view: FieldView = 'sites') => {
    setFieldView(view);
    setJournalView('frontier');
    setTab('journal');
  };
  return (
    <>
      <CharacterStatus s={s} t={t} back={back} showStats={() => setStats('hero')} />
      {!fallen && !delving && !lesson && !s.regionExpedition && !training && (
        <nav className="sa-nav" aria-label={t(['冒険メニュー', 'Adventure menu'])}>
          {(Object.keys(NAV) as Tab[]).map((id) => {
            const { name, icon: Icon } = NAV[id];
            return (
              <button type="button" aria-pressed={tab === id} key={id} disabled={s.outpostVisit?.room!==undefined&&id!=='map'} onClick={() => {if(id==='life')showLife();else if(id==='map')showMap();else if(id==='town'&&pendingTownArrival!==null)arriveAtTown(pendingTownArrival);else {if(id==='people'){rememberTrail(null);setReportGuide(undefined);setPeopleDistricts(false);}if(id==='town')rememberTrail(null);setTab(id);}}}>
                <Icon size={19} />
                <span>{t(name)}</span>
              </button>
            );
          })}
        </nav>
      )}
      <div
        className="sa-main"
        ref={main}
        data-delve={(delving && !lesson && !fallen) || undefined}
        data-town-view={(!delving && !lesson && !fallen && !training) || undefined}
        data-tutorial-clearing={training&&!delving||undefined}
        inert={lesson&&lessonFromCity||undefined}
        style={lesson&&lessonFromCity?{visibility:'hidden',pointerEvents:'none'}:undefined}
      >
        {!fallen && !lesson && !delving && !training && <FieldStatus s={s} t={t} />}
        {saveResult !== 'saved' && (
          <div className="sa-save-error" role="alert">
            <span>{t(SAVE_COPY[saveResult])}</span>
            {saveResult === 'unavailable' && (
              <button type="button" onClick={retrySave}>
                {t(['保存を再試行', 'Retry saving'])}
              </button>
            )}
          </div>
        )}
        {fallen ? (
          <FallenJournal s={s} t={t} back={back} />
        ) : lesson&&!lessonFromCity ? null : delving ? (
          <DelveView
            state={ending ?? s}
            cue={battleCue}
            onCampViewChange={setFieldCamp}
            t={t}
            send={send}
            declare={openDeclaration}
            showStats={setStats}
            modalOpen={declare || logOpen || stats !== null}
          />
        ) : training ? (
          homestead?<HomesteadField s={s} t={t} send={send}/>:<TutorialClearing s={s} t={t} send={send}/>
        ) : s.regionExpedition ? (
          <RegionExpeditionView s={s} t={t} send={send}/>
        ) : tab === 'town' ? (
          <TownOverview
            key={addressKey(s.location)+'/'+townArrivalEpoch} entryDirection={townEntry} cityDestination={cityDestination}
            state={s}
            t={t}
            send={send}
            declare={openDeclaration}
            showMap={showMap}
            showRoutes={showRoutes}
            showField={showField}
            showResidents={()=>{setReportGuide(undefined);setPeopleDistricts(true);setTab('people');}}
            lesson={startCityLesson}
            furnitureLesson={{mode,modes:modePool,assignment:assignment??undefined}}
          />
        ) : tab === 'map' ? (
          <WorldMap state={s} t={t} send={send} destination={mapDestination} onTownArrival={arriveAtTown} pendingTownArrival={pendingTownArrival} markPendingTownArrival={setPendingTownArrival} resumeTrail={trailSession.current} rememberTrail={rememberTrail} lesson={startCityLesson}/>
        ) : tab === 'life' ? (
          <LifePanel state={s} t={t} send={send} lesson={() => setLesson(true)} destination={lifeDestination} guideCity={guideCity} />
        ) : tab === 'people' ? (
          <PeoplePanel state={s} t={t} send={send} key={addressKey(s.location)+'/'+(reportGuide??'default')} startGuide={!reportGuide} initialResidentId={reportGuide} startDistricts={peopleDistricts} showLife={showLife} showMap={showGuideMap} guideCity={guideCity}/>
        ) : tab === 'gear' ? (
          <GearPanel s={s} t={t} send={send} />
        ) : (
          <div className="sa-workspace sa-journal-workspace">
            <nav
              className="sa-journal-tabs sa-journal-tabs-main"
              aria-label={t(['旅の記録の種類', 'Journey views', 'たびの きろくの しゅるい'])}
            >
              {(Object.keys(JOURNAL_VIEWS) as JournalView[]).map((view) => (
                <button
                  key={view}
                  type="button"
                  aria-pressed={journalView === view}
                  onClick={() => setJournalView(view)}
                >
                  {t(JOURNAL_VIEWS[view])}
                </button>
              ))}
            </nav>
            <div className="sa-workspace-body" key={journalView}>
              {journalView === 'routes' ? (
                <ExpeditionBoard
                  s={s}
                  t={t}
                  send={send}
                  showMap={showMap}
                  showLife={() => showLife()}
                />
              ) : journalView === 'collection' ? (
                <JourneyCollection s={s} t={t} send={send} />
              ) : journalView === 'survey' ? (
                <FieldNotes s={s} t={t} send={send} guideMap={showGuideMap} />
              ) : journalView === 'frontier' ? (
                <FrontierPanel s={s} t={t} send={send} view={fieldView} changeView={setFieldView} guideTown={guideCity} />
              ) : (
                <TravelJournal s={s} t={t} send={send} notifications={notifications} showReportResident={showReportResident} showReportMap={showGuideMap} />
              )}
            </div>
          </div>
        )}
      </div>
      {!fallen && lesson && <AdventureProblemSheet
        heading={t(['復習', 'Study', 'ふくしゅう'])}
        onClose={closeLesson}
        mode={mode}
        modePool={modePool}
        answerMode={answerMode}
        assignment={assignment}
        languageMode={language}
        onAnswerResult={onAnswerResult}
        onComplete={(correct) => {
          send({ type: 'lesson', correct });
          closeLesson();
        }}
        isChallenge
        rewardHint={t(['正解でひらめきを獲得', 'Correct answers grant Inspiration'])}
      />}
      {!fallen && !lesson && latest && (
        <footer className="sa-feed">
          <p role="status">{t(latest.text)}</p>
          {recentCheck && <DiceResult check={recentCheck} t={t} />}
          <button
            type="button"
            onClick={() => setLogOpen(true)}
            aria-label={t(['行動ログ', 'Adventure log', 'こうどう ログ'])}
          >
            <BookOpen size={16} />{notifications.unread.size>0&&<span className="sa-journal-badge" aria-label={t(['新着','New','しんちゃく'])}>{notifications.unread.size}</span>}
          </button>
        </footer>
      )}
      {logOpen && (
        <ScreenDialog
          title={t(['行動ログ', 'Adventure log', 'こうどう ログ'])}
          t={t}
          close={() => setLogOpen(false)}
        >
          <JournalLog {...notifications} t={t} />
        </ScreenDialog>
      )}
      {stats !== null && <CharacterParameters s={s} initial={stats} t={t} close={() => setStats(null)} send={send}/>}
      {!fallen && declare && (
        <Declaration s={s} t={t} send={send} close={() => setDeclare(false)} />
      )}
    </>
  );
}
