import {FALL_NAMES,BLOCKED_SHOVE_NAMES} from './battleElevation';
import {BattlePreparationPanel} from './CombatDisciplinePanel';
import {formulaReady,SPELL_FORMULAS} from './spellFormula';
import {LIQUIDS} from './frontierContent';
import React from 'react';
import { BookOpen, Compass, Crosshair, Shield, Sparkles, Swords } from 'lucide-react';
import { CALLINGS, FOES, WEAPONS, type Text } from './content';
import { COMBAT_MOVES, canCombatMove, spellSeal, SEAL_INTENT_NAMES } from './delve';
import { loadoutTechniques, techniqueFor, type TechniqueId } from './battleTechniques';
import { techniqueImage } from './CharacterParameters';
import { CallingPracticePanel } from './CallingPracticePanel';
import { spearDraw,DRAW_FOCUS,moveRange,targetMoveRange,elevationRangeText, tacticalTarget, heavyShoveForecast, shoveForecast } from './fieldTactics';
import ScreenDialog from './ScreenDialog';
import { equipped, type Adventure, type CombatMove } from './state';
import type { Local, Send } from './ui';
import {cellPoint,type Floor} from './world';

const COMBAT_INTRO_KEY = 'learning_rogue_school_frontier_combat_intro_v1';

export function readCombatIntro() {
  try {
    return localStorage.getItem(COMBAT_INTRO_KEY) === 'seen';
  } catch {
    return false;
  }
}

export function rememberCombatIntro() {
  try {
    localStorage.setItem(COMBAT_INTRO_KEY, 'seen');
  } catch {
    // The current session still records that it was shown.
  }
}

export const TECHNIQUES_TITLE: Text = ['戦闘の技', 'Combat techniques', 'せんとうの わざ'];

