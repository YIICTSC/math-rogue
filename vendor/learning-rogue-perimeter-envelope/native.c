#include <stdio.h>
#include "envelope.h"
static void dump(void){for(int i=0;i<EF_FIELDS;i++)printf("%s%d",i?",":"",envelope_get(i));puts("");}
int main(void){
 int stage,small,timed,k;unsigned variant;
 while(scanf("%d %d %u %d",&stage,&small,&variant,&timed)==4){
  envelope_begin(stage,small,variant,timed);dump();
  while(scanf("%d",&k)==1&&k!=-1){if(k==0)envelope_tick();else envelope_act(k);dump();}
 }
 return 0;
}
