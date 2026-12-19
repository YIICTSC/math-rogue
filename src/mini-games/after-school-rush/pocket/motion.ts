import type { Entry } from '../catalog';
import { clamp, loc, n, piece, type Clock, type Local, type Mechanic, type Original, type State } from '../originals/model';
import type { RushCategory } from '../rushRotation';
import type { PocketCampaignPack } from './campaignModel';

type BellBeat = readonly [ring: 0 | 1, duration: number];
type Gate = { altitude: number; width: number; duration: number; wind: number; turn?: readonly [fraction: number, wind: number] };
const SCORE = [
  [1, 0, 1, 1, 0, 1],
  [1, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 1],
  [1, 1, 0, 1, 1, 0],
] as const;
const notes = (p: readonly (0 | 1)[], duration: number): BellBeat[] => p.map(ring => [ring, duration]);
const beatTiers = (s: State, width: number): [number, number] => [.77 - width + s[1] * .012, .77 + width - s[1] * .012];
const tier = (level: number) => clamp(Math.floor(level), 0, 4);
const grade = (total: number, count: number): Local => {
  const precision = count > 0 ? Math.round(total / count) : 0;
  const letter = precision >= 91 ? 'S' : precision >= 75 ? 'A' : 'B';
  return loc(letter + 'ランク · 精度 ' + precision + '%', 'Rank ' + letter + ' · ' + precision + '% accuracy', letter + 'ランク · せいど ' + precision + '%');
};
const accuracy = (value: number, lo: number, hi: number) =>
  Math.round(100 - 60 * clamp(Math.abs(value - (lo + hi) / 2) / ((hi - lo) / 2)));
const ends = (durations: readonly number[]) => {
  let time = 0;
  return durations.map(d => time += d);
};

function makeBellMechanic(fixed?: readonly BellBeat[], width = .17): Mechanic {
  const banks = fixed ? [fixed] : SCORE.map(pattern => notes(pattern, 1180));
  const barEnds = banks.map(chart => ends(chart.map(v => v[1])));
  return {
    layout: 'track',
    // Pattern, tier, current beat, whether it has been played, precision sum, bells played.
    initial: [0, 0, 0, 0, 0, 0],
    initialFor: (seed, level) => [(seed >>> 2) % banks.length, tier(level), 0, 0, 0, 0],
    display(s, c) {
      const [chartId, , beat, played, total, bells] = s;
      const chart = banks[chartId], done = beat >= chart.length;
      const pos = Math.min(beat, chart.length - 1);
      const rest = chart[pos][0] === 0;
      const zone = beatTiers(s, width);
      const marker = clamp((c.now - (barEnds[chartId][pos - 1] ?? 0)) / chart[pos][1]);
      return {
        note: done ? grade(total, bells)
          : rest ? loc('休符：押さずに待つ', 'REST · Don’t press', 'きゅうふ：おさない')
            : played ? loc('鳴った！ 次の拍へ', 'Rang! Next beat…', 'なった！ つぎへ')
              : loc('ベル：光る帯で押す', 'BELL · Press in the band', 'ベル：ひかるところで おす'),
        marker: done ? undefined : marker, zone: done || rest ? undefined : zone, meter: beat / chart.length,
        props: [piece(n((pos + 1) + '/' + chart.length), 'good'),
          done ? piece(loc('演奏成功', 'COMPLETE', 'えんそう せいこう'), 'good')
            : piece(rest ? loc('— 休符', '— REST', '— きゅうふ') : loc('♪ ベル', '♪ BELL', '♪ ベル'),
              rest ? 'muted' : played || marker >= zone[0] && marker <= zone[1] ? 'good' : 'warn')],
        buttons: [piece(loc('ベルを鳴らす', 'Ring bell', 'ベルを ならす'), rest ? 'muted' : 'hot', done || !!played)],
      };
    },
    tap(s, index, c) {
      const [chartId, level, beat, played, total, bells] = s;
      const chart = banks[chartId];
      if (index !== 0 || played || beat >= chart.length) return;
      const phase = (c.now - (barEnds[chartId][beat - 1] ?? 0)) / chart[beat][1];
      const [lo, hi] = beatTiers(s, width);
      if (!chart[beat][0] || phase < lo || phase > hi) return 'mistake';
      return [chartId, level, beat, 1, total + accuracy(phase, lo, hi), bells + 1];
    },
    tick(s, c) {
      const [chartId, level, startBeat, , total, bells] = s;
      let beat = startBeat, played = s[3];
      const chart = banks[chartId], boundaries = barEnds[chartId];
      // Validate every crossed beat, even when the rendering clock skips frames.
      while (beat < chart.length && c.now >= boundaries[beat]) {
        if (chart[beat][0] && !played) return 'mistake';
        beat++;
        played = 0;
      }
      if (beat !== startBeat) return [chartId, level, beat, played, total, bells];
    },
    result: s => s[2] >= banks[s[0]].length ? 'clear' : undefined,
  };
}
const bell: Original = {
  id: 'pocket-belltide',
  title: loc('ベルの休符', 'Bell and Rest', 'ベルの きゅうふ'),
  cue: loc('ベルは光る帯で1回。休符は押さずに待とう！', 'Ring once in the lit band. Stay silent on a rest!', 'ベルは ひかるところで 1かい。きゅうふは おさずに まとう！'),
  genre: 'rhythm', icon: 'drumstick', seconds: 9, mechanic: makeBellMechanic(),
};

