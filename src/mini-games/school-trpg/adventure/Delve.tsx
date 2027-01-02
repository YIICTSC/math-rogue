import {learnedPreparations} from './combatDiscipline';
import {beaconCoverage,beaconHere,beaconSite} from './dungeonBeacon';
import {revisitOptions,revisitRecord,revisitSample} from './dungeonRevisit';
import {DungeonItinerary} from './ItineraryPanel';
import {DungeonSupplyPanel} from './DungeonSupplyPanel';
import {DungeonSurveyHud,DungeonSurveyPanel} from './DungeonSurveyPanel';
import {DungeonTrapCrossPanel} from './DungeonTrapCrossPanel';
import {DungeonReconPanel,reconDescription} from './DungeonReconPanel';
import {reconHere} from './dungeonRecon';
import {DungeonWaymarkPanel} from './DungeonWaymarkPanel';
import {WAYMARK_COLORS,WAYMARK_NAMES,WAYMARK_SYMBOLS,waymarkAt,type WaymarkKind} from './dungeonWaymark';
import {supplyHere} from './dungeonSupply';
import {itineraryGoals,itineraryPath} from './dungeonItinerary';
import {useFieldKeys} from './FieldPad';
import {FoeIntelPanel} from './FoeIntelView';
import {FORMATIONS} from './journeyState';
import {CombatProtection} from './CombatProtection';
import {GuardianTell} from './GuardianTelegraph';
import {CombatResearchPanel} from './CombatResearchPanel';
import QuarterSurvey from './QuarterSurvey';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpToLine,
  Backpack,
  BookOpen,
  Footprints,
  List,
  Compass,
  Flame,
  Map,
  RotateCcw,
  CircleDot,
  RotateCw,
  Swords,
} from 'lucide-react';
import { BIOMES, FOES, GOODS, INTENTS, STATS, creatureArt, type Text } from './content';
import { BattleCompanions, BattleEffects, WET_PIXELS_ART, wetPixelsArt } from './BattleEffects';
import { BATTLE_ART, battleCueDelay, type BattleCue } from './battleFeedback';
import { BattleTechniqueMenu, BattleTutorial, TECHNIQUES_TITLE, readCombatIntro, rememberCombatIntro } from './BattleHelp';
import {
  RUNES,
  damageNames,
  canBypassEncounter,
  encounterBypassCheck,
  delveDestination,
  foeIntent,
  recordFor,
  runeClue,
} from './delve';
import { atSource } from './expeditions';
import { ExpeditionProgress } from './JourneyPanel';
import { RuinFixture } from './FieldworkPanel';
import { FieldStatus, FieldSupplies } from './FrontierPanel';
import { TERRAIN, FOLLOWER_ORDERS } from './frontierContent';
import { fieldSkill } from './frontierState';
import { fieldFloor, glancingSight, groundForecast, plannedWalk, terrainAt } from './frontierWorld';
import { actionPosition, borrowedCreature } from './fieldTactics';
import { canEat } from './life';
import { formParty } from './party';
import { partySupport, partyTacticsActive, partyRepositionChoices } from './partyTactics';
import {partyTonic,TONIC_GOODS} from './partyTactics';
import {partyProtect} from './delve';
import { CompanionRescuePanel } from './CompanionRescuePanel';
import { MEAL_IDS, mealRecipe } from './provisions';
import { ruinCondition } from './ruinConditions';
import { MECHANISMS, circuitAt, historyTitle, ruinLayout, ruinLayoutFor } from './ruinSystems';
import { AutomaticQuarterBattle, TacticalMoves, TacticalTarget, TacticalView } from './TacticalView';
import ScreenDialog from './ScreenDialog';
import {CombatRing,RING_TITLE} from './CombatRing';
import DungeonCorridor from './DungeonCorridor';
import { encounterImage, stairsImage, stairsName } from './encounterArt';
import {
  MAX_PARTY_SIZE,
  maxFocus,
  maxHp,
  missedMeals,
  type Adventure,
  type DelveMove,
  type DungeonVerb,
} from './state';
import {
  DIRECTIONS,
  ENTRY_CELL,
  FEATURES,
  floorBounds, floorCells,
  addressKey, floorKey,
  neighbor,
  townAt,
  type Feature,
  type Floor,
} from './world';
import { art, CompanionPortrait, FormationChoice, Portrait, type Local, type Send } from './ui';
import {CombatPracticeGuide, practiceAction, type PracticeGoal} from './CombatPracticeGuide';

const SYMBOLS: Record<Feature, string> = {
  pack: '!',
  cache: '◆',
  runes: '＋',
  trap: '×',
  sanctum: '✶',
  vein: '◇',
  guardian: '♜',
  stairs: '↓',
};

export function Supplies({ state: s, send, t }: { state: Adventure; send: Send; t: Local }) {
  const d = s.delve;
  const dishes = MEAL_IDS.filter((id) => (s.journey.meals[id] ?? 0) > 0);
  return (
    <div className="sa-supplies">
      <button type="button" disabled={!s.goods.tonic || s.hp >= maxHp(s) || missedMeals(s) >= 2}
        onClick={() => send({ type: 'use', good: 'tonic' })}>
        {t(GOODS.tonic.name)} ×{s.goods.tonic}
      </button>
      {s.goods.strongTonic > 0 && <button type="button"
        disabled={(s.hp >= maxHp(s) && s.focus >= maxFocus(s)) || missedMeals(s) >= 2}
        onClick={() => send({ type: 'use', good: 'strongTonic' })}>
        {t(GOODS.strongTonic.name)} ×{s.goods.strongTonic}
      </button>}
      <button type="button" disabled={!s.goods.ration || !canEat(s)}
        onClick={() => send({ type: 'use', good: 'ration' })}>
        {t(['弁当を食べる', 'Eat a packed meal', 'べんとうを たべる'])} ×{s.goods.ration}
      </button>
      {dishes.length > 0 && <details className="sa-trail-food">
        <summary>{t(['携行中の郷土料理', 'Packed regional dishes', 'もちあるく りょうり'])} · {dishes.length}</summary>
        <div className="sa-action-list">
          {dishes.map((id) => <button key={id} type="button" disabled={!canEat(s)} onClick={() => send({ type: 'eat-dish', id })}>
            <span>{t(mealRecipe(id).name)} ×{s.journey.meals[id]}</span><small>{t(mealRecipe(id).benefit)}</small>
          </button>)}
        </div>
      </details>}
      {d && (
        <button type="button" disabled={!s.goods.lantern || d.light >= 14}
          onClick={() => send({ type: 'use', good: 'lantern' })}>
          <Flame size={15} />
          {t(GOODS.lantern.name)} ×{s.goods.lantern}
        </button>
      )}
      {d && s.goods.fieldKit > 0 && <button type="button" disabled={!!d.encounter || missedMeals(s) >= 2}
        onClick={() => send({ type: 'use', good: 'fieldKit' })}>
        {t(['野営する', 'Set up camp', 'やえいする'])} ×{s.goods.fieldKit}
      </button>}
    </div>
  );
}

