import { ALL_RELAYS, roomBit, routeBit, type ChronicleProgress, type RoomId } from './save.ts';
import { AKARI_MEETING, BASEMENT_GATE, CHRONICLE_BODY_HEIGHT, PRISM_GATE, ROOMS, STAR_RELAYS, canUsePassage, type Block, type Point } from './world.ts';
import { makePrism, PRISM_X, stepPrism, strikePrism, type Prism, type PrismStrike } from './boss.ts';
export { ROOMS } from './world.ts';

export const VIEW_WIDTH = 640;
export const VIEW_HEIGHT = 360;
export const PORTRAIT_WIDTH = 420;
export const TICK_RATE = 60;
const HALF_BODY = 9;
const RUN_SPEED = 3.25;
const JUMP_SPEED = -8.7;
const GRAVITY = .50;
export const FULL_HEALTH = 5;

export type Command = 'left' | 'right' | 'jump' | 'attack' | 'dash' | 'interact' | 'swap';
export type Input = {
  direction: -1 | 0 | 1;
  heldJump: boolean;
  jump: boolean;
  attack: boolean;
  dash: boolean;
  interact: boolean;
  swap: boolean;
};
export const neutralInput: Input = {
  direction: 0, heldJump: false, jump: false, attack: false, dash: false, interact: false, swap: false,
};

type Actor = Point & {
  vx: number; vy: number; face: -1 | 1; grounded: boolean; hearts: number;
  coyote: number; jumpBuffer: number; usedLeap: boolean; usedDash: boolean;
  dash: number; attack: number; swingConnected: boolean; invulnerable: number; hurt: number;
};
type Guardian = Point & { kind: 'academy' | 'root'; hp: number; phase: 'watch' | 'charge' | 'lunge' | 'rest'; timer: number; face: -1 | 1; hit: number };
export type Notice = 'leap' | 'memory' | 'locked' | 'saved' | 'defeat' | 'guardian' | 'insight'
  | 'hatchLocked' | 'sluiceLocked' | 'joined' | 'relay' | 'sluice' | 'rootDefeated'
  | 'prismLocked' | 'rootsLocked' | 'prismBroken' | 'prismDefeated' | 'treeMemory';
type Projectile = Point & { vx: number; life: number };

export type Interaction = 'rest' | 'passage' | 'hatch' | 'shortcut' | 'locked' | 'leap' | 'memory'
  | 'recruit' | 'hatchLocked' | 'sluiceLocked' | 'prismLocked' | 'rootsLocked' | 'treeMemory';
type Burst = Point & { kind: 'spark' | 'shatter' | 'hurt' | 'star' | 'swap' | 'guard'; age: number };
export type Game = {
  progress: ChronicleProgress;
  player: Actor;
  guardian: Guardian | null;
  prism: Prism | null;
  star: Projectile | null;
  wave: Projectile | null;
  swapQueued: boolean;
  tick: number;
  camera: number;
  viewWidth: number;
  hitStop: number;
  burst: Burst | null;
  notice: Notice | null;
  noticeTime: number;
  saveNeeded: boolean;
};

const solids = Object.fromEntries(Object.entries(ROOMS).map(([id, room])=>[
  id, [[0, room.floor, room.width, VIEW_HEIGHT-room.floor], ...room.platforms],
])) as Record<RoomId, Block[]>;
const basementClosed: Block[] = [...solids.basement, BASEMENT_GATE];
const cavernClosed: Block[] = [...solids.cavern, PRISM_GATE];
const root = { x: 777, y: 300, hp: 3 };
function guardianAt(progress: ChronicleProgress): Guardian | null {
  if (progress.room === 'basement' && !progress.rootDefeated) {
    return { ...root, kind: 'root', phase: 'watch', timer: 60, face: -1, hit: 0 };
  }
  if (progress.room === 'court' && !progress.cleared) {
    return { x: 765, y: 300, hp: 4, kind: 'academy', phase: 'watch', timer: 70, face: -1, hit: 0 };
  }
  return null;
}
const newActor = (at: Point): Actor => ({
  ...at, vx: 0, vy: 0, face: 1, grounded: true, hearts: FULL_HEALTH, coyote: 7,
  jumpBuffer: 0, usedLeap: false, usedDash: false, dash: 0, attack: 0,
  swingConnected: false, invulnerable: 0, hurt: 0,
});
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const near = (a: Point, b: Point, range: number) => Math.abs(a.x-b.x)<range && Math.abs(a.y-b.y)<42;
const ease = (v: number, final: number, speed: number) => v + clamp(final-v, -speed, speed);