const FLIGHT_LEG = 2320;
const FLY_STEP = .20;
const FLAP_GAP = 140;
const gate = (altitude: number, duration: number, wind: number, width = .175, turn?: Gate['turn']): Gate =>
  ({ altitude, duration, wind, width, turn });
const shortRoutes = Array.from({ length: 8 }, (_, seed) => [
  gate(seed & 1 ? .72 : .31, FLIGHT_LEG, seed & 2 ? .049 : -.049, .184),
  gate(seed & 1 ? .31 : .72, FLIGHT_LEG, seed & 4 ? .049 : -.049, .184),
  gate(.22, FLIGHT_LEG, -.058, .165),
]);
const band = (s: State, g: Gate): [number, number] => {
  const half = g.width - s[1] * .011;
  return [g.altitude - half, g.altitude + half];
};
const altitude = (g: Gate, anchor: number, anchorAt: number, at: number, start: number) => {
  const elapsed = Math.max(0, at - anchorAt);
  if (!g.turn) return clamp(anchor + elapsed * g.wind / 1000, .04, .96);
  const shift = start + g.duration * g.turn[0];
  const first = Math.max(0, Math.min(at, shift) - anchorAt);
  return clamp(clamp(anchor + first * g.wind / 1000, .04, .96) + (elapsed - first) * g.turn[1] / 1000, .04, .96);
};

function makeFlightMechanic(fixed?: readonly Gate[]): Mechanic {
  const routes = fixed ? [fixed] : shortRoutes;
  const routeEnds = routes.map(track => ends(track.map(g => g.duration)));
  return {
    layout: 'track',
    // Route number, tier, cleared gates, anchor height/time, last nudge, alignment sum.
    initial: [0, 0, 0, .52, 0, -FLAP_GAP, 0],
    initialFor: (seed, level) => [(seed >>> 0) % routes.length, tier(level), 0, .52, 0, -FLAP_GAP, 0],
    display(s, c) {
      const [route, , leg, height, anchorAt, , total] = s;
      const track = routes[route], done = leg >= track.length, pos = Math.min(leg, track.length - 1);
      const g = track[pos], legEnd = routeEnds[route][pos], start = legEnd - g.duration;
      const [lo, hi] = band(s, g);
      const marker = altitude(g, height, anchorAt, c.now, start);
      const wind = g.turn && c.now >= start + g.duration * g.turn[0] ? g.turn[1] : g.wind;
      const landing = pos + 1 === track.length;
      const target = landing ? loc('屋上へ着陸', 'ROOFTOP LANDING', 'おくじょうへ ちゃくりく')
        : g.altitude >= .58 ? loc('高いゲート', 'HIGH GATE', 'たかい ゲート')
          : g.altitude <= .40 ? loc('低いゲート', 'LOW GATE', 'ひくい ゲート')
            : loc('中央のゲート', 'MID GATE', 'まんなかの ゲート');
      const rem = Math.max(0, Math.ceil((legEnd - c.now) / 1000));
      const windCopy = wind > 0 ? loc('↑ 上昇風', '↑ RISING WIND', '↑ あがる かぜ')
        : wind < 0 ? loc('↓ 下降風', '↓ SINKING WIND', '↓ さがる かぜ') : loc('風なし', 'NO WIND', 'かぜなし');
      return {
        note: done ? grade(total, leg)
          : landing ? loc('高度計の帯に合わせて着陸', 'Match the landing band', 'おびの たかさに あわせて ちゃくりく')
            : loc('高度計の帯に合わせて通過', 'Match the altitude band', 'おびの たかさに あわせよう'),
        marker: done ? undefined : marker, zone: done ? undefined : [lo, hi],
        meter: done ? 1 : (leg + clamp((c.now - start) / g.duration)) / track.length,
        props: done ? [piece(loc('配達完了', 'DELIVERED', 'はいたつ かんりょう'), 'good')]
          : [piece(target, marker >= lo && marker <= hi ? 'good' : 'warn'), piece(windCopy, 'cool'), piece(n(rem + 's'), rem <= 1 ? 'warn' : 'muted')],
        buttons: [piece(loc('↑ 上がる', '↑ Rise', '↑ あがる'), 'cool', done), piece(loc('↓ 下がる', '↓ Lower', '↓ さがる'), 'good', done)],
      };
    },
    tap(s, i, c) {
      const [route, level, leg, h, at, last, total] = s;
      const g = routes[route][leg];
      if (!g || (i !== 0 && i !== 1) || c.now - last < FLAP_GAP) return;
      const current = altitude(g, h, at, c.now, routeEnds[route][leg] - g.duration);
      return [route, level, leg, clamp(current + (i === 0 ? FLY_STEP : -FLY_STEP), .04, .96), c.now, c.now, total];
    },
    tick(s, c: Clock) {
      let [route, level, leg, h, at, flapped, total] = s;
      const track = routes[route], boundaries = routeEnds[route];
      // Always score the height at the exact gate crossing, not the next paint.
      while (leg < track.length && c.now >= boundaries[leg]) {
        const g = track[leg], crossing = boundaries[leg];
        const arrived = altitude(g, h, at, crossing, crossing - g.duration);
        const [lo, hi] = band(s, g);
        if (arrived < lo || arrived > hi) return 'mistake';
        total += accuracy(arrived, lo, hi);
        leg++;
        h = arrived;
        at = crossing;
      }
      if (leg !== s[2]) return [route, level, leg, h, at, flapped, total];
    },
    result: s => s[2] >= routes[s[0]].length ? 'clear' : undefined,
  };
}
const flight: Original = {
  id: 'pocket-skyparcel',
  title: loc('風まち小包', 'Windbound Parcel', 'かぜまち こづつみ'),
  cue: loc('上・下で高度を調整し、帯に合わせて門を通過。最後は着陸！', 'Adjust altitude to cross the bands, then land on the rooftop!', 'うえ・したで たかさを かえ、もんの おびに あわせる。さいごは ちゃくりく！'),
  genre: 'motion', icon: 'wind', seconds: 9, mechanic: makeFlightMechanic(),
};