function LabyrinthMap({ s, floor, t, layout, itinerary }: { s: Adventure; floor: Floor; t: Local; layout: ReturnType<typeof ruinLayout>; itinerary?: ReturnType<typeof itineraryGoals>[number] }) {
  const d = s.delve!;
  const record = recordFor(s, d.floor);
  const seen = new Set(record.seen),bounds=floorBounds(floor);
  const mapped = new Set(
    record.seen.flatMap((cell) => [
      cell,
      ...Array.from({ length: 4 }, (_, i) => neighbor(cell, i,bounds)),
    ]),
  );
  const arrows = ['↑', '→', '↓', '←'];
  const powered = circuitAt(s)?.mode === 'channel';
  return (
    <div className="sa-minimap">
      <div className="sa-section-row">
        <b>
          <Map size={16} />
          {t(['見取り図', 'Automap', 'みとりず'])}
        </b>
        <small>{floor.layout?bounds.width+"×"+bounds.height+" · ":""}{record.seen.length}</small>
      </div>
      <div
        className="sa-maze" data-dungeon-width={bounds.width} data-dungeon-height={bounds.height} style={floor.layout?{gridTemplateColumns:"repeat("+bounds.width+",minmax(0,1fr))"}:undefined}
        role="img"
        aria-label={t(['探索済みのマス', 'Mapped tiles']) + ' ' + seen.size}
      >
        {floorCells(floor).map(i => {
          const feature = floor.features[i];
          const here = i === d.cell;
          const route=record.revisit;
          const routeArrow=route&&i===route.source?arrows[[0,1,2,3].find(dir=>neighbor(i,dir)===route.target)??0]:route&&i===route.target?(route.claimedAt!==undefined?'✓':route.mode==='rest'?'＋':'◇'):'';
          const mark=seen.has(i)?record.waymarks?.find(m=>m.cell===i):undefined;
          const recon=record.recon?.find(q=>q.cell===i);
          const fixture = i === record.beacon ? '☀' : i === record.supplyCache?.cell ? '▣' : i === layout.device ? '⚙' : i === layout.inscription ? '◈' : '';
          const shortcut = powered && i === layout.shortcut;
          return (
            <span
              key={i} data-dungeon-cell={i}
              data-cell={
                here
                  ? 'current'
                  : seen.has(i) && floor.open.has(i)
                    ? 'seen'
                    : mapped.has(i)
                      ? floor.open.has(i)
                        ? 'path'
                        : 'wall'
                      : 'fog'
              }
              data-revisit-cell={route&&i===route.source?'source':route&&i===route.target?'target':undefined}
              data-revisit-arrow={routeArrow||undefined}
              data-waymark-map={mark?.kind}
              data-recon-map={recon?i:undefined}
              title={mark?t(WAYMARK_NAMES[mark.kind]):recon?reconDescription(s,recon,t):undefined}
              data-itinerary-map={itinerary?.goal===i?'goal':itinerary?.path.includes(i)?'path':undefined}
              style={itinerary?.goal===i?{background:'#ba8035',color:'#fff',outline:'1px solid #ffdda1',outlineOffset:'-1px',position:mark?'relative':undefined}:itinerary?.path.includes(i)?{background:'#256d61',outline:'1px solid #8bf1cf',outlineOffset:'-1px',position:mark?'relative':undefined}:routeArrow?{position:'relative',outline:'1px solid #96f4d2',outlineOffset:'-1px'}:mark?{position:'relative',outline:'1px solid '+WAYMARK_COLORS[mark.kind],outlineOffset:'-1px'}:undefined}
              data-feature={
                seen.has(i) && feature && !record.cleared.includes(i) ? feature : undefined
              }
              data-fixture={mapped.has(i) && (fixture || shortcut) ? (shortcut ? 'shortcut' : fixture) : undefined}
            >
              {routeArrow&&<b aria-hidden="true" style={{position:'absolute',top:here||fixture?0:'50%',right:here||fixture?0:'50%',transform:here||fixture?'none':'translate(50%,-50%)',lineHeight:1,fontSize:here||fixture?'9px':'12px',color:here?'#163f32':'#a8ffdb',textShadow:here?'none':'0 1px 1px #06121d'}}>{routeArrow}</b>}
              {mark&&here&&<b className="sa-waymark-map-current" style={{color:WAYMARK_COLORS[mark.kind]}}>{WAYMARK_SYMBOLS[mark.kind]}</b>}
              {here
                ? arrows[d.direction]
                : seen.has(i) && feature && !record.cleared.includes(i)
                  ? SYMBOLS[feature]
                  : mark?WAYMARK_SYMBOLS[mark.kind]
                  : recon?'◉'
                  : mapped.has(i) && fixture
                    ? fixture
                  : i === ENTRY_CELL
                    ? '↑'
                    : ''}
            </span>
          );
        })}
      </div>
      <small>
        {t(['入口', 'Entrance'])} ↑ · {t(['守護者', 'Guardian'])} ♜ · {t(['階段', 'Stairs'])} ↓
      </small>
      {record.revisit&&<small style={{display:'block',color:'#96f4d2',marginTop:3}} data-revisit-map={record.revisit.claimedAt!==undefined?'claimed':'planned'}>{t(['再訪調査路','Revisit route','さいほう ちょうさろ'])} · {record.revisit.mode==='rest'?t(['休息','Rest','きゅうそく']):t(['採取','Sample','さいしゅ'])} {record.revisit.claimedAt!==undefined?'✓':'→'} · {t(['矢印から印のマスへ','Arrow to marked tile','やじるしから しるしの マスへ'])}</small>}
      {record.waymarks?.map(mark=><small key={mark.kind} data-waymark-legend={mark.kind} style={{color:WAYMARK_COLORS[mark.kind]}}> {WAYMARK_SYMBOLS[mark.kind]} · {t(WAYMARK_NAMES[mark.kind])} </small>)}
      {record.supplyCache&&<small data-supply-map>▣ {t(['補給箱','Supply cache','ほきゅうばこ'])}</small>}
      {record.beacon!==undefined&&<small data-beacon-map>{'☀ '+t(['探索灯標','Route lantern','たんさく とうひょう'])}</small>}
      {mapped.has(layout.device) || mapped.has(layout.inscription) ? <small className="sa-map-fixture-key">⚙ {t(['仕掛け', 'Mechanism', 'しかけ'])} · ◈ {t(['刻印', 'Inscription', 'こくいん'])}</small> : null}
    </div>
  );
}

