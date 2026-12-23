export type LangCopy=readonly [string,string,string];
export type MapData={name:LangCopy;rows:readonly string[];t:number;d:number};
export const routes:readonly MapData[]=[
  {
    "name": [
      "育苗ハウス",
      "Nursery House",
      "いくびょう ハウス"
    ],
    "rows": [
      "#############",
      "#SBccc.Bh~G##",
      "#.#####.#####",
      "#...#.......#",
      "#############"
    ],
    "t": 2,
    "d": 2
  },
  {
    "name": [
      "冷蔵の渡り廊下",
      "Cold Walkway",
      "れいぞうの わたりろうか"
    ],
    "rows": [
      "#############",
      "#G...B.cccBS#",
      "###.#######.#",
      "#...#~~~#...#",
      "#############"
    ],
    "t": 2,
    "d": 2
  },
  {
    "name": [
      "温室裏の支道",
      "Warmhouse Spur",
      "おんしつうらの しどう"
    ],
    "rows": [
      "#############",
      "#S.hhh.B~~G.#",
      "#.#####.###.#",
      "#..B..#...c.#",
      "#############"
    ],
    "t": 2,
    "d": 2
  },
  {
    "name": [
      "雨樋の歩道",
      "Rainspout Walk",
      "あまどいの ほどう"
    ],
    "rows": [
      "#############",
      "#S.~.B..~~.##",
      "#.#####.##.##",
      "#...#h...#BG#",
      "#############"
    ],
    "t": 3,
    "d": 3
  },
  {
    "name": [
      "日陰の水庭",
      "Shaded Water Garden",
      "ひかげの みずにわ"
    ],
    "rows": [
      "#############",
      "#G.#~~.Bc..S#",
      "#..##.#####.#",
      "#.Bhhh.cc...#",
      "#############"
    ],
    "t": 3,
    "d": 2
  },
  {
    "name": [
      "検温の長廊下",
      "Long Thermometer Hall",
      "けんおんの ながろうか"
    ],
    "rows": [
      "#############",
      "#S.ccB...####",
      "#####.##.####",
      "#GhhhB~h....#",
      "#############"
    ],
    "t": 2,
    "d": 2
  },
  {
    "name": [
      "霧窓の保管庫",
      "Fog-window Store",
      "きりまどの ほかんこ"
    ],
    "rows": [
      "#############",
      "#.h..G##B..S#",
      "#~###.####c##",
      "#.c..~.BB.c.#",
      "#############"
    ],
    "t": 2,
    "d": 3
  },
  {
    "name": [
      "夕照の採集路",
      "Sunset Pickup Path",
      "ゆうひの さいしゅうろ"
    ],
    "rows": [
      "#############",
      "#S~.Bh.##.G.#",
      "#.##.###c#.##",
      "#B.c.cc.~...#",
      "#############"
    ],
    "t": 3,
    "d": 2
  },
  {
    "name": [
      "双庭の温室",
      "Twin Garden Conservatory",
      "ふたにわの おんしつ"
    ],
    "rows": [
      "#############",
      "#GB..h...#B.#",
      "###.#####.cS#",
      "#~~~B.cc..h.#",
      "#############"
    ],
    "t": 3,
    "d": 3
  }
];
export const victoryProof=["RARRRRRRRRB","LALLLLLLLLLB","RRRRRRRRRB","RRRRAARRRRRDDRB","LLLLLLDDLLLLUUB","RRRRDDLLLLB","LDDLLLAALLUUB","RRRADDRRRRRRUUB","DLLLLLLLAALUULLB"] as const;
