import { validCharacter, type Character } from './state';
import type { Text } from './content';

/** Standalone island records: the ordinary adventure's save and inventory are never modified. */
export const ONE_BLOCK_KEY = 'learning_rogue_frontier_one_block_v1';
export const CORE = '0,0';
export const RADIUS = 8;
export const MAX_ENERGY = 8;
export const MATERIALS = ['soil', 'wood', 'stone', 'plank', 'seed', 'grain'] as const;
export type Material = typeof MATERIALS[number];
export type Stock = Record<Material, number>;
export type Tile = { surface: 'soil' | 'plank'; fixture?: 'workbench' | 'chest' | 'garden'; readyAt?: number };
export type OneBlock = {
  schema: 'frontier-one-block'; version: 1; id: string; revision: number; character: Character;
  time: number; energy: number; gathers: number; crops: number; stock: Stock; tiles: Record<string, Tile>;
  player: string; facing: number; improvedTool: boolean; studyDay?: number; log: Text;
};
export type IslandAction =
  | { type: 'move'; cell: string }
  | { type: 'lesson'; correct: number }
  | { type: 'gather' | 'rest' | 'eat' | 'make-planks' | 'make-tool' }
  | { type: 'floor'; cell: string; surface: Tile['surface'] }
  | { type: 'fixture'; cell: string; fixture: NonNullable<Tile['fixture']> }
  | { type: 'plant' | 'harvest'; cell: string };

