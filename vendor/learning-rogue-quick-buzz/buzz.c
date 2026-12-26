/* Independent school quiz. No original code, questions, media or assets used. */
#include "answers.h"
enum {READ, RACE, ANSWER, RESULT};
enum {HUMAN=1, CPU=2};
enum {L=1,R=2,U=4,D=8,A=16,B=32};
enum {READ_TICKS=40, RACE_TICKS=38, ANSWER_TICKS=80, RESULT_TICKS=15, SHORT_LIMIT=650};
static int phase,ticks,stage,trial,untimed,q,length,step,age,owner,selection,hs,cs,hr,cr,hc,cc,mutual,timeouts,hwrong,cwrong,cpu_buzz,cpu_delay,cpu_choice,correct,event,started,result,committed,cpu_good;
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static void prepare(void){
 step=READ;age=0;owner=0;selection=0;result=0;
 correct=answers[15*stage+q];
 /* The rival has an independent schedule and choice. It cannot see human
  * movement or selections and does not receive a scripted score. */
 cpu_buzz=(q+stage*3)%5==1?-1:12+max(0,4-stage)+((q*11+stage*7)%15);
 cpu_delay=12+((q*5+stage*3)%13);
 cpu_good=((q*3+stage*5+1)%10)<(5+stage/2);
 cpu_choice=cpu_good?correct:(correct+1+((q+stage)&1))%3;
}
void buzz_begin(int st,int short_mode,int no_total_deadline){
 stage=max(0,min(7,st));trial=!!short_mode;untimed=!!no_total_deadline;
 q=0;length=trial?5:15;phase=ticks=hs=cs=hr=cr=hc=cc=mutual=timeouts=hwrong=cwrong=event=started=committed=0;
 prepare();
}
static void settle(int outcome){
 result=event=outcome;step=RESULT;age=0;committed=q+1;
 if(outcome==3){++hc;hs+=2;}
 if(outcome==4||outcome==5){++hwrong;--hs;if(outcome==5)++timeouts;}
 if(outcome==6){++cc;cs+=2;}
 if(outcome==7){++cwrong;--cs;}
 if(outcome==8){++mutual;--hs;--cs;}
}
int buzz_tick(int mask){
 if(phase)return phase;
 ++ticks;event=0;mask&=63;
 if(trial&&!untimed&&ticks>=SHORT_LIMIT){phase=3;event=12;return phase;}
 ++age;
 if(step==READ){
  if(age>=READ_TICKS){step=RACE;age=0;}
  return 0;
 }
 if(step==RACE){
  /* The independently scheduled CPU gets the right on its exact due tick.
   * A simultaneous human press therefore cannot acquire a second right. */
  if(cpu_buzz>=0&&age>=cpu_buzz){owner=CPU;++cr;step=ANSWER;age=0;event=2;return 0;}
  if(age>=RACE_TICKS){settle(8);return 0;}
  if(mask&A){owner=HUMAN;++hr;started=1;step=ANSWER;age=0;selection=0;event=1;return 0;}
  return 0;
 }
 if(step==ANSWER){
  if(owner==CPU){
   if(age>=cpu_delay){selection=cpu_choice;settle(cpu_choice==correct?6:7);}
  }else if(owner==HUMAN){
   if(age>=ANSWER_TICKS){settle(5);return 0;}
   if(mask&(U|L))selection=(selection+2)%3;
   else if(mask&(D|R))selection=(selection+1)%3;
   if(mask&B)settle(selection==correct?3:4);
  }
  return 0;
 }
 if(step==RESULT&&age>=RESULT_TICKS){
  if(q+1>=length){
   phase=(hs>0&&hs>cs)?1:2;event=phase==1?10:11;
  }else{++q;prepare();event=9;}
 }
 return phase;
}
/* Only committed completed questions are restored, never a pending claim,
 * remaining clock or unresolved response. Scores are derived, not trusted. */
int buzz_restore(int st,int completed,int h_right,int h_correct,int c_right,int c_correct,int no_buzz,int h_timeout){
 if(st<0||st>7||completed<0||completed>=15||h_right<0||h_right>completed||
    c_right<0||c_right>completed||no_buzz<0||no_buzz>completed||
    h_right+c_right+no_buzz!=completed||h_correct<0||h_correct>h_right||
    c_correct<0||c_correct>c_right||h_timeout<0||h_timeout>h_right-h_correct)return 0;
 buzz_begin(st,0,1);q=committed=completed;hr=h_right;hc=h_correct;cr=c_right;cc=c_correct;mutual=no_buzz;
 hwrong=hr-hc;cwrong=cr-cc;timeouts=h_timeout;hs=2*hc-hwrong-mutual;cs=2*cc-cwrong-mutual;started=hr>0;
 prepare();return 1;
}
int buzz_get(int f){
 switch(f){
 case 0:return phase;case 1:return ticks;case 2:return stage;case 3:return trial;case 4:return untimed;
 case 5:return q;case 6:return length;case 7:return step;case 8:return age;case 9:return owner;case 10:return selection;
 case 11:return hs;case 12:return cs;case 13:return hr;case 14:return cr;case 15:return hc;case 16:return cc;
 case 17:return mutual;case 18:return timeouts;case 19:return hwrong;case 20:return cwrong;case 21:return cpu_buzz;
 case 22:return cpu_delay;case 23:return cpu_choice;case 24:return correct;case 25:return event;case 26:return started;
 case 27:return result;case 28:return max(0,hs)*100+hc*50;case 29:return committed;case 30:return trial&&!untimed?max(0,SHORT_LIMIT-ticks):0;
 case 31:return cpu_good;
 default:return -1;
 }
}
#ifndef __wasm__
#include <stdio.h>
static void print_row(void){for(int i=0;i<32;++i)printf("%s%d",i?" ":"",buzz_get(i));puts("");}
int main(void){
 char op;int a,b,c,d,e,f,g,h;
 while(scanf(" %c",&op)==1){
 if(op=='B'&&scanf("%d%d%d",&a,&b,&c)==3)buzz_begin(a,b,c);
 else if(op=='T'&&scanf("%d",&a)==1)buzz_tick(a);
 else if(op=='R'&&scanf("%d%d%d%d%d%d%d%d",&a,&b,&c,&d,&e,&f,&g,&h)==8)buzz_restore(a,b,c,d,e,f,g,h);
 else return 1;
 print_row();
 }
 return 0;
}
#endif
