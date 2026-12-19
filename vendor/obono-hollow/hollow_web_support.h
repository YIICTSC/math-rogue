#pragma once

#include <stdint.h>

using uchar=uint8_t;
using uint=uint16_t; // AVR unsigned int width for upstream score.
enum HollowInput : uint8_t {LEFT_BUTTON=1,RIGHT_BUTTON=2,UP_BUTTON=4,DOWN_BUTTON=8,A_BUTTON=16,B_BUTTON=32};
struct HollowDevice {
    uint8_t held=0,pressed=0;
    unsigned cues=0;
    bool buttonDown(uint8_t mask) const { return (pressed & mask)!=0; }
    bool buttonPressed(uint8_t mask) const { return (held & mask)!=0; }
    void cue(unsigned priority) { cues |= 1u<<priority; }
};
extern HollowDevice arduboy;
int hollow_random15();
int abs(int x);
extern "C" double host_cos(double);
uint8_t setLastScore(int value,uint32_t time);
#define rand() (hollow_random15())
#define cos(value) (host_cos(value))
#define rnd(val) (rand() % (val))
#define mod(value,div) (((value)+(div))%(div))
#define min(a,b) ((a)<(b)?(a):(b))
#define max(a,b) ((a)>(b)?(a):(b))
