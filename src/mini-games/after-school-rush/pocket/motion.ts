import type { Entry } from '../catalog';
import { clamp, loc, n, piece, type Clock, type Original, type State } from '../originals/model';
import type { RushCategory } from '../rushRotation';

const BEAT = 1180;
const SCORES = [
  [1, 0, 1, 1, 0, 1],
  [1, 1, 0, 1, 0, 1],
  [1, 0, 1, 0, 1, 1],
  [1, 1, 0, 1, 1, 0],
] as const;
const bellScore = (s: State) => SCORES[s[0]];
const bellZone = (s: State): [number, number] => [.60 + s[1] * .012, .94 - s[1] * .012];
const tier = (level: number) => clamp(Math.floor(level), 0, 4);
const bell: Original = {
  id: 'pocket-belltide',
  title: loc('ベルの休符', 'Bell and Rest', 'ベルの きゅうふ'),
  cue: loc('ベルは光る帯で1回。休符は押さずに待とう！', 'Ring once in the lit band. Stay silent on a rest!', 'ベルは ひかるところで 1かい。きゅうふは おさずに まとう！'),
  genre: 'rhythm', icon: 'drumstick', seconds: 9,
  mechanic: {
    layout: 'track',
    // pattern, tier, current beat, whether it has been played.
    initial: [0, 0, 0, 0],
    initialFor: (seed, level) => [(seed >>> 2) % SCORES.length, tier(level), 0, 0],
    display(s, c) {
      const beat = s[2], score = bellScore(s), rest = score[beat] === 0, played = s[3] === 1;
      const zone = bellZone(s);
      const marker = clamp((c.now - beat * BEAT) / BEAT);
      return {
        note: rest ? loc('休符：押さずに待つ', 'REST · Don’t press', 'きゅうふ：おさない')
          : played ? loc('鳴った！ 次の拍へ', 'Rang! Next beat…', 'なった！ つぎへ')
          : loc('ベル：光る帯で押す', 'BELL · Press in the band', 'ベル：ひかるところで おす'),
        marker, zone: rest ? undefined : zone, meter: beat / score.length,
        props: [piece(n((beat + 1) + '/' + score.length), 'good'),
          piece(rest ? loc('— 休符', '— REST', '— きゅうふ') : loc('♪ ベル', '♪ BELL', '♪ ベル'),
            rest ? 'muted' : played || marker >= zone[0] && marker <= zone[1] ? 'good' : 'warn')],
        buttons: [piece(loc('ベルを鳴らす', 'Ring bell', 'ベルを ならす'), rest ? 'muted' : 'hot', played)],
      };
    },
    tap(s, index, c) {
      if (index !== 0 || s[3] === 1) return;
      const phase = (c.now - s[2] * BEAT) / BEAT;
      const [lo, hi] = bellZone(s);
      if (bellScore(s)[s[2]] !== 1 || phase < lo || phase > hi) return 'mistake';
      return [s[0], s[1], s[2], 1];
    },
    tick(s, c) {
      const score = bellScore(s);
      let beat = s[2], played = s[3];
      // Validate every crossed beat, even when the rendering clock skips frames.
      while (c.now >= (beat + 1) * BEAT) {
        if (score[beat] === 1 && played !== 1) return 'mistake';
        if (++beat >= score.length) return 'clear';
        played = 0;
      }
      if (beat !== s[2]) return [s[0], s[1], beat, played];
    },
  },
};

const FLIGHT_LEG = 2320;
const FLY_STEP = .20;
const FLAP_GAP = 140;
const windFor = (seed: number, leg: number) => leg === 2 ? -.000058 : ((seed >>> (leg + 1)) & 1) ? .000049 : -.000049;
const altitudeBand = (s: State, leg: number): [number, number] => {
  const center = leg === 2 ? .22 : ((s[0] + leg) & 1) ? .72 : .31;
  const halfWidth = (leg === 2 ? .165 : .184) - s[1] * .011;
  return [center - halfWidth, center + halfWidth];
};
const altitude = (seed: number, leg: number, anchor: number, anchorTime: number, at: number) =>
  clamp(anchor + Math.max(0, at - anchorTime) * windFor(seed, leg), 0.04, .96);
