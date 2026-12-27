#ifndef PERIMETER_ENVELOPE_H
#define PERIMETER_ENVELOPE_H
#include <stdint.h>
void envelope_begin(int stage,int short_game,unsigned variant,int timed);
int envelope_act(int input);
int envelope_tick(void);
int envelope_get(int index);
enum { EF_FIELDS=57 };
#endif
