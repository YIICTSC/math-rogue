import type { Entry } from '../catalog';
import { loc, n, piece, type Local, type Mechanic, type Original, type Piece, type State } from '../originals/model';
import type { RushCategory } from '../rushRotation';
import type { PocketCampaignPack } from './campaignModel';

const size = 9;
const bits = (cells: readonly number[]) => cells.reduce((mask, i) => mask | 1 << i, 0);
const has = (mask: number, i: number) => (mask & 1 << i) !== 0;
const count = (mask: number) => { let sum = 0; for (; mask; mask &= mask - 1) sum++; return sum; };
const adjacent = (a: number,b: number) => Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;

type WaxPlan = { floors: readonly number[]; start: number; exit: number; tags: readonly number[]; stations: readonly number[] };
const waxPlans: readonly WaxPlan[] = [
  { floors: [0,2,3,1,1,1,3,1,0], start: 6, exit: 2, tags: [4], stations: [] },
  { floors: [0,1,0,3,2,3,0,0,0], start: 3, exit: 5, tags: [1], stations: [] },
  { floors: [0,1,0,3,2,3,0,1,0], start: 3, exit: 5, tags: [1,7], stations: [7] },
  { floors: [3,1,1,2,0,2,1,1,3], start: 0, exit: 8, tags: [2,6], stations: [3] },
  { floors: [0,1,0,3,1,3,0,1,0], start: 3, exit: 5, tags: [1,7], stations: [1,7] },
  { floors: [3,1,0,2,1,1,1,1,3], start: 0, exit: 8, tags: [1,5,6], stations: [3,7] },
];
const orient = (p: number, turn: number) => {
  const x = p % 3, y = Math.floor(p / 3);
  return turn === 1 ? x * 3 + 2 - y : turn === 2 ? 8 - p : turn === 3 ? (2 - x) * 3 + y : p;
};
const floor = (packed: number, i: number) => (packed >>> (i * 2)) & 3;
const replaceFloor = (packed: number, i: number, value: number) => (packed & ~(3 << (i * 2))) | (value << (i * 2));
function waxMechanic(p: WaxPlan, replay = false): Mechanic {
  const maps = Array.from({ length: replay ? 4 : 1 }, (_, turn) => {
    const goals = p.tags.map(i => orient(i, turn));
    const repairs = p.stations.map(i => orient(i, turn));
    return { start: orient(p.start, turn), exit: orient(p.exit, turn), goals: bits(goals), repairs,
      initial: p.floors.reduce((pack, v, index) => replaceFloor(pack, orient(index, turn), v), 0) };
  });
  // Map rotation, robot cell, tagged piles, used repair stations, packed floor lives.
  const init = (turn: number) => [turn, maps[turn].start, 0, 0, maps[turn].initial];
  const finished = (s: State) => s[1] === maps[s[0]].exit && s[2] === maps[s[0]].goals;
  return {
    layout: 'grid', columns: 3, direct: true, initial: init(0), initialFor: seed => init((seed >>> 3) % maps.length),
    display(s) {
      const [variant, pos, found, used, packed] = s, map = maps[variant], done = finished(s);
      return {
        note: done ? loc('片づけ終了！', 'Workshop tidy!', 'かたづけ おわり！')
          : loc('1は離れると消える。札を集めて出口へ。', 'A 1 breaks when left. Collect tags, then exit.', '1は はなれると きえる。ふだを あつめて でぐちへ。'),
        meter: (count(found) + Number(done)) / (count(map.goals) + 1),
        props: [piece(loc('札 ' + count(found) + '/' + count(map.goals), 'Tags ' + count(found) + '/' + count(map.goals), 'ふだ ' + count(found) + '/' + count(map.goals)), 'good'),
          ...(map.repairs.length ? [piece(loc('＋ 周りの床を直す', '+ repairs adjacent tiles', '＋ まわりの ゆかを なおす'), 'cool')] : [])],
        buttons: Array.from({ length: size }, (_, i): Piece => {
          const dur = floor(packed, i), available = dur > 0 && adjacent(i, pos);
          const here = i === pos, goal = has(map.goals, i) && !has(found, i);
          const restore = map.repairs.includes(i) && !has(used, i);
          const icon = here ? '●' : !dur ? '×' : goal && restore ? '★+' : goal ? '★' : restore ? '＋' : i === map.exit ? '◎' : '';
          const tag = !dur ? '' : dur === 3 ? '∞' : String(dur);
          const label = here ? loc('● ' + tag, '● ' + tag, '● ' + tag) : n([icon,tag].filter(Boolean).join(' '));
          return { text: label, mark: here ? 'cool' : available ? dur === 1 ? 'warn' : 'good' : 'muted',
            disabled: done || !available };
        }),
      };
    },
    tap(s, i) {
      const [variant, pos, found, used, packed] = s, map = maps[variant];
      if (i < 0 || i >= size || !adjacent(pos,i) || !floor(packed,i) || finished(s)) return;
      const old = floor(packed,pos);
      let next = old < 3 ? replaceFloor(packed,pos,old-1) : packed, repairs = used;
      if (map.repairs.includes(i) && !has(used,i)) {
        for (let tile = 0; tile < size; tile++)
          if (adjacent(i,tile)) next = replaceFloor(next,tile,floor(map.initial,tile));
        repairs |= 1 << i;
      }
      return [variant,i,found | (map.goals & 1 << i),repairs,next];
    },
    result(s) {
      if (finished(s)) return 'clear';
      if (!Array.from({length: size},(_,i)=>i).some(i=>adjacent(s[1],i)&&floor(s[4],i))) return 'mistake';
    },
  };
}
const wax: Original = {
  id: 'pocket-wax-tracks', title: loc('ワックス便の足あと','Wax-Track Sorter','ワックスびんの あしあと'),
  cue: loc('床を残し、札を集めて◎へ。','Keep the floor, get tags, reach ◎.','ゆかを のこし、ふだを あつめて ◎へ。'),
  genre: 'strategy', icon: 'slime', seconds: 10, mechanic: waxMechanic(waxPlans[0], true),
};

