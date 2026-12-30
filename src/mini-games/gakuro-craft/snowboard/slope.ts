export const LENGTH = 1920,
  WIDTH = 64;
export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const center = (d: number) => 13 * Math.sin(d * 0.014) + 7 * Math.sin(0.026 * d);
export const split = (d: number) => Math.min(1, Math.max(0, (Math.min(d % 480, 480 - (d % 480)) - 35) / 116));
export const lane = (d: number, i: number) => center(d) + i * 32 * split(d);
export const lanes = (d: number) => [-1, 0, 1].map((i) => lane(d, i));
export function height(x: number, d: number) {
  const f = split(d),
    r = x - center(d),
    edge = Math.max(0, Math.abs(r) - 45);
  return (
    -0.255 * d +
    1.2 * Math.sin(0.046 * d) +
    0.65 * Math.sin(0.088 * d + 0.035 * x) +
    0.52 * Math.cos(0.15 * x) +
    edge * edge * 0.0032 +
    f * f * 4.8 * Math.sin(r * 0.098) ** 2
  );
}
// The host and renderer share obstacle placement, including when joining a remote house.
export function forest(start: number) {
  let seed = (start + 12345) | 0;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const trees: { x: number; d: number; h: number }[] = [];
  for (let j = 0; j < 86; j++) {
    const d = start + rand() * 96,
      x = center(d) + (rand() - 0.5) * 172;
    const dist = Math.min(...lanes(d).map((l) => Math.abs(x - l)));
    if (dist < 11 || Math.abs(x) < 8 || d > LENGTH - 50) continue;
    trees.push({ x, d, h: 3.8 + rand() * 7 });
  }
  return trees;
}
const woods = Array.from({ length: Math.ceil(LENGTH / 96) + 1 }, (_, i) => forest(i * 96));
export const features = Array.from({ length: 4 }, (_, i) => {
  const base = i * 480;
  return [
    { d: base + 68, i: 0, jump: true },
    ...[-1, 0, 1].flatMap((k) =>
      [150, 218, 296, 375].map((off, j) => ({
        d: base + off,
        i: k,
        jump: k === 1 ? j !== 1 : k === 0 ? j === 2 : false,
      })),
    ),
    { d: base + 439, i: 0, jump: false },
  ].map((o) => ({ ...o, x: o.d === 68 ? 0 : lane(o.d, o.i) }));
}).flat();
export type SnowAction = 'jump' | 'spin' | 'flip' | 'grab' | 'pause';
export type SnowCommand = {
  type: 'game_snow';
  key: string;
  steer: number;
  brake: boolean;
  action?: SnowAction;
};
export function spawn() {
  return {
    x: 0,
    d: 0,
    v: 13,
    vx: 0,
    y: 0,
    vy: 0,
    steer: 0,
    brake: false,
    paused: false,
    time: 0,
    inputAt: 0,
    air: 0,
    spin: 0,
    flip: 0,
    grab: 0,
    grabbed: false,
    turns: 0,
    flips: 0,
    points: 0,
    combo: 0,
    best: 0,
    gates: 0,
    jumps: 0,
    landings: 0,
    crashes: 0,
    falls: 0,
    flash: '',
    award: 0,
    until: 0,
    boost: 0,
    lastTrick: '',
    lastJump: -1,
  };
}
export type Run = ReturnType<typeof spawn>;
export function control(s: Run, c: SnowCommand) {
  if (!Number.isFinite(c.steer) || typeof c.brake !== 'boolean') return;
  if (c.action === 'pause') {
    s.paused = !s.paused;
    s.steer = 0;
    s.brake = false;
    return;
  }
  if (s.paused) return;
  s.steer = clamp(c.steer, -1, 1);
  s.brake = c.brake;
  s.inputAt = s.time;
  if (c.action === 'jump' && !s.air && s.time - s.lastJump > 0.3) launch(s, 6.6);
  if (!s.air) return;
  if (c.action === 'spin' && !s.spin) {
    s.spin = 0.54;
    s.lastTrick = '360';
  }
  if (c.action === 'flip' && !s.flip) {
    s.flip = 0.79;
    s.lastTrick = 'FLIP';
  }
  if (c.action === 'grab' && !s.grab && !s.grabbed) {
    s.grab = 0.42;
    s.grabbed = true;
    s.lastTrick = 'GRAB';
  }
}
function launch(s: Run, force: number) {
  s.vy = force;
  s.air = 0.001;
  s.lastJump = s.time;
  s.jumps++;
}
function award(s: Run, label: string, n: number) {
  s.flash = label;
  s.award = Math.round(n);
  s.points += s.award;
  s.until = s.time + 1.12;
}
export function advance(s: Run, dt: number) {
  if (s.paused || s.d >= LENGTH) return;
  for (let left = Math.min(dt, 0.3); left > 0 && s.d < LENGTH; left -= 1 / 90) {
    const t = Math.min(1 / 90, left),
      old = s.d;
    s.time += t;
    if (s.time - s.inputAt > 0.6) {
      s.steer = 0;
      s.brake = false;
    }
    const speed = s.brake ? 8 : s.boost > s.time ? 36 : 26;
    s.v += (speed - s.v) * (1 - Math.exp(-t * (s.brake ? 3 : 1.12)));
    s.vx += (s.steer * s.v * 0.81 - s.vx) * (1 - Math.exp(-t * (s.air ? 1.85 : 6)));
    s.x += s.vx * t;
    s.d = Math.min(LENGTH, s.d + t * Math.sqrt(Math.max(36, s.v * s.v - s.vx * s.vx)));
    for (const tree of woods[Math.floor(s.d / 96)]) {
      if (tree.d > old && tree.d <= s.d && Math.abs(s.x - tree.x) < 0.85 && s.y < tree.h) {
        s.v = Math.max(6, s.v * 0.43);
        s.vx = s.x > tree.x ? 6 : -6;
        s.combo = s.boost = 0;
        s.crashes++;
        award(s, 'BRAKE', 0);
      }
    }
    const edge = s.x - center(s.d);
    if (Math.abs(edge) > WIDTH) {
      s.x = center(s.d) + Math.sign(edge) * WIDTH;
      s.vx *= 0.4;
      s.v = Math.max(9, s.v - t * 20);
    }
    for (const f of features) {
      if (old >= f.d || s.d < f.d || Math.abs(f.x - s.x) > 6) continue;
      if (f.jump) {
        if (s.y < 2) {
          launch(s, 10.6);
          s.y = 2;
        }
      } else if (s.y < 4) {
        s.gates++;
        s.boost = s.time + 2.2;
        award(s, 'BOOST', 180);
      }
    }
    if (!s.air) continue;
    s.air += t;
    s.vy -= 13 * t;
    s.y += s.vy * t;
    if (s.spin > 0 && (s.spin = Math.max(0, s.spin - t)) === 0) s.turns++;
    if (s.flip > 0 && (s.flip = Math.max(0, s.flip - t)) === 0) s.flips++;
    s.grab = Math.max(0, s.grab - t);
    if (s.y <= 0 || s.d >= LENGTH) {
      const fall = s.spin > 0.001 || s.flip > 0.001;
      if (fall) {
        s.falls++;
        s.crashes++;
        s.combo = 0;
        s.v *= 0.45;
        s.boost = 0;
        award(s, 'WIPEOUT', 0);
      } else {
        const tricks = s.turns + s.flips + Number(s.grabbed);
        s.combo = tricks ? Math.min(5, s.combo + 1) : 0;
        s.best = Math.max(s.best, s.combo);
        const tags = [
          s.turns ? s.turns * 360 + '°' : '',
          s.flips ? (s.flips > 1 ? 'DOUBLE FLIP' : 'FLIP') : '',
          s.grabbed ? 'GRAB' : '',
        ].filter(Boolean);
        award(
          s,
          tags.join(' + ') || 'AIR',
          (s.air * 70 + 260 * s.turns + 480 * s.flips + 145 * Number(s.grabbed)) * Math.max(1, s.combo),
        );
        if (tricks) s.boost = s.time + 1.3;
      }
      s.y = s.vy = s.air = s.turns = s.flips = s.spin = s.flip = s.grab = 0;
      s.grabbed = false;
      s.lastTrick = '';
      s.landings++;
    }
  }
  if (s.d >= LENGTH) s.points += Math.round(Math.max(0, 125 - s.time) * 40);
}
