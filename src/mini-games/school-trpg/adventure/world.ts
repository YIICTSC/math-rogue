import {
  BIOMES,
  BIOME_IDS,
  RESIDENT_ROLE_IDS,
  type Biome,
  type Good,
  type ResidentRole,
  type Text,
} from './content';

export const ACADEMY_WORLD = 'bellreach';
export type Address = { world: string; x: number; y: number };
export type Point = Pick<Address, 'x' | 'y'>;
export const addressKey = ({ world, x, y }: Address) => JSON.stringify([world, x, y]);
export const pointKey = ({ x, y }: Point) => x + ',' + y;
export const STEPS: readonly Point[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];
export const DIRECTIONS: readonly Text[] = [
  ['北', 'North', 'きた'],
  ['東', 'East', 'ひがし'],
  ['南', 'South', 'みなみ'],
  ['西', 'West', 'にし'],
];
export const atOffset = <T extends Point>(point: T, direction: number): T => ({
  ...point,
  x: point.x + STEPS[direction].x,
  y: point.y + STEPS[direction].y,
});
export const samePoint = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
export const sameAddress = (a: Address, b: Address) => samePoint(a, b) && a.world === b.world;

export function hash(value: string) {
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) seed = Math.imul(seed ^ value.charCodeAt(i), 16777619);
  return seed >>> 0;
}
export const choice = <T>(values: readonly T[], key: string): T =>
  values[hash(key) % values.length];

const CORE: Record<string, { name: Text; biome: Biome; lead: Text; landmark: Text }> = {
  '0,0': {
    name: ['鐘灯学園街', 'Bellwick Academy', 'しょうとうがくえんがい'],
    biome: 'academy',
    lead: [
      '夕方の鐘が鳴ると、机を片付けた生徒たちがそれぞれの行き先へ散っていく。',
      'When the evening bell sounds, students close their books and scatter toward roads of their own.',
    ],
    landmark: ['川辺の大鐘楼', 'Great River Belltower'],
  },
  '-1,0': {
    name: ['木影の里', 'Canopy Hollow', 'こかげのさと'],
    biome: 'grove',
    lead: [
      '木橋の隙間から、屋根の上で干された薬草が見える。',
      'Through the footbridge rails you can see herbs drying on the roofs below.',
    ],
    landmark: ['樹齢千年の橋', 'Thousand-Year Bridge'],
  },
  '1,0': {
    name: ['水鏡港', 'Mirrorharbor', 'みかがみこう'],
    biome: 'coast',
    lead: [
      '満ち潮に合わせて、市場の屋台も一緒に浮かび上がる。',
      'Market stalls rise gently with the incoming tide.',
    ],
    landmark: ['二つの灯台', 'Twin Lights'],
  },
  '0,-1': {
    name: ['雪鈴峠', 'Snowbell Pass', 'ゆきすずとうげ'],
    biome: 'alpine',
    lead: [
      '雪の底に沈む鈴が、峠を渡る旅人の足音に応える。',
      'Bells buried in snow answer the footfalls of travelers crossing the pass.',
    ],
    landmark: ['青氷の洞門', 'Blue Ice Arch'],
  },
  '0,1': {
    name: ['朱炉谷', 'Emberfurnace', 'しゅろだに'],
    biome: 'ember',
    lead: [
      '夕方になると、鍛冶場の火が対岸の窓に映る。',
      'In the evening, forge fires are reflected in windows across the ravine.',
    ],
    landmark: ['風を測る風車群', 'Windwatch Mills'],
  },
  '1,-1': {
    name: ['星架けの島', 'Starbridge Isle', 'ほしかけのしま'],
    biome: 'sky',
    lead: [
      '浮橋を渡りきるたび、眼下に別の町の灯りが見える。',
      'Each floating bridge reveals the lights of another distant town below.',
    ],
    landmark: ['真鍮の天文環', 'Brass Armillary'],
  },
};

