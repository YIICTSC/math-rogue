import type { Entry } from '../catalog';
import { loc, n, piece, type Local, type Mark, type Mechanic, type Original, type Piece, type State } from '../originals/model';
import type { RushCategory } from '../rushRotation';
import type { PocketCampaignPack } from './campaignModel';

const TILES = 9;
const directions = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const glyphs = ['↑', '→', '↓', '←'] as const;
const stepCell = (index: number, heading: number) => {
  const [dx, dy] = directions[heading];
  const x = index % 3 + dx, y = Math.floor(index / 3) + dy;
  return x < 0 || x > 2 || y < 0 || y > 2 ? -1 : y * 3 + x;
};
const cellBit = (i: number) => 1 << i;
const A = (word: string, symbol: string) => loc(symbol + ' ' + word, symbol + ' ' + word, symbol + ' ' + word);

type Lamp = readonly [source: number, direction: number];
type Shot = readonly [source: number, receiver: number];
type Show = { lamps: readonly Lamp[]; mirrors: readonly number[]; shots: readonly Shot[]; initialMask: number; budget: number; wall?: readonly number[] };
const dance: Show = { lamps: [[3, 1]], mirrors: [4, 1, 7], shots: [[3, 2]], initialMask: 7, budget: 4 };
const mirrorShows: readonly Show[] = [
  dance,
  { lamps: [[3, 1]], mirrors: [4, 1, 7], shots: [[3, 8], [3, 0]], initialMask: 0, budget: 6 },
  { lamps: [[3, 1]], mirrors: [4, 1, 7], shots: [[3, 6], [3, 2], [3, 8]], initialMask: 6, budget: 10 },
  { lamps: [[3, 1], [1, 2]], mirrors: [4, 7], shots: [[3, 8], [1, 5], [3, 6]], initialMask: 0, budget: 7 },
  { lamps: [[7, 0], [5, 3]], mirrors: [4, 3, 1], shots: [[7, 6], [5, 2], [5, 0]], initialMask: 0, budget: 8 },
  { lamps: [[0, 1], [8, 3]], mirrors: [1, 7, 4], shots: [[0, 5], [8, 5], [0, 3], [8, 3]], initialMask: 0, budget: 10, wall: [2, 6] },
];
const slash = [1, 0, 3, 2];
const backslash = [3, 2, 1, 0];
function beam(scene: Show, source: number, turnMask: number) {
  const lamp = scene.lamps.find(([cell]) => cell === source);
  if (!lamp) return { lights: -1, mask: 0 };
  let heading = lamp[1], cell = source, mask = 0, seen = 0n;
  for (;;) {
    cell = stepCell(cell, heading);
    if (cell < 0) break;
    const visit = 1n << BigInt(cell * 4 + heading);
    if (seen & visit) break;
    seen |= visit;
    mask |= cellBit(cell);
    if (scene.wall?.includes(cell) || scene.lamps.some(([id]) => cell === id)) break;
    if (scene.shots.some(([, receiver]) => cell === receiver)) return { lights: cell, mask };
    const mirror = scene.mirrors.indexOf(cell);
    if (mirror !== -1) heading = (turnMask & cellBit(mirror) ? backslash : slash)[heading];
  }
  return { lights: -1, mask };
}
function mirrorMechanic(scene: Show, vary = false): Mechanic {
  return {
    layout: 'grid', direct: true,
    // Mirror orientation bitmask, cue number, shared moves, last receiver, last flash was wrong.
    initial: [scene.initialMask, 0, scene.budget, -1, 0],
    initialFor: seed => [vary ? scene.initialMask ^ ((seed >>> 2) & 6) : scene.initialMask, 0, scene.budget, -1, 0],
    display(s) {
      const [rotation, cue, moves, lastLamp, wrong] = s;
      const target = scene.shots[cue], done = !target;
      const to = target?.[1], from = target?.[0] ?? -1;
      const glow = beam(scene, from, rotation);
      const sourceOrder = (index: number) => scene.lamps.findIndex(([cell]) => index === cell) + 1;
      return {
        note: done ? loc('すべての舞台灯が点いた！', 'All stage lamps lit!', 'ぶたいの あかりが ぜんぶ ついた！')
          : wrong ? loc('別の向きで光を送り直そう', 'Aim the beam again', 'かがみの むきを かえて みよう')
            : loc('鏡を回し、番号の光源から★へ', 'Turn mirrors. Send numbered source to ★.', 'かがみを まわし、ばんごうの ひかりを ★へ'),
        buttons: Array.from({length: TILES}, (_, i): Piece => {
          const mirror = scene.mirrors.indexOf(i), source = sourceOrder(i);
          const receiver = scene.shots.findIndex(([, cell]) => i === cell);
          const lit = receiver >= 0 && (lastLamp === i || !done && glow.lights === i);
          let mark: Mark = glow.mask & cellBit(i) ? 'cool' : 'muted';
          const pending = to === i || from === i;
          if (pending) mark = 'hot';
          if (lit) mark = 'good';
          return {
            text: mirror >= 0 ? A(String(mirror + 1), rotation & cellBit(mirror) ? '＼' : '／')
              : source ? A(String(source), glyphs[scene.lamps[source - 1][1]])
                : receiver >= 0 ? A(String(receiver + 1), pending ? '★' : lit ? '✓' : '○')
                  : scene.wall?.includes(i) ? loc('壁', 'Wall', 'かべ') : n('·'),
            mark, disabled: done || moves < 1 || (mirror < 0 && !source),
          };
        }),
        props: [piece(loc('残り ' + moves + '手', moves + ' MOVES', 'のこり ' + moves + ' て'), moves <= 1 ? 'warn' : 'cool'),
          piece(n(cue + '/' + scene.shots.length), 'good'),
          ...(target ? [piece(loc('光源 ' + sourceOrder(from) + ' → ★', 'SOURCE ' + sourceOrder(from) + ' → ★', 'ひかり ' + sourceOrder(from) + ' → ★'), 'hot')] : [])],
        meter: cue / scene.shots.length,
      };
    },
    tap(s, index) {
      const [rotation, cue, moves, previous] = s;
      const target = scene.shots[cue];
      if (!target || moves <= 0) return;
      const mirror = scene.mirrors.indexOf(index);
      if (mirror >= 0) return [rotation ^ cellBit(mirror), cue, moves - 1, previous, 0];
      if (!scene.lamps.some(([i]) => index === i)) return;
      const lit = beam(scene, index, rotation).lights;
      const success = index === target[0] && lit === target[1];
      return [rotation, cue + Number(success), moves - 1, success ? lit : previous, Number(!success)];
    },
    result(s) { return s[1] >= scene.shots.length ? 'clear' : s[2] <= 0 ? 'mistake' : undefined; },
  };
}
const spotlight: Original = {
  id: 'pocket-spotlight-shift',
  title: loc('舞台裏のひかり番', 'Backstage Lightkeeper', 'ぶたいうらの ひかりばん'),
  cue: loc('鏡を回して★へ。できたら番号の光源を押そう。', 'Turn mirrors to reach ★, then press the numbered light source.', 'かがみを まわして ★へ。ばんごうの ひかりを おそう。'),
  genre: 'logic', icon: 'crystal', seconds: 10, mechanic: mirrorMechanic(dance, true),
};

