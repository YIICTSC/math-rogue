#include <stdio.h>
#include <stdint.h>
#include "field.h"
static void dump(void){
 for(int i=0;i<NF_FIELDS;i++)printf("%s%d",i?",":"",notebook_get(i));
 puts("");
}
/* Read one course followed by action codes. Zero is a clock tick (not a move).
 * Each observation, including rejected moves, is emitted as the raw native state. */
int main(void){
 int stage,short_game,timed,k; unsigned variant;
 while(scanf("%d %d %u %d",&stage,&short_game,&variant,&timed)==4){
  notebook_begin(stage,short_game,variant,timed);dump();
  while(scanf("%d",&k)==1&&k!=-1){if(k==0)notebook_tick();else notebook_act(k);dump();}
 }
 return 0;
}