const PLACE_PREFIX: Text[] = [
  ['夕凪', 'Stillwater'],
  ['真白', 'Whitesong'],
  ['遠鐘', 'Farbell'],
  ['黒曜', 'Obsidian'],
  ['霞芽', 'Mistbloom'],
  ['銀雨', 'Silverrain'],
  ['陽影', 'Sunshade'],
  ['緑笛', 'Greenwhistle'],
  ['灯夜', 'Lanternnight'],
  ['青帆', 'Bluesail'],
  ['白炎', 'Whiteflame'],
  ['風紋', 'Windmark'],
  ['星巡', 'Starwheel'],
  ['春暁', 'Springdawn'],
  ['月光', 'Moonbeam'],
  ['笙響', 'Reedcall'],
  ['蜜色', 'Honeygold'],
  ['群青', 'Ultramarine'],
  ['霜文', 'Frostscript'],
  ['山鳩', 'Dovehill'],
  ['鏡雨', 'Mirrorrain'],
  ['宵波', 'Duskweave'],
  ['東風', 'Eastwind'],
  ['琥珀', 'Amber'],
];
const PLACE_SUFFIX: Text[] = [
  ['宿場', 'Post'],
  ['広場', 'Square'],
  ['分水町', 'Fork'],
  ['市場', 'Market'],
  ['望楼', 'Watch'],
  ['渡し場', 'Crossing'],
  ['関所', 'Gate'],
  ['小路', 'Lane'],
  ['集落', 'Hollow'],
  ['野営地', 'Camp'],
  ['工房街', 'Works'],
  ['丘', 'Heights'],
];
const FEATURE: Text[] = [
  ['朝市の青いひさし', 'Blue market awnings'],
  ['三角屋根の道標', 'Gabled signposts'],
  ['苔むした古井戸', 'Mossy Well'],
  ['時間で色の変わる窓', 'Tinted clock windows'],
  ['風鳴る欄干', 'Singing railings'],
  ['石畳の水路', 'Stone channels'],
  ['柊の並木', 'Holly avenue'],
  ['星座を刻んだ石橋', 'Constellation Bridge'],
  ['真鍮の階段', 'Brass Stair'],
];
const FRONTIER: Record<Biome, Text[]> = {
  academy: [
    [
      '授業が終わると、書店の前に小さな屋台が並ぶ。',
      'When classes finish, a row of stalls springs up outside the bookstore.',
    ],
    [
      '土地の標本が窓に並び、旅人の持ち込んだ石も混じっている。',
      'Travelers’ stones mingle with local specimens in the windows.',
    ],
  ],
  grove: [
    [
      '昼の森は鳥の声に満ち、宿には採れたての薬草が届く。',
      'Birdsong fills the forest while bundles of herbs arrive at the inn.',
    ],
    [
      '住人は日が沈む前に木橋の灯りを一つずつ点けていく。',
      'Locals light the bridge lamps one by one before sunset.',
    ],
  ],
  coast: [
    [
      '潮の強い日は、漁師が網を繕いながら旅人に道を教える。',
      'On rough days, fishers mend their nets and give directions to travelers.',
    ],
    [
      '濡れた石畳を往来する人の足元で、潮が小さく引いていく。',
      'Water ebbs gently between the cobbles under passing feet.',
    ],
  ],
  alpine: [
    [
      '雪が降る前に、木箱と荷車が峠の宿へ運び込まれる。',
      'Crates and wagons are brought into the inn before the snow comes.',
    ],
    [
      '石壁の向こうから、鉱石を選り分ける音が聞こえる。',
      'Beyond the stone walls comes the sound of ore being sorted.',
    ],
  ],
  ember: [
    [
      '日陰の市では、焼いた薄パンと染めた糸が評判だ。',
      'Flatbread and dyed thread are the talk of the shaded bazaar.',
    ],
    [
      '冷たい風は井戸に溜まる。仕事帰りの人が縁に腰かけている。',
      'Cool air pools in the well. Workers gather at the rim on their way home.',
    ],
  ],
  sky: [
    [
      '夕暮れに風が止まると、空橋の向こうから鐘の音が届く。',
      'When the wind drops at dusk, bells carry across the skybridge.',
    ],
    [
      '住人は屋根に小さな旗をつけて、風の向きを遠くに知らせる。',
      'Tiny roof flags report the direction of the wind to distant settlements.',
    ],
  ],
};

