// Original authored grids and tested routes; not used by app runtime.
export const Postcard={
  "short": {
    "side": 3,
    "grid": [
      1,
      2,
      3,
      4,
      0,
      6,
      7,
      5,
      8
    ],
    "route": [
      8,
      2
    ],
    "manhattan": 2
  },
  "full": [
    {
      "side": 3,
      "grid": [
        1,
        2,
        3,
        5,
        0,
        6,
        4,
        7,
        8
      ],
      "route": [
        1,
        8,
        2,
        2
      ],
      "manhattan": 4
    },
    {
      "side": 3,
      "grid": [
        2,
        3,
        0,
        1,
        5,
        6,
        4,
        7,
        8
      ],
      "route": [
        1,
        1,
        8,
        8,
        2,
        2
      ],
      "manhattan": 6
    },
    {
      "side": 3,
      "grid": [
        4,
        1,
        3,
        7,
        2,
        0,
        5,
        8,
        6
      ],
      "route": [
        8,
        1,
        1,
        4,
        4,
        2,
        8,
        8,
        2
      ],
      "manhattan": 7
    },
    {
      "side": 3,
      "grid": [
        1,
        8,
        3,
        4,
        0,
        5,
        7,
        6,
        2
      ],
      "route": [
        4,
        2,
        8,
        8,
        1,
        4,
        2,
        4,
        1,
        8,
        2,
        8
      ],
      "manhattan": 8
    },
    {
      "side": 4,
      "grid": [
        1,
        2,
        7,
        3,
        5,
        10,
        6,
        4,
        9,
        14,
        11,
        8,
        13,
        0,
        15,
        12
      ],
      "route": [
        4,
        4,
        2,
        4,
        2,
        8,
        8,
        8
      ],
      "manhattan": 8
    },
    {
      "side": 4,
      "grid": [
        0,
        2,
        3,
        4,
        1,
        5,
        7,
        8,
        13,
        6,
        10,
        12,
        14,
        9,
        11,
        15
      ],
      "route": [
        8,
        2,
        8,
        8,
        1,
        4,
        2,
        2,
        8,
        2
      ],
      "manhattan": 10
    },
    {
      "side": 4,
      "grid": [
        1,
        2,
        7,
        3,
        5,
        6,
        4,
        0,
        9,
        15,
        11,
        8,
        13,
        10,
        14,
        12
      ],
      "route": [
        1,
        4,
        2,
        8,
        8,
        1,
        1,
        8,
        2,
        4,
        2,
        8
      ],
      "manhattan": 10
    },
    {
      "side": 4,
      "grid": [
        1,
        2,
        0,
        3,
        5,
        7,
        8,
        4,
        9,
        6,
        15,
        12,
        13,
        10,
        11,
        14
      ],
      "route": [
        2,
        8,
        8,
        1,
        8,
        2,
        4,
        4,
        1,
        1,
        8,
        8,
        2,
        2
      ],
      "manhattan": 10
    }
  ]
};
export const postcardGoal=n=>Array.from({length:n*n},(_,i)=>(i+1)%(n*n));
