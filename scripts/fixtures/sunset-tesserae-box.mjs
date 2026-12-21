// Original deterministic stages and authored routes, never imported by application runtime.
export const Sunset={
  "short": {
    "grid": "000000000000000000000000220000112000",
    "route": [
      30,
      30
    ],
    "dead": 24
  },
  "full": [
    {
      "grid": "000000000000000000200000131000132000",
      "route": [
        25,
        24,
        30
      ],
      "dead": 24
    },
    {
      "grid": "000000000000300000312000113000212000",
      "route": [
        19,
        18,
        25
      ],
      "dead": 12
    },
    {
      "grid": "000000000000001000113200333200211100",
      "route": [
        18,
        20,
        26,
        25
      ],
      "dead": 21
    },
    {
      "grid": "000000003100412200433200133200413300",
      "route": [
        14,
        14,
        24,
        18
      ],
      "dead": 12
    },
    {
      "grid": "000000040240243210231210113220312210",
      "route": [
        9,
        12,
        21,
        26,
        24
      ],
      "dead": 7
    },
    {
      "grid": "000000413140434420331410323420223130",
      "route": [
        13,
        14,
        27,
        19,
        20,
        25,
        24
      ],
      "dead": 6
    },
    {
      "grid": "001400432224333222431434431442333243",
      "route": [
        8,
        7,
        14,
        16,
        18,
        18,
        31,
        30
      ],
      "dead": 7
    },
    {
      "grid": "000020324423422422241431144313111111",
      "route": [
        4,
        8,
        24,
        24,
        25,
        32,
        31,
        30
      ],
      "dead": 7
    }
  ]
};
export function sunsetTravel(from,to){
 const out=[];
 while(from%6!==to%6){const d=from%6<to%6?1:-1;out.push(d>0?2:1);from+=d;}
 while(Math.floor(from/6)!==Math.floor(to/6)){const d=from<to?6:-6;out.push(d>0?8:4);from+=d;}
 return out;
}