function RevisitPanel({s,send,t}:{s:Adventure;send:Send;t:Local}){
 const d=s.delve!,record=revisitRecord(s),options=revisitOptions(s);
 const directions=['↑','→','↓','←'];
 return <section className="sa-find" data-dungeon-revisit={record?record.claimedAt!==undefined?'claimed':'planned':'empty'}>
  <h3>{t(['再訪調査路','Revisit route','さいほう ちょうさろ'])}</h3>
  {record?<p>{directions[[0,1,2,3].find(dir=>neighbor(record.source,dir)===record.target)??0]} · {record.mode==='rest'?t(['休息（疲労−2まで）','Rest (up to −2 fatigue)','きゅうそく（つかれ−2まで）']):t(['採取','Sample','さいしゅ'])+' '+t(GOODS[revisitSample(s)].name)+' +1'} · {t(record.claimedAt!==undefined?['回収済み','Completed','かいしゅうずみ']:record.departedAt!==undefined?['翌日以降の再訪で一度','Once on a later visit','あすから さいほうで 1かい']:['地上へ戻ってから再訪','Return to town first','ちじょうへ もどってから'] )}</p>:<>
   <small>{t(['危険床を除いた普通の道を2方向以上踏破した分岐が必要。片方を整え、地上へ戻って翌日以降に矢印方向へ歩く。危険・遭遇・灯りは従来通り。','Explore two ordinary, safe-floor branches. Prepare one marked edge, leave the ruin and walk it on a later day. Normal hazards, encounters and lamp use remain.','きけんな ゆかを さけた 2ほうこうの わかれみち。ひとつを ととのえ、ちじょうへ もどり あすから やじるしへ。きけんや あかりは そのまま。'])}</small>
   <div className="sa-inline">{options.map(q=><button type="button" key={q.mode} data-revisit-mode={q.mode} disabled={!q.ready} onClick={()=>send({type:'plan-dungeon-revisit',source:d.cell,target:q.target,depth:d.floor,mode:q.mode,revision:s.revision})}>{directions[q.direction]} {q.mode==='rest'?t(['休息路・疲労−2まで','Rest route · up to −2 fatigue','きゅうそくろ・つかれ−2まで']):t(['採取路','Sample route','さいしゅろ'])+' · '+t(GOODS[revisitSample(s)].name)+' +1'} · {q.cost?t(GOODS[q.cost].name)+' −1':t(['職/装備の技術','Job/gear expertise','しごと・そうびの わざ'])}</button>)}</div>
  </>}
 </section>;
}
function explorationChoices(s: Adventure, floor: Floor) {
  const d = s.delve!;
  const record = recordFor(s, d.floor);
  const type = floor.features[d.cell];
  const locked = type === 'stairs' && !record.cleared.includes(floor.seal);
  const cleared = record.cleared.includes(d.cell);
  const inspected = record.inspected.includes(d.cell);
  const options: Array<{ verb: DungeonVerb; name: Text; primary?: boolean; symbol?: number }> = [];
  if (d.cell === ENTRY_CELL && d.floor > 1)
    options.push({ verb: 'ascend', name: ['上の階へ', 'Ascend', 'うえの かいへ'], primary: true });
  if (type === 'stairs' && !locked)
    options.push({
      verb: 'descend',
      name: ['次の階へ', 'Descend', 'つぎの かいへ'],
      primary: true,
    });
  if (type && type !== 'stairs' && !cleared) {
    if (!inspected) options.push({ verb: 'inspect', name: ['調べる', 'Inspect', 'しらべる'] });
    if (type === 'cache')
      options.push({
        verb: 'open',
        name: ['宝箱を開ける', 'Open chest', 'たからばこを あける'],
        primary: true,
      });
    if (type === 'sanctum')
      options.push({
        verb: 'meditate',
        name: ['祭壇で休む', 'Rest at altar', 'さいだんで やすむ'],
        primary: true,
      });
    if (type === 'vein')
      options.push({
        verb: 'harvest',
        name: ['素材を採る', 'Take materials', 'そざいを とる'],
        primary: true,
      });
    if (type === 'pack')
      options.push({ verb: 'sneak', name: ['気づかれず通る', 'Sneak past', 'きづかれず とおる'] });
    if (type === 'pack' || type === 'guardian')
      options.push({
        verb: 'confront',
        name: ['対峙する', 'Confront', 'たいじする'],
        primary: true,
      });
    if (type === 'runes' || type === 'trap') {
      options.push(
        { verb: 'pick', name: ['仕掛けを解除', 'Disarm mechanism', 'しかけを かいじょ'] },
        { verb: 'force', name: ['力で突破', 'Force through', 'ちからで とっぱ'] },
      );
    }
    if (type === 'runes' && inspected) {
      RUNES.forEach((name, symbol) => options.push({ verb: 'open', name, symbol }));
    }
  }
  const location: Text =
    d.cell === ENTRY_CELL
      ? ['地下の入口', 'Stairwell', 'ちかの いりぐち']
      : type
        ? FEATURES[type]
        : ['通路', 'Passage', 'つうろ'];
  const hint: Text | null = locked
    ? [
        '守護者から通行の証を得ると、階段が開きます。',
        'Earn passage from the guardian to open the stairs.',
      ]
    : type === 'runes' && inspected && !cleared
      ? runeClue(floor)
      : null;
  const preferred = options.find((option) => option.primary) ?? options[0];
  return { options, location, hint, preferred };
}

function DungeonScene({
  s,
  floor,
  t,
  target,
  select,
  fixture,
  cue,
  showStats,
}: {
  s: Adventure;
  floor: Floor;
  t: Local;
  target: number;
  select: (id: number) => void;
  fixture: 'device' | 'inscription' | null;
  cue?: BattleCue | null;
  showStats: (id: string) => void;
}) {
  const d = s.delve!;
  const battle = d.encounter;
  const biome = townAt(s.location).biome;
  const aheadCell = neighbor(d.cell, d.direction);
  const front = floor.open.has(aheadCell);
  const ahead = front && fieldSkill(s, 'wayfinding') ? terrainAt(s, aheadCell, d.floor, floor) : 'floor';
  const record = recordFor(s, d.floor);
  const feature = record.cleared.includes(d.cell) ? undefined : floor.features[d.cell];
  const aheadFeature = front && d.light > 0 && !record.cleared.includes(aheadCell)
    ? floor.features[aheadCell] : undefined;
  const preview = !feature && aheadFeature !== 'trap' ? encounterImage(aheadFeature, biome) : null;
  const atEntrance = d.cell === ENTRY_CELL;
  const illustration = atEntrance ? stairsImage(biome, 'up') : encounterImage(feature, biome) ?? preview;
  const sceneFeature = feature ?? (preview ? aheadFeature : undefined);
  const sceneName = atEntrance ? stairsName(biome, 'up')
    : sceneFeature === 'stairs' ? stairsName(biome, 'down')
      : sceneFeature ? FEATURES[sceneFeature] : undefined;
  const creatures = battle?.enemies.map((enemy) => art(creatureArt(FOES[enemy.template]))) ?? [];
  return (
    <section
      className="sa-dungeon-scene"
      data-combat={!!battle || undefined}
      data-dark={d.light <= 0 || undefined}
      data-circuit={circuitAt(s)?.mode ?? undefined}
    >
      <DungeonCorridor floor={floor} cell={d.cell} direction={d.direction} biome={biome} />
      <div className="sa-scene-line">
        <span>
          <Compass size={17} />
          {t(DIRECTIONS[d.direction])}
        </span>
        {battle ? (
          <span>
            <Swords size={17} />
            {t(['ターン', 'Turn'])} {battle.turn} · {t(['連携', 'Combo'])} {battle.combo}
          </span>
        ) : (
          <span>
            {t(
              sceneName
                ? sceneName
                : fixture === 'device' ? MECHANISMS[biome].name
                : fixture === 'inscription' ? historyTitle(s.location)
                : front
                  ? ahead === 'floor' ? ['道が続く', 'Passage ahead'] : TERRAIN[ahead].name
                  : ['行き止まり', 'Wall ahead'],
            )}
          </span>
        )}
      </div>
      {battle ? (
        <div className="sa-foes" role="group" aria-label={t(['攻撃対象', 'Combat targets'])}>
          {battle.enemies.map((enemy, index) => {
            const down = enemy.hp <= 0;
            if (down && !cue?.events.some((event) => (event.hp ?? 0) < 0 &&
              event.to.side === 'foe' && event.to.index === index)) return null;
            const template = FOES[enemy.template];
            const name = t(enemy.epithets ?? template.name);
            const hurt = cue?.events.findIndex((event) =>
              event.to.side === 'foe' && event.to.index === index && event.outcome === 'hit',
            ) ?? -1;
            return (
              <button
                key={index}
                type="button"
                aria-pressed={index === target}
                onClick={() => select(index)}
                className="sa-foe"
                disabled={down}
                data-down={down || undefined}
                data-battle-foe={index}
                data-hurt={hurt >= 0 ? cue?.revision : undefined}
                style={{ '--hit-delay': battleCueDelay(cue, hurt) + 110 + 'ms' } as React.CSSProperties}
              >
                <span className="sa-intent">
                  {enemy.stagger
                    ? t(['ひるみ', 'Staggered'])
                    : t(INTENTS[foeIntent(battle, enemy)])}
                </span>
                <img
                  src={creatures[index]}
                  alt=""
                />
                <span className="sa-foe-name">
                  <strong>{name}</strong>
                  <span>
                    {enemy.hp}/{enemy.max}
                  </span>
                </span>
                <progress value={enemy.hp} max={enemy.max} aria-label={name + ' HP'} />
                {enemy.known && (
                  <small>
                    {t(['弱点', 'Weak'])} {t(damageNames[template.weak])} · {t(['耐性', 'Resist'])}{' '}
                    {t(damageNames[template.resist])}
                  </small>
                )}
                {(enemy.markedUntil ?? 0) >= battle.turn && <small>{t(['目印あり', 'Marked', 'めじるし あり'])}</small>}
              </button>
            );
          })}
        </div>
      ) : fixture ? (
        <img className="sa-scene-fixture" src={art('expedition/' + (fixture === 'device' ? 'mechanism-' : 'history-') + biome)} alt="" />
      ) : illustration ? (
        <img key={illustration} className="sa-scene-encounter" src={art(illustration)} alt=""
          data-encounter-art={illustration} data-ahead={(!atEntrance && Boolean(preview)) || undefined} decoding="async" />
      ) : feature ? (
        <div className="sa-scene-marker" aria-hidden="true">
          {SYMBOLS[feature]}
        </div>
      ) : null}
      {battle && <BattleCompanions s={s} cue={cue} t={t} showStats={showStats} allies={battle.allies ?? formParty(s)} />}
      {battle && cue && <BattleEffects key={cue.revision} s={s} cue={cue} creatures={creatures} />}
    </section>
  );
}

