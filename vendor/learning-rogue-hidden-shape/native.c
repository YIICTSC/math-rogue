#include <stdio.h>
#include "shape.h"
static void dump(void){for(int i=0;i<SH_FIELDS;i++)printf("%s%d",i?",":"",shape_get(i));puts("");}
int main(void){int stage,small,timed,k;unsigned seed;while(scanf("%d %d %u %d",&stage,&small,&seed,&timed)==4){shape_begin(stage,small,seed,timed);dump();while(scanf("%d",&k)==1&&k!=-1){if(k==0)shape_tick();else shape_act(k);dump();}}return 0;}
