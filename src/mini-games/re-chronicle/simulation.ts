import type { ChronicleProgress, RoomId } from './save';

export const VIEW_WIDTH = 640;
export const VIEW_HEIGHT = 360;
export const PORTRAIT_WIDTH = 420;
export const TICK_RATE = 60;
const HALF_BODY = 9;
const BODY_HEIGHT = 31;
const RUN_SPEED = 3.25;
const JUMP_SPEED = -8.7;
const GRAVITY = .50;
export const FULL_HEALTH = 5;

export type Block = readonly [x: number, y: number, w: number, h: number];
export type Point = { x: number; y: number };
export type Room = {
  width: number;
  floor: number;
  platforms: Block[];
  save: Point;
  portal: Point;
  memory: Point;
  entry: Point;
};
export const ROOMS: Record<RoomId, Room> = {
  hall: {
    width: 1232, floor: 300, save: { x: 132, y: 300 }, portal: { x: 1168, y: 300 },
    memory: { x: 380, y: 166 }, entry: { x: 1096, y: 300 },
    platforms: [[232, 254, 64, 11], [339, 166, 112, 12], [738, 252, 82, 12], [923, 221, 120, 12]],
  },
  court: {
    width: 1072, floor: 300, save: { x: 144, y: 300 }, portal: { x: 68, y: 300 },
    memory: { x: 930, y: 300 }, entry: { x: 145, y: 300 },
    platforms: [[228, 239, 101, 15], [393, 208, 76, 14], [877, 252, 123, 13]],
  },
};

export type Command = 'left' | 'right' | 'jump' | 'attack' | 'dash' | 'interact';
export type Input = {
  direction: -1 | 0 | 1;
  heldJump: boolean;
  jump: boolean;
  attack: boolean;
  dash: boolean;
  interact: boolean;
};
export const neutralInput: Input = {
  direction: 0, heldJump: false, jump: false, attack: false, dash: false, interact: false,
};

