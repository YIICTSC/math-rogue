import {battleCueDelay,type BattleArt,type BattleCue,type BattlePoint} from './battleFeedback';
import {quarterHitDelay} from './quarterMotion';
import {quarterHeroFacing,quarterHeroScreenFacing,type QuarterHeroFacing} from './quarterHeroFacing';

export const HERO_ACTIONS=['strike','cast','special','guard','evade','hurt','down','move'] as const;
export type HeroAction=typeof HERO_ACTIONS[number];
type Anchor=readonly [number,number];
/** Four rows follow the existing standing hero order N,E,S,W.  Each
 * column is the same animation moment in all rows. Feet are normalized
 * coordinates of the projected ground contact (not bottom of a weapon). */
export type HeroActionAtlas={
 file:string;sha256:string;cell:number;frames:readonly number[];
 feet:readonly (readonly Anchor[])[];standingFeet:readonly Anchor[];
 /** Omit for complete art; explicitly list accepted directions for partially verified art. */
 directions?:readonly QuarterHeroFacing[];
 /** Logical direction -> physical row; omit for identity. Unaccepted rows are still audited. */
 rows?:readonly QuarterHeroFacing[];
};
export type HeroActionCatalog=Readonly<Record<string,Partial<Record<HeroAction,HeroActionAtlas>>>>;
// Projection of the boot contact on the 256px standing cells, NE / SE / SW / NW.
const ground=(x:number,y:number):Anchor=>[x/256,y/256];
const standing:Record<string,Anchor[]>={
 m5:[ground(145,234),ground(112,234),ground(140,234),ground(106,234)],
 m4:[ground(139,234),ground(118,233),ground(143,233),ground(117,234)],
 f3:[ground(136,223),ground(135,222),ground(120,222),ground(113,223)],
 m3:[ground(133,221),ground(125,222),ground(131,222),ground(123,221)],
 m2:[ground(131,221),ground(128,220),ground(128,220),ground(125,221)],
 f2:[ground(136,224),ground(135,222),ground(121,222),ground(120,224)],
 f1:[ground(142,216),ground(135,223),ground(124,223),ground(118,216)],
 m1:[ground(140,222),ground(127,222),ground(127,222),ground(116,222)],
};
function motion(id:string,action:HeroAction,sha256:string,frames:number[],offsets:number[][]):HeroActionAtlas{
 return {file:`sprites/frontier-quarter/hero-actions/${id}/${action}.webp`,cell:256,sha256,frames,standingFeet:standing[id],
  feet:offsets.map((row,i)=>row.map((x,j)=>ground(128+(i<2?x:-x),action==='down'&&j>=2?232:222)))};
}
export const HERO_ACTION_ATLASES:HeroActionCatalog={
 f20:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f20/strike.webp",
    "sha256": "1a2528b60a8f199e51ab8005a281294da97360496a92151d18903728587c5b7f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4921875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f20/cast.webp",
    "sha256": "373b83a39f90870280a4eeaecd2aaf11bd6c5bfb2ca78dd4e8fbb9582829d341",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4921875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f20/special.webp",
    "sha256": "fdefe4be4e50c3aa238b14b612b0d1d7b9c798a648df876c98475b28289bbcf0",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4921875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f20/evade.webp",
    "sha256": "9b68a3d8b52f69d29e92397e234975912ca34ccef281b25b8b1d37749639a25b",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4921875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f20/hurt.webp",
    "sha256": "f4e91cc7780cfb2f2f4a23429d053396f45187641065aaeb54d4ed78f3f47749",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4921875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f20/down.webp",
    "sha256": "3fa04d054875021d7973606bac4037c4685de9584c8f5762bd3f45c4f547bd4d",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4921875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  }
},
 m10:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m10/strike.webp",
    "sha256": "844fac331b9776f6db901f2c6d99a3b5d0dd35b7e69a75fe30b02a48371f3597",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.515625,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.515625,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m10/cast.webp",
    "sha256": "1d82dee72e759962094eec5a812ede2bb8d594b0c1e1eceb0e50cbe9e8122cd7",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.515625,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.515625,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m10/special.webp",
    "sha256": "e34becb985d99fd67be4d132f72b4379097d82ac1b32ad4c8bc498c6f34f11c1",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.515625,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.515625,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m10/evade.webp",
    "sha256": "97705d1fb475e48ad1e28391974af370c5a97ed71d9c516955490e5cb7af45f8",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.515625,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.515625,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m10/hurt.webp",
    "sha256": "79d735d2dfcd75567e4b5cf8efd76f05f721eadba15e65f68eb405e76a2bed6d",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.515625,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.515625,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m10/down.webp",
    "sha256": "237346ab3bface85271d6bcb1219bcda38387db948a9dddc935780b643937c86",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.515625,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4765625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.515625,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4765625,
          0.93359375
        ]
      ]
    ]
  }
},
 m11:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m11/strike.webp",
    "sha256": "82881a62e492768ffd699359f113e82e8b017d5d2c6b381034a398e7a01c02ff",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48046875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m11/cast.webp",
    "sha256": "c535076729c5e9701d263b11014311b872e687d8a00c96da5f4765738a92d34c",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48046875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m11/special.webp",
    "sha256": "508f67a2ffa5b20053a3c152b272d1072eaacbaea57378e27ad8286b5caaa24f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48046875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m11/evade.webp",
    "sha256": "8172090d434e68af78f4aae8c2749f1d178b922ef5bb1111dc57ed02b5dca2da",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48046875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m11/hurt.webp",
    "sha256": "b57b67761db6fc351bc7714a5e01496d7220409a3e5173518d6cc0ac0c4309e8",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48046875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m11/down.webp",
    "sha256": "ba9ad5a4e389f6cd763677e1db230886df5a874d851ba0b362fffa9a0033839d",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48046875,
        0.93359375
      ],
      [
        0.53125,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.53125,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ]
    ]
  }
},
 m12:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m12/strike.webp",
    "sha256": "e36c2e8664934497d8117e302438a373b0270b3b080dc326cd901425547e109c",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.51171875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m12/cast.webp",
    "sha256": "506c238b0e5c9ca684e52c9d903377f05edf8078980519d3dac86bd7aa3f9b9e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.51171875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m12/special.webp",
    "sha256": "3271d419c9e4810f32412ee98150bebc4567dbb10aac6a1fa4159f9e9f31010e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.51171875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m12/evade.webp",
    "sha256": "096453368cf801f43f852b58209038682c6e3b0deb54fc8ace54b09cd7941e86",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.51171875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m12/hurt.webp",
    "sha256": "52e73e059b12703be66efb33c8b601d56388a09ee60c0b517cfc19268a59bce8",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.51171875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m12/down.webp",
    "sha256": "ff1b17ae49c2bff5d5338a44a8415fd5390ce3a0104eaba6c364aa963292762d",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.51171875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  }
},
 m13:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m13/strike.webp",
    "sha256": "cca5968a4f73613945f8de8c902be6b2ff1126f8a3054045ae683a9a772e0c30",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.46875,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m13/cast.webp",
    "sha256": "dd85df034600d7ae0cff3e305d231f30b72edc7a1b82ff03d56a1f552382e0b2",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.46875,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m13/special.webp",
    "sha256": "ad00ac64392fcd2a03429279fe6bf8c63398d88da0142ee7f8c11ecc98a23e07",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.46875,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m13/evade.webp",
    "sha256": "f1ee5f1407c04696078f7390d3e8cb30ee08bc574339a1cd067817260cd99478",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.46875,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m13/hurt.webp",
    "sha256": "ad1526d6112f70ce0c7c8822a364ba209980378071cbea637aca3ea3f78aa92e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.46875,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m13/down.webp",
    "sha256": "98d1b0e52dfafb93dc96f090643afbcf3d859637668662f89026f1cff8c35843",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.46875,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ]
    ]
  }
},
 m14:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m14/strike.webp",
    "sha256": "9ec66ed3116566efb711c3a02c64dbe9e27687bde059ab0a859fd6b395d6671b",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.5390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.5390625,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m14/cast.webp",
    "sha256": "99407b171fff029811df8601bfb5b25ffc204ccd48243ba03afa4c7102d3b2b6",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.5390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.5390625,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m14/special.webp",
    "sha256": "be81dd3919d434124474253c7081bfbe80f235c593316e8d2e987d1083447c99",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.5390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.5390625,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m14/evade.webp",
    "sha256": "2740c77e9f1d8da22ccd9f4fe37e7ff05975f983154e44fc56c0f73f9171658f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.5390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.5390625,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m14/hurt.webp",
    "sha256": "0b8d85a909fc1c1121630c02d634dd7315d5d3b93aff8c29bb5e7c87f52525e9",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.5390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.5390625,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m14/down.webp",
    "sha256": "766d878c4b0f0635a30d48109dbcb98d3dee22c2d250e1dd13494e9e10fefaa4",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.5390625,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.5390625,
          0.93359375
        ]
      ]
    ]
  }
},
 m16:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m16/strike.webp",
    "sha256": "998c80c1d51fe3009d2f6b7167327680e6445ddbb59c796411d63c492765566f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.46875,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m16/cast.webp",
    "sha256": "51acbb6beb3180603bd43317f5ef1138902bea353fa338804f167c8333cb2d17",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.46875,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m16/special.webp",
    "sha256": "5a96107adf0a2d08b233eb8a3c3d0333cdb1aa4722da94de73bafbeb6e319763",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.46875,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m16/evade.webp",
    "sha256": "0b51a3b539ef176fcf0f87ad9b2273f8893fa4f055ffeed167340a1957a95df5",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.46875,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m16/hurt.webp",
    "sha256": "ce8fc160363e9805e73072ac68facfdf40c4337b31dfa715161c9074fc0d9879",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.46875,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m16/down.webp",
    "sha256": "e717cd467e75fcb3756c92fe5973211bcbe25b727bb0e01cb48561df51e0aa56",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.46875,
        0.93359375
      ],
      [
        0.46484375,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.46875,
          0.93359375
        ]
      ],
      [
        [
          0.46484375,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ]
    ]
  }
},
 f14:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f14/strike.webp",
    "sha256": "682404ecfc2c46224201c44ba1b09306fc14615647fcece4b8514b5699fdb43d",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.546875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f14/cast.webp",
    "sha256": "7d723ba0a3b5663906f2a2e492489537bc355655f061badde724c64bb66a017f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.546875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f14/special.webp",
    "sha256": "3f7d05a959a522a18676454506d5d1087aa7989cb11d4c469d8c64a9efe0d328",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.546875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f14/evade.webp",
    "sha256": "e01c138d65b2fd1381c41a50a2db7fac895336574aa4b43cb605446077458f8a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.546875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f14/hurt.webp",
    "sha256": "e1346b1a038cf5519f4c86ccb7ba27b678b1af67dba70ddbc185a5700fa4f23e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.546875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f14/down.webp",
    "sha256": "d652aca2fa7957d96ff6dc69f9efc6e9975064e50100b9821bf148929709b1fa",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.546875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  }
},
 f15:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f15/strike.webp",
    "sha256": "305a75e627f80afb1c62c0fe25635555fd032f19015c1de3d251abf130cd0fb1",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.546875,
        0.93359375
      ],
      [
        0.55859375,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ],
      [
        0.41796875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.55859375,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ],
      [
        [
          0.41796875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f15/cast.webp",
    "sha256": "8ed2cba9f4c1cd7ab19446f7d1fce9877c89efcbdf20e539d816dc2ccd21891b",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.546875,
        0.93359375
      ],
      [
        0.55859375,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ],
      [
        0.41796875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.55859375,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ],
      [
        [
          0.41796875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f15/special.webp",
    "sha256": "5f0b2ebd7fd66b2f1418c0201586928dc829fe39dd5e77d69ab3b9e40f8f36ff",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.546875,
        0.93359375
      ],
      [
        0.55859375,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ],
      [
        0.41796875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.55859375,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ],
      [
        [
          0.41796875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f15/evade.webp",
    "sha256": "86b35cd0937643c8a6c0be621cae326d97b54f11f47d410569422989151a02bb",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.546875,
        0.93359375
      ],
      [
        0.55859375,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ],
      [
        0.41796875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.55859375,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ],
      [
        [
          0.41796875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f15/hurt.webp",
    "sha256": "677a1223d5811d3c83d96cc908369dc90816731a0c35b2738baa691f41e8fb6e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.546875,
        0.93359375
      ],
      [
        0.55859375,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ],
      [
        0.41796875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.55859375,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ],
      [
        [
          0.41796875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f15/down.webp",
    "sha256": "46a14260e0ebb7a901ae19b1041723bf6f6af2684c90aada795ebf278269ce92",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.546875,
        0.93359375
      ],
      [
        0.55859375,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ],
      [
        0.41796875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.546875,
          0.93359375
        ]
      ],
      [
        [
          0.55859375,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ],
      [
        [
          0.41796875,
          0.93359375
        ]
      ]
    ]
  }
},
 f16:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f16/strike.webp",
    "sha256": "fcf3211e4b1c74d53e9dc91d49966c54877653f3c339c6fcd349c8cbd8515c8f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f16/cast.webp",
    "sha256": "26d0b9cccc5e59374ce9d73723d6b2b3c1ba5f89dc988c5de76a1c7a7505b4bd",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f16/special.webp",
    "sha256": "84e717c790957cd35c82f640aa2f4a9f520d4d87780188eec549d62c909ce30e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f16/evade.webp",
    "sha256": "f3d778c2ac6df8cc2956dad2892ca833b515c48b4ec25994e75e9cfc0c545f60",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f16/hurt.webp",
    "sha256": "83563c359e9d8684e420d7d6532435d8a7659f24f3047da1ecc4b9e59e7a465a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f16/down.webp",
    "sha256": "670f12363f8503d8cf8a50b74fb12eb7b193d5cdca9e4aa3bbdc96e6e92f4e77",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  }
},
 f17:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f17/strike.webp",
    "sha256": "9c020cca7cd3e2de82f8239c4aca1ff6494ff2911fc7abc1c5b1d824770b3d10",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4765625,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f17/cast.webp",
    "sha256": "06ecc8c5c4109e9fab27f9b128b4f4355bb697eb15d12c20b36978d8dc57f756",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4765625,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f17/special.webp",
    "sha256": "c8350705d627e41a9f742151689b41e1feea41383046b2707ce6dc54a5af52c9",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4765625,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f17/evade.webp",
    "sha256": "c67b5604382e67792a3151563f11dcca887ba7d35476a549cd1aaf310fe33f19",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4765625,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f17/hurt.webp",
    "sha256": "201399c789c68990022d7086a2e2a716ea36d5f241378dc49c8144c6575d8d44",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4765625,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f17/down.webp",
    "sha256": "9401170a7e9dc98aa7f91c6d899b2132e037baf5fead2405a4123b59a23eead0",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.4765625,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ],
      [
        0.51171875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.4765625,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.51171875,
          0.93359375
        ]
      ]
    ]
  }
},
 f18:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f18/strike.webp",
    "sha256": "2efd6188754bfb8ab60e384e2832275f5e13d7bb78869b2d262b6f3a4eef6fbb",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.44921875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.44921875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f18/cast.webp",
    "sha256": "530452b268e5e441ce71a9f297abb06c10d6087adc21f46c99f57458e4508cf7",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.44921875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.44921875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f18/special.webp",
    "sha256": "407fa20feda447a4019a1b0f31aaa67f4a6a840bf283835a34460f3865ede795",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.44921875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.44921875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f18/evade.webp",
    "sha256": "12aad80dcc002202cb0a839d0d2fbfe80f070d26d1f37bdf607b0278201af75a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.44921875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.44921875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f18/hurt.webp",
    "sha256": "2cf93a19c516ba28f50b65bf58d6877e594be3e130b93602298fbe3316837ecf",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.44921875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.44921875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f18/down.webp",
    "sha256": "1506676f92352b2e881ff07cfc00401b24f72f806ca90cf512e7e56ae08f4c7a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.44921875,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.44921875,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ]
    ]
  }
},
 f19:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f19/strike.webp",
    "sha256": "5ad028578293e5b708132f6fd21e03a7d4819bf874cae21b154bbdb53c9047db",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f19/cast.webp",
    "sha256": "bb1a0e1dc4e31aaf9881d22410e79b85ba7564ee9157eb7656bf2105b03851e8",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f19/special.webp",
    "sha256": "8e38cc918a1b5fc923993bfdb3f197923d40d25bd62b3987b5012b16eea01d92",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f19/evade.webp",
    "sha256": "176674fa37e45dff45398a6f2f7546f41de6e5b074ee19b2e9089781e1d6b781",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f19/hurt.webp",
    "sha256": "56731b66a20a755b11c54010599830d9eafad3b43a3e626ee0e2456b54c8f974",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f19/down.webp",
    "sha256": "76a96e67ff0f8e7d37073287b912585fba627a48edf98aa04a10d6010e2e00bf",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ]
    ]
  }
},
 m8:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m8/strike.webp",
    "sha256": "8d59b47afa9d54adc66b2595d078410754b7eb2c2e6acf81b7cd5953c0908c0a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m8/cast.webp",
    "sha256": "f51b780ac67dd6ffd98f54a2c10c0424775f503ba6de4eda64f2054bda08574a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m8/special.webp",
    "sha256": "bcbc633df49d0a64f369afba3fbc9739ff55bb7be68768f623ad5a1aff52ab43",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m8/evade.webp",
    "sha256": "9d53209a32dc4335731cf1f22066db63af84e3137d2e4203bc01c654721c736e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m8/hurt.webp",
    "sha256": "4c845851860d8edac32753ccaa464c3dd0d00c3837622964ea8457b05ac0b232",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m8/down.webp",
    "sha256": "66790c02f11eb1b4dc8b612ea7afdec4d2def297d0398f526a82bd05c4e5475b",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ],
      [
        0.5078125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.5078125,
          0.93359375
        ]
      ]
    ]
  }
},
 m9:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/m9/strike.webp",
    "sha256": "323a4164a270da5dee7d54b702f8fee56daeba67ce50e44ffda5d97ff3a61046",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.49609375,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/m9/cast.webp",
    "sha256": "be06b0a737d52b9fbb563f192a1270651d5396391967f87007440d30f91777ad",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.49609375,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/m9/special.webp",
    "sha256": "34dfacfc01ecb96731ac6ff8ddbfbeca4e0d4f7dfd67cdf861d1acc00f98f3e1",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.49609375,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/m9/evade.webp",
    "sha256": "ad7fd18de8f674bd6e2353450e3a6d1a6f2b7284b9c0ff42fd73ab0069fe794c",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.49609375,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/m9/hurt.webp",
    "sha256": "cb04493286338f0ef47bf75fdb0dc8a1b6047cf7e3c18f7b2ce2e70963a7572f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.49609375,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/m9/down.webp",
    "sha256": "faa2fa16117f16c5dde673283fc0206af99e924da7f00a46d93b1c13eaa6116b",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.49609375,
        0.93359375
      ],
      [
        0.50390625,
        0.93359375
      ],
      [
        0.49609375,
        0.93359375
      ],
      [
        0.5,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.50390625,
          0.93359375
        ]
      ],
      [
        [
          0.49609375,
          0.93359375
        ]
      ],
      [
        [
          0.5,
          0.93359375
        ]
      ]
    ]
  }
},
 f10:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f10/strike.webp",
    "sha256": "a52b0e021edd31ea53d22e77e2b5ae70e972c9558afb8ae72c7eb189dbf6728c",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.47265625,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.47265625,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f10/cast.webp",
    "sha256": "504e55dc97cf38311d9a26fd3cf4edc004d65dfd7090bac8b9cd7673a789d538",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.47265625,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.47265625,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f10/special.webp",
    "sha256": "5786c3818bf82ada7ab08b053e5e65cfeed038dc8eddf5f4bc96bafe02cf8efa",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.47265625,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.47265625,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f10/evade.webp",
    "sha256": "df185ab723c2fa9ba9e89acc781a408e26ecb986c51ce7f357d4d7f57c73d462",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.47265625,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.47265625,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f10/hurt.webp",
    "sha256": "576eac337abd6c2681a4f169a81a0ebd583b52955e793e93c376bb0d4e7c8e7a",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.47265625,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.47265625,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f10/down.webp",
    "sha256": "9df8b086908092c42c0cd22091f33da03278ea00a9fffaab47c77aee7bd28fac",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.47265625,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.47265625,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ]
    ]
  }
},
 f11:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f11/strike.webp",
    "sha256": "de0984dbd32b8187d844d61fe1a4bc16bac9dd169cce0aaafb5a5ace53cc166e",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.53515625,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.53515625,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f11/cast.webp",
    "sha256": "2180597cf977a1b7f4e7f4bc75b45de3fa52aac3529f258c3eacb1b4eff848b1",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.53515625,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.53515625,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f11/special.webp",
    "sha256": "2cc9a8115aa48617ab947d30e7802a2413ee8921c178f9745a45d64cb4460be7",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.53515625,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.53515625,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f11/evade.webp",
    "sha256": "e182d02f39710b37c8719d380f9a7a64447b9a6b38958fc427d7e597a554c7f3",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.53515625,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.53515625,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f11/hurt.webp",
    "sha256": "a434679912f38b81612bc6b9e76066eeeb8ae0cd1719f62bb5a3e16ef16b476f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.53515625,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.53515625,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f11/down.webp",
    "sha256": "db0b8ccbeb4539d0dcd41edb58e6490678ab334a628e08bd71e53b2eac4507e1",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.53515625,
        0.93359375
      ],
      [
        0.51953125,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.453125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.53515625,
          0.93359375
        ]
      ],
      [
        [
          0.51953125,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.453125,
          0.93359375
        ]
      ]
    ]
  }
},
 f12:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f12/strike.webp",
    "sha256": "655dfe669b9d812eecf93ac527fff498bc22efa55f5fd8743ee84eb139025858",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.484375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f12/cast.webp",
    "sha256": "53d62a288c1eac39256832f6d07ac8ce54393fce36abf06c369d4743b6babc3b",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.484375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f12/special.webp",
    "sha256": "7772f11b515a268715bff3d41faba412ad16e92c98c70d34230d9f68c4086822",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.484375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f12/evade.webp",
    "sha256": "11c987aa1084ab3b0fc1de168f9af8eb2d9b0e2b0e9918ab652b812b3e627351",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.484375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f12/hurt.webp",
    "sha256": "c4ddbce27b0ca3e254a6bc50692abef6b8fbf87862992619745655b7a8832ec6",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.484375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f12/down.webp",
    "sha256": "ed808be909af902eac6dbea29063087756032484fa3a314dfd9463f5462c0cd9",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.484375,
        0.93359375
      ],
      [
        0.54296875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ],
      [
        0.48828125,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.54296875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ],
      [
        [
          0.48828125,
          0.93359375
        ]
      ]
    ]
  }
},
 f13:{
  "strike": {
    "file": "sprites/frontier-quarter/hero-actions/f13/strike.webp",
    "sha256": "88a7828c855dc3747686000b1f87a52ff0e4ce9eb69e18837ea89af60fa5e434",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "cast": {
    "file": "sprites/frontier-quarter/hero-actions/f13/cast.webp",
    "sha256": "9551393dc4bbce98bdd8966936630a41fdbb04d6e056298260fe3b893d65f45f",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "special": {
    "file": "sprites/frontier-quarter/hero-actions/f13/special.webp",
    "sha256": "21fd8d88c6b72b5a7d6f626d2573d15c70f665827c813b34ce89d7694541a1ed",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "evade": {
    "file": "sprites/frontier-quarter/hero-actions/f13/evade.webp",
    "sha256": "4725b686f06965d0d7ac7b26b7d38db1dece6ae8a7a0e74694ad73fa49d88501",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "hurt": {
    "file": "sprites/frontier-quarter/hero-actions/f13/hurt.webp",
    "sha256": "69f8c1e62bc4ab5faf4b29ae2ac064e4b3e2dc51541803c551b79e2254a27605",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  },
  "down": {
    "file": "sprites/frontier-quarter/hero-actions/f13/down.webp",
    "sha256": "5c4c183a5003d008124270006679e214eaf0b89826709f9358a28035b03d4979",
    "cell": 256,
    "frames": [
      100
    ],
    "standingFeet": [
      [
        0.5078125,
        0.93359375
      ],
      [
        0.484375,
        0.93359375
      ],
      [
        0.4921875,
        0.93359375
      ],
      [
        0.48046875,
        0.93359375
      ]
    ],
    "feet": [
      [
        [
          0.5078125,
          0.93359375
        ]
      ],
      [
        [
          0.484375,
          0.93359375
        ]
      ],
      [
        [
          0.4921875,
          0.93359375
        ]
      ],
      [
        [
          0.48046875,
          0.93359375
        ]
      ]
    ]
  }
},
 f8:{
  strike:{file:'sprites/frontier-quarter/hero-actions/f8/strike.webp',sha256:'23096677dd0ced04fadc6fe69d894bf91ded8e6521bc22f6fe91f9d5f34d0403',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(119,232)],[ground(145,232)],[ground(112,232)],[ground(139,232)]]},
  cast:{file:'sprites/frontier-quarter/hero-actions/f8/cast.webp',sha256:'dd197fba5dc8e5d46373ed053ae19e22861eb8318d1ff3719013c72f6590f701',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(112,232)],[ground(128,232)],[ground(128,232)],[ground(143,232)]]},
  special:{file:'sprites/frontier-quarter/hero-actions/f8/special.webp',sha256:'8e4dfab47fc61094095f0009698c5806e0e4188f647b6c14de48ecf5670a76af',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(136,232)],[ground(132,232)],[ground(126,232)],[ground(119,232)]]},
  evade:{file:'sprites/frontier-quarter/hero-actions/f8/evade.webp',sha256:'079469a2444251e9956325ac7975411fae3a04e5bc26e1f4fecd587c959ef7db',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(116,232)],[ground(136,232)],[ground(124,232)],[ground(138,232)]]},
  hurt:{file:'sprites/frontier-quarter/hero-actions/f8/hurt.webp',sha256:'e86d34ec165b8d91a0b28e09d48e84391ded5f20da46515110781c7bdd4133f4',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(102,232)],[ground(97,232)],[ground(159,232)],[ground(143,232)]]},
  down:{file:'sprites/frontier-quarter/hero-actions/f8/down.webp',sha256:'318ee56d99e27a13d2531bb2508679eafaf9eda04c12130a87d3936ea60b4498',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(128,232)],[ground(128,232)],[ground(128,232)],[ground(128,232)]]},
 },
 f9:{
  strike:{file:'sprites/frontier-quarter/hero-actions/f9/strike.webp',sha256:'680e93daf3d110bebd202d025950a06b08fe7af69789cc3899358c1fffb83ded',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(118,232)],[ground(127,232)],[ground(121,232)],[ground(140,232)]]},
  cast:{file:'sprites/frontier-quarter/hero-actions/f9/cast.webp',sha256:'1efd1b7f6032d4b613553900a268c04ed3d148e0ac545edc0e61ccf6d9c0b62a',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(117,232)],[ground(123,232)],[ground(129,232)],[ground(134,232)]]},
  special:{file:'sprites/frontier-quarter/hero-actions/f9/special.webp',sha256:'169945384003c115ca09ad5964876bc1989484ddfe8a024cda896e4a8da7e735',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(117,232)],[ground(122,232)],[ground(138,232)],[ground(136,232)]]},
  evade:{file:'sprites/frontier-quarter/hero-actions/f9/evade.webp',sha256:'b1a7c19ef49a3e92bc8857d59fe885358bafa88e388805dd619e191666e877db',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(113,232)],[ground(125,232)],[ground(121,232)],[ground(138,232)]]},
  hurt:{file:'sprites/frontier-quarter/hero-actions/f9/hurt.webp',sha256:'f491f38614c06fbfe54c44ca814130564be48c9c5189137099cf15e2750e3da3',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(108,232)],[ground(121,232)],[ground(139,232)],[ground(154,232)]]},
  down:{file:'sprites/frontier-quarter/hero-actions/f9/down.webp',sha256:'c62eda3488c6a4dc6958fad1dc040d06788e554718aef6d69f8d49c839ae19c3',cell:256,frames:[100],standingFeet:[ground(136,232),ground(126,232),ground(130,232),ground(120,232)],feet:[[ground(128,232)],[ground(128,232)],[ground(128,232)],[ground(128,232)]]},
 },
 f7:{
  strike:{file:'sprites/frontier-quarter/hero-actions/f7/strike.webp',sha256:'e7ad5d20162e11e8a028e93ffc3fef8f9d5ab030989592120890f5923132ff0e',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(115,232)],[ground(144,232)],[ground(108,232)],[ground(138,232)]]},
  cast:{file:'sprites/frontier-quarter/hero-actions/f7/cast.webp',sha256:'ee530818be14012c75fc451acde22d361e7f8d88e7995184c7c8b32fa07e7b62',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(110,232)],[ground(130,232)],[ground(133,232)],[ground(145,232)]]},
  special:{file:'sprites/frontier-quarter/hero-actions/f7/special.webp',sha256:'792b48f6e720d7edc72d22d2afd3b87be53a4560555a75c6f9b48ba8fdb7f999',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(137,232)],[ground(138,232)],[ground(118,232)],[ground(116,232)]]},
  evade:{file:'sprites/frontier-quarter/hero-actions/f7/evade.webp',sha256:'5f62172f37aace193c5dd23fdcb18c3560f1b08bbc06e2e5ad7d8d489be74ecb',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(132,232)],[ground(123,232)],[ground(143,232)],[ground(120,232)]]},
  hurt:{file:'sprites/frontier-quarter/hero-actions/f7/hurt.webp',sha256:'4a2683de1f7c479538c986396714f40d72b1f12bf4ea5484024b37105d7ecd79',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(115,232)],[ground(111,232)],[ground(139,232)],[ground(138,232)]]},
  down:{file:'sprites/frontier-quarter/hero-actions/f7/down.webp',sha256:'cdaae8dad6b82d3c0eb21124fec27d349609df88dd4cb0023dff945a6c49a55c',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(128,232)],[ground(128,232)],[ground(128,232)],[ground(128,232)]]},
 },
 f6:{
  strike:{file:'sprites/frontier-quarter/hero-actions/f6/strike.webp',sha256:'389e86780ee4f6b8acc87a654d67d85d93062af26cf8cc485c699faf081c1086',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(111,232)],[ground(107,232)],[ground(157,232)],[ground(147,232)]]},
  cast:{file:'sprites/frontier-quarter/hero-actions/f6/cast.webp',sha256:'943d6c0837318a29ef752854c799f524442b032d11022202ddf5dfcf53828298',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(111,232)],[ground(110,232)],[ground(146,232)],[ground(144,232)]]},
  special:{file:'sprites/frontier-quarter/hero-actions/f6/special.webp',sha256:'6942960e568a15348760f3788fa992e57421775823d83f5ab0e5418d39f9de22',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(121,232)],[ground(137,232)],[ground(122,232)],[ground(135,232)]]},
  evade:{file:'sprites/frontier-quarter/hero-actions/f6/evade.webp',sha256:'74e57909deb728ddc31c809b9323829ce0821d8aba93a67d033c87f5ae2d9e84',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(109,232)],[ground(132,232)],[ground(131,232)],[ground(142,232)]]},
  hurt:{file:'sprites/frontier-quarter/hero-actions/f6/hurt.webp',sha256:'f5685b7d4937706fcfbe123ba9d96e106e2fdc526b58e8ec466bb197a3d4ea92',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(123,232)],[ground(133,232)],[ground(104,232)],[ground(113,232)]]},
  down:{file:'sprites/frontier-quarter/hero-actions/f6/down.webp',sha256:'b75235ca543a29233ccd8d6cdd33cd6204b8e2edcb66e4a82c699d335b5ec4c4',cell:256,frames:[100],standingFeet:[ground(138,232),ground(128,232),ground(128,232),ground(118,232)],feet:[[ground(128,232)],[ground(128,232)],[ground(128,232)],[ground(128,232)]]},
 },
 f4:{
  strike:{file:'sprites/frontier-quarter/hero-actions/f4/strike.webp',sha256:'a20574e4b3ec6c564b5cffa15298e862434f8a290c7a504666ce4478277fec5b',cell:256,frames:[100],standingFeet:[ground(130,232),ground(132,232),ground(124,232),ground(126,232)],feet:[[ground(111,232)],[ground(116,232)],[ground(140,232)],[ground(144,232)]]},
  cast:{file:'sprites/frontier-quarter/hero-actions/f4/cast.webp',sha256:'b05457bbefe9c85f787c97bb6187c6a64c9361768dbd4c5a50adf50b5b50f2a7',cell:256,frames:[100],standingFeet:[ground(130,232),ground(132,232),ground(124,232),ground(126,232)],feet:[[ground(104,232)],[ground(118,232)],[ground(136,232)],[ground(156,232)]]},
  special:{file:'sprites/frontier-quarter/hero-actions/f4/special.webp',sha256:'821d354a159044807ea4c62ebec35ec91712521499e4e0eb3fa52dc070e649f2',cell:256,frames:[100],standingFeet:[ground(130,232),ground(132,232),ground(124,232),ground(126,232)],feet:[[ground(123,232)],[ground(127,232)],[ground(129,232)],[ground(129,232)]]},
  evade:{file:'sprites/frontier-quarter/hero-actions/f4/evade.webp',sha256:'1378d8f29bcb1b535a952bc00a1dee452b487cc48046ad144bc77f522feaebcf',cell:256,frames:[100],standingFeet:[ground(130,232),ground(132,232),ground(124,232),ground(126,232)],feet:[[ground(118,232)],[ground(127,232)],[ground(128,232)],[ground(139,232)]]},
  hurt:{file:'sprites/frontier-quarter/hero-actions/f4/hurt.webp',sha256:'8b38df6ddc538f863baa1b86f45deacae74d6767025ff675965af49761005e4d',cell:256,frames:[100],standingFeet:[ground(130,232),ground(132,232),ground(124,232),ground(126,232)],feet:[[ground(131,232)],[ground(113,232)],[ground(142,232)],[ground(136,232)]]},
  down:{file:'sprites/frontier-quarter/hero-actions/f4/down.webp',sha256:'d3e5c4c76a6e1eb58b4024f7a3e70148db8b2490e2861ee692128d67d434602a',cell:256,frames:[100],standingFeet:[ground(130,232),ground(132,232),ground(124,232),ground(126,232)],feet:[[ground(128,232)],[ground(128,232)],[ground(128,232)],[ground(128,232)]]},
 },
 f5:{
  strike:{file:'sprites/frontier-quarter/hero-actions/f5/strike.webp',sha256:'fc80bca86108a5acdb31374cef4601ef30643d972361acaf8e58b444fe3b107b',cell:256,frames:[100],standingFeet:[ground(138,232),ground(121,232),ground(135,232),ground(118,232)],feet:[[ground(122,232)],[ground(137,232)],[ground(119,232)],[ground(134,232)]]},
  cast:{file:'sprites/frontier-quarter/hero-actions/f5/cast.webp',sha256:'c5dec73d547edfe5b9c23dd9470fcd33532f8d03c599e2e11217920a54811e5f',cell:256,frames:[100],standingFeet:[ground(138,232),ground(121,232),ground(135,232),ground(118,232)],feet:[[ground(118,232)],[ground(122,232)],[ground(138,232)],[ground(136,232)]]},
  special:{file:'sprites/frontier-quarter/hero-actions/f5/special.webp',sha256:'363804e7c69387d253a6b4aae00cff5b27b0028cfc2ea5681950fb70a4f4f9a1',cell:256,frames:[100],standingFeet:[ground(138,232),ground(121,232),ground(135,232),ground(118,232)],feet:[[ground(134,232)],[ground(149,232)],[ground(114,232)],[ground(117,232)]]},
  evade:{file:'sprites/frontier-quarter/hero-actions/f5/evade.webp',sha256:'696d78489415ba66209e835c223576f929af35fb638cd0ad0544ee5282935ef9',cell:256,frames:[100],standingFeet:[ground(138,232),ground(121,232),ground(135,232),ground(118,232)],feet:[[ground(155,232)],[ground(137,232)],[ground(119,232)],[ground(104,232)]]},
  hurt:{file:'sprites/frontier-quarter/hero-actions/f5/hurt.webp',sha256:'732a3a6e2c17d2ac7f6eb29b7809fb31eb490f3edeefd275842e901f6512f26d',cell:256,frames:[100],standingFeet:[ground(138,232),ground(121,232),ground(135,232),ground(118,232)],feet:[[ground(135,232)],[ground(140,232)],[ground(124,232)],[ground(118,232)]]},
  down:{file:'sprites/frontier-quarter/hero-actions/f5/down.webp',sha256:'3c47734b83efca2143d2b322897222ad7d5b43028e67f3f1cf298be1696828b9',cell:256,frames:[100],standingFeet:[ground(138,232),ground(121,232),ground(135,232),ground(118,232)],feet:[[ground(128,232)],[ground(128,232)],[ground(128,232)],[ground(128,232)]]},
 },
 f3:{
  down:motion('f3','down','1927fd92a08deafac180cfaf6ac3f21951fd9b61e956c7277fc0546a7809f965',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('f3','hurt','95556c51362e47e21573acda6c51caa39685641c132f7d3e457e0f02b845adcc',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('f3','evade','dcdfd790c3aba01f2b4085b48c6d2e42cbac24570ac2446a1f69703054cc7ba8',[32,43,62,39],[[6,7,9,6],[6,7,9,6],[6,7,9,6],[6,7,9,6]]),
  special:motion('f3','special','de3bfc170c9616e9ecaf61a8534d587a7ddb5ce527c24a1f255513dc7cc904ba',[40,48,78,44],[[5,5,-9,3],[5,5,-9,3],[5,5,-9,3],[5,5,-2,3]]),
  cast:motion('f3','cast','ce72aeb9467551c37d873da762a094ecc4cd4b135b93545b281601f2fc968ab6',[40,42,57,31],[[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6]]),
  strike:motion('f3','strike','c220cb2482d4ed2a491e3b6838bd4076c96de32c0eee693b001e3231ca509242',[42,50,72,46],[[5,1,-7,5],[5,1,-7,5],[5,1,-7,5],[5,1,-7,5]]),
 },
 m3:{
  down:motion('m3','down','8b28a0fafd403a580c75ac302cbe15b35847689d070e2a8c8e97e1a21fa97548',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('m3','hurt','e181a874aaf584ef2cfd46930dce8c36af2d3d32766d64eb5bd15b7933a1243f',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('m3','evade','abbfcfbfb83a82360df85dfbeb1464128a799b0fc7e5637dd61d961ae39e03ae',[32,43,62,39],[[1,5,7,0],[1,5,7,0],[1,5,7,0],[1,5,7,0]]),
  special:motion('m3','special','45e73b293bc4b102b3f55f3d8032c768d2968f8f5c27a663621b822761f7ff30',[40,48,78,44],[[1,6,7,0],[1,6,7,0],[1,6,7,0],[1,6,7,0]]),
  cast:motion('m3','cast','6e7995c745b6db719e16aa8652a3db0c03d396d05f903731ad93b53d70145a66',[40,42,57,31],[[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0]]),
  strike:motion('m3','strike','d38ad7d82e73f9c933e90bf079f62049d5d4b8ae706b332422e4a5ed8e2af490',[42,50,72,46],[[1,-18,-32,1],[1,-18,-32,1],[1,-18,-32,1],[1,-18,-32,1]]),
 },
 m2:{
  down:motion('m2','down','567dd5d0c8c6e93165965998eab217213a21e43add470429538ce52d64c00b30',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('m2','hurt','67ceead14af33c3cd7c14e8707545a5fbb959d3a669ac5ceae25cfc1e9aefba2',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('m2','evade','680208ba34e4afb0ccad33cff53e055669c4f6b409a20358eadbd240b201200a',[32,43,62,39],[[1,5,7,0],[1,5,7,0],[1,5,7,0],[1,5,7,0]]),
  special:motion('m2','special','3689719ed457dbabad5db9c52d67a1642a5145d6af3eb6d4cceb41bfaeb6cafd',[40,48,78,44],[[1,6,7,0],[1,6,7,0],[1,6,7,0],[1,6,7,0]]),
  cast:motion('m2','cast','d1e917ef999001d088ed5e61e16cb89fed9898cc4479a46ebcdaa20978c6e422',[40,42,57,31],[[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0],[0,-2,-8,0]]),
  strike:motion('m2','strike','a871c8300f44e9264f3548c14154f1b96490b0b51b28b319d104d5806932456d',[46,48,71,45],[[-4,-23,-31,-4],[8,-9,-22,8],[-8,-9,-22,-8],[-4,-23,-31,-4]])},
 f2:{
  down:motion('f2','down','da39859e3170594afd2419644fe9ca5e2b8bb872a877408e6ca8d3a362db4854',[55,52,60,105],[[4,3,0,0],[4,3,0,0],[4,3,0,0],[4,3,0,0]]),
  hurt:motion('f2','hurt','df9644f8a8bf3dca835cd8fc2c74615d6f1a6e5516ecf0954c7a7ed53017140b',[27,61,49,39],[[3,8,3,3],[3,8,3,3],[3,8,3,3],[3,8,3,3]]),
  evade:motion('f2','evade','80872b5adf2618431c51686d7a2f8221b336f12ace9787388799eee76df84cf7',[32,43,62,39],[[6,7,9,6],[6,7,9,6],[6,7,9,6],[6,7,9,6]]),
  special:motion('f2','special','5bb806682fcd2973f494b928a6031482deda1cf825f4495d311be5c666ea02b4',[40,48,78,44],[[5,5,-9,3],[5,5,-9,3],[5,5,-9,3],[5,5,-9,3]]),
  cast:motion('f2','cast','e5b55faaa680fac8edafcbd58188586945fdd8c075d27338171c66649599aac8',[40,42,57,31],[[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6],[6,-1,-13,6]]),
  strike:motion('f2','strike','b17f2cebe49b3c83b58aa8ec554eafe58bf04fdaf12f0af37865d951c2ca3e09',[46,48,71,45],[[6,0,-2,6],[5,1,-8,5],[5,1,-8,5],[6,0,-2,6]])},
 f1:{
  strike:motion('f1','strike','ed381f8c9c69ff5617fbf0e2e01d0646cc85e5093304df6134b705ffd25e8441',[45,52,72,41],[[4,3,-11,4],[4,3,-11,4],[4,3,-11,4],[4,3,-11,4]]),
  cast:motion('f1','cast','8b83d10403aa2e65bd1f6c3338cc524372057d2ecdfab05aec3be18bf9584d59',[40,42,57,31],[[5,3,-6,5],[5,3,-6,5],[5,3,-6,5],[5,3,-6,5]]),
  special:motion('f1','special','cd55f71aa0788940c95be36909388189c37fa271b1341d03ed3fac3823af2a24',[40,48,78,44],[[3,1,2,6],[3,1,2,6],[3,1,2,6],[3,1,2,6]]),
  evade:motion('f1','evade','63ea1108a5bdba95f5824e5e8329dbf19b468510c813feae65dc2f0bb10512a9',[32,43,62,39],[[4,6,8,3],[4,6,8,3],[4,6,8,3],[4,6,8,3]]),
  hurt:motion('f1','hurt','43a692f76b1fdbeb0dc86cc36875f23595b94fe66346cc041f966be61dd1a512',[27,61,49,39],[[4,7,6,3],[4,7,6,3],[4,7,6,3],[4,7,6,3]]),
  down:motion('f1','down','2a5cc5f88a735e003b501798fa37960fe1f0aee82c2c6c4f34d727eee8a7ae61',[55,52,60,105],[[4,4,0,0],[4,4,0,0],[4,4,0,0],[4,4,0,0]]),
 },
 m1:{
  strike:motion('m1','strike','fa258b8f8bf613cbe774ffbb1b8d14952633667171d4fa0491ffceee186089f3',[45,52,72,41],[[4,3,-2,4],[4,3,-2,4],[4,3,-2,4],[4,3,-2,4]]),
  cast:motion('m1','cast','f20f9622b97d897066e60cae0a7d3e7672225e4bc2d8436387acefb87a82c50c',[40,42,57,31],[[5,3,-6,5],[5,3,-6,5],[5,3,-6,5],[5,3,-6,5]]),
  special:motion('m1','special','732d27ec25c92b6586e7cba745aae370ad43eb1813bf52a658515d53126c00dc',[40,48,78,44],[[3,1,2,6],[3,1,2,6],[3,1,2,6],[3,1,2,6]]),
  evade:motion('m1','evade','d744214a3b98b5019305e2d35fb3b38186158487f125cbe3a775a4aab5ddeee0',[32,43,62,39],[[4,6,8,3],[4,6,8,3],[4,6,8,3],[4,6,8,3]]),
  hurt:motion('m1','hurt','e3e5b11b93b2c6814c4d5b5e58538c9ebb2273de462acdab546b888b02475f56',[27,61,49,39],[[4,7,6,3],[4,7,6,3],[4,7,6,3],[4,7,6,3]]),
  down:motion('m1','down','593a4ca49b86139dc4fde224111dfeb79c971b6775838464b072408db5840eb0',[55,52,60,105],[[4,4,0,0],[4,4,0,0],[4,4,0,0],[4,4,0,0]]),
 },
 // f4 is intentionally absent: its delivered RIFF was truncated. m4
 // uses independently measured boot-contact centroids from the actual atlas.
 m7:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m7/strike.webp",
  "sha256": "b11544d8abff9cd48ee0b2f237596f553c48110be8745930dac1788642f46b7e",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.5078125,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.46875,
      0.93359375
    ],
    [
      0.46484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.46875,
        0.93359375
      ]
    ],
    [
      [
        0.46484375,
        0.93359375
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m7/cast.webp",
  "sha256": "59c15ec57c4c7c4b145183fd0901bf2d1ad4a052232eb0211f3161bf873840e4",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.5078125,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.46875,
      0.93359375
    ],
    [
      0.46484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.46875,
        0.93359375
      ]
    ],
    [
      [
        0.46484375,
        0.93359375
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m7/special.webp",
  "sha256": "230371fd292f58591bbda2cdfd5ddd5c8d112ec41a5ab4c64662fdc238ee619f",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.5078125,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.46875,
      0.93359375
    ],
    [
      0.46484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.46875,
        0.93359375
      ]
    ],
    [
      [
        0.46484375,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m7/evade.webp",
  "sha256": "844a695442b0141bf5bcb0bbe27810876f7c8a9d84cc33d88e150949100e0e99",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.5078125,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.46875,
      0.93359375
    ],
    [
      0.46484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.46875,
        0.93359375
      ]
    ],
    [
      [
        0.46484375,
        0.93359375
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m7/hurt.webp",
  "sha256": "8427562e8b4da6ae86d4165ffe6005c0398f16a5498485aa3b4d44fe373606fe",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.5078125,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.46875,
      0.93359375
    ],
    [
      0.46484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.46875,
        0.93359375
      ]
    ],
    [
      [
        0.46484375,
        0.93359375
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m7/down.webp",
  "sha256": "182806965717ef3aef3e0bd551689e7c4341f74b52f1e9d0aa172ee460fc140c",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.5078125,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.46875,
      0.93359375
    ],
    [
      0.46484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.46875,
        0.93359375
      ]
    ],
    [
      [
        0.46484375,
        0.93359375
      ]
    ]
  ]
},
 },
 m15:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m15/strike.webp",
  "sha256": "2f777e3331395277fb59d531a8ef26693d04ac3ee759b91eb39b5dec7013239a",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.48828125,
      0.93359375
    ],
    [
      0.51171875,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.48828125,
        0.93359375
      ]
    ],
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m15/cast.webp",
  "sha256": "3e608f1d8ac7bfdf19ccfcd266dc25abcbcaa61767dc50a986ecaa81a8cf71d9",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.48828125,
      0.93359375
    ],
    [
      0.51171875,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.48828125,
        0.93359375
      ]
    ],
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m15/special.webp",
  "sha256": "544466e527b5e332dbba527d94f43c11247e2bdb8a0992f9086c7384d5eae77f",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.48828125,
      0.93359375
    ],
    [
      0.51171875,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.48828125,
        0.93359375
      ]
    ],
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m15/evade.webp",
  "sha256": "5c3b7f9c9d208eb4c3fa5fe1c44e56c29e16ea167bef13065fb7751bc6a0dc70",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.48828125,
      0.93359375
    ],
    [
      0.51171875,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.48828125,
        0.93359375
      ]
    ],
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m15/hurt.webp",
  "sha256": "92cad2c89c8cad2d3d5ce43d1732529e76037e04ea7f6591a64de981acafff3b",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.48828125,
      0.93359375
    ],
    [
      0.51171875,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.48828125,
        0.93359375
      ]
    ],
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m15/down.webp",
  "sha256": "7058396916178d65a1080dd118e84793b7b04c57cc666f204f349fcb5d074770",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.48828125,
      0.93359375
    ],
    [
      0.51171875,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.48828125,
        0.93359375
      ]
    ],
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ]
  ]
},
 },
 m17:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m17/strike.webp",
  "sha256": "9c5fbdba0e73c459289ce80f472d2c9dee802e9674be29e2564eaa8137fcad48",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.4765625,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ],
    [
      0.54296875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ],
    [
      [
        0.54296875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m17/cast.webp",
  "sha256": "74d1fd325837609a80f07eb66bc2b054eb9d5c38002c1149a6935d558cefbe54",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.4765625,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ],
    [
      0.54296875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ],
    [
      [
        0.54296875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m17/special.webp",
  "sha256": "662b49951bd2b0318b3d78506d4ab22e71fec37a39422379bb5704c17ffd4119",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.4765625,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ],
    [
      0.54296875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ],
    [
      [
        0.54296875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m17/evade.webp",
  "sha256": "d85bffc6d13d404e56fe954c1ddefb2396592fd66e43c55fdfbe983225d3cb5c",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.4765625,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ],
    [
      0.54296875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ],
    [
      [
        0.54296875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m17/hurt.webp",
  "sha256": "16a3e1ab55d813b742d1e5af485e2a9b788cdcab205561087fd4bdd6640650b5",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.4765625,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ],
    [
      0.54296875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ],
    [
      [
        0.54296875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m17/down.webp",
  "sha256": "eadff87093306d8d77f14017ec250ae1167dbfc84827782ee1447e0ee5e54889",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.4765625,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ],
    [
      0.54296875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ],
    [
      [
        0.54296875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ]
  ]
},
 },
 m18:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m18/strike.webp",
  "sha256": "1669e097908e435677baf3d74fde9317199228a7444ce6375586ac06fa1e244f",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.50390625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48828125,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.50390625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48828125,
        0.93359375
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m18/cast.webp",
  "sha256": "b65be46cbd663e661dbf6cfc0de6fec83293cc73487c588b651e6400f03cb48e",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.50390625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48828125,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.50390625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48828125,
        0.93359375
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m18/special.webp",
  "sha256": "5863155f8467ceb1f36cfd729facb16cbd8f35205d17873ceca9dd3c31b0978f",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.50390625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48828125,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.50390625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48828125,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m18/evade.webp",
  "sha256": "ddbfefff7e1888c18b502b91aa97e0d67c33c656b046a0dfec927412dd824d40",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.50390625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48828125,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.50390625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48828125,
        0.93359375
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m18/hurt.webp",
  "sha256": "189f67f8da7082b60a2f8db36b2e36160a81ca0e0114267995ab39018573a7c8",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.50390625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48828125,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.50390625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48828125,
        0.93359375
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m18/down.webp",
  "sha256": "e04b76e4fd48d1ef8843ca1e2842ee5eb9ce62e78a796c36f877fe13132da0af",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.50390625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ],
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48828125,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.50390625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ],
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48828125,
        0.93359375
      ]
    ]
  ]
},
 },
 m19:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m19/strike.webp",
  "sha256": "474bd06f6a8ae6946bc5fcc5f75f3586c4d62b3ce5bf047ccf1d45b54db42867",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51171875,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.47265625,
      0.93359375
    ],
    [
      0.4375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.47265625,
        0.93359375
      ]
    ],
    [
      [
        0.4375,
        0.93359375
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m19/cast.webp",
  "sha256": "275f5d93cdcee9e7904e1edc2b068e9cb221d554fbd2b20aa14e0d4017bbb568",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51171875,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.47265625,
      0.93359375
    ],
    [
      0.4375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.47265625,
        0.93359375
      ]
    ],
    [
      [
        0.4375,
        0.93359375
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m19/special.webp",
  "sha256": "0097b1c079f4ac4452779715f298f6bd3e8a95e91c6f75450120dac56e7a6d82",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51171875,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.47265625,
      0.93359375
    ],
    [
      0.4375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.47265625,
        0.93359375
      ]
    ],
    [
      [
        0.4375,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m19/evade.webp",
  "sha256": "6f5e07d260c8cf83d36187a7cf9e8647ddaa1448b567e6134a165bc35505c046",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51171875,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.47265625,
      0.93359375
    ],
    [
      0.4375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.47265625,
        0.93359375
      ]
    ],
    [
      [
        0.4375,
        0.93359375
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m19/hurt.webp",
  "sha256": "cd87d6461e0e4e1307f43516b82498ea409343e63ed012e2db0de67020da79fa",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51171875,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.47265625,
      0.93359375
    ],
    [
      0.4375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.47265625,
        0.93359375
      ]
    ],
    [
      [
        0.4375,
        0.93359375
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m19/down.webp",
  "sha256": "2f6e41b7a576b1ef8e4ae32938d224c91978ad51cdbfed830333a8383c61d5ad",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51171875,
      0.93359375
    ],
    [
      0.5234375,
      0.93359375
    ],
    [
      0.47265625,
      0.93359375
    ],
    [
      0.4375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51171875,
        0.93359375
      ]
    ],
    [
      [
        0.5234375,
        0.93359375
      ]
    ],
    [
      [
        0.47265625,
        0.93359375
      ]
    ],
    [
      [
        0.4375,
        0.93359375
      ]
    ]
  ]
},
 },
 m20:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m20/strike.webp",
  "sha256": "2d73e4b0c22442ef85fde15f4fd683fcb4079c0dadcc3b79c2b80705b60bd859",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.92578125
    ],
    [
      0.4765625,
      0.9296875
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.453125,
      0.9296875
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.92578125
      ]
    ],
    [
      [
        0.4765625,
        0.9296875
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.453125,
        0.9296875
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m20/cast.webp",
  "sha256": "107c4518e8614848e4a09b399c4d2cf685d3e727463227851e4498bda7fab027",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.92578125
    ],
    [
      0.4765625,
      0.9296875
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.453125,
      0.9296875
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.92578125
      ]
    ],
    [
      [
        0.4765625,
        0.9296875
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.453125,
        0.9296875
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m20/special.webp",
  "sha256": "5da7216e7776c1e3a2249644e9bd44861dc5b78da48cc115dafb9d482815c6d0",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.92578125
    ],
    [
      0.4765625,
      0.9296875
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.453125,
      0.9296875
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.92578125
      ]
    ],
    [
      [
        0.4765625,
        0.9296875
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.453125,
        0.9296875
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m20/evade.webp",
  "sha256": "6cd687f7a991347052c77aeae7568053f62060b4482bbd68b7a8d2594edad0cd",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.92578125
    ],
    [
      0.4765625,
      0.9296875
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.453125,
      0.9296875
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.92578125
      ]
    ],
    [
      [
        0.4765625,
        0.9296875
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.453125,
        0.9296875
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m20/hurt.webp",
  "sha256": "7454d56231e4d76a030bb9be15e1b2df7f854d22da2e9ef7f2cc272bbf0dc611",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.92578125
    ],
    [
      0.4765625,
      0.9296875
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.453125,
      0.9296875
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.92578125
      ]
    ],
    [
      [
        0.4765625,
        0.9296875
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.453125,
        0.9296875
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m20/down.webp",
  "sha256": "55f26966e53a0c100236107ee062cc80a752e1aa1fc60b47e8ea4d7eb9ddfd87",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.92578125
    ],
    [
      0.4765625,
      0.9296875
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.453125,
      0.9296875
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.92578125
      ]
    ],
    [
      [
        0.4765625,
        0.9296875
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.453125,
        0.9296875
      ]
    ]
  ]
},
 },

 m6:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m6/strike.webp",
  "sha256": "84804c86a5f44a6668c82153b8442e6f4ad5c186e339aaec29a09e9d54361d4a",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.546875,
      0.93359375
    ],
    [
      0.4453125,
      0.93359375
    ],
    [
      0.5546875,
      0.93359375
    ],
    [
      0.421875,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.546875,
        0.93359375
      ]
    ],
    [
      [
        0.4453125,
        0.93359375
      ]
    ],
    [
      [
        0.5546875,
        0.93359375
      ]
    ],
    [
      [
        0.421875,
        0.93359375
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m6/cast.webp",
  "sha256": "5d51db623a7ab532b2a91b0c9d4a39776dffb7c0a141c669e209914d1fd002fa",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.546875,
      0.93359375
    ],
    [
      0.4453125,
      0.93359375
    ],
    [
      0.5546875,
      0.93359375
    ],
    [
      0.421875,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.546875,
        0.93359375
      ]
    ],
    [
      [
        0.4453125,
        0.93359375
      ]
    ],
    [
      [
        0.5546875,
        0.93359375
      ]
    ],
    [
      [
        0.421875,
        0.93359375
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m6/special.webp",
  "sha256": "be30e9bd4e5ba0642c1a006fec32040feb5aae3022f663ecb13250cdf24e70e1",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48046875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48046875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m6/evade.webp",
  "sha256": "53cee775a42f8fc13a02f15d54b82a65e863e434e68e2f1b186b0e038356c2c6",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48046875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48046875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m6/hurt.webp",
  "sha256": "44a7d8296f37b67edfe0a02d8ea39b22f980154dbf10de212488d78522b95c63",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48046875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48046875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m6/down.webp",
  "sha256": "510d3334728544af52985f01591082c58b85c5a295a45e9b55057daa0abd6cfb",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.49609375,
      0.93359375
    ],
    [
      0.48046875,
      0.93359375
    ],
    [
      0.5,
      0.93359375
    ],
    [
      0.484375,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.49609375,
        0.93359375
      ]
    ],
    [
      [
        0.48046875,
        0.93359375
      ]
    ],
    [
      [
        0.5,
        0.93359375
      ]
    ],
    [
      [
        0.484375,
        0.93359375
      ]
    ]
  ]
},
 },

 m4:{
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m4/cast.webp",
  "sha256": "8e7b051ee7ded5db2124c7084498de3893c92a02b0ec543f144114b98fed62f5",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.54296875,
      0.9140625
    ],
    [
      0.4609375,
      0.91015625
    ],
    [
      0.55859375,
      0.91015625
    ],
    [
      0.45703125,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.54296875,
        0.9140625
      ]
    ],
    [
      [
        0.4609375,
        0.91015625
      ]
    ],
    [
      [
        0.55859375,
        0.91015625
      ]
    ],
    [
      [
        0.45703125,
        0.9140625
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m4/special.webp",
  "sha256": "b6af9c95a2f6bf02a15acfa9d9a4d3f8aca18887d4350012e67e6bd81dffd6a9",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.54296875,
      0.9140625
    ],
    [
      0.4609375,
      0.91015625
    ],
    [
      0.55859375,
      0.91015625
    ],
    [
      0.45703125,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.54296875,
        0.9140625
      ]
    ],
    [
      [
        0.4609375,
        0.91015625
      ]
    ],
    [
      [
        0.55859375,
        0.91015625
      ]
    ],
    [
      [
        0.45703125,
        0.9140625
      ]
    ]
  ]
},
  strike:{
   file:'sprites/frontier-quarter/hero-actions/m4/strike.webp',
   sha256:'5e0caf7f275c75bad3ed1fee087c9b571702e446059889ba847775cb3998a2dd',
   cell:256,frames:[46,48,71,45],standingFeet:standing.m4,
   feet:[
    [ground(130,232),ground(114,232),ground(102,232),ground(130,232)],
    [ground(119,232),ground(118,232),ground(94,232),ground(119,232)],
    [ground(137,232),ground(139,232),ground(164,232),ground(137,232)],
    [ground(119,232),ground(133,232),ground(149,232),ground(119,232)],
   ],
  },
  evade:{
   file:'sprites/frontier-quarter/hero-actions/m4/evade.webp',
   sha256:'a2949a4ce294cc2528e7551fc30e00bef89efd18ae6e1f01b44a88ed3c44faf5',
   cell:256,frames:[32,43,62,39],standingFeet:standing.m4,
   feet:[
    [ground(138,232),ground(135,232),ground(128,231),ground(136,231)],
    [ground(121,232),ground(121,232),ground(120,232),ground(117,232)],
    [ground(140,232),ground(146,232),ground(152,231),ground(130,231)],
    [ground(113,231),ground(113,232),ground(133,231),ground(114,232)],
   ],
  },
  hurt:{
   file:'sprites/frontier-quarter/hero-actions/m4/hurt.webp',
   sha256:'5331f29d9c042fd14a271c226a652cab9781bb5b4fca598b6599c0841b93a87e',
   cell:256,frames:[27,61,49,39],standingFeet:standing.m4,
   feet:[
    [ground(139,232),ground(135,232),ground(133,232),ground(141,232)],
    [ground(113,232),ground(105,233),ground(103,233),ground(115,232)],
    [ground(149,232),ground(148,233),ground(147,232),ground(146,232)],
    [ground(114,232),ground(100,233),ground(109,232),ground(110,232)],
   ],
  },
  down:{
   file:'sprites/frontier-quarter/hero-actions/m4/down.webp',
   sha256:'c18e815da1a1914ced9af9d9ada24da28935ea156079547e2549c6de65b0a3a3',
   cell:256,frames:[55,52,60,105],standingFeet:standing.m4,
   feet:[
    [ground(146,233),ground(129,232),ground(156,231),ground(125,232)],
    [ground(106,233),ground(101,232),ground(157,232),ground(128,232)],
    [ground(147,232),ground(150,233),ground(108,231),ground(133,231)],
    [ground(111,232),ground(121,232),ground(126,231),ground(127,232)],
   ],
  },
 },
 m5:{
  "strike":{
  "file": "sprites/frontier-quarter/hero-actions/m5/strike.webp",
  "sha256": "26345370cebe6352fbb067c4e00b0d701dfc0df3dec656544faa9eb0d42c101c",
  "cell": 256,
  "frames": [
    46,
    48,
    71,
    45
  ],
  "standingFeet": [
    [
      0.56640625,
      0.9140625
    ],
    [
      0.4375,
      0.9140625
    ],
    [
      0.546875,
      0.9140625
    ],
    [
      0.4140625,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.56640625,
        0.90625
      ],
      [
        0.5546875,
        0.90625
      ],
      [
        0.46875,
        0.90625
      ],
      [
        0.5078125,
        0.90625
      ]
    ],
    [
      [
        0.453125,
        0.90625
      ],
      [
        0.40234375,
        0.90625
      ],
      [
        0.57421875,
        0.90625
      ],
      [
        0.36328125,
        0.90625
      ]
    ],
    [
      [
        0.54296875,
        0.90625
      ],
      [
        0.671875,
        0.90625
      ],
      [
        0.4375,
        0.90625
      ],
      [
        0.62109375,
        0.90625
      ]
    ],
    [
      [
        0.43359375,
        0.90625
      ],
      [
        0.40234375,
        0.90625
      ],
      [
        0.5,
        0.91015625
      ],
      [
        0.4921875,
        0.90625
      ]
    ]
  ]
},
  "cast":{
  "file": "sprites/frontier-quarter/hero-actions/m5/cast.webp",
  "sha256": "149ef164b2eeb6d2009e8729315392b98d8295c5da55aab96d1d36c1013c249c",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.56640625,
      0.9140625
    ],
    [
      0.4375,
      0.9140625
    ],
    [
      0.546875,
      0.9140625
    ],
    [
      0.4140625,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.56640625,
        0.9140625
      ]
    ],
    [
      [
        0.4375,
        0.9140625
      ]
    ],
    [
      [
        0.546875,
        0.9140625
      ]
    ],
    [
      [
        0.4140625,
        0.9140625
      ]
    ]
  ]
},
  "special":{
  "file": "sprites/frontier-quarter/hero-actions/m5/special.webp",
  "sha256": "3004a6841fa6750c72f37b0bcc567bbf259f2f7e61ce83b27db38197b50cb8a5",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.51953125,
      0.93359375
    ],
    [
      0.5078125,
      0.93359375
    ],
    [
      0.4765625,
      0.93359375
    ],
    [
      0.4921875,
      0.93359375
    ]
  ],
  "feet": [
    [
      [
        0.51953125,
        0.93359375
      ]
    ],
    [
      [
        0.5078125,
        0.93359375
      ]
    ],
    [
      [
        0.4765625,
        0.93359375
      ]
    ],
    [
      [
        0.4921875,
        0.93359375
      ]
    ]
  ]
},
  "evade":{
  "file": "sprites/frontier-quarter/hero-actions/m5/evade.webp",
  "sha256": "c0903e2b7dc1df65545ce79badc639d1493d3fd0ce22acd9edd744f30a10f420",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.56640625,
      0.9140625
    ],
    [
      0.4375,
      0.9140625
    ],
    [
      0.546875,
      0.9140625
    ],
    [
      0.4140625,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.56640625,
        0.9140625
      ]
    ],
    [
      [
        0.4375,
        0.9140625
      ]
    ],
    [
      [
        0.546875,
        0.9140625
      ]
    ],
    [
      [
        0.4140625,
        0.9140625
      ]
    ]
  ]
},
  "hurt":{
  "file": "sprites/frontier-quarter/hero-actions/m5/hurt.webp",
  "sha256": "97dab50520d68dd705e8c31cd8496494bded43427e545784417c35b9e3c7d154",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.56640625,
      0.9140625
    ],
    [
      0.4375,
      0.9140625
    ],
    [
      0.546875,
      0.9140625
    ],
    [
      0.4140625,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.56640625,
        0.9140625
      ]
    ],
    [
      [
        0.4375,
        0.9140625
      ]
    ],
    [
      [
        0.546875,
        0.9140625
      ]
    ],
    [
      [
        0.4140625,
        0.9140625
      ]
    ]
  ]
},
  "down":{
  "file": "sprites/frontier-quarter/hero-actions/m5/down.webp",
  "sha256": "d4801a4781c4eceb00560f5159446eea10f6cc2f7bdc7480ed38e876846c5683",
  "cell": 256,
  "frames": [
    100
  ],
  "standingFeet": [
    [
      0.56640625,
      0.9140625
    ],
    [
      0.4375,
      0.9140625
    ],
    [
      0.546875,
      0.9140625
    ],
    [
      0.4140625,
      0.9140625
    ]
  ],
  "feet": [
    [
      [
        0.56640625,
        0.9140625
      ]
    ],
    [
      [
        0.4375,
        0.9140625
      ]
    ],
    [
      [
        0.546875,
        0.9140625
      ]
    ],
    [
      [
        0.4140625,
        0.9140625
      ]
    ]
  ]
},

};
const anchor=(v:unknown):v is Anchor=>Array.isArray(v)&&v.length===2&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1);
const validPortrait=(id:string)=>/^[fm](?:[1-9]|1\d|20)$/.test(id);
export function validHeroActionAtlas(portrait:string,action:HeroAction,a:unknown):a is HeroActionAtlas{
 if(!validPortrait(portrait)||!HERO_ACTIONS.includes(action)||!a||typeof a!=='object')return false;
 const r=a as Partial<HeroActionAtlas>,n=r.frames?.length??0;
 return r.file===`sprites/frontier-quarter/hero-actions/${portrait}/${action}.webp`&&
  (r.directions===undefined||(Array.isArray(r.directions)&&r.directions.length>0&&r.directions.length<=4&&new Set(r.directions).size===r.directions.length&&[...r.directions].every(d=>Number.isInteger(d)&&d>=0&&d<=3)))&&
  (r.rows===undefined||(Array.isArray(r.rows)&&r.rows.length===4&&new Set(r.rows).size===4&&[...r.rows].every(d=>Number.isInteger(d)&&d>=0&&d<=3)))&&
  typeof r.sha256==='string'&&/^[a-f0-9]{64}$/.test(r.sha256)&&
  [256,384,512].includes(r.cell??0)&&Array.isArray(r.frames)&&n>=1&&n<=8&&
  r.frames.every(w=>Number.isInteger(w)&&w>=20&&w<=1000)&&
  Array.isArray(r.standingFeet)&&r.standingFeet.length===4&&r.standingFeet.every(anchor)&&
  Array.isArray(r.feet)&&r.feet.length===4&&r.feet.every(row=>Array.isArray(row)&&row.length===n&&row.every(anchor));
}
export const heroActionDirectionAvailable=(atlas:HeroActionAtlas,direction:QuarterHeroFacing):boolean=>atlas.directions===undefined||atlas.directions.includes(direction);
export const heroActionPhysicalRow=(atlas:HeroActionAtlas,direction:QuarterHeroFacing):QuarterHeroFacing=>atlas.rows?.[direction]??direction;
export function registeredHeroAction(portrait:string,action:HeroAction,catalog:HeroActionCatalog=HERO_ACTION_ATLASES){
 const a=catalog[portrait]?.[action];return validHeroActionAtlas(portrait,action,a)?a:undefined;
}