export const MATERIAL_NAMES: Record<Material, Text> = {
  soil: ['土', 'Soil', 'つち'], wood: ['木材', 'Wood', 'もくざい'], stone: ['石材', 'Stone', 'いし'],
  plank: ['板材', 'Boards', 'いたざい'], seed: ['種', 'Seeds', 'たね'], grain: ['穀物', 'Grain', 'こくもつ'],
};
export const FIXTURE_NAMES: Record<NonNullable<Tile['fixture']>, Text> = {
  workbench: ['作業台', 'Workbench', 'さぎょうだい'], chest: ['収納箱', 'Storage chest', 'しゅうのうばこ'],
  garden: ['菜園', 'Garden', 'さいえん'],
};
export const FIXTURE_COST: Record<NonNullable<Tile['fixture']>, Partial<Stock>> = {
  workbench: {wood: 3, stone: 2}, chest: {plank: 2, wood: 1}, garden: {soil: 1, wood: 1},
};
export const TOOL_COST: Partial<Stock> = {wood: 2, stone: 3};
export const coord = (x: number, y: number) => `${x},${y}`;
export const xy = (cell: string) => cell.split(',').map(Number) as [number, number];
export const bounded = (cell: string) => {
  if (typeof cell !== 'string' || !/^-?\d+,-?\d+$/.test(cell)) return false;
  const [x,y] = xy(cell);
  return coord(x,y) === cell && Math.abs(x) <= RADIUS && Math.abs(y) <= RADIUS;
};
// East, south, west, north (matches the four quarter-view walking frames below).
export const neighbors = (cell: string) => {
  const [x,y] = xy(cell);
  return [coord(x+1,y),coord(x,y+1),coord(x-1,y),coord(x,y-1)];
};
export const near = (a: string, b: string) => a === b || neighbors(a).includes(b);
export const hasFixture = (s: OneBlock, fixture: Tile['fixture']) => Object.values(s.tiles).some(tile => tile.fixture === fixture);
export const nearFixture = (s: OneBlock, fixture: Tile['fixture']) => Object.entries(s.tiles).some(([cell,tile]) => tile.fixture === fixture && near(cell,s.player));
export const frontierCells = (s: OneBlock): string[] => [...new Set(Object.keys(s.tiles).flatMap(neighbors))].filter(c => bounded(c) && !s.tiles[c]);
export const canAfford = (s: OneBlock, cost: Partial<Stock>) => MATERIALS.every(key => s.stock[key] >= (cost[key] ?? 0));
export const tileLimit = (s: OneBlock) => hasFixture(s,'workbench') ? (s.crops > 0 ? 289 : 49) : 9;
export const stockLimit = (s: OneBlock) => hasFixture(s,'chest') ? 999 : 60;
export function startOneBlock(character: Character, id: string): OneBlock | null {
  if (!validCharacter(character)) return null;
  return {schema:'frontier-one-block',version:1,id,revision:0,character:structuredClone(character),
    time:8,energy:MAX_ENERGY,gathers:0,crops:0,stock:{soil:0,wood:0,stone:0,plank:0,seed:0,grain:0},
    tiles:{[CORE]:{surface:'soil'}},player:CORE,facing:0,improvedTool:false,
    log:['空に漂う一つの小さな足場。足元の星核を調べよう。','A tiny platform in the sky. Investigate the star core beneath your feet.','そらの ちいさな あしば。ほしの かくを しらべよう。']};
}
const gainTable: readonly Partial<Stock>[] = [
  {soil:2,wood:3}, {soil:2,stone:2}, {soil:2,wood:2,seed:1}, {soil:2,stone:3},
  {soil:2,wood:3,grain:1}, {soil:2,stone:2,seed:1}, {soil:2,wood:2}, {soil:2,stone:2,grain:1},
];
function spend(s: OneBlock, cost: Partial<Stock>) {for (const key of MATERIALS) s.stock[key] -= cost[key] ?? 0;}
function gain(s: OneBlock, amount: Partial<Stock>) {for (const key of MATERIALS) s.stock[key] = Math.min(stockLimit(s),s.stock[key]+(amount[key]??0));}
function clone(s: OneBlock, time = 1, energy = 0) {
  const next = structuredClone(s); next.revision++; next.time+=time; next.energy-=energy; return next;
}
function note(s: OneBlock, text: Text) {s.log=text; return s;}
export function oneBlockTransition(s: OneBlock, a: IslandAction): OneBlock {
  const occupied = Object.keys(s.tiles).length;
  switch (a.type) {
    case 'move': {
      if (!s.tiles[a.cell] || a.cell===s.player || !neighbors(s.player).includes(a.cell) || s.tiles[a.cell].fixture) return s;
      const next=clone(s,0); next.facing=neighbors(s.player).indexOf(a.cell); next.player=a.cell; return next;
    }
    case 'lesson': {
      const day=Math.floor(s.time/24)+1;
      if(!Number.isInteger(a.correct)||a.correct<=0||s.gathers<1||s.studyDay===day)return s;
      const n=clone(s,0);n.studyDay=day;gain(n,{soil:1});
      return note(n,['学習の成果で星核が輝き、土を獲得した！','Your new knowledge resonated with the core and rewarded you with soil!','べんきょうの せいかで つちを てにいれた！']);
    }
    case 'gather': {
      if (!near(s.player,CORE) || s.energy < 1) return s;
      const next=clone(s,1,1); next.gathers++;
      const amount = s.gathers === 0 ? {soil:3,wood:3,stone:2,seed:1,grain:2} : {...gainTable[(s.gathers-1)%gainTable.length]};
      if (s.improvedTool) amount.soil=(amount.soil??0)+1;
      gain(next,amount);
      return note(next,s.gathers===0 ? ['星核から最初の資材を受け取った！土を使って足場を広げよう。','You received the first supplies! Place soil to expand the platform.','はじめの ざいりょうを てにいれた！つちで あしばを ひろげよう。'] : ['星核は新しい資材を生み、再び輝いた。','The star core yielded more materials and shines again.','ほしの かくから ざいりょうが でた。']);
    }
    case 'rest': {
      const n=clone(s,2); n.energy=Math.min(MAX_ENERGY,s.energy+4);
      return note(n,['二時間の休息で体力が戻った。','Two hours of rest restore your energy.','2じかん やすんで たいりょくが もどった。']);
    }
    case 'eat': {
      if(s.energy===MAX_ENERGY||!s.stock.grain)return s;
      const n=clone(s,0);n.stock.grain--;n.energy=Math.min(MAX_ENERGY,s.energy+5);
      return note(n,['穀物を食べて元気になった。','A grain meal restored your energy.','こくもつを たべて げんきに なった。']);
    }
    case 'floor': {
      const material=a.surface==='soil'?'soil':'plank';
      if (!bounded(a.cell)||s.tiles[a.cell]||!neighbors(a.cell).some(c=>s.tiles[c])||!near(s.player,a.cell)||occupied>=tileLimit(s)||!s.stock[material])return s;
      const n=clone(s,1); n.stock[material]--; n.tiles[a.cell]={surface:a.surface};
      return note(n,['足場が一つ広がった！','The island grew by one tile!','あしばが ひとつ ひろがった！']);
    }
    case 'fixture': {
      const tile=s.tiles[a.cell];
      if(a.cell===CORE||!tile||tile.fixture||!neighbors(s.player).includes(a.cell)||!canAfford(s,FIXTURE_COST[a.fixture])||hasFixture(s,a.fixture)&&a.fixture!=='garden')return s;
      if(a.fixture==='workbench'&&occupied<4)return s;
      if(a.fixture!=='workbench'&&!nearFixture(s,'workbench'))return s;
      if(a.fixture==='garden'&&tile.surface!=='soil')return s;
      // Never block the only path back to the renewable core.
      const before=Object.keys(s.tiles).filter(c=>!s.tiles[c].fixture&&c!==a.cell);
      const reached=new Set([CORE]);for(const c of reached)for(const k of neighbors(c))if(before.includes(k))reached.add(k);
      if(reached.size!==before.length||Object.entries(s.tiles).some(([cell,tile])=>tile.fixture&&!neighbors(cell).some(n=>reached.has(n))))return s;
      const n=clone(s,1); spend(n,FIXTURE_COST[a.fixture]); n.tiles[a.cell].fixture=a.fixture;
      return note(n,a.fixture==='workbench'?['作業台が完成。板材や道具づくりが解禁された！','Workbench complete. Boards and tools are unlocked!','さぎょうだい かんせい。いたや どうぐを つくろう！'] : a.fixture==='garden'?['菜園を用意した。種をまいて育てよう。','Garden prepared. Sow a seed to grow food.','さいえんが できた。たねを まこう。'] : ['収納箱を設置した。保管上限が増えた。','Storage expands the material capacity.','しゅうのうばこで たくさん しまえる。']);
    }
    case 'make-planks': {
      if(!nearFixture(s,'workbench')||!s.stock.wood||s.stock.plank+2>stockLimit(s))return s;
      const n=clone(s,1); n.stock.wood--;gain(n,{plank:2});return note(n,['板材を二枚作った。','Crafted two boards.','いたを 2まい つくった。']);
    }
    case 'make-tool': {
      if(!nearFixture(s,'workbench')||s.improvedTool||!canAfford(s,TOOL_COST))return s;
      const n=clone(s,1);spend(n,TOOL_COST);n.improvedTool=true;return note(n,['採取道具を改良した。星核から土を一つ多く得られる。','Improved your gathering tools. The star core yields one extra soil.','どうぐを かいりょうした。つちを ひとつ おおく とれる。']);
    }
    case 'plant': {
      const tile=s.tiles[a.cell];
      if(!tile||tile.fixture!=='garden'||tile.readyAt!==undefined||!near(s.player,a.cell)||!s.stock.seed)return s;
      const n=clone(s,1);n.stock.seed--;n.tiles[a.cell].readyAt=n.time+4;return note(n,['種をまいた。四時間後に収穫できる。','Seed planted. Harvest in four game hours.','たねを まいた。4じかんごに しゅうかくできる。']);
    }
    case 'harvest': {
      const tile=s.tiles[a.cell];
      if(!tile||tile.fixture!=='garden'||tile.readyAt===undefined||tile.readyAt>s.time||!near(s.player,a.cell))return s;
      const n=clone(s,1);delete n.tiles[a.cell].readyAt;gain(n,{grain:3,seed:2});n.crops++;return note(n,s.crops===0?['初収穫！さらに広い島づくりが解禁された。','First harvest! The full island area is now unlocked.','はつしゅうかく！もっと ひろい しまを つくれる。']:['穀物三つと種二つを収穫した。','Harvested three grain and two seeds.','こくもつ3つと たね2つを しゅうかくした。']);
    }
  }
}
export const milestones = (s: OneBlock) => [s.gathers > 0,Object.keys(s.tiles).length>=4,hasFixture(s,'workbench'),hasFixture(s,'chest'),s.crops>0];
export function validOneBlock(value: unknown): value is OneBlock {
  if (!value || typeof value !== 'object') return false;
  const s=value as OneBlock;
  const int=(v:unknown, min=0,max=1_000_000_000) => Number.isSafeInteger(v) && Number(v)>=min&&Number(v)<=max;
  if(s.schema!=='frontier-one-block'||s.version!==1||typeof s.id!=='string'||!s.id.length||s.id.length>128||!validCharacter(s.character)||
    !int(s.revision)||!int(s.time,8)||(s.studyDay!==undefined&&!int(s.studyDay,1,Math.floor(s.time/24)+1))||!int(s.gathers)||!int(s.crops)||!int(s.energy,0,MAX_ENERGY)||!int(s.facing,0,3)||typeof s.improvedTool!=='boolean'||
    !s.tiles||Array.isArray(s.tiles)||!s.tiles[CORE]||s.tiles[CORE].fixture||!s.tiles[s.player]||s.tiles[s.player].fixture||!s.stock||
    !MATERIALS.every(k=>int(s.stock[k],0,999))||!Array.isArray(s.log)||s.log.length<2||s.log.length>3||!s.log.every(t=>typeof t==='string'&&t.length<300)) return false;
  const tiles=Object.entries(s.tiles);
  if(tiles.length>289||tiles.some(([c,t])=>!bounded(c)||!t||!['soil','plank'].includes(t.surface)||
      (t.fixture!==undefined&&!['workbench','chest','garden'].includes(t.fixture))||
      (t.readyAt!==undefined&&(t.fixture!=='garden'||!int(t.readyAt,0,s.time+4)))))return false;
  if(['workbench','chest'].some(f=>tiles.filter(([,t])=>t.fixture===f).length>1))return false;
  if(tiles.length>tileLimit(s)||!MATERIALS.every(k=>s.stock[k]<=stockLimit(s)))return false;
  const reached = new Set([CORE]); for(const c of reached)for(const n of neighbors(c))if(s.tiles[n]&&!s.tiles[n].fixture)reached.add(n);
  return reached.size===tiles.filter(([,t])=>!t.fixture).length&&tiles.every(([c,t])=>!t.fixture||neighbors(c).some(n=>reached.has(n)));
}
export type IslandSave = 'saved'|'changed'|'unavailable';
export function loadOneBlock(): OneBlock|null {
  try {const v=JSON.parse(localStorage.getItem(ONE_BLOCK_KEY)??'null');return validOneBlock(v)?v:null;} catch {return null;}
}
export function saveOneBlock(s:OneBlock, expected: number|null): IslandSave {
  if(!validOneBlock(s))return 'unavailable';
  try {
    const raw=localStorage.getItem(ONE_BLOCK_KEY);
    if(raw!==null){const current=JSON.parse(raw);if(!validOneBlock(current)||current.id!==s.id||current.revision!==expected)return 'changed';}
    else if(expected!==null)return 'changed';
    localStorage.setItem(ONE_BLOCK_KEY,JSON.stringify(s));return 'saved';
  }catch{return 'unavailable';}
}