export function createChronicle(progress: ChronicleProgress, viewWidth=VIEW_WIDTH): Game {
  const room=ROOMS[progress.room];
  return {
    progress: { ...progress, visited: progress.visited | roomBit(progress.room) }, player: newActor(room.save),
    guardian: guardianAt(progress), prism: progress.room === 'cavern' && !progress.prismDefeated ? makePrism() : null, star: null, wave: null, swapQueued: false,
    tick: 0, camera: clamp(room.save.x-viewWidth*.43,0,room.width-viewWidth), viewWidth,
    hitStop: 0, burst: null, notice: null, noticeTime: 0, saveNeeded: false,
  };
}

function tell(game: Game, notice: Notice) {
  game.notice=notice;
  game.noticeTime=156;
}

export function studyMemory(game: Game) {
  if (game.progress.studied) return;
  game.progress.studied=true;
  game.player.hearts=FULL_HEALTH;
  game.saveNeeded=true;
  tell(game,'insight');
}

function nearbyPassage(game: Game) {
  return ROOMS[game.progress.room].passages.find(p => near(game.player, p.at, 34));
}

export function interactionAt(game: Game): Interaction | null {
  const { progress, player } = game;
  const room = ROOMS[progress.room];
  if (near(player, room.save, 38)) return 'rest';
  const passage = nearbyPassage(game);
  if (passage) {
    if (passage.requires === 'leap') return canUsePassage(progress, passage) ? 'hatch' : 'hatchLocked';
    if (passage.requires === 'sluice') return canUsePassage(progress, passage) ?
      (passage.link === 'sluice' ? 'shortcut' : 'passage') : 'sluiceLocked';
    if (passage.requires === 'prism' && !canUsePassage(progress, passage)) return 'prismLocked';
    if (passage.requires === 'roots' && !canUsePassage(progress, passage)) return 'rootsLocked';
    return 'passage';
  }
  if (progress.room === 'basement' && !progress.akariJoined && near(player, AKARI_MEETING, 35)) return 'recruit';
  if (room.memory && near(player, room.memory, 31)) {
    if (progress.room === 'hall' && !progress.recovered) return progress.leap ? 'memory' : 'locked';
    if (progress.room === 'court' && !progress.leap) return progress.cleared ? 'leap' : 'locked';
    if (progress.room === 'tree' && !progress.treeMemory) return 'treeMemory';
  }
  return null;
}

function interact(game: Game) {
  const action = interactionAt(game);
  switch (action) {
    case 'rest':
      game.player.hearts = FULL_HEALTH;
      game.saveNeeded = true;
      tell(game, 'saved');
      break;
    case 'passage':
    case 'hatch':
    case 'shortcut': {
      const passage = nearbyPassage(game);
      if (!passage || !canUsePassage(game.progress, passage)) return;
      const next = createChronicle({ ...game.progress, room: passage.to, discovered: game.progress.discovered | routeBit(passage.link) }, game.viewWidth);
      next.player = { ...newActor(passage.spawn), hearts: game.player.hearts, face: game.player.face };
      next.camera = cameraPosition(next);
      Object.assign(game, next, { tick: game.tick, saveNeeded: true });
      break;
    }
    case 'recruit':
      game.progress.akariJoined = true;
      game.saveNeeded = true;
      tell(game, 'joined');
      break;
    case 'leap': game.progress.leap = true; game.saveNeeded = true; tell(game, 'leap'); break;
    case 'memory': game.progress.recovered = true; game.saveNeeded = true; tell(game, 'memory'); break;
    case 'treeMemory': game.progress.treeMemory = true; game.saveNeeded = true; tell(game, 'treeMemory'); break;
    case 'locked':
    case 'hatchLocked':
    case 'sluiceLocked':
    case 'prismLocked':
    case 'rootsLocked':
      tell(game, action);
      break;
  }
}