type Point = readonly [number,number];
type Cushion = { shape: readonly Point[]; pin?: number; label: Local };
type CasePlan = { slots: readonly number[]; pieces: readonly Cushion[]; startTurn?: number; turns?: readonly number[] };
const elbow: readonly Point[] = [[0,0],[1,0],[0,1]];
const rail: readonly Point[] = [[0,0],[1,0],[2,0]];
const pair: readonly Point[] = [[0,0],[1,0]];
const peg: readonly Point[] = [[0,0]];
const fold: readonly Point[] = [[1,0],[0,1],[1,1],[0,2]];
const railHook: readonly Point[] = [[0,0],[1,0],[2,0],[2,1]];
const pad: readonly Point[] = [[0,0],[1,0],[0,1],[1,1]];
const pieceOf = (shape: readonly Point[], label: Local, pin?: number): Cushion => ({shape,label,pin});
const pieceElbow = (pin?: number) => pieceOf(elbow,loc('かぎ形','ELBOW','かぎがた'),pin);
const pieceRail = (pin?: number) => pieceOf(rail,loc('長いクッション','RAIL','ながい おさえ'),pin);
const pieceSmall = (pin?: number) => pieceOf(pair,loc('小クッション','SHORT PAD','ちいさい おさえ'),pin);
const piecePeg = (pin?: number) => pieceOf(peg,loc('留め具','PEG','とめぐ'),pin);
const pieceFold = (pin?: number) => pieceOf(fold,loc('段のある形','ZIGZAG','だんの かたち'),pin);
const cases: readonly CasePlan[] = [
  { slots:[0,1,2,3,4,5], pieces:[pieceElbow(),pieceElbow()] },
  { slots:[0,1,2,3,4,5,6], pieces:[pieceRail(),pieceElbow(),piecePeg()] },
  { slots:[0,2,3,4,5,6,7], pieces:[pieceFold(),pieceRail()], startTurn:1 },
  { slots:[0,1,2,3,4,5,6,7], pieces:[pieceSmall(6),pieceElbow(1),pieceElbow(5)] },
  { slots:[0,1,2,3,4,5,6,7], pieces:[pieceOf(railHook,loc('折れた長クッション','HOOK RAIL','おれた ながい おさえ'),2),pieceOf(pad,loc('四角クッション','SQUARE PAD','しかくい おさえ'),7)],startTurn:1 },
  { slots:[0,1,2,3,4,5,6,7], pieces:[pieceFold(7),pieceElbow(1),piecePeg(6)], turns:[1,1,0] },
];
function turnShape(shape: readonly Point[], rotations: number) {
  const points = shape.map(([x,y]): Point => {
    if (rotations === 1) return [-y,x];
    if (rotations === 2) return [-x,-y];
    if (rotations === 3) return [y,-x];
    return [x,y];
  });
  const minX = Math.min(...points.map(p=>p[0])), minY = Math.min(...points.map(p=>p[1]));
  return points.map(([x,y]): Point => [x-minX,y-minY]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
}
function shapeSketch(shape: readonly Point[]) {
  const width = Math.max(...shape.map(p=>p[0])) + 1, height = Math.max(...shape.map(p=>p[1])) + 1;
  return Array.from({length:height},(_,y)=>Array.from({length:width},(_,x)=> shape.some(p=>p[0]===x&&p[1]===y)?'■':'·').join('')).join('/');
}
function putShape(shape: readonly Point[], i: number) {
  // Anchor to the first occupied cell, never a hole in the bounding box.
  const x = i % 3 - shape[0][0], y = Math.floor(i / 3) - shape[0][1];
  if (shape.some(([dx,dy])=>x+dx<0||x+dx>2||y+dy<0||y+dy>2)) return 0;
  return bits(shape.map(([dx,dy])=>3*(y+dy)+x+dx));
}
function packMechanic(setup: CasePlan, replay = false): Mechanic {
  const filled = bits(setup.slots), outlines = setup.pieces.map(p=>Array.from({ length: 4 },(_,turn)=>turnShape(p.shape,turn)));
  // Orientation followed by the mask of each already seated cushion, in seating order.
  const turnAt = (index: number) => setup.turns?.[index] ?? (index===0 ? setup.startTurn ?? 0 : 0);
  const start = turnAt(0), won = (s: State) => s.length === setup.pieces.length+1;
  const occupied = (s: State) => s.slice(1).reduce((mask,v)=>mask|v,0);
  const fitted = (s: State, cell: number) => {
    const index = s.length-1, cushion = setup.pieces[index];
    if (!cushion) return 0;
    const mask = putShape(outlines[index][s[0]],cell);
    return !mask || mask & ~filled || mask & occupied(s) || cushion.pin!==undefined && !has(mask,cushion.pin) ? 0 : mask;
  };
  return {
    layout: 'grid', columns: 3, direct: true,
    initial: [start], initialFor: seed => [replay ? (seed>>>2) & 3 : start],
    display(s) {
      const done = won(s), index = s.length - 1, cushion = setup.pieces[index], previous = s[s.length-1];
      const sketch = done ? '' : shapeSketch(outlines[index][s[0]]);
      const piecesIn = s.slice(1);
      return {
        note: done ? loc('楽器のケースが閉じた！','Case closed!','がっきの ケースが しまった！')
          : loc('○に置く。↻で回す。直前の部品は押すと戻せる。','Place on ○, use ↻ to turn. Tap last piece to lift.','○に おく。↻で まわす。さいごの ぶひんは おすと もどる。'),
        meter: index / setup.pieces.length,
        props: [piece(n(index + '/' + setup.pieces.length), 'good'), ...(cushion ? [
          piece(loc(cushion.label[0] + ' ' + sketch,cushion.label[1] + ' ' + sketch,cushion.label[2] + ' ' + sketch),'cool'),
          ...(cushion.pin === undefined ? [] : [piece(loc('◇に重ねる','Cover ◇','◇に かさねる'),'warn')]),
        ] : [])],
        buttons: Array.from({ length: size },(_,i): Piece => {
          if (i===8) return { text: loc('↻ 回す','↻ Turn','↻ まわす'), mark:'cool',disabled:done };
          const one = piecesIn.findIndex(mask=>has(mask,i)), valid = fitted(s,i), pin = cushion?.pin===i;
          const lift = !done && index>0 && has(previous,i);
          return { text: !has(filled,i) ? n('×') : one>=0 ? n((lift?'↶ ':'■ ')+(one+1))
            : n(pin ? valid?'○◇':'◇' : valid?'○':'·'),
            mark: valid?'good':lift?'cool':pin?'warn':'muted', disabled:done || (!lift && !valid) };
        }),
      };
    },
    tap(s,i) {
      if(won(s)||i<0||i>=size)return;
      const index = s.length - 1;
      if(i===8)return [(s[0]+1)%4,...s.slice(1)];
      if(index>0 && has(s[index],i))return [turnAt(index-1),...s.slice(1,-1)];
      const mask = fitted(s,i);
      if(mask)return [turnAt(index+1),...s.slice(1),mask];
    },
    result: s => won(s) ? 'clear' : undefined,
  };
}
const packing: Original = {
  id:'pocket-orchestra-case',title:loc('楽器ケースのしごと','Orchestra Caseworks','がっきケースの しごと'),
  cue:loc('ケースを満たそう。↻で回して、○へ置く。','Fill the case. ↻ turns; ○ fits.','ケースを うめる。↻で まわす、○に おく。'),
  genre:'craft',icon:'drumstick',seconds:11,mechanic:packMechanic(cases[0],true),
};
const level = (title: Local,summary: Local, mechanic: Mechanic,seconds:number) => ({
  title,summary,seed:0,configure:(entry:Entry):Entry=>({...entry,game:{...entry.game,mechanic,seconds}}),
});
const waxStage = (i:number,title:Local,summary:Local) => level(title,summary,waxMechanic(waxPlans[i]),18+4*i);
const caseStage = (i:number,title:Local,summary:Local) => level(title,summary,packMechanic(cases[i]),18+4*i);

export const POCKET_FLOOR_PACKING_ROUNDS: readonly { category: Exclude<RushCategory,'action'>; entry: Entry }[]=[
  {category:'planning',entry:{ key:'lab/'+wax.id,chapter:5,game:wax }},
  {category:'planning',entry:{ key:'music/'+packing.id,chapter:7,game:packing }},
];
export const POCKET_FLOOR_PACKING_CAMPAIGNS: PocketCampaignPack = {
  'lab/pocket-wax-tracks':{stages:[
    {title:loc('作業台のおつかい','Workshop Errand','さぎょうだいの おつかい'),summary:loc('ラッシュと同じ。床を残して札を1枚集める。','The Rush floor: collect one tag, then dock.','ラッシュと おなじ。ゆかを のこし ふだ 1まい。'),seed:0},
    waxStage(1,loc('曲がり角を二度','Twice at the Junction','まがりかどを にど'),loc('2回使える床で折り返し、出口に戻る。','Use a two-trip tile to turn back safely.','2かい つかえる ゆかで おりかえす。')),
    waxStage(2,loc('となりの補修','Nearby Repair','となりの ほしゅう'),loc('＋は一回だけ。補修で中央の床をもう一度使える。','A station repairs neighbors once. Time your visit.','＋は 1かい。まんなかの ゆかを なおす。')),
    waxStage(3,loc('倉庫の外まわり','Warehouse Perimeter','そうこの そとまわり'),loc('中央を通れない。二つの札を取る方向を考える。','The center is closed. Plan which side first.','まんなかは とおれない。どちらから まわる？')),
    waxStage(4,loc('ひび割れ作業室','Cracked Workshop','ひびわれ さぎょうしつ'),loc('中央は1回しか使えない。2つの補修を使って戻る。','A one-trip junction needs both repair stations.','まんなかは 1かい。＋を ふたつ つかう。')),
    waxStage(5,loc('最後の札を届けて','Final Sorting Shift','さいごの ふだを とどけて'),loc('3枚を集め、札の置き場から最後のドックまでつなぐ。','Collect all three tags and reach the final dock.','ふだを 3まい。さいごの ドックへ。')),
  ]},
  'music/pocket-orchestra-case':{stages:[
    {title:loc('合奏前の小箱','Rehearsal Case','がっそうまえの こばこ'),summary:loc('ラッシュと同じ。かぎ形を2つぴたりとしまう。','The Rush case: seat both elbow pads.','ラッシュと おなじ。かぎがたを 2つ。'),seed:0},
    caseStage(1,loc('ベルの長箱','Bellrail Case','ベルの ながばこ'),loc('長い材を先に収め、残った隅には留め具を。','Fit the long rail, then seat the small peg.','ながい おさえから。すみに とめぐ。')),
    caseStage(2,loc('仕切りのある箱','Partition Case','しきりの ある はこ'),loc('仕切りを越えないよう、段のあるクッションを回す。','Rotate the zigzag around the divider.','しきりを よけて だんの かたちを まわす。')),
    caseStage(3,loc('三つの留め座','Triple Mounts','みっつの とめざ'),loc('それぞれの材が◇に重なるように組む。','Each insert must cover its own ◇ mount.','それぞれの おさえを ◇に かさねる。')),
    caseStage(4,loc('コーナーをつつむ','Corner Wrap','コーナーを つつむ'),loc('折れた長材と四角。留め座を守って隙間なく。','Nest the hooked rail and square around their mounts.','おれた おさえと しかくを ぴったり。')),
    caseStage(5,loc('演奏会の最終便','Concert Closing Case','えんそうかい さいしゅうびん'),loc('形も留め座も違う3部品。全部収めて蓋を閉める。','Fit three shapes to their mounts and close the final case.','3つを ◇に あわせ、さいごの ふたを しめる。')),
  ]},
};
