/* Original nonviolent, spatial school research race. */
#include <stdint.h>
#ifdef __wasm__
#include <stddef.h>
void *memset(void *dst,int val,size_t n){unsigned char*d=dst;for(size_t i=0;i<n;i++)d[i]=(unsigned char)val;return dst;}
#endif
enum{W=7,H=5,N=13,CAP=4,STAND_CAP=2,THRESH=12,BONUS=6,SHORT_LIMIT=650,L=1,R=2,U=4,D=8,A=16,B=32};
static const int targets[N]={0,0,1,2,3,4,1,2,0,3,4,1,2};
static const int tags[N]={0,1,0,0,2,0,1,2,2,1,2,2,1};
static const int cpuOrder[N]={1,0,2,3,5,4,7,6,8,10,9,12,11};
typedef struct{int gate,r1x,r1y,r2x,r2y,wallx,wally,period;} Layout;
static const Layout layouts[8]={{2,5,1,5,3,6,2,44},{1,6,0,4,4,5,3,15},{3,4,0,6,4,5,2,18},{2,6,2,5,4,4,0,46},{1,5,0,6,3,5,2,13},{3,4,1,5,4,6,2,20},{2,6,1,4,4,5,0,48},{1,4,2,6,4,5,3,16}};
typedef struct{
 int x,y,gauge,head,len,sel,hand[CAP],prev,consumed,filed,prepared,records,fifo[STAND_CAP],nstand,removed,placed,accepted,placements,bonuses,draws,spent,moves,blocked,rejected,started,event,dead;
} Side;
static Side h,c;
static int phase,ticks,level,trial,untimed,reason,budget,cpuNext,cpuPeriod,cpuActions,cpuLast,gate,rx[2],ry[2],wx,wy;
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static int pop(int n){int r=0;for(;n;n>>=1)r+=n&1;return r;}
static int tag(int id){return (tags[id]+level%3)%3;}
static int queue_id(int i,int cpu){return cpu?cpuOrder[i]:i;}
static int target_x(int t){return t==0?2:t==1||t==2?1:rx[t-3];}
static int target_y(int t){return t==0?gate:t==1?1:t==2?3:ry[t-3];}
static int slot_x(int t){return t==0?3:1;}
static int slot_y(int t){return t==0?gate:t==1?0:4;}
static int occupancy(const Side*s,int target){for(int i=0;i<s->nstand;i++)if(targets[s->fifo[i]]==target)return 1;return 0;}
static int pass(const Side*s,int x,int y){
 if(x<0||x>=W||y<0||y>=H||(x==3&&y!=gate)||(x==wx&&y==wy))return 0;
 for(int i=0;i<s->nstand;i++){int t=targets[s->fifo[i]];if(x==slot_x(t)&&y==slot_y(t))return 0;}return 1;
}
static int exists(const Side*s,int target){for(int i=0;i<N;i++)if(targets[i]==target&&!(s->consumed&(1<<i)))return 1;return 0;}
static int remaining_count(const Side*s,int target){int n=0;for(int i=0;i<N;i++)if(targets[i]==target&&!(s->consumed&(1<<i)))n++;return n;}
static int exhausted(const Side*s){
 if(s->records==3)return 0;
 if(s->spent>=budget)return 1;
 for(int t=0;t<3;t++)if(!(s->prepared&(1<<t))&&!exists(s,t))return 1;
 for(int t=0;t<2;t++)if(!(s->records&(1<<t))&&!exists(s,t+3))return 1;
 return s->head>=N&&!s->len;
}
static void init(Side*s){
 *s=(Side){0};s->x=0;s->y=gate;s->prev=s->removed=s->placed=-1;
 for(int i=0;i<CAP;i++)s->hand[i]=-1;
 for(int i=0;i<STAND_CAP;i++)s->fifo[i]=-1;
}
void notch_begin(int st,int sh,int no_deadline){
 level=max(0,min(7,st));trial=!!sh;untimed=!!no_deadline;const Layout q=layouts[level];
 phase=ticks=reason=cpuActions=cpuLast=0;gate=q.gate;rx[0]=q.r1x;ry[0]=q.r1y;rx[1]=q.r2x;ry[1]=q.r2y;wx=q.wallx;wy=q.wally;
 budget=78+level*3+(trial?0:12);cpuPeriod=q.period-(trial?0:4);cpuNext=cpuPeriod;
 init(&h);init(&c);
}
static void refill(Side*s,int cpu){
 if(s->gauge>=THRESH&&s->len<CAP&&s->head<N){s->hand[s->len++]=queue_id(s->head++,cpu);s->gauge-=THRESH;s->draws++;s->event=1;}
}
static void clock_side(Side*s,int cpu){s->event=0;s->gauge=min(THRESH,s->gauge+1);refill(s,cpu);}
static void consume(Side*s,int id){
 s->consumed|=1<<id;for(int i=s->sel;i<s->len-1;i++)s->hand[i]=s->hand[i+1];s->hand[--s->len]=-1;s->sel=s->len?min(s->sel,s->len-1):0;
}
static void perform(Side*s,int cpu){
 if(!s->len){s->event=7;s->rejected++;return;}
 const int id=s->hand[s->sel],t=targets[id];
 if(s->x==0&&s->y==gate){s->filed|=1<<id;consume(s,id);refill(s,cpu);s->event=6;return;}
 const int at=s->x==target_x(t)&&s->y==target_y(t);
 int allowed=at&&(t<3?!occupancy(s,t):s->prepared==7&&!(s->records&(1<<(t-3))));
 if(!allowed){s->event=7;s->rejected++;return;}
 if(t<3){
  s->removed=-1;
  if(s->nstand==STAND_CAP){s->removed=s->fifo[0];s->fifo[0]=s->fifo[1];s->nstand--;}
  s->fifo[s->nstand++]=id;s->placed=id;s->prepared|=1<<t;s->placements++;
 }else s->records|=1<<(t-3);
 if(s->prev==tag(id)){s->bonuses++;s->gauge+=BONUS;}
 s->prev=tag(id);s->accepted++;s->started=1;consume(s,id);
 refill(s,cpu);s->gauge=min(THRESH,s->gauge);s->event=t<3?4:5;
}
static void act(Side*s,int k,int cpu){
 switch(k&63){
 case L:case R:case U:case D:{
  k&=63;int x=s->x+(k==R)-(k==L),y=s->y+(k==D)-(k==U);s->spent++;
  if(pass(s,x,y)){s->x=x;s->y=y;s->moves++;s->started=1;s->event=2;}
  else{s->blocked++;s->event=3;}break;
 }
 case A:if(s->len)s->sel=(s->sel+1)%s->len;s->event=8;break;
 case B:perform(s,cpu);break;
 default:break;
 }
}
/* Ordinary shortest legal walk in the rival's own room; no human state read. */
static int route(const Side*s,int tx,int ty){
 int seen[W*H]={0},first[W*H]={0},q[W*H],head=0,tail=0;int start=s->y*W+s->x;q[tail++]=start;seen[start]=1;
 const int masks[4]={R,L,U,D},dx[4]={1,-1,0,0},dy[4]={0,0,-1,1};
 while(head<tail){
  int k=q[head++],x=k%W,y=k/W;
  if(x==tx&&y==ty)return first[k];
  for(int i=0;i<4;i++){
   int xx=x+dx[i],yy=y+dy[i];if(!pass(s,xx,yy))continue;
   int n=yy*W+xx;if(seen[n])continue;seen[n]=1;first[n]=k==start?masks[i]:first[k];q[tail++]=n;
  }
 }return 0;
}
static int choice(const Side*s){
 /* Only the rival's own publicly defined stations, held card ids, current
   inventory and physical occupancy inform its independent decisions. */
 int desired=-1,idx=-1,tx,ty;
 for(int t=0;t<3;t++)if(!(s->prepared&(1<<t))){desired=t;break;}
 if(desired<0&&occupancy(s,0)){for(int t=1;t<3;t++)if(!occupancy(s,t)&&exists(s,t)){desired=t;break;}}
 if(desired<0)desired=(s->records&1)?4:3;
 for(int i=0;i<s->len;i++)if(targets[s->hand[i]]==desired){idx=i;break;}
 tx=target_x(desired);ty=target_y(desired);
 if(idx<0&&s->len==CAP){
  for(int i=0;i<s->len;i++){int t=targets[s->hand[i]];if((t<3?(s->prepared&(1<<t)):(s->records&(1<<(t-3))))||remaining_count(s,t)>1){idx=i;break;}}
  if(idx>=0){tx=0;ty=gate;}
 }
 if(s->x!=tx||s->y!=ty)return route(s,tx,ty);
 if(idx<0)return 0;
 return s->sel==idx?B:A;
}
int notch_tick(int mask){
 if(phase)return phase;
 ++ticks;cpuLast=0;
 if(trial&&!untimed&&ticks>=SHORT_LIMIT){phase=3;reason=4;return phase;}
 clock_side(&h,0);clock_side(&c,1);act(&h,mask,0);
 if(ticks>=cpuNext){
  int k=c.dead?0:choice(&c);cpuNext+=cpuPeriod;
  if(k){cpuLast=k;cpuActions++;act(&c,k,1);}
 }
 h.dead=exhausted(&h);c.dead=exhausted(&c);
 if(h.records==3&&c.records==3){phase=2;reason=3;}
 else if(h.records==3)phase=1;
 else if(c.records==3){phase=2;reason=1;}
 else if(h.dead){phase=2;reason=2;}
 return phase;
}
/* 36 independent side fields; empty hand/stand slots use -1. */
static int side_get(const Side*s,int f){
 switch(f){
 case 0:return s->x;case 1:return s->y;case 2:return s->gauge;case 3:return s->head;case 4:return s->len;case 5:return s->sel;
 case 6:case 7:case 8:case 9:return s->hand[f-6];case 10:return s->prev;case 11:return s->consumed;case 12:return s->filed;case 13:return s->prepared;case 14:return s->records;
 case 15:case 16:return s->fifo[f-15];case 17:return s->nstand;case 18:return s->removed;case 19:return s->placed;case 20:return s->accepted;case 21:return s->placements;
 case 22:return s->bonuses;case 23:return s->draws;case 24:return s->spent;case 25:return s->moves;case 26:return s->blocked;case 27:return s->rejected;case 28:return s->started;case 29:return s->event;case 30:return s->dead;
 case 31:return (occupancy(s,0)?1:0)|(occupancy(s,1)?2:0)|(occupancy(s,2)?4:0);
 case 32:return pop(s->records);case 33:return N-s->head;case 34:return s->len?s->hand[s->sel]:-1;case 35:return s->len?tag(s->hand[s->sel]):-1;
 default:return -1;
 }
}
int notch_get(int f){
 if(f>=20&&f<56)return side_get(&h,f-20);
 if(f>=56&&f<92)return side_get(&c,f-56);
 switch(f){
 case 0:return phase;case 1:return ticks;case 2:return level;case 3:return trial;case 4:return untimed;case 5:return reason;
 case 6:return budget;case 7:return gate;case 8:return rx[0];case 9:return ry[0];case 10:return rx[1];case 11:return ry[1];case 12:return wx;case 13:return wy;
 case 14:return cpuNext;case 15:return cpuPeriod;case 16:return cpuActions;case 17:return cpuLast;case 18:return trial&&!untimed?max(0,SHORT_LIMIT-ticks):0;
 case 19:return 300*pop(h.records)+10*h.placements+max(0,budget-h.spent);
 default:return -1;
 }
}
#ifndef __wasm__
#include <stdio.h>
static void row(void){for(int i=0;i<92;i++)printf("%s%d",i?" ":"",notch_get(i));puts("");}
int main(void){char op;int a,b,c;while(scanf(" %c",&op)==1){if(op=='B'&&scanf("%d%d%d",&a,&b,&c)==3)notch_begin(a,b,c);else if(op=='T'&&scanf("%d",&a)==1)notch_tick(a);else return 1;row();}return 0;}
#endif