function currentBlocks(progress: ChronicleProgress) {
  if (progress.room === 'basement' && progress.relays !== ALL_RELAYS) return basementClosed;
  if (progress.room === 'cavern' && !progress.prismDefeated) return cavernClosed;
  return solids[progress.room];
}

function moveActor(p: Actor, progress: ChronicleProgress) {
  const blocks = currentBlocks(progress);
  const room = progress.room;
  const beforeX=p.x;
  p.x=clamp(p.x+p.vx,HALF_BODY,ROOMS[room].width-HALF_BODY);
  for (const [x,y,w,h] of blocks){
    if (p.y<=y || p.y-CHRONICLE_BODY_HEIGHT>=y+h) continue;
    if (p.vx>0 && beforeX+HALF_BODY<=x && p.x+HALF_BODY>x){p.x=x-HALF_BODY;p.vx=0;p.dash=0;}
    if (p.vx<0 && beforeX-HALF_BODY>=x+w && p.x-HALF_BODY<x+w){p.x=x+w+HALF_BODY;p.vx=0;p.dash=0;}
  }
  const beforeY=p.y;
  p.y+=p.vy;
  p.grounded=false;
  for (const [x,y,w,h] of blocks){
    if (p.x+HALF_BODY<=x || p.x-HALF_BODY>=x+w) continue;
    if (p.vy>=0 && beforeY<=y && p.y>=y){p.y=y;p.vy=0;p.grounded=true;}
    else if (p.vy<0 && beforeY-CHRONICLE_BODY_HEIGHT>=y+h && p.y-CHRONICLE_BODY_HEIGHT<=y+h){p.y=y+h+CHRONICLE_BODY_HEIGHT;p.vy=0;}
  }
}

function hitGuardian(game: Game, ranged: boolean) {
  const enemy = game.guardian;
  if (!enemy) return;
  enemy.hp--;
  if (enemy.kind === 'academy' && !ranged) enemy.x = clamp(enemy.x + game.player.face * 10, 540, 855);
  enemy.hit = 10;
  game.burst = { x: enemy.x, y: enemy.y - 30, kind: enemy.hp ? (ranged ? 'star' : 'spark') : 'shatter', age: 0 };
  game.hitStop = ranged ? 2 : 4;
  if (enemy.hp) return;
  game.guardian = null;
  if (enemy.kind === 'root') {
    game.progress.rootDefeated = true;
    tell(game, 'rootDefeated');
  } else {
    game.progress.cleared = true;
    tell(game, 'guardian');
  }
  game.saveNeeded = true;
}

function hurtPlayer(game: Game, direction: number) {
  const p = game.player;
  game.burst = { x: p.x, y: p.y - 15, kind: 'hurt', age: 0 };
  p.hearts--; p.invulnerable = 62; p.hurt = 16; p.dash = 0; p.attack = 0;
  p.vx = direction * 5.6; p.vy = -3.2; game.hitStop = 5;
}

// Check the swept horizontal interval so fast shots still hit narrow lanterns and solid edges.
function crosses(x: number, next: number, at: number, halfWidth: number) {
  return Math.min(x, next) <= at + halfWidth && Math.max(x, next) >= at - halfWidth;
}

function prismHit(game: Game, strike: PrismStrike) {
  if (strike === 'miss') return false;
  game.burst = { x: PRISM_X, y: 257, kind: strike === 'guarded' ? 'guard' : strike === 'defeated' ? 'shatter' : 'star', age: 0 };
  if (strike !== 'guarded') game.hitStop = strike === 'fractured' ? 8 : 3;
  if (strike === 'fractured') tell(game, 'prismBroken');
  if (strike === 'defeated') {
    game.prism = null;
    game.progress.prismDefeated = true;
    game.saveNeeded = true;
    tell(game, 'prismDefeated');
  }
  return true;
}