const setGame = (mechanic: Mechanic, total: number) => (entry: Entry): Entry =>
  ({ ...entry, game: { ...entry.game, mechanic, seconds: Math.ceil(total / 1000) + 2 } });
const chartStage = (title: Local, summary: Local, chart: readonly BellBeat[], width = .17) =>
  ({ title, summary, seed: 0, configure: setGame(makeBellMechanic(chart, width), chart.reduce((t, v) => t + v[1], 0)) });
const parcelStage = (title: Local, summary: Local, route: readonly Gate[]) =>
  ({ title, summary, seed: 0, configure: setGame(makeFlightMechanic(route), route.reduce((t, v) => t + v.duration, 0)) });

const BELLS = [
  { title: loc('放課後の合図', 'After-school Signal', 'ほうかごの あいず'),
    summary: loc('ラッシュと同じ6拍。鳴らす拍と休む拍に慣れよう。', 'The same six beats as Rush. Learn to ring and rest.', 'ラッシュと おなじ 6はく。ならす・やすむに なれよう。'), seed: 0 },
  chartStage(loc('渡り廊下の三拍子', 'Walkway Waltz', 'わたりろうかの さんびょうし'),
    loc('9拍のワルツ。短い休符をはさんで3拍ずつ鳴らす。', 'Nine waltz beats grouped in threes.', '9はくを 3つずつ。とちゅうで すこし やすむ。'),
    notes([1, 1, 0, 1, 0, 1, 1, 0, 1], 1120)),
  chartStage(loc('図書室のしじま', 'Quiet Library', 'としょしつの しじま'),
    loc('2拍続く休符が2回。静かに待って、次の音をそっと鳴らす。', 'Wait through two pairs of consecutive rests.', '2はくの おやすみが 2かい。まってから ならす。'),
    notes([1, 0, 0, 1, 1, 0, 0, 1, 0, 1], 1170), .163),
  chartStage(loc('運動場の雨粒', 'Rain on the Court', 'うんどうじょうの あまつぶ'),
    loc('長い拍と短い拍が交互に来る。帯の流れに耳だけでなく目も合わせよう。', 'Long and short beats alternate. Follow the visible band.', 'ながい はくと みじかい はく。おびを よく みよう。'),
    ([[1, 1320], [1, 920], [0, 1320], [1, 920], [0, 1320], [1, 920], [1, 1320], [0, 920], [1, 1320], [1, 920], [0, 1320], [1, 920]]), .166),
  chartStage(loc('時計台のきざみ', 'Clocktower Staccato', 'とけいだいの きざみ'),
    loc('短い3連打と長い休符。テンポが切り替わっても、1拍1回だけ。', 'Short triplets and held rests. One ring per beat.', 'みじかい おとが 3つ、ながい やすみ。1はく 1かい。'),
    ([[1, 930], [1, 910], [1, 890], [0, 1480], [1, 1100], [0, 1220], [1, 950], [1, 930], [1, 890], [0, 1540], [1, 1120], [1, 990], [0, 900], [1, 1000]]), .151),
  chartStage(loc('文化祭のフィナーレ', 'Festival Finale', 'ぶんかさいの フィナーレ'),
    loc('三拍子、長い休符、短いベルをつないで、最後の大きな鐘を完成させよう。', 'Combine all three patterns, then ring the final long bell.', 'みっつの パターンを つなげ、さいごの おおきな かねを ならそう。'),
    ([[1, 1200], [0, 1000], [1, 960], [1, 990], [1, 940], [0, 1200], [0, 1120], [1, 990], [1, 970], [0, 1260], [1, 890], [1, 880], [1, 920], [0, 1380], [1, 1000], [1, 1580]]), .148),
] as const;
const PARCELS = [
  { title: loc('はじめての屋上便', 'First Rooftop Delivery', 'はじめての おくじょうびん'),
    summary: loc('ラッシュと同じ、2つの門と着陸の短い飛行。', 'The same two gates and landing as the Rush flight.', 'ラッシュと おなじ、もん 2つと ちゃくりく。'), seed: 0 },
  parcelStage(loc('体育館の吹き抜け', 'Gym Skylight', 'たいいくかんの ふきぬけ'),
    loc('中央→高い門→低い門。体育館の予備の屋上に届けよう。', 'Cross mid, high, and low gates before the gym roof.', 'なか・たかい・ひくい もん。たいいくかんに とどけよう。'),
    [gate(.51, 2510, 0), gate(.73, 2360, -.050), gate(.34, 2460, .048), gate(.25, 2520, -.039)]),
  parcelStage(loc('時計塔の返し風', 'Clocktower Crosscurrent', 'とけいとうの かえしかぜ'),
    loc('時計塔では途中で風が反転。向きが変わったら高度を見直そう。', 'Winds flip mid-leg at the clocktower. Check altitude again.', 'とちゅうで かぜが ぎゃくに。たかさを みなおそう。'),
    [gate(.70, 2510, -.067, .165, [.52, .052]), gate(.31, 2520, .065, .166, [.53, -.064]),
      gate(.59, 2550, -.046), gate(.29, 2540, .055, .162, [.58, -.040])]),
  parcelStage(loc('図書室の空中桟橋', 'Library Skybridge', 'としょしつの くうちゅう さんばし'),
    loc('低空を先にくぐり、上昇風とともに高い位置の荷台へ。', 'Fly under the bridge; land on an elevated loading deck.', 'ひくく とおり、たかい にだいに とどけよう。'),
    [gate(.23, 2480, -.042), gate(.45, 2280, .061), gate(.72, 2250, .052, .166, [.64, -.062]),
      gate(.50, 2370, -.055), gate(.68, 2560, .046, .158)]),
  parcelStage(loc('雨上がりの空路', 'After-rain Run', 'あめあがりの くうろ'),
    loc('上昇風の先に低い門。速い区間でも慌てず、次の帯に合わせる。', 'Low gates sit beyond rising wind. Read the next band early.', 'あがる かぜの さきに ひくい もん。つぎの おびを みよう。'),
    [gate(.63, 2300, -.076), gate(.25, 2140, .079, .160), gate(.70, 2240, -.063, .159, [.58, .083]),
      gate(.35, 2150, .066, .161, [.63, -.077]), gate(.20, 2410, .060, .151, [.51, -.066])]),
  parcelStage(loc('星空へ最後の便', 'Final Starlight Delivery', 'ほしぞらへ さいごの びん'),
    loc('5つの門を越え、星見台へ。向かい合う風と小さな最後の着陸帯に挑戦。', 'Fly through five gates and land on the observatory’s narrow deck.', 'もんを 5つ こえて ほしみだいへ。せまい おびに ちゃくりく。'),
    [gate(.72, 2280, -.068, .160, [.54, .086]), gate(.28, 2180, .075, .155), gate(.55, 2100, 0, .158),
      gate(.76, 2260, .072, .154, [.57, -.089]), gate(.31, 2240, -.069, .151, [.64, .074]),
      gate(.18, 2550, -.072, .146, [.68, .054])]),
] as const;

// Original bonus rounds and their standalone, individually retryable stages.
export const POCKET_MOTION_ROUNDS: readonly { category: Exclude<RushCategory, 'action'>; entry: Entry }[] = [
  { category: 'timing', entry: { chapter: 7, key: 'music/' + bell.id, game: bell } },
  { category: 'planning', entry: { chapter: 8, key: 'roof/' + flight.id, game: flight } },
];
export const POCKET_MOTION_CAMPAIGNS: PocketCampaignPack = {
  'music/pocket-belltide': { stages: BELLS },
  'roof/pocket-skyparcel': { stages: PARCELS },
};
