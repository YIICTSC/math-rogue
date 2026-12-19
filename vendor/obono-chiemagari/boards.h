#pragma once
// Original Learning Rogue joinery shapes and eight authored silhouettes.
// Active source transform indices are 3, 4, 5, 6, 9: generic dihedral controls.
struct Point{int8_t x,y;};
struct Shape{int8_t id;uint8_t n;Point offsets[6];};
constexpr Shape shapes[]={
  {3,5,{{-1,0},{0,0},{0,-1},{1,0},{1,1}}},
  {4,5,{{-1,0},{0,0},{0,1},{1,1},{1,2}}},
  {5,5,{{-1,0},{0,0},{1,0},{0,1},{0,2}}},
  {6,6,{{-1,0},{0,0},{0,1},{1,1},{0,2},{1,2}}},
  {9,6,{{0,-1},{1,-1},{0,0},{0,1},{-1,1},{-1,2}}},
};
struct Plan {int8_t id,x,y;uint8_t rot;};
struct Tray {int8_t x,y;uint8_t rot;};
constexpr Tray tray[MAX_ACTIVE]={{2,2,1},{14,2,0},{2,6,0},{14,6,0},{8,7,2}};
constexpr int8_t trailX=tray[0].x,trailY=tray[0].y;
struct Stage {uint8_t count;Plan put[MAX_ACTIVE];uint8_t offset[MAX_ACTIVE];};
constexpr Stage stages[]={
  {2,{{3,8,3,2},{4,6,4,2}},{0,0,0,0,0}},
  {3,{{3,8,3,7},{4,7,3,7},{5,10,4,2}},{0,0,0,0,0}},
  {3,{{3,8,4,6},{4,6,3,6},{5,10,3,6}},{0,0,0,0,0}},
  {4,{{3,8,2,6},{4,10,2,5},{5,10,4,5},{6,7,4,3}},{0,0,0,0,0}},
  {4,{{3,8,4,5},{4,10,2,6},{5,7,2,3},{6,10,4,3}},{0,0,0,0,0}},
  {5,{{3,8,2,7},{4,9,4,5},{5,6,4,5},{6,7,2,7},{9,10,2,6}},{0,0,0,0,0}},
  {5,{{3,8,4,5},{4,7,2,7},{5,10,2,1},{6,9,4,5},{9,6,4,4}},{0,0,0,0,0}},
  {5,{{3,8,4,5},{4,9,4,5},{5,10,2,1},{6,6,3,6},{9,6,2,5}},{0,0,0,0,0}},
};