type XY={x:number;y:number};
export type HeroActionClip={action:HeroAction;facing:QuarterHeroFacing;start:number;end:number;event:number};
const physical=new Set<BattleArt>(['slash','thrust','crush','arrow','riposte','breach','whirlwind','shadowStrike','faultLine','galePike','splitArrow']);
const finishers=new Set<BattleArt>(['whirlwind','shadowStrike','faultLine','galePike','splitArrow','cometfall','prismBolt','stormCircle','kilnBurst','archiveRay']);
const priority:Record<HeroAction,number>={move:0,strike:1,special:1,cast:1,guard:2,evade:3,hurt:4,down:5};
/** Pure presentation: actual cue outcomes only. Never creates events,
 * changes durations, resolves hits or modifies sound/save state. */
export function heroActionPlan(cue:BattleCue,facing:number,point:(p:BattlePoint)=>XY,hp:number):HeroActionClip[]{
 const clips:HeroActionClip[]=[];
 const heroDelta=cue.events.reduce((n,e)=>n+(e.to.side==='hero'?(e.hp??0):0),0);
 let runningHp=cue.ending?.hp??(hp-heroDelta),fallen=false;
 const fallback=quarterHeroFacing(facing);
 for(const [i,e] of cue.events.entries()){
  const fromHero=e.from.side==='hero',toHero=e.to.side==='hero';
  if(!fromHero&&!toHero)continue;
  const a=point(e.from),b=point(e.to),delay=battleCueDelay(cue,i);
  let action:HeroAction|undefined,start=delay,span=180,dir=fallback;
  if(fallen)continue;
  if(toHero&&e.hp)runningHp+=e.hp;
  const toward=(x:XY,y:XY)=>quarterHeroScreenFacing(y.x-x.x,y.y-x.y)??fallback;
  if(toHero&&(e.hp??0)<0){
   action=runningHp<=0?'down':e.outcome==='block'?'guard':'hurt';
   start+=quarterHitDelay(e.art,a,b);span=action==='down'?cue.duration-start:176;dir=toward(b,a);fallen=action==='down';
  }else if(e.outcome==='move'||e.outcome==='push'){
   if(toHero){action='move';dir=toward(a,b);}
  }else if(toHero&&!fromHero&&e.outcome==='miss'){
   action='evade';start+=quarterHitDelay(e.art,a,b);span=176;dir=toward(b,a);
  }else if(toHero&&!fromHero&&e.outcome==='block'){
   action='guard';start+=quarterHitDelay(e.art,a,b);span=176;dir=toward(b,a);
  }else if(fromHero){
   action=e.art==='guard'||e.art==='tideWard'||e.art==='riposte'&&toHero?'guard':finishers.has(e.art)?'special':physical.has(e.art)?'strike':'cast';
   span=physical.has(e.art)?210:170;dir=toward(a,b);
   if(e.sharedStep||clips.some(c=>c.action===action&&c.start<=start&&start<c.end&&cue.events[c.event].art===e.art))continue;
  }
  const end=Math.min(cue.duration,start+span);
  if(action&&Number.isFinite(start)&&end>start)clips.push({action,facing:dir,start,end,event:i});
 }
 return clips;
}
export function activeHeroAction(clips:readonly HeroActionClip[],elapsed:number){
 return clips.filter(c=>c.start<=elapsed&&elapsed<c.end)
  .sort((a,b)=>priority[b.action]-priority[a.action]||b.start-a.start||b.event-a.event)[0];
}
/** Keep the source atlases intact. Only the selected contact pose is shown
 * for the full cue. Move and guard keep their existing timing. */
const poseColumn:Partial<Record<HeroAction,number>>={strike:2,cast:2,special:2,evade:2,hurt:1,down:-1};
export function heroActionFrame(atlas:HeroActionAtlas,clip:HeroActionClip,elapsed:number){
 const pose=poseColumn[clip.action],last=atlas.frames.length-1;
 let col=last;
 if(pose!==undefined){
  col=pose<0?last:Math.min(pose,last);
 }else{
  const progress=Math.min(1,Math.max(0,(elapsed-clip.start)/(clip.end-clip.start)));
  const total=atlas.frames.reduce((a,b)=>a+b,0);
  let step=0;
  for(let i=0;i<atlas.frames.length;i++){step+=atlas.frames[i];if(progress*total<step){col=i;break;}}
 }
 const row=heroActionPhysicalRow(atlas,clip.facing),foot=atlas.feet[row][col],base=atlas.standingFeet[clip.facing];
 return {col,row,x:(base[0]-foot[0])*256,y:(base[1]-foot[1])*256,
  cell:atlas.cell,width:atlas.cell*atlas.frames.length,height:atlas.cell*4};
}