export const ROADS = {
  paved: { name: ['石畳の街道', 'Paved road', 'いしだたみの かいどう'], hours: 0, material: 'grain' },
  woods: { name: ['木立の小径', 'Woodland trail', 'こだちの こみち'], hours: 1, material: 'timber' },
  stream: { name: ['川沿いの道', 'Riverside path', 'かわぞいの みち'], hours: 1, material: 'fish' },
  ridge: { name: ['峠越え', 'Mountain pass', 'とうげごえ'], hours: 2, material: 'ore' },
  heath: { name: ['薬草の野道', 'Herb trail', 'やくそうの のみち'], hours: 1, material: 'herb' },
} as const;
type Road = keyof typeof ROADS;
const roadIds = Object.keys(ROADS) as Road[];
export function roadBetween(from: Address, to: Address) {
  return ROADS[choice(roadIds, [addressKey(from), addressKey(to)].sort().join('/route/'))];
}

export type Town = { biome: Biome; name: Text; lead: Text; landmark: Text };
export function townAt(address: Address): Town {
  const key = addressKey(address);
  const core = address.world === ACADEMY_WORLD ? CORE[pointKey(address)] : undefined;
  if (core) return core;
  const startingRing = address.world.startsWith('road-') && Math.abs(address.x) + Math.abs(address.y) <= 1;
  const eligible: readonly Biome[] = startingRing ? ['academy', 'grove', 'coast'] : BIOME_IDS;
  const biome = choice(eligible, key + '/biome');
  const prefix = choice(PLACE_PREFIX, key + '/prefix');
  const suffix = choice(PLACE_SUFFIX, key + '/suffix');
  return {
    name: [prefix[0] + suffix[0], prefix[1] + ' ' + suffix[1]],
    biome,
    lead: choice(FRONTIER[biome], key + '/lead'),
    landmark: choice(FEATURE, key + '/landmark'),
  };
}

export function realmName(world: string): Text {
  if (world === ACADEMY_WORLD) return ['鐘灯領', 'Bellreach', 'しょうとうりょう'];
  const prefix = choice(PLACE_PREFIX, world + '/world');
  return [prefix[0] + '界', 'Realm of ' + prefix[1]];
}

const NAMES: Text[] = [
  ['ミナ', 'Mina'],
  ['リュネ', 'Lyune'],
  ['テオ', 'Theo'],
  ['ハル', 'Haru'],
  ['セス', 'Seth'],
  ['イサナ', 'Isana'],
  ['アレッタ', 'Aletta'],
  ['レヴィ', 'Levi'],
  ['ノイ', 'Noi'],
  ['ラズ', 'Raz'],
  ['フィーア', 'Fia'],
  ['タリク', 'Tariq'],
  ['シオン', 'Shion'],
  ['ユエ', 'Yue'],
  ['カザリ', 'Kazari'],
  ['ソレン', 'Soren'],
  ['ミラ', 'Mira'],
  ['ニノ', 'Nino'],
  ['ネマ', 'Nema'],
  ['セラフ', 'Seraf'],
  ['イルマ', 'Irma'],
  ['リト', 'Rito'],
  ['シルケ', 'Silke'],
  ['カレン', 'Karen'],
  ['イヴァル', 'Ivar'],
  ['ローシャ', 'Rosha'],
  ['メイナ', 'Meina'],
  ['トウカ', 'Touka'],
  ['ルーク', 'Luke'],
  ['ベルナ', 'Berna'],
];
const CORE_CAST: Record<string, number[]> = {
  '0,0': [0, 11, 16, 1, 8, 27],
  '-1,0': [12, 24, 17, 14, 2, 29],
  '1,0': [7, 3, 6, 13, 26, 9],
  '0,-1': [21, 2, 18, 23, 10, 4],
  '0,1': [19, 20, 11, 5, 15, 22],
  '1,-1': [25, 28, 26, 9, 7, 1],
};

