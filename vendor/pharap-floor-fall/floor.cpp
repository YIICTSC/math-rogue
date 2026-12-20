//
//  Copyright (C) 2021 Pharap (@Pharap)
//
//  Licensed under the Apache License, Version 2.0 (the "License");
//  you may not use this file except in compliance with the License.
//  You may obtain a copy of the License at
//
//       http://www.apache.org/licenses/LICENSE-2.0
//
//  Unless required by applicable law or agreed to in writing, software
//  distributed under the License is distributed on an "AS IS" BASIS,
//  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
//  See the License for the specific language governing permissions and
//  limitations under the License.
//

// Adapted from GameplayState.cpp in Pharap/FloorFall, revision
// 939195e13fc2f8a32b5a459aa6b392a295632ca8, by Learning Rogue.
// Substantial changes: hardware-free fixed 8x4 state, generated-and-reviewed
// new levels, explicit shelf/retry states, browser input and a WASM C ABI.
// No upstream board data, pixels, fonts, audio, ROM or dependencies are used.
namespace {
constexpr unsigned width = 8, height = 4, cells = width * height, levels = 12;
enum Phase { Title, Shelf, Playing, Won, Fell, Ending };
enum TileType { Solid, Button, Broken };
enum Event { Silent, Step, TickDown, LampOn, LampOff, Clear, Break, Page };

// Three cells are enough for a short trial to demonstrate both switches and the
// crumbling rule. The twelve full boards are different authored layouts.
// The original parameter rules are written in stepOn, stepOff and allOn below.
constexpr const char layout[levels + 1][cells + 1] = {
  "........" "..So1o.." "..11...." "........",
  "........" ".S12o..." ".12o2..." "........",
  "........" ".o31o..." ".1#o1..." ".1#2S...",
  "........" "..2o11.." "..##3o.." "..o12S..",
  "........" ".11o3..." ".oS#o..." ".#o1....",
  "..S1#o.." "..11oo.." "..1.31.." "..o11...",
  ".o#1o2.." "..S1.1.." ".2o21o.." ".#1311..",
  "..##o21." "..1S#.o." "..1313.." "..#o3o..",
  ".1#o.o.." ".o#3#3.." ".#.#.#.." ".1##oS..",
  "..oo.o2." "..2111#." "..31o.3." "..o2.S3.",
  ".oo2.#.." "..S.o#.." ".1132o.." ".o##.#..",
  "..13.#So" "..o..112" "..2111.o" "..#1#.oo",
  "...o##.." ".1o131o." ".....31." ".o3#oS#.",
};
struct Tile {
 TileType type;
 unsigned char parameter;
};
Tile board[cells];
unsigned stage, openCount, x, y, moves, ticks, active, targets, oldMask, cue, beat;
bool trialGame;
Phase phase;

void sound(Event event) { cue = static_cast<unsigned>(event); ++beat; }

void start() {
 const char * const pattern = layout[trialGame ? 0 : stage + 1];
 active = targets = moves = ticks = 0;
 for (unsigned i=0; i<cells; ++i) {
  const char code = pattern[i];
  Tile & tile = board[i];
  if (code == 'o') {
   tile = {Button, 0}; ++targets;
  } else if (code == '#' || code == 'S') {
   tile = {Solid, 0};
   if (code == 'S') { x = i % width; y = i / width; }
  } else {
   tile = {Broken, static_cast<unsigned char>(code == '.' ? 0 : code - '0')};
  }
 }
 phase = Playing;
}

// Pharap: departure consumes one remaining use; staying put consumes none.
bool stepOff(Tile & tile) {
 if (tile.type == Broken && tile.parameter > 0) {
  tile.parameter = static_cast<unsigned char>(tile.parameter - 1);
  return true;
 }
 return false;
}

// Pharap: arriving at a switch always toggles; arriving at a hole fails.
// A switch is not a fragile floor and leaving it never toggles it.
Event stepOn(Tile & tile, Event previous) {
 if (tile.type == Broken && tile.parameter == 0) {
  phase = Fell;
  return Break;
 }
 if (tile.type == Button) {
  if (tile.parameter == 0) { tile.parameter = 1; ++active; return LampOn; }
  if (tile.parameter == 1) { tile.parameter = 0; --active; return LampOff; }
 }
 return previous;
}

bool allOn() {
 for (const auto & tile : board)
  if (tile.type == Button && tile.parameter == 0) return false;
 return true;
}

void move(unsigned fresh) {
 unsigned nx = x, ny = y;
 // Preserve the original justPressed order, opposing directions at edges
 // and simultaneous diagonal movement between the original/next cells only.
 if ((fresh & 1) && nx > 0) --nx;
 if ((fresh & 2) && nx + 1 < width) ++nx;
 if ((fresh & 4) && ny > 0) --ny;
 if ((fresh & 8) && ny + 1 < height) ++ny;
 if (nx == x && ny == y) return;
 const bool worn = stepOff(board[y * width + x]);
 x=nx; y=ny; ++moves;
 const Event event = stepOn(board[y * width + x], worn ? TickDown : Step);
 if (allOn()) {
  phase = Won;
  if (!trialGame && stage + 2 > openCount && stage + 2 <= levels)
   openCount = stage + 2;
  sound(Clear);
 } else {
  sound(event);
 }
}
}