const flight: Original = {
  id: 'pocket-skyparcel',
  title: loc('風まち小包', 'Windbound Parcel', 'かぜまち こづつみ'),
  cue: loc('上・下で高度を調整。帯の高さで門を2つ抜け、屋上に着陸！', 'Adjust altitude. Cross two bands, then land on the rooftop!', 'うえ・したで たかさを かえよう。おびに あわせて もんを 2つ、さいごは ちゃくりく！'),
  genre: 'motion', icon: 'wind', seconds: 9,
  mechanic: {
    layout: 'track',
    // Route seed, tier, cleared gates, altitude at anchor, anchor logical ms, last nudge ms.
    initial: [0, 0, 0, .52, 0, -FLAP_GAP],
    initialFor: (seed, level) => [seed >>> 0, tier(level), 0, .52, 0, -FLAP_GAP],
    display(s, c) {
      const [seed, , leg, height, anchorAt] = s;
      const [lo, hi] = altitudeBand(s, leg);
      const marker = altitude(seed, leg, height, anchorAt, c.now);
      const windUp = windFor(seed, leg) > 0;
      const target = leg === 2 ? loc('屋上へ着陸', 'ROOFTOP LANDING', 'おくじょうへ ちゃくりく')
        : hi > .6 ? loc('高いゲート', 'HIGH GATE', 'たかい ゲート') : loc('低いゲート', 'LOW GATE', 'ひくい ゲート');
      const rem = Math.max(0, Math.ceil(((leg + 1) * FLIGHT_LEG - c.now) / 1000));
      return {
        note: leg === 2 ? loc('高度計の帯に合わせて着陸', 'Match the landing band', 'おびの たかさに あわせて ちゃくりく')
          : loc('高度計の帯に合わせて通過', 'Match the altitude band', 'おびの たかさに あわせよう'),
        marker, zone: [lo, hi], meter: (leg + clamp(c.now / FLIGHT_LEG - leg)) / 3,
        props: [piece(target, marker >= lo && marker <= hi ? 'good' : 'warn'),
          piece(windUp ? loc('↑ 上昇風', '↑ RISING WIND', '↑ あがる かぜ') : loc('↓ 下降風', '↓ SINKING WIND', '↓ さがる かぜ'), 'cool'),
          piece(n(rem + 's'), rem <= 1 ? 'warn' : 'muted')],
        buttons: [piece(loc('↑ 上がる', '↑ Rise', '↑ あがる'), 'cool'), piece(loc('↓ 下がる', '↓ Lower', '↓ さがる'), 'good')],
      };
    },
    tap(s, i, c) {
      if ((i !== 0 && i !== 1) || c.now - s[5] < FLAP_GAP) return;
      const [seed, level, leg, h, at] = s;
      return [seed, level, leg, clamp(altitude(seed, leg, h, at, c.now) + (i === 0 ? FLY_STEP : -FLY_STEP), .04, .96), c.now, c.now];
    },
    tick(s, c: Clock) {
      let [seed, level, leg, h, at, flapped] = s;
      // Always score the height at the exact gate crossing, not the next paint.
      while (c.now >= (leg + 1) * FLIGHT_LEG) {
        const crossing = (leg + 1) * FLIGHT_LEG;
        const arrived = altitude(seed, leg, h, at, crossing);
        const [lo, hi] = altitudeBand(s, leg);
        if (arrived < lo || arrived > hi) return 'mistake';
        if (++leg >= 3) return 'clear';
        h = arrived;
        at = crossing;
      }
      if (leg !== s[2]) return [seed, level, leg, h, at, flapped];
    },
  },
};

// Original bonus rounds only. Existing chapter decks and educational interludes are not modified.
export const POCKET_MOTION_ROUNDS: readonly { category: Exclude<RushCategory, 'action'>; entry: Entry }[] = [
  { category: 'timing', entry: { chapter: 7, key: 'music/' + bell.id, game: bell } },
  { category: 'planning', entry: { chapter: 8, key: 'roof/' + flight.id, game: flight } },
];