type District = { path: readonly number[]; stops: readonly number[]; allowance: number; density: number; closed?: readonly number[] };
const quickDistrict: District = { path: [4, 1, 2, 5, 8], stops: [2, 5], allowance: 2, density: .30 };
const DISTRICTS: readonly District[] = [
  quickDistrict,
  { path: [4, 3, 0, 1, 2, 5, 8, 7], stops: [0, 8], allowance: 1, density: .38, closed: [6] },
  { path: [6, 3, 0, 1, 4, 5, 2, 1, 4, 5, 2, 1], stops: [0, 2, 5], allowance: 1, density: .48, closed: [8] },
  { path: [0, 1, 4, 3, 6, 7, 8, 5, 2, 1, 4, 3, 4, 1, 0], stops: [7, 2, 3], allowance: 2, density: .58 },
  { path: [3, 6, 7, 8, 5, 4, 1, 2, 5, 8, 5, 4, 1, 4, 3], stops: [2, 8, 1], allowance: 2, density: .48, closed: [0] },
  { path: [0, 3, 6, 7, 4, 1, 2, 5, 8, 7, 4, 1, 4, 3, 0], stops: [6, 2, 8, 1], allowance: 2, density: .60 },
];
const fold = (seed: number) => {
  let z = seed >>> 0;
  z ^= z >>> 16; z = Math.imul(z, 0x7feb352d); z ^= z >>> 15; z = Math.imul(z, 0x846ca68b); z ^= z >>> 16;
  return z >>> 0;
};
const orient = (i: number, transform: number) => {
  let x = i % 3, y = Math.floor(i / 3);
  if (transform & 4) x = 2 - x;
  for (let t = 0; t < (transform & 3); t++) [x, y] = [2 - y, x];
  return y * 3 + x;
};
function roads(d: District, seed: number) {
  const layout = fold(seed), rotate = layout & 7;
  const path = d.path.map(p => orient(p, rotate));
  const stops = d.stops.map(p => orient(p, rotate));
  const closed = new Set(d.closed?.map(p => orient(p, rotate)));
  const arrows = Array.from({ length: TILES }, () => 0);
  const link = (from: number, to: number) => {
    if (from !== to) arrows[from] |= cellBit(to);
  };
  path.forEach((p, i) => { if (i) link(path[i - 1], p); });
  for (let i = 0; i < TILES; i++) for (let dir = 0; dir < directions.length; dir++) {
    const j = stepCell(i, dir);
    if (j >= 0 && !closed.has(i) && !closed.has(j) && fold(layout ^ Math.imul(1 + i * 4 + dir, 65537)) / 0x100000000 < d.density) link(i, j);
  }
  return { path, stops, closed, arrows, goal: path[path.length - 1] };
}
function routeMechanic(d: District, vary = false): Mechanic {
  const seedBoard = (seed: number) => {
    const { path } = roads(d, seed);
    return [seed, path[0], 0, path.length - 1 + d.allowance];
  };
  let priorSeed = -1, cached: ReturnType<typeof roads>;
  const district = (seed: number) => {
    if (seed !== priorSeed) { cached = roads(d, seed); priorSeed = seed; }
    return cached;
  };
  return {
    layout: 'grid', direct: true, initial: seedBoard(0),
    initialFor: seed => seedBoard(vary ? seed >>> 0 : 0),
    display(s) {
      const [seed, position, order, remaining] = s;
      const { stops, closed, arrows, goal } = district(seed);
      const complete = order >= stops.length, arrived = complete && position === goal;
      const target = complete ? goal : stops[order];
      const at = (i: number) => glyphs.filter((_, j) => {
        const next = stepCell(i, j);
        return next >= 0 && Boolean(arrows[i] & cellBit(next));
      }).join('');
      return {
        note: arrived ? loc('夜便、配達完了！', 'Night deliveries complete!', 'よるの はいたつ かんりょう！')
          : complete ? loc('荷物を届けた。あとは◎へ！', 'Parcels delivered. Head to ◎!', 'にもつを とどけた。あとは ◎へ！')
            : loc('矢印の道だけ進める。番号順に届けよう。', 'Follow the arrows. Deliver in number order.', 'やじるしの みちで、ばんごうじゅんに とどけよう。'),
        props: [piece(loc('残り ' + remaining + '歩', remaining + ' STEPS', 'のこり ' + remaining + ' ほ'), remaining <= 2 ? 'warn' : 'cool'),
          piece(n(order + '/' + stops.length), 'good'), piece(complete ? n('◎') : n('★ ' + (order + 1)), 'hot')],
        meter: (order + (arrived ? 1 : 0)) / (stops.length + 1),
        buttons: Array.from({ length: TILES }, (_, i): Piece => {
          const road = at(i), stop = stops.indexOf(i), canMove = Boolean(arrows[position] & cellBit(i));
          const isHere = i === position;
          const symbol = isHere ? '●' : i === target ? '★' : i === goal ? '◎' : stop >= 0 && stop < order ? '✓' : '';
          const suffix = !isHere && stop >= 0 && stop >= order ? String(stop + 1) : '';
          const label = closed.has(i) ? loc('工事中', 'CLOSED', 'こうじちゅう') : n([symbol + suffix, road || '·'].filter(Boolean).join(' '));
          return { text: label, disabled: arrived || !canMove,
            mark: isHere ? 'cool' : i === target ? 'hot' : canMove ? 'good' : 'muted' };
        }),
      };
    },
    tap(s, i) {
      const [seed, position, order, remaining] = s;
      const { arrows, stops } = district(seed);
      if (i < 0 || i >= TILES || !remaining || !(arrows[position] & cellBit(i))) return;
      return [seed, i, order + Number(stops[order] === i), remaining - 1];
    },
    result(s) {
      const [seed, position, order, remaining] = s;
      const { goal, stops } = district(seed);
      return position === goal && order === stops.length ? 'clear' : remaining === 0 ? 'mistake' : undefined;
    },
  };
}
const route: Original = {
  id: 'pocket-night-routes',
  title: loc('夜便のまちしるべ', 'Night Routes', 'よるびんの まちしるべ'),
  cue: loc('矢印の道に沿って番号順に届け、最後に◎へ。', 'Take one-way streets, deliver in order, then get to ◎.', 'やじるしで ばんごうじゅんに すすみ、さいごに ◎へ。'),
  genre: 'strategy', icon: 'books', seconds: 10, mechanic: routeMechanic(quickDistrict, true),
};