function fightPrism(game: Game) {
  const prism = game.prism, p = game.player;
  if (!prism) return;
  if (game.progress.hero === 'ronin' && p.attack >= 10 && p.attack <= 15 && !p.swingConnected &&
    prismHit(game, strikePrism(prism, p.x - p.face * 9, p.x + p.face * 48, p.y - 14))) {
    p.swingConnected = true;
    return;
  }
  const hit = stepPrism(prism, p);
  if (hit && !p.invulnerable) hurtPlayer(game, hit);
}

function discoverPassages(game: Game) {
  const { progress, player } = game;
  for (const { link, at } of ROOMS[progress.room].passages) {
    const bit = routeBit(link);
    if ((progress.discovered & bit) || Math.abs(player.x-at.x)>118 || Math.abs(player.y-at.y)>95) continue;
    progress.discovered |= bit;
    game.saveNeeded = true;
  }
}

function advanceStar(game: Game) {
  const star = game.star;
  if (!star) return;
  const next = star.x + star.vx;
  const blocked = currentBlocks(game.progress).some(([x, y, w, h]) =>
    star.y >= y && star.y < y + h && crosses(star.x, next, x + w / 2, w / 2));
  if (--star.life === 0 || blocked || next < 0 || next > ROOMS[game.progress.room].width) {
    game.star = null;
    return;
  }
  if (game.prism && prismHit(game, strikePrism(game.prism, star.x, next, star.y))) {
    game.star = null;
    return;
  }
  const enemy = game.guardian;
  if (enemy && Math.abs(star.y - (enemy.y - 24)) < 23 && crosses(star.x, next, enemy.x, 16)) {
    game.star = null;
    hitGuardian(game, true);
    return;
  }
  if (game.progress.room === 'basement') {
    const relay = STAR_RELAYS.find(relay => !(game.progress.relays & relay.bit)
      && Math.abs(star.y - relay.y) < 15 && crosses(star.x, next, relay.x, 10));
    if (relay) {
      game.progress.relays |= relay.bit;
      game.star = null;
      game.burst = { x: relay.x, y: relay.y, kind: 'star', age: 0 };
      game.saveNeeded = true;
      tell(game, game.progress.relays === ALL_RELAYS ? 'sluice' : 'relay');
      return;
    }
  }
  star.x = next;
}

function advanceWave(game: Game) {
  const wave = game.wave;
  if (!wave) return;
  const p = game.player;
  const next = wave.x + wave.vx;
  if (!p.invulnerable && Math.abs(p.y - wave.y) < 25 && crosses(wave.x, next, p.x, 12)) {
    hurtPlayer(game, Math.sign(wave.vx));
    game.wave = null;
  } else if (--wave.life === 0) {
    game.wave = null;
  } else {
    wave.x = next;
  }
}

function fight(game: Game) {
  const enemy = game.guardian;
  if (!enemy) return;
  const p = game.player, distance = p.x - enemy.x;
  const rooted = enemy.kind === 'root';
  if (game.progress.hero === 'ronin' && p.attack >= 10 && p.attack <= 15 && !p.swingConnected &&
    Math.abs(p.y - enemy.y) < 40 && distance * p.face <= 12 && Math.abs(distance) < 53) {
    p.swingConnected = true;
    hitGuardian(game, false);
    return;
  }
  if (enemy.hit > 0) { enemy.hit--; return; }
  enemy.timer--;
  switch (enemy.phase) {
    case 'watch':
      if (Math.abs(distance) < (rooted ? 194 : 175)) {
        enemy.face = distance < 0 ? -1 : 1;
        if (enemy.timer <= 0) { enemy.phase = 'charge'; enemy.timer = 34; }
      }
      break;
    case 'charge':
      if (enemy.timer === 16) enemy.face = distance < 0 ? -1 : 1;
      if (enemy.timer <= 0) {
        enemy.phase = 'lunge'; enemy.timer = 23;
        if (rooted) game.wave = { x: enemy.x + enemy.face * 19, y: enemy.y - 7, vx: enemy.face * 5.3, life: 37 };
      }
      break;
    case 'lunge':
      if (!rooted) {
        enemy.x = clamp(enemy.x + enemy.face * 4.8, 522, 875);
        if (!p.invulnerable && Math.abs(enemy.x - p.x) < 28 && Math.abs(p.y - enemy.y) < 39) hurtPlayer(game, enemy.face);
      }
      if (enemy.timer <= 0) { enemy.phase = 'rest'; enemy.timer = 43; }
      break;
    case 'rest':
      if (enemy.timer <= 0) { enemy.phase = 'watch'; enemy.timer = 12; }
      break;
  }
}

