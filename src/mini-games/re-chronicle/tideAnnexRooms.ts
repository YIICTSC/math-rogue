import type { Passage, Room } from './world.ts';

export const TIDE_ANNEX_ROOMS = ['tideMarkFlume', 'siltShaft', 'lanternMine', 'oreWeir'] as const;
export const TIDE_ANNEX_ROUTES = ['tideMarkGate', 'siltLift', 'flumeSluice', 'mineHead', 'mineTail', 'oreWeirReturn'] as const;
export type TideAnnexRoomId = typeof TIDE_ANNEX_ROOMS[number];
export type TideAnnexRouteId = typeof TIDE_ANNEX_ROUTES[number];

type Localized = readonly [ja:string,kana:string,en:string];
type TideAnnexPassage = Omit<Passage,'link'|'to'|'requires'> & {
  link:TideAnnexRouteId;
  to:TideAnnexRoomId|'resonanceGallery'|'tidalVault';
  requires?: 'belfryMemory'|'tideAnnexLoop';
};
type TideAnnexRoom = Omit<Room,'passages'> & { passages: TideAnnexPassage[] };

export const TIDE_ANNEX_GUIDE: Record<TideAnnexRoomId,{ name:Localized; hint:Localized }> = {
  tideMarkFlume: {
    name: ['潮紋の水路','しおもんの すいろ','Tidemark Flume'],
    hint: ['上の測量棚は縦井へ。下の浮橋は導水堰へ。','うえの たなは たていへ。したの うきばしは せきへ。','The survey ledges rise to the shaft. The lower float crosses to the weir.'],
  },
  siltShaft: {
    name: ['潮砂の縦井','しおすなの たてい','Sandsilt Shaft'],
    hint: ['運搬台に乗って上へ。足を踏み外したら下の灯火からやり直せる。','うんぱんだいで うえへ。おちたら したの ともしびに もどろう。','Ride the freight lift. The lantern below is a safe place to try again.'],
  },
  lanternMine: {
    name: ['鉱灯の旧採掘場','こうとうの きゅうさいくつじょう','Ore-Lantern Mine'],
    hint: ['手前の桟道から坑道へ下り、灯火を越えて東の導水堰へ。','さんどうから こうどうへ。ともしびの さきに せきが ある。','Drop from the catwalk to the mine floor. The weir is east of the lantern.'],
  },
  oreWeir: {
    name: ['鉱脈の導水堰','こうみゃくの どうすいせき','Orevein Weir'],
    hint: ['水路・縦井・採掘場・堰のすべてを訪ねると、旧水門への近道が開く。','すいろ・たてい・さいくつじょう・せきに いくと、まえの すいもんに もどれる。','Explore the flume, shaft, mine, and weir to reopen the shortcut to the old vault.'],
  },
};

export const TIDE_ANNEX_GATE_LABEL: Localized = ['鉱脈の巡回を終えると開く','こうみゃくを ひとまわりすると ひらく','Opens after exploring all four annex rooms'];
export const TIDE_ANNEX_ENTRY_HINT: Localized = ['展望台の東から、潮紋の水路へ。','てんぼうだいの ひがしから、しおもんの すいろへ。','The east end of the lookout opens into the Tidemark Flume.'];
export function canOpenTideAnnexShortcut(progress:{ belfryMemory:boolean;visited:readonly string[] }) {
  return progress.belfryMemory && TIDE_ANNEX_ROOMS.every(id=>progress.visited.includes(id));
}

/** Existing-room ends; apply these on integration, never to base save files. */
export const TIDE_ANNEX_CONNECTORS = {
  resonanceGallery: {link:'tideMarkGate',at:{x:1020,y:412},to:'tideMarkFlume',spawn:{x:140,y:430},requires:'belfryMemory'},
  tidalVault: {link:'oreWeirReturn',at:{x:632,y:392},to:'oreWeir',spawn:{x:604,y:466},requires:'tideAnnexLoop'},
} satisfies Record<'resonanceGallery'|'tidalVault',TideAnnexPassage>;