const setGame = (mechanic: Mechanic, seconds: number) => (base: Entry): Entry =>
  ({ ...base, game: { ...base.game, mechanic, seconds } });
const lightStage = (i: number, title: Local, summary: Local) => ({ title, summary, seed: 0, configure: setGame(mirrorMechanic(mirrorShows[i]), 17 + 3 * i) });
const districtStage = (i: number, seed: number, title: Local, summary: Local) => ({ title, summary, seed, configure: setGame(routeMechanic(DISTRICTS[i], true), 17 + 3 * i) });

export const POCKET_ROUTE_ROUNDS: readonly { category: Exclude<RushCategory, 'action'>; entry: Entry }[] = [
  { category: 'planning', entry: { key: 'festival/' + spotlight.id, chapter: 9, game: spotlight } },
  { category: 'planning', entry: { key: 'yard/' + route.id, chapter: 3, game: route } },
];
export const POCKET_ROUTE_CAMPAIGNS: PocketCampaignPack = {
  'festival/pocket-spotlight-shift': { stages: [
    { title: loc('開演の一灯', 'Opening Light', 'かいえんの ひかり'), summary: loc('ラッシュと同じ。鏡で光を★へ導く。', 'The Rush scene: reflect a beam onto ★.', 'ラッシュと おなじ。かがみで ★へ。'), seed: 8 },
    lightStage(1, loc('左右の幕', 'Left and Right Curtains', 'さゆうの まく'), loc('反対側の2灯を順番に点ける。鏡の回数を使い切らないように。', 'Light opposite wings in order, within one move budget.', 'はんたいがわの 2とう。てを つかいきらない。')),
    lightStage(2, loc('三つの見せ場', 'Three Spotlights', 'みっつの みせば'), loc('三つの位置に光をつなぎ、途中の向きを次にも使う。', 'Light three positions and reuse mirror angles.', '3つの あかり。かがみの むきを うまく つかう。')),
    lightStage(3, loc('交差する照明', 'Crossing Lights', 'こうさする しょうめい'), loc('光源が二つ。表示された番号の光源を選ぶ。', 'Two sources. Fire only the specified source.', 'ひかりが ふたつ。ばんごうを みて えらぶ。')),
    lightStage(4, loc('反対側の仕込み', 'Opposite-wing Setup', 'はんたいがわの しこみ'), loc('下からと右からの光。曲がる方向の違いを読む。', 'Read how the same mirror redirects different approaches.', 'したから・みぎから、まがる むきが かわる。')),
    lightStage(5, loc('幕が下りるとき', 'Curtain Call', 'まくが おりるとき'), loc('最後は4回の合図。同じ灯でも光源が変わる。', 'Four final cues; one receiver can need different sources.', 'さいごの 4かい。おなじ あかりでも ひかりが かわる。')),
  ] },
  'yard/pocket-night-routes': { stages: [
    { title: loc('はじめての夜便', 'First Night Delivery', 'はじめての よるびん'), summary: loc('ラッシュと同じ。ふたつの荷物を届けて◎へ。', 'The Rush route: two deliveries, then ◎.', 'ラッシュと おなじ。ふたつ とどけて ◎へ。'), seed: 3 },
    districtStage(1, 41, loc('商店街の一方通行', 'Market One-way', 'しょうてんがいの いっぽうつうこう'), loc('工事の区画を避け、足数を抑えて商店街を抜ける。', 'Avoid a closed block and deliver with few steps.', 'こうじを よけ、すくない ほすうで とどける。')),
    districtStage(2, 95, loc('橋詰めの順路', 'Bridgehead Order', 'はしづめの じゅんろ'), loc('近い荷物を取るだけではだめ。3か所を指定順に回る。', 'The nearest stop isn’t always next. Follow all three numbers.', 'ちかい ばしょより ばんごうじゅん。3かしょを まわる。')),
    districtStage(3, 303, loc('川沿いの帰り道', 'Riverside Return', 'かわぞいの かえりみち'), loc('川沿いを回り、最後は出発した場所へ帰る。', 'Circle the riverside and return to the depot.', 'かわぞいを まわり、しゅっぱつした ばしょへ。')),
    districtStage(4, 439, loc('裏通りの遠回り', 'Backstreet Detour', 'うらどおりの とおまわり'), loc('行き止まりの先には荷物がある。戻るまで考えて歩こう。', 'Plan the way back before committing to a detour.', 'とおまわりは もどる みちも かんがえよう。')),
    districtStage(5, 982, loc('町じゅうにおやすみ', 'Goodnight, Whole Town', 'まちじゅうに おやすみ'), loc('4件に届けて営業所に帰れば、夜便は全便終了。', 'Make all four deliveries and return to the depot.', '4けん とどけて しゅっぱつてんへ。よるびん おわり！')),
  ] },
};