export function stepChronicle(game: Game, input: Input) {
  if (input.jump) game.player.jumpBuffer=8;
  if (input.swap && game.progress.akariJoined) game.swapQueued = !game.swapQueued;
  if (game.hitStop>0){game.hitStop--;return;}
  game.tick++;
  if(game.burst && ++game.burst.age>30)game.burst=null;
  if(game.noticeTime>0 && --game.noticeTime===0)game.notice=null;
  const p=game.player;
  if(p.invulnerable>0)p.invulnerable--;
  if(p.hurt>0)p.hurt--;
  if (p.attack > 0) p.attack--;
  if (game.swapQueued && !p.hurt && !p.dash && !p.attack) {
    game.progress.hero = game.progress.hero === 'akari' ? 'ronin' : 'akari';
    game.swapQueued = false;
    game.saveNeeded = true;
    game.burst = { x: p.x, y: p.y - 19, kind: 'swap', age: 0 };
  }
  const casting = game.progress.hero === 'akari';
  if (casting && p.attack === 21) {
    game.star = { x: p.x + p.face * 14, y: p.y - 19, vx: p.face * 8, life: 22 };
  }
  if(p.grounded){p.coyote=6;p.usedLeap=false;if (!p.dash)p.usedDash=false;}
  else if(p.coyote>0)p.coyote--;
  if(p.jumpBuffer>0 && !p.hurt && (p.coyote>0 || game.progress.leap&&!p.usedLeap)){
    if(!p.coyote)p.usedLeap=true;
    p.vy=JUMP_SPEED;p.coyote=0;p.jumpBuffer=0;p.grounded=false;p.dash=0;
  }else if(p.jumpBuffer>0)p.jumpBuffer--;
  if(!p.hurt && !p.dash && input.direction)p.face=input.direction;
  if(input.dash && !p.usedDash && !p.dash && !p.hurt){p.dash=11;p.usedDash=true;p.invulnerable=Math.max(p.invulnerable,11);}
  if(input.attack && !p.attack && !p.hurt){p.attack=casting?29:21;p.swingConnected=false;}
  if(p.dash>0){p.vx=p.face*7.4;p.vy=0;p.dash--;}
  else{
    if(!p.hurt)p.vx=ease(p.vx,input.direction*RUN_SPEED,p.grounded?.74:.43);
    if(!input.heldJump && p.vy < -3.5 && !p.hurt)p.vy=-3.5;
    p.vy=Math.min(12,p.vy+GRAVITY);
  }
  // Prevent repeated ground dashes with a single press; landing clears the air use.
  moveActor(p,game.progress);
  advanceStar(game);
  advanceWave(game);
  fight(game);
  fightPrism(game);
  if(!p.hearts){
    Object.assign(game,createChronicle(game.progress,game.viewWidth),{tick:game.tick});
    tell(game,'defeat');
    return;
  }
  discoverPassages(game);
  if(input.interact)interact(game);
  game.camera+=(cameraPosition(game)-game.camera)*.13;
}

function cameraPosition(game: Game) {
  const room=ROOMS[game.progress.room];
  return clamp(game.player.x-game.viewWidth*.43,0,room.width-game.viewWidth);
}

export function setChronicleView(game: Game, width: number) {
  game.viewWidth=width;
  game.camera=cameraPosition(game);
}
