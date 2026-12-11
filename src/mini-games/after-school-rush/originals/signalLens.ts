import { loc, piece, type Clock, type Local, type Mechanic, type State } from './model';

const COUNT = 2;
const [SEED, TIER, STAGE, PRESSED, REASON] = [0, 1, 2, 3, 4] as const;
const EARLY = 1, WRONG = 2, OMITTED = 3;
const glyph = (triangle: boolean) => triangle ? '▲' : '●';
const initial = (seed: number, level: number): State => [seed >>> 0, level >= 3 ? 2 : level >= 2 ? 1 : 0, 0, 0, 0];

export function signalLensWindow(state: State) {
  const tier = state[TIER], round = state[STAGE], reverse = tier === 2;
  const start = 1350 + round * 2050, end = start + 1250;
  const triangle = !!((state[SEED] >>> 2) & 1) !== !!(round % 2);
  return { start, end, reverse, triangle, requiresPress: triangle === reverse, preview: tier !== 0 };
}

function scene(state: State, time: Clock) {
  const s = signalLensWindow(state);
  const { now } = time;
  const error = state[REASON];
  const rule = s.reverse
    ? loc('逆ルール　▲ で押す ／ ● では待つ', 'Reverse rule: press on ▲, wait on ●', 'ぎゃくルール　▲ で おす ／ ● では まつ')
    : loc('● で押す ／ ▲ では待つ', 'Press on ●, wait on ▲', '● で おす ／ ▲ では まつ');
  let signal: Local;
  if (error === EARLY) signal = loc('早押し！ 本番の合図を待とう', 'Too early! Wait for the signal', 'はやおし！ ほんばんの あいずを まとう');
  else if (error === WRONG) signal = loc('この形は押さずに待つ合図', 'That shape means wait', 'この かたちは おさずに まつ あいず');
  else if (error === OMITTED) signal = loc('押す合図を見送った', 'That signal needed a press', 'おす あいずを みおくった');
  else if (state[STAGE] === COUNT) signal = loc('2つの合図をクリア！', 'Both signals cleared!', '2つの あいずを クリア！');
  else if (now >= s.start && state[PRESSED]) signal = loc('✓ 受付済み', '✓ Press recorded', '✓ うけつけたよ');
  else if (now >= s.start) signal = loc(`本番 ${glyph(s.triangle)}`, `Signal ${glyph(s.triangle)}`, `ほんばん ${glyph(s.triangle)}`);
  else if (s.preview && now >= s.start - 620 && now < s.start - 230)
    signal = loc(`予告 ${glyph(!s.triangle)} · まだ押さない`, `Preview ${glyph(!s.triangle)} · not yet`, `よこく ${glyph(!s.triangle)} · まだ おさない`);
  else signal = loc('合図を待つ…', 'Wait for the signal…', 'あいずを まつ…');
  return {
    note: rule,
    props: [piece(signal, error ? 'warn' : now >= s.start ? 'good' : 'muted')],
    buttons: [piece(loc('押す', 'Press', 'おす'), undefined, Boolean(state[PRESSED] || error || state[STAGE] === COUNT))],
    meter: state[STAGE] / COUNT,
  };
}

/** Each round contains one go and one no-go signal. A held key is not a new press. */
export const signalLensMechanic: Mechanic = {
  layout: 'machine', initial: initial(0, 0), initialFor: initial, display: scene,
  tick(state, { now }) {
    if (state[REASON] || state[STAGE] === COUNT) return;
    let next = state;
    while (next[STAGE] < COUNT) {
      const s = signalLensWindow(next);
      if (now < s.end) break;
      if (s.requiresPress && !next[PRESSED]) return [next[SEED], next[TIER], next[STAGE], 0, OMITTED];
      next = [next[SEED], next[TIER], next[STAGE] + 1, 0, 0];
    }
    return next === state ? undefined : next;
  },
  tap(state, index, { now }) {
    if (index !== 0 || state[PRESSED] || state[REASON] || state[STAGE] === COUNT) return;
    const s = signalLensWindow(state);
    if (now >= s.end) return;
    return [state[SEED], state[TIER], state[STAGE], +(now >= s.start && s.requiresPress),
      now < s.start ? EARLY : s.requiresPress ? 0 : WRONG];
  },
  result: state => state[REASON] ? 'mistake' : state[STAGE] === COUNT ? 'clear' : undefined,
};