extern "C" {
void floor_reset(unsigned unlocked, unsigned trial) {
 trialGame = trial != 0;
 openCount = unlocked > levels ? levels : (unlocked ? unlocked : 1);
 oldMask = beat = cue = stage = 0;
 start();
 if (!trialGame) phase = Title;
}
void floor_release() { oldMask = 0; }
void floor_tick(unsigned mask) {
 mask &= 63;
 const unsigned fresh=mask & ~oldMask;
 oldMask = mask;
 switch (phase) {
  case Title:
   if (fresh & 48) { phase = Shelf; sound(Page); }
   break;
  case Shelf:
   if (fresh & 32) { phase = Title; sound(Page); break; }
   if ((fresh & 1) && stage > 0) { --stage; sound(Page); }
   if ((fresh & 2) && stage + 1 < openCount) { ++stage; sound(Page); }
   if (fresh & 16) { start(); sound(Page); }
   break;
  case Playing:
   ++ticks;
   if (!trialGame && (fresh & 32)) { phase = Shelf; sound(Page); break; }
   if (!trialGame && (fresh & 16)) { start(); sound(Page); break; }
   move(fresh);
   break;
  case Won:
   if (trialGame) break;
   if (fresh & 32) { phase=Shelf; sound(Page); break; }
   if (fresh & 16) {
    if (stage + 1 == levels) { phase=Ending; sound(Clear); }
    else { ++stage; start(); sound(Page); }
   }
   break;
  case Fell:
   if (trialGame) break;
   if (fresh & 32) { phase=Shelf; sound(Page); }
   else if (fresh & 16) { start(); sound(Page); }
   break;
  case Ending:
   if (fresh & 48) { phase=Shelf; sound(Page); }
   break;
 }
}
int floor_read(unsigned field) {
 switch (field) {
  case 0: return phase;
  case 1: return stage;
  case 2: return openCount;
  case 3: return x;
  case 4: return y;
  case 5: return moves;
  case 6: return ticks;
  case 7: return active;
  case 8: return targets;
  case 9: return trialGame ? 1 : 0;
  case 10: return cue;
  case 11: return beat;
  case 12: return levels;
  case 13: return width;
  case 14: return height;
  default: break;
 }
 if (field < 16 || field >= 16 + cells) return -1;
 const Tile & tile = board[field - 16];
 if (tile.type == Solid) return 4;
 if (tile.type == Button) return 5 + tile.parameter;
 return tile.parameter;
}
}