function EncounterBypass({s,t,send,busy,close}:{s:Adventure;t:Local;send:Send;busy:boolean;close:()=>void}) {
  const check = encounterBypassCheck(s);
  if (!check) return null;
  const attempt = (inspiration:boolean) => {
    if (send({type:'bypass-encounter', inspiration, revision:s.revision})) close();
  };
  return <section className="sa-find" data-encounter-bypass>
    <h3>{t(['隙を突いて突破','Slip past the foe','すきを ついて とっぱ'])}</h3>
    <p className="sa-hint">{t(['器用の判定。成功すれば戦闘を回避して先へ進めるが、討伐の獲物や守護者の記念品は得られない。失敗すると敵の行動を受ける。','Roll Finesse. Success clears the encounter without combat loot or guardian trophies; failure gives the enemy a turn.','きようの はんてい。せいこうで たたかわずに すすめるが、てきの せんりひんや きねんひんは もらえない。しっぱいすると てきが うごく。'])}</p>
    <small data-bypass-check>DC {check.dc} · {t(STATS.finesse)} {check.bonus>=0?'+':''}{check.bonus}</small>
    <div className="sa-inline">
      <button type="button" data-bypass-normal disabled={busy} onClick={()=>attempt(false)}>{t(['突破を試みる','Attempt bypass','とっぱを ためす'])}</button>
      <button type="button" data-bypass-inspired disabled={busy||!s.inspiration} onClick={()=>attempt(true)}>{t(['ひらめきで突破','Inspired bypass','ひらめきで とっぱ'])} · {s.inspiration}</button>
    </div>
    <small>{t(['ひらめきでダイスを2個振り、良い出目を使う。','Spend one Inspiration to roll twice and use the better result.','ひらめき1で ダイスを 2こ ふり、よい でめを つかう。'])}</small>
  </section>;
}

