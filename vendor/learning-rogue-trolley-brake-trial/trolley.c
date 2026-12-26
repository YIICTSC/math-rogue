/* Independent Learning Rogue simulation: all dimensions and courses original. */
#include <stdint.h>
#define Q 16
#define A 16
#define B 32
typedef struct{int n,g[6],finish,brmin,brmax,token[2];} Course;
/* All route coordinates independently designed; pairs are open intervals. */
static const Course routes[8]={
 {1,{48,59,0,0,0,0},110,21,31,{24,88}},
 {1,{51,66,0,0,0,0},118,22,33,{25,95}},
 {2,{46,56,92,104,0,0},154,21,32,{24,132}},
 {2,{52,68,99,115,0,0},165,23,35,{26,142}},
 {2,{45,64,98,109,0,0},166,21,31,{20,142}},
 {2,{55,70,106,126,0,0},182,22,34,{25,157}},
 {3,{48,60,94,108,143,157},208,22,34,{24,183}},
 {3,{52,71,110,130,160,177},229,23,36,{26,205}}
};
/* 0 staging; 1 ride; 2 braking; 3 genuine win; 4 genuine loss. */
static int phase,level,trial,age,x,y,v,vy,prev,launchpress,brakes,jumps,air,hold,grounded,passed,token,reason,score,stars,qualified,launchv,heldticks,apex,finishage,travel;
static const Course *r;
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static int rail(int k){for(int i=0;i<r->n;i++)if(k>=r->g[2*i]*Q&&k<r->g[2*i+1]*Q)return 0;return 1;}
static void end(int why){reason=why;phase=4;}
void trolley_begin(int stage,int istrial,int variant){
 level=istrial?(int)((unsigned)variant%8):max(0,min(7,stage));trial=!!istrial;r=&routes[level];phase=age=x=y=v=vy=prev=launchpress=brakes=jumps=air=hold=passed=token=reason=score=stars=qualified=launchv=heldticks=apex=finishage=travel=0;grounded=1;
}
int trolley_tick(int mask){
 if(phase>=3)return phase;
 mask&=A|B;int edge=mask&~prev;prev=mask;
 if(phase==0&&!v&&!(edge&A))return phase; /* idle staging does not manufacture time, progress or score */
 age++;
 if(phase==0){
  if(edge&A){v=min(34,v+18);launchpress++;qualified=1;}
  if(age%3==0&&v>0)v--;
  x+=v;
  if(x>=16*Q){phase=1;launchv=v;travel=0;}
  return phase;
 }
 if(phase==1){
  if(mask&A){v=min(44,v+1);heldticks++;}else if(age%4==0){if(v<36)v++;else if(v>36)v--;}
  if(grounded&&(edge&B)){vy=42;grounded=0;air=0;hold=0;jumps++;}
  const int old=x; x+=v;travel++;
  if(!grounded){
   air++; if((mask&B)&&hold<9&&vy>0){hold++;vy-=3;}else vy-=7;
   const int previousY=y;y+=vy;apex=max(apex,y);
   if(y<=0&&previousY>=0&&vy<=0&&rail(x)){y=0;vy=0;grounded=1;air=0;}
  }else if(!rail(x)){grounded=0;vy=0;air=0;hold=9;}
  if(y<-14*Q){end(1);return phase;}
  for(int i=0;i<r->n;i++)if(old<r->g[2*i+1]*Q&&x>=r->g[2*i+1]*Q&&y>=0)passed|=1<<i;
  for(int i=0;i<2;i++)if(old<r->token[i]*Q&&x>=r->token[i]*Q&&y<=5*Q&&y>=-2*Q)token|=1<<i;
  if(x>=r->finish*Q&&grounded){phase=2;finishage=age;}
  return phase;
 }
 if(edge&A){v=max(0,v-7);brakes++;}
 if((age-finishage)%4==0&&v>0)v--;
 x+=v;
 int dist=x-r->finish*Q;
 if(dist>r->brmax*Q){end(2);return phase;}
 if(v==0){
  if(dist<r->brmin*Q){end(3);return phase;}
  if(token!=3||passed!=((1<<r->n)-1)){end(4);return phase;}
  phase=3;score=max(100,1200-age+80*level);stars=score>=950?3:score>=650?2:1;
 }
 return phase;
}
int trolley_get(int i){
 switch(i){case 0:return phase;case 1:return level;case 2:return trial;case 3:return age;case 4:return x;case 5:return y;case 6:return v;case 7:return vy;
 case 8:return launchpress;case 9:return brakes;case 10:return jumps;case 11:return air;case 12:return hold;case 13:return grounded;case 14:return passed;case 15:return token;
 case 16:return reason;case 17:return score;case 18:return stars;case 19:return qualified;case 20:return launchv;case 21:return heldticks;case 22:return apex;case 23:return finishage;
 case 24:return travel;case 25:return r->n;case 26:return r->finish;case 27:return r->brmin;case 28:return r->brmax;case 29:return r->token[0];case 30:return r->token[1];case 31:return prev;
 default:if(i>=32&&i<38)return r->g[i-32];return -1;}
}
