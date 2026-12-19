#pragma once
#include <stdint.h>
extern "C" {
void pet_reset(uint32_t seed);
int pet_restore(uint32_t seed,int level,int hp,int distance,int enemy,int totalWins);
void pet_release();
void pet_tick(int mask);
int pet_read(unsigned index);
}
