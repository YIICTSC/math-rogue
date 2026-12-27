#include <stdio.h>
#include "specimen.h"
static void dump(void){for(int i=0;i<SP_FIELDS;i++)printf("%s%d",i?",":"",specimen_get(i));puts("");}
int main(void){int stage,small,timed,k;unsigned seed;while(scanf("%d %d %u %d",&stage,&small,&seed,&timed)==4){specimen_begin(stage,small,seed,timed);dump();while(scanf("%d",&k)==1&&k!=-1){if(k==0)specimen_tick();else specimen_act(k);dump();}}return 0;}
