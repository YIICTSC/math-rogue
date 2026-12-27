#ifndef LR_SHAPE_H
#define LR_SHAPE_H
#include <stdint.h>
enum { SH_FIELDS = 138, SH_MAX=30 };
void shape_begin(int stage,int small,uint32_t seed,int timed);
int shape_act(int input);
int shape_tick(void);
int shape_get(int idx);
int shape_choose_observed(int w,int h,const int *seen,const int *rows,const int *cols,uint32_t seed,int turn,int strength);
#endif