export type Resident = {
  id: string;
  name: Text;
  role: ResidentRole;
  art: number;
  site: Text;
  shift: 'day' | 'night' | 'all';
};
// Existing names, resident IDs, professions and saves stay stable. Match each
// town specialist to the named facility rather than a shuffled slot.
const SPECIALIST_SITE:Record<Biome,Partial<Record<ResidentRole,number>>>={
 academy:{smith:3,keeper:0,reader:1,grower:2},
 grove:{smith:0,keeper:3,reader:2,grower:1},
 coast:{smith:1,keeper:0,reader:3,grower:2},
 alpine:{smith:1,keeper:0,reader:3,grower:2},
 ember:{smith:2,keeper:3,reader:1,grower:0},
 sky:{smith:3,keeper:0,reader:2,grower:1},
};
export function residentsAt(address: Address): Resident[] {
  const key = addressKey(address);
  const biome = BIOMES[townAt(address).biome];
  const roster = address.world === ACADEMY_WORLD ? CORE_CAST[pointKey(address)] : undefined;
  const start = hash(key + '/resident') % NAMES.length;
  return RESIDENT_ROLE_IDS.map((role, i) => ({
    id: key + '/' + role,
    name: NAMES[roster?.[i] ?? (start + i * 7) % NAMES.length],
    role,
    art: i,
    site: role==='host'?['月灯りの宿','Moonlit Inn','つきあかりの やど']:role==='broker'?['交易所','Trading post','こうえきじょ']:biome.sites[SPECIALIST_SITE[townAt(address).biome][role]??((i + (roster ? 0 : hash(key + '/districts'))) % biome.sites.length)],
    shift: i === 0 || i === 3 ? 'all' : i === 4 ? 'night' : 'day',
  }));
}

export const HOURS_PER_DAY = 24;
export const dayAt = (time: number) => Math.floor(time / HOURS_PER_DAY) + 1;
export const hourAt = (time: number) => time % HOURS_PER_DAY;
export const isNight = (time: number) => hourAt(time) >= 19 || hourAt(time) < 6;
const RESIDENT_HOURS: Record<ResidentRole, { start: number; end: number; wake: number; bed: number }> = {
  host: { start: 6, end: 20, wake: 5, bed: 22 },
  broker: { start: 7, end: 16, wake: 6, bed: 21 },
  smith: { start: 8, end: 17, wake: 6, bed: 22 },
  keeper: { start: 6, end: 18, wake: 5, bed: 23 },
  reader: { start: 16, end: 1, wake: 9, bed: 2 },
  grower: { start: 6, end: 15, wake: 5, bed: 20 },
};
const inShift = (hour: number, start: number, end: number) =>
  start < end ? hour >= start && hour < end : hour >= start || hour < end;
export function residentRoutine(resident: Resident, time: number) {
  const hour = hourAt(time);
  const { start, end, wake, bed } = RESIDENT_HOURS[resident.role];
  if (!inShift(hour, wake, bed)) return {
    present: false, working: false,
    activity: ['自宅で就寝中', 'Sleeping at home', 'じたくで ねています'] as Text,
    until: wake,
  };
  if (hour === 12 || (resident.role === 'reader' && hour === 19)) return {
    present: true, working: false,
    activity: ['食堂で食事中', 'Eating in the dining hall', 'しょくどうで しょくじちゅう'] as Text,
    until: hour + 1,
  };
  if (inShift(hour, start, end)) return {
    present: true,
    working: true,
    activity: resident.site,
    until: hour < 12 && resident.role !== 'reader' ? Math.min(12, end) : end,
  };
  return {
    present: true, working: false,
    activity: ['広場で休憩中', 'Taking a break in the square', 'ひろばで きゅうけいちゅう'] as Text,
    until: inShift(hour, wake, start) ? start : bed,
  };
}
export const residentPresent = (resident: Resident, time: number) =>
  residentRoutine(resident, time).present;
export const weatherIndexAt = (address: Address, time: number) =>
  hash(addressKey(address) + '/weather/' + dayAt(time)) % 3;
export const weatherAt = (address: Address, time: number) =>
  BIOMES[townAt(address).biome].weather[weatherIndexAt(address, time)];
export const townArt = (address: Address) => {
  const town = townAt(address);
  const variant =
    address.world === ACADEMY_WORLD && CORE[pointKey(address)]
      ? ''
      : hash(addressKey(address) + '/art') % 2 === 0
        ? '-frontier'
        : '';
  return 'town-' + town.biome + variant;
};

type MissionKind = 'supply' | 'delivery' | 'survey' | 'guardian' | 'service' | 'craft';
export type Mission = {
  id: string;
  kind: MissionKind;
  title: Text;
  from: Address;
  target: Address;
  reward: number;
  goal: number;
  good?: Good;
  depth?: number;
};
const MISSIONS = {
  supply: ['市場の品不足', 'Market shortage'],
  delivery: ['封書を届ける', 'Carry a sealed letter'],
  survey: ['遺跡の見取り図', 'Map the ruins'],
  guardian: ['守護者の通行許可', 'Earn the guardian’s passage'],
  service: ['町の仕事を手伝う', 'Lend a hand in town'],
  craft: ['工房からの取り寄せ', 'Workshop order'],
} satisfies Record<MissionKind, Text>;