export default function DelveView({
  state: s,
  cue,
  onCampViewChange,
  send: sendAction,
  t,
  showStats,
  modalOpen,
}: {
  state: Adventure;
  cue?: BattleCue | null;
  onCampViewChange: (open: boolean) => void;
  send: Send;
  t: Local;
  showStats: (id: string) => void;
  modalOpen: boolean;
}) {
  const d = s.delve!;
  const surface=d.surface===true;
  const address = addressKey(s.location);
  const setting = circuitAt(s)?.mode;
  const carved = s.frontier.alterations[`${address}/${d.floor}`]?.dug.length ?? 0;
  const floor = useMemo(() => fieldFloor(s), [address, d.floor, setting, carved, surface, s.surfaceTrip?.cell,s.floors[floorKey(s.location,d.floor)]?.layoutVersion]);
  const layout = useMemo(() => ruinLayoutFor(s,d.floor), [address, d.floor, s.floors[floorKey(s.location,d.floor)]?.layoutVersion]);
  const landmarksAt = (i:number): 'device'|'inscription'|'shortcut'|'beacon'|'supply'|undefined => {
    if (surface) return undefined;
    if (i === beaconHere(s)) return 'beacon';
    if (i === supplyHere(s)?.cell) return 'supply';
    if (i === layout.device) return 'device';
    if (i === layout.inscription) return 'inscription';
    if (setting === 'channel' && i === layout.shortcut) return 'shortcut';
    return undefined;
  };
  const reconAt=(i:number)=>reconHere(s).find(q=>q.cell===i);
  const markAt=(i:number):WaymarkKind|undefined=>surface?undefined:waymarkAt(s,i)?.kind;
  const explorationPath=(target:number)=>markAt(target)?itineraryPath(s,target):plannedWalk(s,target);
  const explorationWalk=(target:number)=>send(markAt(target)?{type:'dungeon-itinerary',goal:target,revision:s.revision}:{type:'auto-walk',target});
  const beacon=beaconHere(s), coverage=beaconCoverage(s), site=beaconSite(s);
  const fixture =
    surface ? null : d.cell === layout.device ? 'device' : d.cell === layout.inscription ? 'inscription' : null;
  const battle = d.encounter;
  const manual = Boolean(battle?.tactics);
  const [portraitPadTarget,setPortraitPadTarget] = useState<HTMLDivElement|null>(null);
  const [quarter,setQuarter] = useState(true);
  const [picked, setPicked] = useState(0);
  const [itineraryChoice,setItineraryChoice]=useState<number|null>(null);
  const [paused, setPaused] = useState(false);
  const [sheet, setSheet] = useState<'actions' | 'map' | 'supplies' | 'techniques' | 'tutorial' | 'ring' | null>(null);
  const [introSeen, setIntroSeen] = useState(readCombatIntro);
  const combatOpen = !!battle;
  const [practice,setPractice]=useState<PracticeGoal[]|null>(null);
  const [advancedPractice,setAdvancedPractice]=useState(false);
  useEffect(()=>{if(!combatOpen){setPractice(null);setAdvancedPractice(false)}},[combatOpen]);
  const send:Send=practice===null?sendAction:(action)=>{
    const accepted=sendAction(action);
    if(accepted&&practice!==null){
      const goal=practiceAction(action);
      if(goal)setPractice(previous=>previous&&!previous.includes(goal)?[...previous,goal]:previous);
    }
    return accepted;
  };
  const ending = Boolean(cue?.ending);
  const campView = sheet === 'supplies' && !combatOpen && !ending;
  useEffect(() => {
    onCampViewChange(campView);
    return () => onCampViewChange(false);
  }, [campView, onCampViewChange]);
  const animating = Boolean(cue?.alliesAct);
  const tutorial = combatOpen && (!introSeen || sheet === 'tutorial') && !ending && !modalOpen;
  const blocked = modalOpen || sheet !== null || tutorial || (combatOpen && !introSeen) || ending || animating;
  const validTarget = (index: number) => {
    if (!battle || (battle.enemies[index]?.hp ?? 0) <= 0) return false;
    return !battle.tactics || (index !== borrowedCreature(battle) &&
      glancingSight(floor, actionPosition(s), battle.tactics.cells[index], 6));
  };
  const target = validTarget(picked) ? picked
    : Math.max(0, battle?.enemies.findIndex((_, index) => validTarget(index)) ?? 0);
  useEffect(() => {
    setPicked(0);
    setPaused(false);
  }, [battle?.cell, battle?.bound]);
  useEffect(() => setSheet(null), [d.floor, d.cell, combatOpen]);
  useEffect(() => {
    if (!combatOpen) return;
    for (const effect of BATTLE_ART) {
      const image = new Image();
      image.src = art('combat/' + effect);
    }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) for (const effect of WET_PIXELS_ART) {
      const image = new Image();
      image.src = wetPixelsArt(effect);
    }
  }, [combatOpen]);
  useEffect(() => {
    if (!battle || manual || blocked || paused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') send({ type: 'auto-combat', target });
    }, 850);
    return () => window.clearInterval(timer);
  }, [battle, manual, blocked, paused, target, send]);
  const retreat = !recordFor(s,d.floor).cleared.includes(d.cell) &&
    ['trap','runes'].includes(floor.features[d.cell] ?? '') ? d.previous : undefined;
  const destination = (direction: DelveMove) => {
    const heading = { forward:0, right:1, backward:2, left:3 }[direction];
    const target = neighbor(d.cell,heading);
    return floor.open.has(target) && (retreat === undefined || retreat === target) ? target : -1;
  };
  const move = (direction: DelveMove) => {
    if (blocked || battle) return;
    if (!quarter) return send({ type:'move', direction });
    const target = destination(direction);
    if (target >= 0) send({ type:'move', direction:'forward', target });
  };
  useFieldKeys(!battle&&!blocked,dir=>move((['forward','right','backward','left'] as DelveMove[])[dir]));
  const town = townAt(s.location);
  const biome = BIOMES[town.biome];
  const condition = ruinCondition(s.location, d.floor);
  const expedition = s.journey.expedition;
  const explore = battle ? null : explorationChoices(s, floor);
  const terrain=(i:number)=>terrainAt(s,i,d.floor,floor);
  const forecast=(i:number,kind:ReturnType<typeof terrainAt>)=>{
    const {hours,effect,damage,fatigue}=groundForecast(s,i,d.floor,kind);
    return [t(effect),damage && 'HP −'+damage,fatigue && t(['疲労 +1','Fatigue +1','ひろう +1']),
      hours && t(['残り','Left ','のこり'])+hours+'h'].filter(Boolean).join(' · ');
  };
  const scouted=fieldSkill(s,'wayfinding') ? neighbor(d.cell,d.direction) : undefined;
  const auto = !battle && plannedWalk(s).length > 0;
  const itineraries=sheet==='map'&&!surface&&!battle?itineraryGoals(s):[];
  const itinerary=itineraries.find(q=>q.goal===itineraryChoice)??itineraries[0];
  const actionLabel = t(
    battle
      ? ['戦闘メニュー', 'Battle options', 'せんとう メニュー']
      : ['探索メニュー', 'Explore options', 'たんさく メニュー'],
  );
  const mapLabel = t(['見取り図', 'Automap', 'みとりず']);
  const kitLabel = t(['道具と能力', 'Supplies and powers', 'どうぐと のうりょく']);
  const techniquesLabel = t(TECHNIQUES_TITLE);
  const quickTechniqueLabel = manual ? t(['術技','Skills','わざ']) : techniquesLabel;
  const quickActionLabel = manual ? t(['戦闘メニュー','Options','メニュー']) : actionLabel;
  const groundTitle =
    fixture === 'device'
      ? MECHANISMS[town.biome].name
      : fixture === 'inscription'
        ? historyTitle(s.location)
        : explore?.location;
  const groundArt = battle ? null : d.cell === ENTRY_CELL ? stairsImage(town.biome, 'up')
    : !recordFor(s, d.floor).cleared.includes(d.cell) ? encounterImage(floor.features[d.cell], town.biome) : null;
  const statsFromMenu = (id: string) => {
    setSheet(null);
    showStats(id);
  };

  const interact = (option: NonNullable<typeof explore>['options'][number]) =>
    send({ type: 'feature', verb: option.verb, symbol: option.symbol,layoutVersion:2 });

  return (
    <div className="sa-delve" data-mode={manual ? 'tactical' : battle ? 'battle' : 'explore'}
      data-dungeon-layout={floor.layout?.style} data-dungeon-size={floor.layout?floor.layout.width+"×"+floor.layout.height:undefined} data-party-turn={animating || undefined} inert={ending || undefined}>
      <header className="sa-delve-head">
        <h1>
          {surface ? <>{t(town.name)} <strong>{t(['野外戦闘','Field battle','やがいせんとう'])}</strong></> : <>{t(biome.ruin)} <strong>B{d.floor}</strong>{floor.layout&&<small className="sa-dungeon-extent">{floor.layout.width}×{floor.layout.height}</small>}<DungeonSurveyHud s={s} t={t}/></>}
        </h1>
        {manual&&battle&&<span className="sa-tactical-turn-short" data-tactical-turn={battle.turn}
          aria-label={t(['戦術戦闘・手番','Tactical combat · Turn','せんじゅつせんとう・てばん'])+' '+battle.turn}>
          {t(['手番','Turn','てばん'])} {battle.turn}
        </span>}
        <div className="sa-delve-tools">
          {!surface&&<button
            type="button"
            className="sa-lamp"
            aria-label={t(GOODS.lantern.name) + ' ×' + s.goods.lantern}
            title={t(['灯油を補充', 'Refill the lamp', 'あぶらを たす'])}
            disabled={animating || !s.goods.lantern || d.light >= 14}
            onClick={() => send({ type: 'use', good: 'lantern' })}
          >
            <Flame size={16} />
            <span>{d.light}</span>
          </button>}
          <button
            type="button"
            onClick={() => setSheet('supplies')}
            aria-label={kitLabel}
            title={kitLabel}
          >
            <Backpack size={17} />
          </button>
          {!surface&&<button
            type="button"
            aria-label={mapLabel}
            title={mapLabel}
            onClick={() => setSheet('map')}
          >
            <Map size={17} />
          </button>}
          {!battle && (
            <button
              type="button"
              aria-label={t(['地上へ戻る', 'Return to town', 'ちじょうへ もどる'])}
              title={t(['地上へ戻る', 'Return to town', 'ちじょうへ もどる'])}
              onClick={() => send({ type: 'leave-delve' })}
            >
              <ArrowUpToLine size={17} />
            </button>
          )}
        </div>
      </header>
      <div className="sa-delve-view">
        {manual ? (
          <TacticalView
            s={s}
            floor={floor}
            t={t}
            target={target}
            select={setPicked}
            send={send}
            modalOpen={blocked}
            busy={animating}
            showStats={showStats}
            cue={cue}
            portraitPadTarget={portraitPadTarget}
          />
        ) : battle ? (
          <AutomaticQuarterBattle s={s} floor={floor} t={t} target={target} select={setPicked} cue={cue} showStats={showStats}/>
        ) : (
          quarter && !battle && sheet!=='map' ? <QuarterSurvey biome={town.biome} landmarksAt={landmarksAt} waymarksAt={markAt} reconAt={reconAt} circuit={setting} litCells={coverage}
            key={d.floor}
            field={{portrait:s.character.portrait,direction:d.direction,exit:()=>setQuarter(false),
              step:target=>{if(!blocked) send({type:'move',direction:'forward',target})},
              retreat}}
            floor={floor} cell={d.cell} t={t} terrain={terrain} forecast={forecast} scouted={scouted}
            seen={recordFor(s,d.floor).seen} cleared={recordFor(s,d.floor).cleared}
            plan={explorationPath}
            walk={target=>{if(!blocked && !animating) explorationWalk(target)}}
          /> : <DungeonScene
            s={s}
            floor={floor}
            t={t}
            target={target}
            select={setPicked}
            fixture={fixture}
            cue={cue}
            showStats={showStats}
          />
        )}
        {!battle && !quarter && (
          <aside className="sa-delve-overview" aria-hidden="true">
            <LabyrinthMap s={s} floor={floor} t={t} layout={layout} />
          </aside>
        )}
      </div>

      {!battle && (
        <div className="sa-delve-movement">
          <div
            className="sa-dpad"
            role="group"
            aria-label={t(['移動操作', 'Movement controls', 'いどう そうさ'])}
          >
            <button
              className="sa-step-front"
              type="button"
              disabled={quarter ? destination('forward') < 0 : delveDestination(s, floor) < 0}
              aria-label={quarter ? t(['上へ移動','Move north','うえへ いどう']) : t(['前進', 'Step forward', 'ぜんしん'])}
              onClick={() => move('forward')}
            >
              <ArrowUp size={22} />
            </button>
            <button
              className="sa-turn-left"
              disabled={quarter && destination('left') < 0}
              type="button"
              aria-label={quarter ? t(['左へ移動','Move west','ひだりへ いどう']) : t(['左を向く', 'Turn left', 'ひだりを むく'])}
              onClick={() => move('left')}
            >
              {quarter ? <ArrowLeft size={22} /> : <RotateCcw size={20} />}
            </button>
            <button
              className="sa-turn-right"
              disabled={quarter && destination('right') < 0}
              type="button"
              aria-label={quarter ? t(['右へ移動','Move east','みぎへ いどう']) : t(['右を向く', 'Turn right', 'みぎを むく'])}
              onClick={() => move('right')}
            >
              {quarter ? <ArrowRight size={22} /> : <RotateCw size={20} />}
            </button>
            <button
              className="sa-step-back"
              type="button"
              disabled={quarter ? destination('backward') < 0 : delveDestination(s, floor, true) < 0}
              aria-label={quarter ? t(['下へ移動','Move south','したへ いどう']) : t(['後退', 'Step backward', 'こうたい'])}
              onClick={() => move('backward')}
            >
              <ArrowDown size={22} />
            </button>
          </div>
        </div>
      )}

      <section
        className="sa-delve-actions"
        data-battle-command-dock={battle?(manual?'tactical':'auto'):undefined}
        data-auto-paused={battle&&!manual?paused:undefined}
        aria-label={t(
          battle ? ['戦闘操作', 'Battle controls'] : ['探索操作', 'Exploration controls'],
        )}
      >
        {battle ? (
          <>
            {manual&&practice!==null&&<CombatPracticeGuide s={s} t={t} floor={floor} target={target} goals={practice} advanced={advancedPractice} busy={animating} close={()=>setPractice(null)}/>}
            <TacticalTarget s={s} t={t} target={target} floor={floor} send={send} busy={animating} />
            <GuardianTell s={s} t={t} target={target}/>
            <CombatProtection s={s} t={t}/>
            {!manual&&<small className="sa-command-mode">{paused?t(['停止中：技を選択','Paused: choose an action','ていしちゅう：わざを えらぶ']):t(['自動戦闘中：一時停止で操作','Auto combat: pause for direct control','じどうせんとう：いちじていしで そうさ'])}</small>}
            {manual&&<div className="sa-tactical-portrait-pad" ref={setPortraitPadTarget}/>}
            <TacticalMoves s={s} t={t} target={target} floor={floor} send={send} busy={animating||(!manual&&(!paused||blocked))} />
            <div className="sa-delve-quick" data-ring-enabled={manual||undefined}>
              {manual&&<button type="button" className="sa-ring-trigger" data-ring-trigger aria-label={t(RING_TITLE)} title={t(RING_TITLE)} disabled={blocked} onClick={()=>setSheet('ring')}><CircleDot size={22}/><span>{t(['リング','Ring','リング'])}</span></button>}
              {!manual && (
                <button
                  type="button"
                  aria-pressed={paused}
                  onClick={() => setPaused((value) => !value)}
                >
                  {paused
                    ? t(['戦闘を再開', 'Resume combat', 'せんとうを さいかい'])
                    : t(['一時停止', 'Pause', 'いちじていし'])}
                </button>
              )}
              <button type="button" aria-label={techniquesLabel} onClick={() => setSheet('techniques')} title={battle?.tactics&&learnedPreparations(s).length>0?t(['戦闘の技・戦術補助','Combat techniques and preparations','せんとうの わざ・せんじゅつ ほじょ']):undefined}>
                <Swords size={16} />
                {battle?.tactics&&learnedPreparations(s).length>0?<span>{quickTechniqueLabel}<small data-preparation-hud={battle.preparedTurn!==battle.turn?'ready':'spent'} aria-hidden="true">{t(['補助','Prep','ほじょ'])} {battle.preparedTurn!==battle.turn?'1/1':'0/1'}</small></span>:quickTechniqueLabel}
              </button>
              <button type="button" aria-label={actionLabel} className="sa-command-options" onClick={() => setSheet('actions')}>
                <List size={16} /><span>{quickActionLabel}<small data-command-formation={s.journey.formation} title={t(['戦闘の方針','Combat formation','せんとうの ほうしん'])}>{t(FORMATIONS[s.journey.formation].name)}</small></span>
              </button>
            </div>
          </>
        ) : (
          <>
            {fixture ? (
              <button className="sa-primary" type="button" onClick={() => setSheet('actions')}>
                {t(
                  fixture === 'device'
                    ? ['仕掛けを見る', 'Examine mechanism', 'しかけを みる']
                    : ['刻印を見る', 'Examine inscription', 'こくいんを みる'],
                )}
              </button>
            ) : !surface&&supplyHere(s)?.cell===d.cell ? (
              <button type="button" className="sa-primary" data-supply-open onClick={()=>setSheet('actions')}>{t(['補給箱を開く','Open supply cache','ほきゅうばこを あける'])}</button>
            ) : explore?.preferred ? (
              <button
                className="sa-primary"
                type="button"
                onClick={() => interact(explore.preferred!)}
              >
                {t(explore.preferred.name)}
              </button>
            ) : (
              <button type="button" disabled={!auto} onClick={() => send({ type: 'auto-walk' })}>
                <Footprints size={17} />
                {t(['自動探索', 'Auto-explore', 'じどう たんさく'])}
              </button>
            )}
            <button type="button" onClick={() => setSheet('actions')}>
              <List size={16} />
              {actionLabel}
            </button>
          </>
        )}
      </section>

      {tutorial && (
        <BattleTutorial manual={manual} t={t} start={()=>{
          setAdvancedPractice(false);setPractice([]);rememberCombatIntro();setIntroSeen(true);setSheet(null);
        }} advanced={battle?.tactics?.movement!==undefined?()=>{setAdvancedPractice(true);setPractice([]);rememberCombatIntro();setIntroSeen(true);setSheet(null)}:undefined} close={() => {
          setPractice(null);
          setAdvancedPractice(false);
          rememberCombatIntro();
          setIntroSeen(true);
          setSheet(null);
        }} />
      )}
      {sheet && sheet !== 'tutorial' && !tutorial && !ending && (
        <ScreenDialog
          title={sheet === 'ring' ? t(RING_TITLE) : sheet === 'map' ? mapLabel : sheet === 'supplies' ? kitLabel : sheet === 'techniques' ? techniquesLabel : actionLabel}
          t={t}
          close={() => setSheet(null)}
        >
          {sheet === 'ring' && manual ? (
            <CombatRing s={s} t={t} floor={floor} target={target} send={send} busy={animating} open={setSheet}/>
          ) : sheet === 'map' ? (
            <div className="sa-delve-map-detail">
              <button type="button" style={{gridColumn:'1/-1'}} onClick={()=>{setQuarter(true);setSheet(null)}}>
                {t(['斜め視点で探索','Explore in isometric view','ななめから たんさく'])}
              </button>
              <QuarterSurvey biome={town.biome} landmarksAt={landmarksAt} waymarksAt={markAt} reconAt={reconAt} circuit={setting} litCells={coverage}
                floor={floor} cell={d.cell} t={t} terrain={terrain} forecast={forecast} scouted={scouted}
                seen={recordFor(s, d.floor).seen}
                cleared={recordFor(s, d.floor).cleared}
                plan={explorationPath}
                walk={(target) => {
                  setSheet(null);
                  explorationWalk(target);
                }}
              />
              {!surface&&!battle&&<DungeonSurveyPanel s={s} t={t} send={send} compact/>}
              {!surface&&!battle&&<DungeonReconPanel s={s} t={t} send={send} compact/>}
              {itinerary&&<DungeonItinerary s={s} t={t} send={a=>{const ok=send(a);if(ok)setSheet(null);return ok}} goals={itineraries} route={itinerary} choose={setItineraryChoice}/>}
              <LabyrinthMap s={s} floor={floor} t={t} layout={layout} itinerary={itinerary} />
              <div className="sa-stack">
                <span>
                  {t(town.name)} · {t(groundTitle ?? biome.ruin)}
                </span>
                <span className="sa-gold">
                  {t(DIRECTIONS[d.direction])} · {t(['灯り', 'Light', 'あかり'])} {d.light}
                </span>
                <FieldStatus s={s} t={t} />
                {d.floor > 1 && (
                  <p>
                    <strong>{t(condition.name)}</strong> · {t(condition.hint)}
                  </p>
                )}
                {setting && (
                  <p>
                    <strong>{t(MECHANISMS[town.biome].name)}</strong> ·{' '}
                    {t(MECHANISMS[town.biome][setting].name)}
                  </p>
                )}
                {expedition && atSource(s, expedition) && expedition.stage === 'task' && (
                  <ExpeditionProgress s={s} e={expedition} t={t} />
                )}
              </div>
            </div>
          ) : sheet === 'supplies' ? (
            <div className="sa-stack">
              <Supplies state={s} t={t} send={send} />
              <FieldSupplies
                s={s}
                t={t}
                send={send}
                target={battle?.tactics?.cells[target]}
                foe={battle?.tactics ? target : undefined}
              />
            </div>
          ) : sheet === 'techniques' ? (
            <BattleTechniqueMenu s={s} t={t} floor={manual ? floor : undefined} send={send}
              target={target} busy={animating} showLearning={() => statsFromMenu('techniques')} close={() => setSheet(null)} />
          ) : battle ? (
            <div className="sa-stack">
              <h3>
                {t(['仲間', 'Party', 'なかま'])} · {s.followers.length + 1}/{MAX_PARTY_SIZE}
              </h3>
              <CombatParty s={s} t={t} showStats={statsFromMenu} />
              {manual&&partyTacticsActive(s)&&!!battle.allies?.length&&<section className="sa-find" data-party-support={battle.supportAlly??'ready'}>
                <h3>{t(['仲間への指示','Party support','なかまへの しじ'])}</h3>
                <p className="sa-hint">{t(['手番に1回。指示した仲間の自動行動に代わります。主人公の主行動は残ります。','Once per turn; replaces that companion’s automatic action. The hero keeps the main action.','てばんに 1かい。なかまの じどうこうどうの かわり。しゅじんこうは まだ こうどうできる。'])}</p>
                {battle.allies.map(ally=>{const choice=partySupport(s,ally.id,target,floor),protect=partyProtect(s,ally.id,floor);return choice&&<div key={ally.id} className="sa-stack">
                  <strong>{t(s.friends[ally.id].resident.name)} · {t(choice.name)}</strong>
                  <small>{t(choice.description)}{choice.kind==='mark'&&battle.enemies[target]?' · '+t(battle.enemies[target].epithets??FOES[battle.enemies[target].template].name):''} · {t(['射程','Range','しゃてい'])} {choice.range} · {t(['集中','Focus','しゅうちゅう'])} {choice.cost}</small>
                  <button type="button" data-party-command={ally.id} disabled={!choice.ready||animating} onClick={()=>{send({type:'party-support',id:ally.id,target,revision:s.revision});setSheet(null)}}>{t(choice.ready?choice.name:choice.reason)}</button>
                  {ally.hp>0&&<details data-party-tonic-options={ally.id}><summary>{t(['回復薬を渡す','Give tonic','かいふくやくを わたす'])}</summary>
                    <small>{t(['射程2・主行動。生存仲間を回復し、通常の戦闘が続く。','Range 2 · Main action. Heal a living ally; normal combat continues.','しゃてい2・しゅこうどう。なかまを かいふくし、せんとうが つづく。'])}</small>
                    {TONIC_GOODS.map(good=>{const plan=partyTonic(s,ally.id,good,floor);return plan&&<button key={good} type="button" data-party-tonic={ally.id} data-tonic-good={good} data-tonic-heal={plan.amount} disabled={!plan.ready||animating} onClick={()=>{if(send({type:'party-tonic',id:ally.id,good,revision:s.revision}))setSheet(null)}}>{t(plan.name)} ×{plan.count} · {plan.ready?'HP +'+plan.amount:t(plan.reason)}</button>})}
                  </details>}
                  {protect&&<details data-party-protect-options={ally.id}><summary>{t(['身代わり護衛・集中2','Interpose · Focus 2','みがわり ごえい・しゅうちゅう2'])}</summary>
                    <small>{t(['主行動とこの仲間の自動行動を使う。同じ高さの隣接仲間への最初の届く攻撃を主人公が受け、防御力+2。敵が仲間を狙う場合のみ。','Spend the main action and this ally’s automatic action. Intercept the first attack reaching both the adjacent, same-height ally and hero, with +2 protection. Only if the enemy targets that ally.','しゅこうどうと なかまの じどうこうどうを つかう。おなじ たかさの となりの なかまを かばい、ぼうぎょ+2。なかまが ねらわれた ときだけ。'])}</small>
                    <small data-protect-forecast={protect.attackers.length}>{t(['予告攻撃の候補','Potential attackers','こうげきの こうほ'])} {protect.attackers.map(i=>t(battle.enemies[i].epithets??FOES[battle.enemies[i].template].name)).join(' / ')||'—'}</small>
                    <button type="button" data-party-protect={ally.id} disabled={!protect.ready||animating} onClick={()=>{if(send({type:'party-protect',id:ally.id,revision:s.revision}))setSheet(null)}}>{t(protect.ready?['かばって手番終了','Interpose and end turn','かばって てばん おわり']:protect.reason)}</button>
                  </details>}
                  <details data-party-reposition-options={ally.id}><summary>{t(['位置を変える・集中2','Reposition · Focus 2','いちを かえる・しゅうちゅう2'])}</summary>
                    <small>{t(['安全な隣接マスに移動。仲間の自動行動に代わる。','Move to a safe adjacent tile instead of this ally’s automatic action.','あんぜんな となりの マスへ。なかまの じどうこうどうの かわり。'])}</small>
                    <div className="sa-inline" data-party-reposition-buttons>{partyRepositionChoices(s,ally.id,floor).map(a=><button key={a.cell} type="button" disabled={animating} data-party-reposition-cell={a.cell} data-party-reposition-id={ally.id} onClick={()=>{if(send({type:'party-reposition',id:ally.id,cell:a.cell,revision:s.revision}))setSheet(null)}}>{['↑','→','↓','←'][a.dir]} ({a.point.x+1},{a.point.y+1})</button>)}
                    {!partyRepositionChoices(s,ally.id,floor).length&&<small>{t(['安全な移動先なし・または指示使用不可','No safe destination or order unavailable','あんぜんな いどうさきなし・または しじできない'])}</small>}</div>
                  </details>
                </div>})}</section>}
              <CompanionRescuePanel s={s} t={t} send={send} busy={animating} />
              <div className="sa-inline">
                {!manual && (
                  <button
                    type="button"
                    onClick={() => send({ type: 'combat', move: 'parley', target })}
                  >
                    {t(['交渉する', 'Parley', 'こうしょうする'])}
                  </button>
                )}
                {!manual &&
                  !battle.guardian &&
                  (battle.enemies[target]?.epithets || fieldSkill(s, 'diplomacy')) && (
                    <button
                      type="button"
                      disabled={
                        s.frontier.liquids.water < 2 || s.followers.length >= MAX_PARTY_SIZE - 1
                      }
                      onClick={() => send({ type: 'combat', move: 'befriend', target })}
                    >
                      {t(['水で勧誘する', 'Offer water and recruit', 'みずで さそう'])}
                    </button>
                  )}
                <button
                  type="button"
                  onClick={() => send({ type: 'combat', move: 'retreat', target })}
                >
                  {t(['退却を試みる', 'Try to retreat', 'たいきゃくを こころみる'])}
                </button>
                <button type="button" onClick={() => setSheet('tutorial')}>
                  <BookOpen size={16} />
                  {t(['戦い方', 'Combat tutorial', 'たたかいかた'])}
                </button>
              </div>
              {canBypassEncounter(s) && <EncounterBypass s={s} t={t} send={send} busy={animating} close={() => setSheet(null)} />}
              <FormationChoice s={s} t={t} send={send} />
              <FoeIntelPanel s={s} t={t} floor={manual?floor:undefined}/>
              <CombatResearchPanel s={s} t={t}/>
            </div>
          ) : (
            <div className="sa-stack">
              {fixture ? (
                <RuinFixture
                  s={s}
                  t={t}
                  send={send}
                  fixture={fixture}
                  shortcut={layout.shortcut >= 0}
                  savedMoves={layout.savedMoves}
                />
              ) : (
                <section className="sa-find">
                  {groundArt && <img className="sa-explore-art" src={art(groundArt)} alt="" />}
                  <h3>{t(explore!.location)}</h3>
                  {explore!.hint && <p className="sa-hint">{t(explore!.hint)}</p>}
                  <div className="sa-inline">
                    {explore!.options.map((option) => (
                      <button
                        key={option.verb + (option.symbol ?? '')}
                        className={option.primary ? 'sa-primary' : undefined}
                        type="button"
                        onClick={() => interact(option)}
                      >
                        {t(option.name)}
                      </button>
                    ))}
                  </div>
                </section>
              )}
              {!surface&&<DungeonSurveyPanel s={s} t={t} send={send} goMap={()=>{setItineraryChoice(ENTRY_CELL);setSheet('map')}}/>}
              {!surface&&<DungeonSupplyPanel s={s} t={t} send={send}/>}
              {!surface&&<DungeonReconPanel s={s} t={t} send={send}/>}
              {!surface&&<DungeonTrapCrossPanel s={s} t={t} send={send} onCross={()=>setSheet(null)}/>}
              {!surface&&<DungeonWaymarkPanel s={s} t={t} send={send} goMap={cell=>{setItineraryChoice(cell);setSheet('map')}}/>}
              {!surface&&<section className="sa-find" data-dungeon-beacon={beacon===undefined?'empty':'placed'}>
                <h3>☀ {t(['探索灯標','Route lantern','たんさく とうひょう'])}</h3>
                <p className="sa-hint">{t(['この階に1基。周囲の通路へ入ると灯りの消耗−1。敵・罠・時間・消耗以外の危険はそのまま。','One per floor. Entering nearby passages spends one less lamp light; enemies, traps, time and other hazards remain.','このかいに 1こ。まわりの みちで あかりの へり −1。てき・わな・じかん・ほかの きけんは そのまま。'])}</p>
                {beacon===undefined?<><small>{site.length?t(['ここから照らす通路','Passages lit from here','ここから てらす みち'])+' '+site.length:t(['普通の通路に移動して設置地点を選ぶ。','Walk to an ordinary passage to choose a site.','ふつうの みちで おく ばしょを えらぶ。'])}</small>
                <button type="button" data-place-beacon disabled={!site.length||s.goods.lantern<1||s.goods.ore<2} onClick={()=>send({type:'place-dungeon-beacon',cell:d.cell,depth:d.floor,revision:s.revision})}>{t(['ここに設置','Install here','ここに おく'])} · {t(GOODS.lantern.name)} 1 / {t(GOODS.ore.name)} 2</button></>:<small data-beacon-coverage={coverage.length}>{t(['設置済み・次の探索でも利用可能','Installed · persists on later visits','せっちずみ・つぎも つかえる'])} · {coverage.length}</small>}
              </section>}
              {!surface&&<RevisitPanel s={s} send={send} t={t}/>}
              <div className="sa-inline">
                <button type="button" disabled={!auto} onClick={() => send({ type: 'auto-walk' })}>
                  {t(['未踏の道を探す', 'Auto-explore', 'まだの みちを さがす'])}
                </button>
                <button
                  type="button"
                  disabled={!plannedWalk(s, ENTRY_CELL).length}
                  onClick={() => send({ type: 'auto-walk', target: ENTRY_CELL })}
                >
                  {t(['入口への道をたどる', 'Follow the way back', 'いりぐちへ もどる'])}
                </button>
              </div>
            </div>
          )}
        </ScreenDialog>
      )}
    </div>
  );
}