type Actor = Point & {
  vx: number; vy: number; face: -1 | 1; grounded: boolean; hearts: number;
  coyote: number; jumpBuffer: number; usedLeap: boolean; usedDash: boolean;
  dash: number; attack: number; swingConnected: boolean; invulnerable: number; hurt: number;
};
type Guardian = Point & { hp: number; phase: 'watch' | 'charge' | 'lunge' | 'rest'; timer: number; face: -1 | 1; hit: number };
export type Notice = 'leap' | 'memory' | 'locked' | 'saved' | 'defeat' | 'guardian' | 'insight';
export type Interaction = 'rest' | 'passage' | 'locked' | 'leap' | 'memory';
type Burst = Point & { kind: 'spark' | 'shatter' | 'hurt'; age: number };
export type Game = {
  progress: ChronicleProgress;
  player: Actor;
  guardian: Guardian | null;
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
const newGuardian = (): Guardian => ({ x: 765, y: 300, hp: 4, phase: 'watch', timer: 70, face: -1, hit: 0 });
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
    progress: { ...progress }, player: newActor(room.save),
    guardian: progress.room==='court' && !progress.cleared ? newGuardian() : null,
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

export function interactionAt(game: Game): Interaction | null {
  const { progress, player }=game;
  const room=ROOMS[progress.room];
  if (near(player,room.save,40)) return 'rest';
  if (near(player,room.portal,37)) return 'passage';
  if (near(player,room.memory,31)){
    if (progress.room==='hall' && !progress.recovered) return progress.leap?'memory':'locked';
    if (progress.room==='court' && !progress.leap) return progress.cleared?'leap':'locked';
  }
  return null;
}

function interact(game: Game) {
  switch (interactionAt(game)){
    case 'rest':
      game.player.hearts=FULL_HEALTH;game.saveNeeded=true;tell(game,'saved');break;
    case 'passage': {
      const room: RoomId = game.progress.room==='hall' ? 'court':'hall';
      const next=createChronicle({ ...game.progress, room },game.viewWidth);
      const x=ROOMS[room].entry.x;
      Object.assign(game,next,{ tick:game.tick, player:newActor(ROOMS[room].entry), camera:clamp(x-game.viewWidth*.43,0,ROOMS[room].width-game.viewWidth), saveNeeded:true });
      break;
    }
    case 'leap': game.progress.leap=true;game.saveNeeded=true;tell(game,'leap');break;
    case 'memory': game.progress.recovered=true;game.saveNeeded=true;tell(game,'memory');break;
    case 'locked': tell(game,'locked');break;
  }
}

function moveActor(p: Actor, room: RoomId) {
  const blocks=solids[room];
  const beforeX=p.x;
  p.x=clamp(p.x+p.vx,HALF_BODY,ROOMS[room].width-HALF_BODY);
  for (const [x,y,w,h] of blocks){
    if (p.y<=y || p.y-BODY_HEIGHT>=y+h) continue;
    if (p.vx>0 && beforeX+HALF_BODY<=x && p.x+HALF_BODY>x){p.x=x-HALF_BODY;p.vx=0;p.dash=0;}
    if (p.vx<0 && beforeX-HALF_BODY>=x+w && p.x-HALF_BODY<x+w){p.x=x+w+HALF_BODY;p.vx=0;p.dash=0;}
  }
  const beforeY=p.y;
  p.y+=p.vy;
  p.grounded=false;
  for (const [x,y,w,h] of blocks){
    if (p.x+HALF_BODY<=x || p.x-HALF_BODY>=x+w) continue;
    if (p.vy>=0 && beforeY<=y && p.y>=y){p.y=y;p.vy=0;p.grounded=true;}
    else if (p.vy<0 && beforeY-BODY_HEIGHT>=y+h && p.y-BODY_HEIGHT<=y+h){p.y=y+h+BODY_HEIGHT;p.vy=0;}
  }
}

function fight(game: Game) {
  const enemy=game.guardian;
  if (!enemy) return;
  const p=game.player, distance=p.x-enemy.x;
  if (p.attack>=10 && p.attack<=15 && !p.swingConnected && Math.abs(p.y-enemy.y)<40 && distance*p.face<=12 && Math.abs(distance)<53){
    p.swingConnected=true;
    enemy.hp--;
    enemy.x=clamp(enemy.x+p.face*10,540,855);
    enemy.hit=10;
    game.burst={x:enemy.x,y:enemy.y-34,kind:enemy.hp?'spark':'shatter',age:0};
    game.hitStop=4;
    if (!enemy.hp){
      game.guardian=null;game.progress.cleared=true;game.saveNeeded=true;tell(game,'guardian');return;
    }
  }
  if (enemy.hit>0){enemy.hit--;return;}
  enemy.timer--;
  switch (enemy.phase){
    case 'watch':
      if (Math.abs(distance)<175){enemy.face=distance<0?-1:1;if(enemy.timer<=0){enemy.phase='charge';enemy.timer=34;}}
      break;
    case 'charge':
      if(enemy.timer===16)enemy.face=distance<0?-1:1;
      if(enemy.timer<=0){enemy.phase='lunge';enemy.timer=23;}
      break;
    case 'lunge':
      enemy.x=clamp(enemy.x+enemy.face*4.8,522,875);
      if(!p.invulnerable && Math.abs(enemy.x-p.x)<28 && Math.abs(p.y-enemy.y)<39){
        game.burst={x:p.x,y:p.y-15,kind:'hurt',age:0};
        p.hearts--;p.invulnerable=62;p.hurt=16;p.dash=0;p.vx=enemy.face*5.6;p.vy=-3.2;game.hitStop=5;
      }
      if(enemy.timer<=0){enemy.phase='rest';enemy.timer=43;}
      break;
    case 'rest':
      if(enemy.timer<=0){enemy.phase='watch';enemy.timer=12;}
      break;
  }
}

export function stepChronicle(game: Game, input: Input) {
  if (input.jump) game.player.jumpBuffer=8;
  if (game.hitStop>0){game.hitStop--;return;}
  game.tick++;
  if(game.burst && ++game.burst.age>30)game.burst=null;
  if(game.noticeTime>0 && --game.noticeTime===0)game.notice=null;
  const p=game.player;
  if(p.invulnerable>0)p.invulnerable--;
  if(p.hurt>0)p.hurt--;
  if(p.attack>0)p.attack--;
  if(p.grounded){p.coyote=6;p.usedLeap=false;if (!p.dash)p.usedDash=false;}
  else if(p.coyote>0)p.coyote--;
  if(p.jumpBuffer>0 && !p.hurt && (p.coyote>0 || game.progress.leap&&!p.usedLeap)){
    if(!p.coyote)p.usedLeap=true;
    p.vy=JUMP_SPEED;p.coyote=0;p.jumpBuffer=0;p.grounded=false;p.dash=0;
  }else if(p.jumpBuffer>0)p.jumpBuffer--;
  if(!p.hurt && !p.dash && input.direction)p.face=input.direction;
  if(input.dash && !p.usedDash && !p.dash && !p.hurt){p.dash=11;p.usedDash=true;p.invulnerable=Math.max(p.invulnerable,11);}
  if(input.attack && !p.attack && !p.hurt){p.attack=21;p.swingConnected=false;}
  if(p.dash>0){p.vx=p.face*7.4;p.vy=0;p.dash--;}
  else{
    if(!p.hurt)p.vx=ease(p.vx,input.direction*RUN_SPEED,p.grounded?.74:.43);
    if(!input.heldJump && p.vy < -3.5 && !p.hurt)p.vy=-3.5;
    p.vy=Math.min(12,p.vy+GRAVITY);
  }
  // Prevent repeated ground dashes with a single press; landing clears the air use.
  moveActor(p,game.progress.room);
  fight(game);
  if(!p.hearts){
    Object.assign(game,createChronicle(game.progress,game.viewWidth),{tick:game.tick});
    tell(game,'defeat');
    return;
  }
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