export function missionsAt(from: Address, time: number): Mission[] {
  const seed = addressKey(from) + '/board/' + dayAt(time);
  const local = BIOMES[townAt(from).biome].local;
  return (Object.keys(MISSIONS) as MissionKind[])
    .map((kind) => {
      const key = seed + '/' + kind;
      const depth = 1 + (hash(key) % 3);
      const target = kind === 'delivery' ? atOffset(from, hash(key) % 4) : from;
      return {
        id: key,
        kind,
        title: MISSIONS[kind],
        from,
        target,
        reward: (kind === 'guardian' ? 39 : kind === 'survey' ? 27 : 17) + depth * 3,
        goal:
          kind === 'survey'
            ? 13
            : kind === 'guardian' || kind === 'delivery'
              ? 1
              : 2 + (hash(key + '/goal') % 2),
        ...(kind === 'supply'
          ? { good: local }
          : kind === 'craft'
            ? { good: choice<Good>(['ration', 'tonic', 'lantern'], key) }
            : {}),
        ...(kind === 'guardian' ? { depth } : {}),
      };
    })
    .filter((_, i) => (dayAt(time) + i) % 5 !== 0);
}

// Legacy saves store the 9×9 cell numbers. Keep those 81 IDs exactly;
// extension coordinates occupy a disjoint, contiguous range.
export const SIDE = 9;
export const MAX_DUNGEON_SIDE=19;
export type FloorBounds={width:number;height:number};
export type ExpandedFloorLayout=FloorBounds&{style:'galleries'|'caverns'|'crossroads';rooms:number};
export const LEGACY_FLOOR_BOUNDS:FloorBounds={width:SIDE,height:SIDE};
export const validDungeonCell=(cell:unknown):cell is number=>Number.isSafeInteger(cell)&&Number(cell)>=0&&Number(cell)<MAX_DUNGEON_SIDE**2;
export function dungeonCell(x:number,y:number){
 if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=MAX_DUNGEON_SIDE||y>=MAX_DUNGEON_SIDE)return -1;
 if(x<SIDE&&y<SIDE)return y*SIDE+x;
 const east=MAX_DUNGEON_SIDE-SIDE;
 return y<SIDE?SIDE*SIDE+y*east+x-SIDE:SIDE*MAX_DUNGEON_SIDE+(y-SIDE)*MAX_DUNGEON_SIDE+x;
}
export const ENTRY_CELL = 10;
export type Feature =
  | 'pack'
  | 'cache'
  | 'runes'
  | 'trap'
  | 'sanctum'
  | 'vein'
  | 'guardian'
  | 'stairs';
export const FEATURES: Record<Feature, Text> = {
  pack: ['徘徊する魔物', 'Wandering creatures'],
  cache: ['古びた宝箱', 'Weathered chest'],
  runes: ['紋章扉', 'Runed door'],
  trap: ['床の仕掛け', 'Floor mechanism'],
  sanctum: ['静かな祭壇', 'Quiet altar'],
  vein: ['素材の採取場', 'Gathering site'],
  guardian: ['通路の守護者', 'Passage guardian'],
  stairs: ['地下への階段', 'Stairs down'],
};
export type Floor = {
  open: Set<number>;
  features: Partial<Record<number, Feature>>;
  answer: number;
  seal: number;
  stairs: number;
  layout?:ExpandedFloorLayout;
};
export const floorBounds=(floor:Floor):FloorBounds=>floor.layout??LEGACY_FLOOR_BOUNDS;
export const floorCells=(floor:Floor)=>{const {width,height}=floorBounds(floor);return Array.from({length:width*height},(_,i)=>dungeonCell(i%width,Math.floor(i/width)));};
export const cellPoint = (cell: number): Point => {
 if(!validDungeonCell(cell))return {x:-1,y:-1};
 if(cell<SIDE*SIDE)return {x:cell%SIDE,y:Math.floor(cell/SIDE)};
 if(cell<SIDE*MAX_DUNGEON_SIDE){const n=cell-SIDE*SIDE,east=MAX_DUNGEON_SIDE-SIDE;return {x:SIDE+n%east,y:Math.floor(n/east)};}
 const n=cell-SIDE*MAX_DUNGEON_SIDE;return {x:n%MAX_DUNGEON_SIDE,y:SIDE+Math.floor(n/MAX_DUNGEON_SIDE)};
};
export const floorContains=(floor:Floor,cell:number)=>{
 const {x,y}=cellPoint(cell),{width,height}=floorBounds(floor);return x>=0&&y>=0&&x<width&&y<height;
};
export function neighbor(cell: number, direction: number,bounds:FloorBounds={width:MAX_DUNGEON_SIDE,height:MAX_DUNGEON_SIDE}) {
 if(!validDungeonCell(cell)||!Number.isInteger(direction)||direction<0||direction>3)return -1;
 const { x, y } = atOffset(cellPoint(cell), direction);
 return x<0||y<0||x>=bounds.width||y>=bounds.height?-1:dungeonCell(x,y);
}
export const floorKey = (address: Address, depth: number) => addressKey(address) + '/' + depth;