/** After the belfry, two physical paths link four new rooms. No platform is a placeholder. */
export const TIDE_ANNEX_GEOMETRY: Record<TideAnnexRoomId,TideAnnexRoom> = {
  tideMarkFlume:{
    width:1730,height:625,floor:430,save:{x:218,y:430},
    floorSegments:[[0,665],[980,750]],
    platforms:[[657,570,325,18]],
    oneWayPlatforms:[
      // Buoyant survey shelves. From the floating board the tall route has an independent entrance.
      [340,388,123,12],[442,347,141,12],[555,308,146,12],[676,270,168,12],[809,240,173,12],
      [918,240,300,12],[1194,219,129,12],[1298,219,225,12],
      // If the ferry is missed, submerged ladders act as climbable step platforms, not death pits.
      [677,529,95,12],[751,489,106,12],[833,483,95,12],[910,454,67,12],
    ],
    movingPlatforms:[{from:{x:565,y:430},to:{x:977,y:430},width:112,period:420}],
    passages:[
      {link:'tideMarkGate',at:{x:76,y:430},to:'resonanceGallery',spawn:{x:974,y:412}},
      {link:'siltLift',at:{x:1418,y:219},to:'siltShaft',spawn:{x:138,y:850}},
      {link:'flumeSluice',at:{x:1646,y:430},to:'oreWeir',spawn:{x:140,y:550}},
    ],
  },
  siltShaft:{
    width:980,height:930,floor:850,save:{x:196,y:850},platforms:[],
    oneWayPlatforms:[
      [145,797,133,12],[487,758,183,12],[596,700,133,12],[499,642,155,12],
      [681,588,160,12],[508,532,143,12],[90,485,185,12],[604,469,168,12],
      [475,413,127,12],[578,356,177,12],[714,307,156,12],
      [435,256,200,12],[611,224,140,12],[724,202,178,12],
    ],
    movingPlatforms:[{from:{x:307,y:850},to:{x:307,y:256},width:134,period:470}],
    passages:[
      {link:'siltLift',at:{x:80,y:850},to:'tideMarkFlume',spawn:{x:1357,y:219}},
      {link:'mineHead',at:{x:855,y:202},to:'lanternMine',spawn:{x:144,y:292}},
    ],
  },
  lanternMine:{
    width:1940,height:600,floor:518,save:{x:1010,y:518},platforms:[],
    oneWayPlatforms:[
      [28,292,264,12],[274,337,161,12],[400,382,176,12],[562,427,138,12],[682,473,150,12],
      // Two hauler runs: the suspended eastern pieces look down onto the continuous lower track.
      [842,466,145,12],[972,419,165,12],[1120,376,169,12],[1262,330,172,12],
      [1409,298,168,12],[1561,298,185,12],[1723,357,152,12],[1824,410,116,12],
      // Return stairs are intentionally below the western catwalk, separate from the ore floor.
      [238,474,161,12],[158,427,164,12],[88,380,151,12],[18,337,142,12],
    ],
    passages:[
      {link:'mineHead',at:{x:86,y:292},to:'siltShaft',spawn:{x:796,y:202}},
      {link:'mineTail',at:{x:1867,y:518},to:'oreWeir',spawn:{x:1044,y:334}},
    ],
  },
  oreWeir:{
    width:1180,height:620,floor:550,save:{x:258,y:550},platforms:[],
    oneWayPlatforms:[
      [418,507,145,12],[540,466,166,12],[692,421,145,12],[824,376,159,12],[952,334,186,12],
      [784,510,140,12],[924,503,162,12],
    ],
    passages:[
      {link:'flumeSluice',at:{x:81,y:550},to:'tideMarkFlume',spawn:{x:1586,y:430}},
      {link:'mineTail',at:{x:1101,y:334},to:'lanternMine',spawn:{x:1811,y:518}},
      {link:'oreWeirReturn',at:{x:663,y:466},to:'tidalVault',spawn:{x:595,y:392},requires:'tideAnnexLoop'},
    ],
  },
};