export function BattleTutorial({
  manual,
  t,
  close,
  start,
  advanced,
}: {
  manual: boolean;
  t: Local;
  close: () => void;
  start: () => void;
  advanced?: () => void;
}) {
  return (
    <ScreenDialog
      title={t([
        'フロンティアの戦い方',
        'Your first Frontier battle',
        'フロンティアの たたかいかた',
      ])}
      t={t}
      close={close}
    >
      <ol className="sa-combat-lesson">
        <li>
          <Compass size={20} />
          <div>
            <strong>
              {t(
                manual
                  ? [
                      '敵を選び、間合いを取る',
                      'Pick a target and find your range',
                      'てきを えらび、きょりを はかる',
                    ]
                  : ['相手を選ぶ', 'Pick a target', 'あいてを えらぶ'],
              )}
            </strong>
            <p>
              {t(
                manual
                  ? [
                      '敵をタップして狙い、隣の通路へ移動します。技には射程と射線があります。新しい広域遺跡・野外戦では移動力3を主行動の前に使えます。敵から離れる時や上り坂は追加消費。旧戦闘では移動も1手です。',
                      'Tap a creature to target it; tap an adjacent passage to move. Techniques require range and sight. In new expanded ruins and fields, use 3 move points before acting; leaving enemy reach or climbing costs extra. In classic encounters, movement takes a turn.',
                      'てきを タッチして ねらいます。わざは とどく きょりで つかいます。あたらしい いせきと のはらは こうどうの まえに いどう3。てきから はなれる、たかい ばしょへ のぼると さらに つかいます。ふるい せんとうでは いどうも1ターン。',
                    ]
                  : [
                      '相手を選ぶと、主人公と仲間が自動で戦います。「一時停止」や「戦闘の技」で手を選ぶ時間を取れます。',
                      'Choose a target and your party fights automatically. Pause or open Combat techniques to plan your next move.',
                      'あいてを えらぶと じどうで たたかいます。「いちじていし」や「せんとうの わざ」で つぎの てを えらべます。',
                    ],
              )}
            </p>
          </div>
        </li>
        <li>
          <Swords size={20} />
          <div>
            <strong>
              {t([
                '武器と得意技を合わせる',
                'Use your weapon and calling',
                'ぶきと とくいわざを あわせる',
              ])}
            </strong>
            <p>
              {t(
                manual
                  ? [
                      '武器と立ち回りごとの技は集中を使います。槍や鎚で押し出し、敵同士をぶつけたり、火や帯電床へ追い込んだりできます。',
                      'Weapon and calling techniques spend Focus. Use a pike or hammer to push foes into each other, into fire, or onto electrified terrain.',
                      'ぶきと とくいわざは しゅうちゅうを つかいます。やりや つちで てきを おして、ほかの てきや ひに ぶつけられます。',
                    ]
                  : [
                      '「戦闘の技」から、武器と立ち回りの技を使えます。攻撃のほかにも、ひるませる、弱点を見つける、回復するなどの技があります。',
                      'Combat techniques lists moves from your weapon and calling. Some can stagger, reveal weaknesses, or heal.',
                      '「せんとうの わざ」から、ぶきや とくいわざを つかいます。ひるませたり、かいふく したりする わざも あります。',
                    ],
              )}
            </p>
          </div>
        </li>
        <li>
          <Shield size={20} />
          <div>
            <strong>
              {t(['大技の前に備える', 'Prepare for heavy attacks', 'おおわざの まえに そなえる'])}
            </strong>
            <p>
              {t([
                '敵の構えを読み、防御で集中を回復。危ないときは戦闘メニューから退却できます。',
                'Read enemy intent and guard to regain Focus. Retreat from Battle options if you are in trouble.',
                'てきの かまえを みて、ぼうぎょで しゅうちゅうを かいふく。あぶないときは「せんとう メニュー」から にげられます。',
              ])}
            </p>
          </div>
        </li>
      </ol>
      {manual && <details className="sa-combat-advanced">
        <summary>{t(['応用：戦術をもっと学ぶ','Advanced tactics','おうよう：せんじゅつ'])}</summary>
        {advanced&&<button type="button" data-advanced-practice-start className="sa-primary" onClick={advanced}>{t(['この戦闘で応用実践','Practice advanced tactics in this battle','この せんとうで おうよう れんしゅう'])}</button>}
        <ol className="sa-combat-lesson">
          <li><Crosshair size={20}/><div><strong>{t(['射程と射線','Range and line of sight','しゃていと しゃせん'])}</strong><p>{t(['敵までの距離が技の射程以内でも壁で遮られると届きません。高所からの弓・遠距離術は射程+1、低所からは−1（敵も同じ）。盤面の予測を読み、届く位置へ移動してから主行動を選びます。広域遺跡・野外では戦術情報の「跳び越え」で中間マスの危険地形を避けられます（移動力2〜3・集中2）。油膜に点火すると隣接する油膜も燃えます（集中3・主行動）。味方がいる範囲は選べません。消火・冷却で炎と熱い床を4時間だけ安全な蒸気にできます（集中2・主行動）。樹脂で足止めは乾いた床を4時間覆い、敵の奇数手番の接近を阻止しますが攻撃は阻止しません（集中3）。蒸気の遮蔽は乾いた床を4時間の回避補正+2の場所に変えます（集中2・主行動）。','Walls block attacks even within range. Bows and ranged spells gain one tile from high ground and lose one from low ground (foes too). Read the board forecast; find a clear position before committing your main action. In expanded ruins and fields, Leap in the tactical preview skips the intervening tile (2–3 move, 2 focus). Ignite oil burns the chosen and neighboring oil tiles (3 focus, main action). Friendly tiles block ignition. Cooling fire or heat creates safe steam for four hours (2 focus, main action). Binding resin coats dry ground for four hours, preventing foe approach on odd turns, not attacks (3 focus). Steam cover deploys a dry tile as a +2 cover location for four hours (2 focus, main action).','とどく きょりでも かべがあると あたりません。たかい ばしょからの ゆみ・とおくの じゅつは しゃてい+1、ひくい ばしょは−1（てきも おなじ）。よそくを みて いどうし、こうどうを えらびます。ひろい いせきと のはらでは、「とびこえ」で あいだの キケンを よけられます（いどう2〜3・しゅうちゅう2）。あぶらに てんかすると となりの あぶらも もえるよ（しゅうちゅう3・こうどう）。なかまが いると できないよ。ひを けすと あつい ゆかが 4じかん あんぜんに なるよ（しゅうちゅう2・こうどう）。じゅしは 4じかん ゆかを おおい、きすうの てばんに てきが ちかづくのを じゃまするよ。こうげきは とめられないよ（しゅうちゅう3）。ゆげの かくれみのは かわいた ゆかの かいひを 4じかん +2にするよ（しゅうちゅう2・こうどう）。'])}</p></div></li>
          <li><Sparkles size={20}/><div><strong>{t(['集中・戦術補助・熟練','Focus, preparations and mastery','しゅうちゅう・ほじょ・じゅくれん'])}</strong><p>{t(['戦闘の技で必要集中と習得条件を確認。防御で集中を回復し、習得済みの補助を各手番に1回、主行動の前に使えます。レベル2から選択技能、武器を使うと熟練が成長します。広域戦では術式封じ（集中3・主行動）で射線内の予告呪術・吸収・自己回復を阻止できます。','Check Focus and unlock requirements in Combat techniques. Guard recovers Focus; unlocked preparations can be used once before your main action. Choose skills from level 2 and grow mastery by using weapons. In expanded combat, Spell seal uses 3 Focus and the main action to counter a telegraphed hex, drain or mend within sight.','わざの しゅうちゅうと じょうけんを みよう。ぼうぎょで かいふく。おぼえた ほじょは 1てばんに1かい。レベル2から わざを えらび、ぶきで じゅくれんを あげよう。ひろい せんとうでは じゅつしきふうじ（しゅうちゅう3・しゅこうどう）で じゅじゅつ・きゅうしゅう・じこかいふくを ふせげる。'])}</p></div></li>
          <li><Shield size={20}/><div><strong>{t(['仲間への指示と地形','Companion orders and terrain','なかまの しじと ちけい'])}</strong><p>{t(['広域戦闘で戦闘メニューから仲間に指示。集中2、1手番に1回、仲間の自動行動と引き換えに回復・護衛・目印や安全な隣接マスへの移動を選べます。また主人公は「仲間→身代わり護衛」で集中2・主行動・対象仲間の自動行動を使い、同じ高さの隣接仲間に向けられた最初の到達可能な攻撃を代わりに受けます。防御+2ですが、敵がその仲間を狙うとは限りません。火や水・帯電床の予測を見て、安全な位置で戦いましょう。▲は高さ。押し出し技や「崩し」で崖・谷・海・川へ落とせます。深い谷・海は戦闘不能。防御で敵の押し落としを防ぎます。','In expanded battles, give one order per turn in Battle options for 2 Focus, replacing that ally’s automatic action: heal, cover, mark or reposition to a safe adjacent tile. Interpose in Party spends 2 Focus, your main action and the chosen ally’s automatic action to intercept the first attack aimed at an adjacent ally on equal elevation if both are in reach, with +2 protection. Targeting is not guaranteed. Inspect fire, water and electrified ground before moving. ▲ shows elevation. Push moves or Break can knock foes off ledges or into water. Ravines and deep sea knock out. Guard prevents enemy pushes.','ひろい せんとうでは メニューで なかまに しじ。しゅうちゅう2で 1てばんに1かい、かいふく・ごえい・めじるし・あんぜんな マスへ いどう。みがわり ごえいは しゅうちゅう2・しゅこうどう・なかまの じどうこうどうを つかう。おなじ たかさの となりの なかまへの さいしょの とどく こうげきを うける。ぼうぎょ+2。ねらわれるとは かぎらない。ひや みず、でんきの ゆかに きをつけよう。▲は たかさ。くずしや おしだしで がけ・たに・うみ・かわへ おとせる。ふかい たに・うみは せんとうふのう。ぼうぎょで ふせげる。'])}</p></div></li>
        </ol>
        <ol className="sa-combat-lesson">
          <li><Swords size={20}/><div><strong>{t(['槍の引き寄せ','Spear draw','やりの ひきよせ'])}</strong><p>{t(['槍装備で直線2マス先の敵を空き床へ。集中2と主行動。直接ダメージなし、敵は通常行動するので炎の床や間合いの予測を確認。','With a spear, draw a foe two straight tiles away onto the empty middle tile. Costs 2 Focus and your main action. No direct damage; the foe still acts. Check terrain and reach.','やりで まっすぐ2マスの てきを まんなかへ。しゅうちゅう2・しゅこうどう。ダメージなし。てきも こうどうするので ゆかを みよう。'])}</p></div></li>
          <li><Shield size={20}/><div><strong>{t(['仲間に回復薬を渡す','Give tonic to an ally','なかまに かいふくやく'])}</strong><p>{t(['リング「仲間」。射程2・射線内の負傷した生存仲間へ薬1個と主行動で回復。回復量は直後の値で、敵の次の攻撃は別。','Ring: Party. Give one tonic and your main action to an injured living ally within two tiles and sight. The forecast is immediate healing, not protection from the next attack.','リングの なかま。とどく2マスの けがした なかまに くすり1こ・しゅこうどう。かいふくしても つぎの こうげきは べつ。'])}</p></div></li>
          <li><Compass size={20}/><div><strong>{t(['石ほぐし・開削','Stonebinding breach','いしほぐし・かいさく'])}</strong><p>{t(['習得済みの石ほぐし、集中4、主行動と5時間の再使用待ち。隣接した安全な内壁を開いて恒久通路にする。敵も通れる。','Learned Stonebinding, 4 Focus, main action and a five-hour cooldown. Open a legal adjacent interior wall into a permanent passage. Foes may walk there too.','おぼえた いしほぐし、しゅうちゅう4・しゅこうどう。5じかん まつ。となりの あんぜんな かべを ひらく。てきも とおる。'])}</p></div></li>
        </ol>

      </details>}
      <button type="button" className="sa-primary sa-battle-continue" onClick={manual?start:close}>
        {t(['戦闘を始める', 'Continue to battle', 'せんとうを はじめる'])}
      </button>
      {manual && <button type="button" className="sa-battle-continue" onClick={close}>{t(['ガイドなしで戦う','Fight without guide','ガイドなしで たたかう'])}</button>}
    </ScreenDialog>
  );
}