export function generateFloor(address: Address, depth: number,version?:2): Floor {
  if(version===2)return cachedRoomFloor(address,depth);
  const seed = floorKey(address, depth);
  const open = new Set([ENTRY_CELL]);
  const route = [ENTRY_CELL];
  // Carve a connected maze. Two loops afterward create optional detours.
  while (route.length) {
    const cell = route.at(-1)!;
    const paths = STEPS.flatMap((_, dir) => {
      const midpoint = neighbor(cell, dir,LEGACY_FLOOR_BOUNDS);
      const next = midpoint < 0 ? -1 : neighbor(midpoint, dir,LEGACY_FLOOR_BOUNDS);
      return next < 0 || open.has(next) ? [] : [{ midpoint, next }];
    });
    if (!paths.length) {
      route.pop();
      continue;
    }
    const { midpoint, next } = choice(paths, seed + '/turn/' + cell + '/' + open.size);
    open.add(midpoint);
    open.add(next);
    route.push(next);
  }
  const generated = address.world.startsWith('road-');
  const layout = generated ? hash(seed + '/layout') % 3 : 0;
  if (generated && layout !== 0) {
    const anchors = [...open].filter((cell) => {
      const { x, y } = cellPoint(cell);
      return x >= 2 && x <= SIDE - 3 && y >= 2 && y <= SIDE - 3 && cell !== ENTRY_CELL;
    });
    anchors.sort((a, b) => hash(seed + '/hall/' + a) - hash(seed + '/hall/' + b));
    for (const anchor of anchors.slice(0, layout)) {
      const { x, y } = cellPoint(anchor);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) open.add((y + dy) * SIDE + x + dx);
    }
  }
  const walls = Array.from({ length: SIDE * SIDE }, (_, i) => i).filter((i) => {
    const { x, y } = cellPoint(i);
    return (
      x > 0 &&
      x < SIDE - 1 &&
      y > 0 &&
      y < SIDE - 1 &&
      !open.has(i) &&
      ((open.has(i - 1) && open.has(i + 1)) || (open.has(i - SIDE) && open.has(i + SIDE)))
    );
  });
  walls.sort((a, b) => hash(seed + '/cross/' + a) - hash(seed + '/cross/' + b));
  walls.slice(0, generated ? 2 + hash(seed + '/loops') % 5 : 2 + (depth % 2)).forEach((cell) => open.add(cell));
  const distance = new Map([[ENTRY_CELL, 0]]);
  const queue = [ENTRY_CELL];
  for (const cell of queue)
    for (let dir = 0; dir < STEPS.length; dir++) {
      const next = neighbor(cell, dir,LEGACY_FLOOR_BOUNDS);
      if (open.has(next) && !distance.has(next)) {
        distance.set(next, distance.get(cell)! + 1);
        queue.push(next);
      }
    }
  const stairs = queue.at(-1)!;
  const middle = queue.filter((cell) => distance.get(cell)! > 2 && cell !== stairs);
  const candidates = middle.filter((cell) => distance.get(cell)! >= distance.get(stairs)! - 4);
  const seal = choice(candidates, seed + '/guardian');
  const features: Floor['features'] = { [stairs]: 'stairs', [seal]: 'guardian' };
  const roomTypes: Feature[] = [
    'pack',
    'cache',
    'runes',
    'trap',
    'sanctum',
    'vein',
    'pack',
    'cache',
    'trap',
    'vein',
    'pack',
  ];
  const sorted = middle
    .filter((cell) => cell !== seal)
    .sort((a, b) => hash(seed + '/room/' + a) - hash(seed + '/room/' + b));
  roomTypes.forEach((feature, i) => {
    features[sorted[i]] = feature;
  });
  return { open, features, seal, stairs, answer: hash(seed + '/answer') % 3 };
}


