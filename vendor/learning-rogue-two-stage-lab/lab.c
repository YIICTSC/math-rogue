/* Original deterministic, nonviolent school measurement contest. */
#include <stdint.h>
#ifdef __wasm__
#include <stddef.h>
void *memcpy(void *dst,const void *src,size_t n){unsigned char *d=dst;const unsigned char *s=src;for(size_t i=0;i<n;i++)d[i]=s[i];return dst;}
void *memset(void *dst,int value,size_t n){unsigned char *d=dst;for(size_t i=0;i<n;i++)d[i]=(unsigned char)value;return dst;}
#endif
enum {CHOOSE,HUMAN_READING,RIVAL_READING,REPORT};
enum {A=16,B=32,DELAY_H=8,DELAY_C=8,DELAY_REPORT=18,SHORT_LIMIT=650};
typedef struct {int phase,ticks,level,trial,untimed,round,length,step,age,henergy,cenergy,hseals,cseals,hfirst,hsecond,cfirst,csecond,hguard,cguard,hvalue,cvalue,result,started,committed,history,event;} Lab;
static Lab x;
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static int measurement(int level,int round,int channel){
 uint32_t z=(uint32_t)(level+1)*UINT32_C(0x9e3779b1)+(uint32_t)(round+1)*UINT32_C(0x85ebca77)+(uint32_t)(channel+1)*UINT32_C(0xc2b2ae3d);
 z^=z>>16;z*=UINT32_C(0x7feb352d);z^=z>>15;z*=UINT32_C(0x846ca68b);z^=z>>16;
 return (int)(z%6)+1;
}
static void prepare(void){x.step=CHOOSE;x.age=x.hsecond=x.cfirst=x.csecond=x.hguard=x.cguard=x.hvalue=x.cvalue=x.result=0;x.hfirst=measurement(x.level,x.round,0);}
void lab_begin(int level,int short_mode,int untimed){
 x=(Lab){0};x.level=max(0,min(7,level));x.trial=!!short_mode;x.untimed=!!untimed;
 x.length=x.trial?5:8;x.henergy=x.level==5?3:4+x.level%3;x.cenergy=x.level==5?6:3+(x.level+1)%4;prepare();
}
static void human(int guard){
 x.hguard=guard;x.henergy-=guard;x.hsecond=guard?0:measurement(x.level,x.round,1);
 x.hvalue=x.hfirst+x.hsecond+x.henergy;x.started=1;x.step=HUMAN_READING;x.age=0;x.event=1;
}
static void rival_first(void){x.cfirst=measurement(x.level,x.round,2);x.step=RIVAL_READING;x.age=0;x.event=2;}
static void settle(void){
 /* This independent opponent policy depends on its own revealed measurement,
    energy and public profile, not on the human decision or future results. */
 x.cguard=x.cenergy>0&&x.cfirst<=1+x.level%3&&(x.round+x.level)%3!=2;
 x.cenergy-=x.cguard;x.csecond=x.cguard?0:measurement(x.level,x.round,3);
 x.cvalue=x.cfirst+x.csecond+x.cenergy;
 if(x.hvalue==x.cvalue){x.result=3;x.henergy=max(0,x.henergy-1);x.cenergy=max(0,x.cenergy-1);}
 else if(x.hvalue>x.cvalue){x.result=x.cguard?5:1;if(x.result==1)++x.hseals;}
 else{x.result=x.hguard?4:2;if(x.result==2)++x.cseals;}
 x.history|=x.hguard<<x.round;x.committed=x.round+1;x.step=REPORT;x.age=0;x.event=3;
}
int lab_tick(int mask){
 if(x.phase)return x.phase;
 ++x.ticks;x.event=0;
 if(x.trial&&!x.untimed&&x.ticks>=SHORT_LIMIT){x.phase=3;x.event=8;return x.phase;}
 ++x.age;
 if(x.step==CHOOSE){
  if((mask&(A|B))==A)human(0);
  else if((mask&(A|B))==B){if(x.henergy>0)human(1);else x.event=7;}
 }else if(x.step==HUMAN_READING&&x.age>=DELAY_H)rival_first();
 else if(x.step==RIVAL_READING&&x.age>=DELAY_C)settle();
 else if(x.step==REPORT&&x.age>=DELAY_REPORT){
  if(x.committed==x.length){x.phase=x.hseals>x.cseals&&x.hseals>0?1:2;x.event=x.phase==1?5:6;}
  else{++x.round;prepare();x.event=4;}
 }
 return x.phase;
}
/* Restore committed rounds by replaying only legal decisions, never trusting
   saved energy, seals, raw totals, a pending decision or timer. */
int lab_restore(int stage,int count,int history){
 if(stage<0||stage>7||count<0||count>=8||history<0||history>=(1<<count))return 0;
 Lab previous=x;lab_begin(stage,0,1);
 for(int i=0;i<count;i++){
  int g=(history>>i)&1;if(g&&!x.henergy){x=previous;return 0;}
  human(g);rival_first();settle();++x.round;prepare();
 }
 x.event=0;return 1;
}
int lab_get(int f){
 switch(f){
 case 0:return x.phase;case 1:return x.ticks;case 2:return x.level;case 3:return x.trial;case 4:return x.untimed;
 case 5:return x.round;case 6:return x.length;case 7:return x.step;case 8:return x.age;case 9:return x.henergy;case 10:return x.cenergy;
 case 11:return x.hseals;case 12:return x.cseals;case 13:return x.hfirst;case 14:return x.hsecond;case 15:return x.cfirst;case 16:return x.csecond;
 case 17:return x.hguard;case 18:return x.cguard;case 19:return x.hvalue;case 20:return x.cvalue;case 21:return x.result;
 case 22:return x.started;case 23:return x.committed;case 24:return x.history;case 25:return x.event;
 case 26:return x.trial&&!x.untimed?max(0,SHORT_LIMIT-x.ticks):0;
 case 27:return 100*x.hseals+10*x.henergy;
 default:return -1;
 }
}
#ifndef __wasm__
#include <stdio.h>
static void print_row(void){for(int i=0;i<28;i++)printf("%s%d",i?" ":"",lab_get(i));puts("");}
int main(void){
 char op;int a,b,c;while(scanf(" %c",&op)==1){
  if(op=='B'&&scanf("%d%d%d",&a,&b,&c)==3)lab_begin(a,b,c);
  else if(op=='T'&&scanf("%d",&a)==1)lab_tick(a);
  else if(op=='R'&&scanf("%d%d%d",&a,&b,&c)==3)lab_restore(a,b,c);
  else return 1;
  print_row();
 }return 0;
}
#endif