function CombatParty({ s, t, showStats }: { s: Adventure; t: Local; showStats: (id: string) => void }) {
  const battle = s.delve!.encounter!;
  return (
    <div
      className="sa-combat-party"
      aria-label={t(['戦闘中の仲間', 'Combat party', 'せんとうちゅうの なかま'])}
    >
      <article>
        <Portrait id={s.character.portrait} />
        <span>
          <strong>{s.character.name}</strong>
          <small>
            HP {s.hp}/{maxHp(s)}
          </small>
          <progress value={s.hp} max={maxHp(s)} aria-label={s.character.name + ' HP'} />
        </span>
      </article>
      {(battle.allies ?? formParty(s)).map((ally) => {
        const name = t(s.friends[ally.id].resident.name);
        return (
          <article key={ally.id} data-down={ally.hp <= 0 || undefined}>
            <CompanionPortrait s={s} id={ally.id} />
            <span>
              <strong>{name}</strong>
              <small>
                {ally.hp <= 0
                  ? t(['戦闘不能', 'Knocked out', 'せんとうふのう'])
                  : 'HP ' + ally.hp + '/' + ally.max}
              </small>
              {s.frontier.orders[ally.id]==='escort'&&<small data-battle-escort={ally.id}>{t(FOLLOWER_ORDERS.escort)}</small>}
              <progress value={ally.hp} max={ally.max} aria-label={name + ' HP'} />
            </span>
            <button type="button" onClick={() => showStats(ally.id)}
              aria-label={t(['能力を見る', 'View abilities', 'のうりょくを みる']) + ' · ' + name}>
              {t(['能力', 'Abilities', 'のうりょく'])}
            </button>
          </article>
        );
      })}
    </div>
  );
}