const COMMON_MOVES: CombatMove[] = [
  'strike',
  'heavy',
  'quick',
  'spark',
  'guard',
  'study',
  'parley',
  'befriend',
];

export function BattleTechniqueMenu({
  s,
  t,
  floor,
  send,
  target,
  close,
  busy,
  showLearning,
}: {
  s: Adventure;
  t: Local;
  floor?: Floor;
  send: Send;
  target: number;
  close: () => void;
  busy: boolean;
  showLearning: () => void;
}) {
  const weapon = equipped(s, 'weapon')?.weapon;
  const foe = s.delve?.encounter?.enemies[target];
  const name = t(
    foe ? (foe.epithets ?? FOES[foe.template].name) : ['周囲', 'Surroundings', 'まわり'],
  );
  const draw=floor?spearDraw(s,target,floor):null;
  const seal=floor?spellSeal(s,target,floor):null;
  const personal: CombatMove[] = loadoutTechniques(s, true);
  const learned = loadoutTechniques(s).filter((move) => techniqueFor(move)?.unlock);
  const sections = [
    {
      title: ['解放した技', 'Unlocked techniques', 'つかえる わざ'] as Text,
      moves: learned,
    },
    {
      title: [
        '武器・立ち回りの技',
        'Weapon and calling techniques',
        'ぶきと たちまわりの わざ',
      ] as Text,
      moves: personal,
    },
    { title: ['基本の行動', 'Basic actions', 'きほんの こうどう'] as Text, moves: COMMON_MOVES },
  ].filter(({ moves }) => moves.length > 0);
  return (
    <div className="sa-techniques">
      <p className="sa-technique-loadout">
        {weapon ? t(WEAPONS[weapon].name) + ' · ' : ''}
        {t(CALLINGS[s.character.calling].name)}
        <small>
          {t(['対象', 'Target', 'たいしょう'])} · {name}
        </small>
      </p>
      <button className="sa-learn-link" type="button" onClick={showLearning}>
        <BookOpen size={16} />
        {t(['技の習得条件を見る', 'View unlock requirements', 'わざの おぼえかたを みる'])}
      </button>
      {draw&&<section className="sa-find" data-spear-draw-options>
        <h3>{t(['槍の引き寄せ','Spear draw','やりの ひきよせ'])} · {t(['集中','Focus','しゅうちゅう'])} {DRAW_FOCUS}</h3>
        <p className="sa-hint">{t(['直線2マスの敵を中間の床へ引き寄せ、主行動終了。それ自体にダメージはなく、敵は通常通り行動する。','Pull a foe two tiles away onto the middle tile and end your turn. No direct damage; the foe acts normally.','まっすぐ 2マスさきの てきを まんなかへ よせる。てばん おわり。ダメージはなく てきは こうどうする。'])}</p>
        {draw.cell!==undefined&&<><div className="sa-draw-path" aria-hidden="true"><span><Shield size={19}/></span><span className="sa-draw-destination" data-draw-hazard={!!draw.hazard?.damage}><Crosshair size={19}/></span><span><Swords size={19}/><b>←</b></span></div><small data-spear-landing={draw.cell}>{name} → {t(['着地点','Landing','おりる ばしょ'])} {cellPoint(draw.cell).x+1},{cellPoint(draw.cell).y+1}{draw.hazard?.damage?' · '+t(['床の危険','Terrain hazard','ゆかの きけん'])+' '+draw.hazard.damage:''}{draw.hazard?.stagger?' · '+t(['硬直','Stagger','こうちょく']):''}</small></>}
        <button type="button" data-spear-draw disabled={!draw.ready||busy} onClick={()=>{if(send({type:'spear-draw',target,revision:s.revision}))close()}}>{t(draw.ready?['引き寄せて手番終了','Draw and end turn','ひきよせて てばん おわり']:draw.reason)}</button>
      </section>}
      {seal&&<section className="sa-find" data-spell-seal-options>
        <h3>{t(['術式封じ','Spell seal','じゅつしきふうじ'])} · {t(['集中','Focus','しゅうちゅう'])} 3</h3>
        <p className="sa-hint">{t(['対象の予告呪術・吸収・自己回復を1回だけ阻止。主行動消費、直接ダメージなし。敵が行動できないと不発。','Cancel the target’s next telegraphed hex, drain or mend. Uses the main action, no direct damage. Fizzles if the foe cannot act.','よこくの じゅじゅつ・きゅうしゅう・じこかいふくを 1かい ふせぐ。しゅこうどうを つかう。ダメージなし。てきが こうどうできないと ふはつ。'])}</p>
        <small data-spell-seal-intent={seal.intent??'none'}>{name} · {seal.intent?t(SEAL_INTENT_NAMES[seal.intent]):t(['術式予告なし','No spell intent','じゅつしき よこくなし'])}</small>
        <button type="button" data-spell-seal disabled={!seal.ready||busy} onClick={()=>{if(send({type:'spell-seal',target,revision:s.revision}))close()}}>{t(seal.ready?['封じて手番終了','Seal and end turn','ふうじて てばん おわり']:seal.reason)}</button>
      </section>}
      <BattlePreparationPanel s={s} t={t} send={send} target={target} floor={floor} busy={busy} showLearning={showLearning}/>
      {sections.map(({ title, moves }) => (
        <section key={title[0]}>
          <h3>{t(title)}</h3>
          <div className="sa-technique-list">
            {moves.map((move) => {
              const technique = COMBAT_MOVES[move];
              const special = techniqueFor(move);
              const range = floor && move !== 'guard' ? targetMoveRange(s,move,target,floor) : 0;
              const delta=range?range-moveRange(s,move):0;
              const enabled = canCombatMove(s, move, target, floor);
              const b=s.delve?.encounter;
              const shove=floor&&b?.tactics?.elevation&&foe?.hp>0?(move==='heavy'?heavyShoveForecast(s,b,target,floor):
                special?.effects.some(e=>e==='push'||e==='drive')?shoveForecast(s,b,target,special.effects.includes('drive')?2:1,floor):null):null;
              const fall=shove?.fall;
              const reason = enabled
                ? null
                : s.focus < technique.cost
                  ? (['集中が足りない', 'Not enough Focus', 'しゅうちゅうが たりない'] as Text)
                  : special?.unlock?.kind==='formula'&&!formulaReady(s,special.unlock.id)
                    ? (['調合液が足りない','Not enough reagent','ちょうごうえきが たりない'] as Text)
                  : special?.needsKnown && !foe?.known
                    ? ([
                        '先に弱点を調べる',
                        'Study the weakness first',
                        'さきに じゃくてんを しらべる',
                      ] as Text)
                    : floor && !tacticalTarget(s, move, target, floor)
                      ? (['射程外・射線なし', 'Out of range or sight', 'とどかない ばしょ'] as Text)
                      : ([
                          '条件を満たしていない',
                          'Requirements unmet',
                          'じょうけんが たりない',
                        ] as Text);
              return (
                <article key={move}>
                  {special && <img src={techniqueImage(move as TechniqueId)} alt="" />}
                  <div>
                    <h4>{t(technique.name)}</h4>
                    <p>{t(technique.hint)}</p>
                    {fall&&<p data-technique-fall={fall.kind}>{t(['押し出すと','On shove','おしだすと'])} {t(FALL_NAMES[fall.kind])} · {fall.fatal?'KO':'HP −'+fall.damage}</p>}
                    {shove?.blocked&&<p data-technique-shove-block={shove.blocked}>{t(['押し出すと','On shove','おしだすと'])} {t(BLOCKED_SHOVE_NAMES[shove.blocked])}</p>}
                    {special?.unlock?.kind==='formula'&&<p data-formula-reagent={special.unlock.id}>{t(LIQUIDS[SPELL_FORMULAS[special.unlock.id].liquid].name)} 1 · {t(['所持','Stock','しょじ'])} {s.frontier.liquids[SPELL_FORMULAS[special.unlock.id].liquid]}</p>}
                    {special?.calling===s.character.calling&&<CallingPracticePanel s={s} t={t} compact />}
                    <small>
                      {range > 0 && (
                        <span>
                          <Crosshair size={12} />
                          {t(['射程', 'Range', 'しゃてい'])} {range}{delta!==0&&<span data-range-elevation={delta}> · {t(elevationRangeText(delta))}</span>}
                        </span>
                      )}
                      <span>
                        <Sparkles size={12} />
                        {t(['集中', 'Focus', 'しゅうちゅう'])} {technique.cost}
                      </span>
                    </small>
                    {reason && <p className="sa-technique-lock">{t(reason)}</p>}
                  </div>
                  <button
                    type="button"
                    disabled={busy || !enabled}
                    data-technique={move}
                    aria-label={t(['技を使う', 'Use', 'わざを つかう']) + ' · ' + t(technique.name)}
                    onClick={() => {
                      if (send({ type: 'combat', move, target })) close();
                    }}
                  >
                    {t(['使う', 'Use', 'つかう'])}
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