// Seeded variable-size floors. Sectors contain rooms of different sizes,
// connected by an explicit spanning tree and optional cross-links. No save
// contains a generated map or depends on wall-clock randomness.
function generateRoomFloor(address:Address,depth:number):Floor{
 const seed=floorKey(address,depth)+'/rooms-v2',tier=Math.min(3,Math.floor(Math.sqrt(Math.max(0,depth-1))));
 const sizes:readonly (readonly [number,number])[][]=[[[11,11],[13,11],[11,13]],[[13,13],[15,11],[11,15]],[[15,15],[17,13],[13,17]],[[17,17],[19,15],[15,19],[19,19]]];
 const [width,height]=choice(sizes[tier],seed+'/extent');
 const style=choice(['galleries','caverns','crossroads'] as const,seed+'/style');
 const bounds={width,height},open=new Set<number>(),centers:Point[]=[],roomCells=new Set<number>();
 const add=(x:number,y:number,room=false)=>{if(x>0&&y>0&&x<width-1&&y<height-1){const id=dungeonCell(x,y);open.add(id);if(room)roomCells.add(id);}};
 const pick=(range:number,name:string)=>hash(seed+'/'+name)%Math.max(1,range);
 const cols=width>=13?3:2,rows=height>=13?3:2;
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const index=row*cols+col,first=index===0;
  const ax=1+Math.floor(col*(width-2)/cols),bx=Math.floor((col+1)*(width-2)/cols)-Number(col<cols-1);
  const ay=1+Math.floor(row*(height-2)/rows),by=Math.floor((row+1)*(height-2)/rows)-Number(row<rows-1);
  const availableW=bx-ax+1,availableH=by-ay+1;
  // Some interior sectors are absent: floors cannot all become identical grids.
  if(!first&&index!==cols*rows-1&&cols*rows>=6&&pick(7,'skip/'+index)===0)continue;
  const minW=Math.min(availableW,style==='galleries'?3:2),minH=Math.min(availableH,style==='galleries'?3:2);
  const w=first?Math.min(availableW,3):Math.max(minW,availableW-(style==='galleries'?0:pick(2,'w/'+index)));
  const h=first?Math.min(availableH,3):Math.max(minH,availableH-(style==='galleries'?0:pick(2,'h/'+index)));
  const x=first?ax:ax+pick(availableW-w+1,'x/'+index),y=first?ay:ay+pick(availableH-h+1,'y/'+index);
  const center={x:x+Math.floor((w-1)/2),y:y+Math.floor((h-1)/2)};
  centers.push(center);
  for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
   // A cavern may have a chipped corner or isolated pillar; the room center
   // and the aisle through it are always solidly connected.
   const corner=(xx===x||xx===x+w-1)&&(yy===y||yy===y+h-1);
   if(!first&&style==='caverns'&&w>=3&&h>=3&&corner&&pick(3,'notch/'+index+'/'+xx+'/'+yy)===0)continue;
   add(xx,yy,true);
  }
 }
 const line=(a:Point,b:Point,horizontalFirst:boolean)=>{
  let x=a.x,y=a.y;add(x,y);
  const horizontal=()=>{while(x!==b.x){x+=Math.sign(b.x-x);add(x,y);}};
  const vertical=()=>{while(y!==b.y){y+=Math.sign(b.y-y);add(x,y);}};
  if(horizontalFirst){horizontal();vertical();}else{vertical();horizontal();}
 };
 add(1,1,true);line({x:1,y:1},centers[0],true);
 for(let i=1;i<centers.length;i++){
  const current=centers[i],nearest=centers.slice(0,i).map((p,j)=>({p,j,d:Math.abs(p.x-current.x)+Math.abs(p.y-current.y)})).sort((a,b)=>a.d-b.d||a.j-b.j);
  const parent=nearest[pick(Math.min(nearest.length,style==='crossroads'?2:1),'parent/'+i)];
  line(parent.p,current,pick(2,'bend/'+i)===0);
 }
 const pairs=centers.flatMap((a,i)=>centers.slice(i+2).map((b,j)=>({a,b,id:i+'/'+(i+j+2),d:Math.abs(a.x-b.x)+Math.abs(a.y-b.y)})));
 const loops=pairs.filter(p=>p.d<=Math.max(width,height)).sort((a,b)=>hash(seed+'/loop/'+a.id)-hash(seed+'/loop/'+b.id));
 for(const p of loops.slice(0,style==='crossroads'?3:1+tier%2))line(p.a,p.b,pick(2,'loopbend/'+p.id)===0);
 // Offshoots and short cul-de-sacs add optional exploration without breaking
 // the connected core or any of the real rooms.
 for(let i=0;i<Math.min(8,2+tier*2);i++){
  const anchors=[...open].sort((a,b)=>hash(seed+'/spur/'+i+'/'+a)-hash(seed+'/spur/'+i+'/'+b));
  const root=anchors.find(cell=>[0,1,2,3].some(d=>{const p=cellPoint(neighbor(cell,d,bounds));return p.x>0&&p.y>0&&p.x<width-1&&p.y<height-1&&!open.has(neighbor(cell,d,bounds));}));
  if(root===undefined)continue;
  const dirs=[0,1,2,3].filter(d=>{const n=neighbor(root,d,bounds),p=cellPoint(n);return p.x>0&&p.y>0&&p.x<width-1&&p.y<height-1&&!open.has(n);});
  const p=cellPoint(neighbor(root,choice(dirs,seed+'/spurdirection/'+i),bounds));add(p.x,p.y);
 }
 const distance=new Map<number,number>([[ENTRY_CELL,0]]),queue=[ENTRY_CELL];
 for(const c of queue)for(let d=0;d<4;d++){const next=neighbor(c,d,bounds);if(open.has(next)&&!distance.has(next)){distance.set(next,distance.get(c)!+1);queue.push(next);}}
 const stairs=queue.at(-1)!;
 const middle=queue.filter(c=>distance.get(c)!>2&&c!==stairs);
 const seal=choice(middle.filter(c=>distance.get(c)!>=distance.get(stairs)!-4),seed+'/seal');
 const features:Floor['features']={[stairs]:'stairs',[seal]:'guardian'};
 const candidates=middle.filter(c=>c!==seal).sort((a,b)=>hash(seed+'/feature/'+a)-hash(seed+'/feature/'+b));
 const choose=(feature:Feature,prefer:(c:number)=>boolean=()=>true)=>{
  const index=candidates.findIndex(c=>prefer(c)),position=index>=0?index:0;
  const cell=candidates.splice(position,1)[0];if(cell!==undefined)features[cell]=feature;
 };
 choose('pack',c=>distance.get(c)!<=7&&roomCells.has(c));
 choose('cache',c=>distance.get(c)!<=9&&roomCells.has(c));
 choose('sanctum',c=>distance.get(c)!>=6&&roomCells.has(c));
 for(const type of ['pack','cache','runes','trap','vein','pack','cache','trap','vein'] as const)choose(type,c=>roomCells.has(c)&&[0,1,2,3].filter(d=>open.has(neighbor(c,d,bounds))).length>=2);
 for(let i=0;i<tier*2;i++)choose(i%2?'vein':'pack',c=>roomCells.has(c)&&distance.get(c)!>6);
 return {open,features,seal,stairs,answer:hash(seed+'/answer')%3,layout:{width,height,style,rooms:centers.length}};
}

// Callers may carve a shortcut or dig the returned floor. Never expose the
// cached base set; the version/address/depth determines a fresh value.
const expandedFloorCache=new Map<string,Floor>();
function cachedRoomFloor(address:Address,depth:number){
 const key=floorKey(address,depth),existing=expandedFloorCache.get(key),floor=existing??generateRoomFloor(address,depth);
 if(!existing){if(expandedFloorCache.size>=128)expandedFloorCache.delete(expandedFloorCache.keys().next().value!);expandedFloorCache.set(key,floor);}
 return {...floor,open:new Set(floor.open),features:{...floor.features},layout:floor.layout?{...floor.layout}:undefined};
}
