#pragma once
#include <stdint.h>
// All lesson targets and opening connections are original Learning Rogue data.
// 0..2 inputs, 3..5 and 6..8 logic gates, 9..11 lamps. 7 is an empty socket.
struct Lesson {
 uint8_t nIn,nOut,editable;
 uint8_t type[6];
 uint8_t mask[8]; // bits 0..2: expected lamps, row bits 0..2: switches
 int8_t opening[3][3]; // from,destination,input; -1 terminates
};
static constexpr Lesson lessons[]={
 {2,1,0,{7,2,7,7,7,7},{0,1,1,1},{ {0,4,0},{4,9,0},{-1,0,0} }},             // Hall lantern
 {1,1,0,{6,7,7,7,7,7},{1,0},{ {-1,0,0} }},                                 // Shade sensor
 {2,1,2,{7,7,7,7,7,7},{0,0,0,1},{ {-1,0,0} }},                             // Both keys
 {2,1,2,{7,7,7,7,7,7},{1,1,1,0},{ {-1,0,0} }},                             // Safety cutout
 {2,1,1,{7,7,7,7,7,7},{0,1,1,0},{ {-1,0,0} }},                             // One bell only
 {2,1,4,{7,7,7,7,7,7},{1,0,0,1},{ {-1,0,0} }},                             // Matching lamps
 {2,2,3,{7,7,7,7,7,7},{0,1,1,2},{ {-1,0,0} }},                             // Sum and carry
 {3,1,0,{2,7,7,0,7,7},{0,0,0,0,0,1,1,1},{ {-1,0,0} }},                     // Greenhouse permission
 {3,1,9,{7,7,7,7,7,7},{0,1,1,0,1,0,0,1},{ {-1,0,0} }},                     // Three-way bell
 {2,3,3,{7,7,7,6,7,7},{4,2,2,3},{ {-1,0,0} }},                             // Campus signal tower
 {3,2,18,{7,7,7,7,7,7},{2,0,2,1,0,2,0,3},{ {-1,0,0} }},                   // Two gated channels
 {3,2,27,{7,7,7,7,7,7},{2,1,1,2,1,2,2,1},{ {-1,0,0} }},                   // Lab final: parity and complement
};
constexpr unsigned LessonCount=sizeof(lessons)/sizeof(lessons[0]);
