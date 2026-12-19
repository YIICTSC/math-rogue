#pragma once
#include <stdint.h>

// Original Learning Rogue 7x7 connected tree layouts: seedbeds, roof terraces, spiral spring.
// A low nibble records closed sides [N,E,S,W]; all 48 [open] edges are reciprocal.
constexpr uint8_t authoredWaterBoards[3][49]={
  {
    13, 5, 1, 7, 9, 5, 7,
    13, 1, 6, 13, 2, 9, 7,
    13, 0, 7, 9, 6, 8, 7,
    13, 0, 5, 0, 5, 4, 7,
    13, 4, 3, 12, 1, 1, 7,
    9, 5, 4, 3, 14, 8, 7,
    12, 7, 13, 4, 7, 12, 7
  },
  {
    11, 9, 3, 9, 3, 11, 11,
    8, 6, 10, 10, 12, 2, 10,
    14, 11, 8, 0, 3, 14, 10,
    11, 8, 6, 10, 14, 9, 2,
    8, 2, 11, 10, 9, 2, 14,
    14, 10, 8, 0, 2, 8, 3,
    13, 6, 14, 14, 14, 14, 14
  },
  {
    13, 5, 5, 5, 5, 5, 3,
    9, 5, 5, 5, 5, 3, 10,
    10, 9, 5, 5, 3, 10, 10,
    10, 10, 9, 7, 10, 10, 10,
    10, 10, 12, 5, 6, 10, 10,
    10, 12, 5, 5, 5, 6, 10,
    12, 5, 5, 5, 5, 5, 6
  }
};
