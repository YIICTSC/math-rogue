/* Original Learning Rogue digital signal experiment. General mechanical
   facts only; no original Mostly Logic code, assets, levels or expressions. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define W 9
#define H 5
#define N 45
#define MAXP 6
#define DEADLINE 220
#define MAXBATCH 32
#define TRIES 3
#define LIVE 0
#define WIN 1
#define LOSS 2
#define TIMEOUT 3
enum {SPACE,START_A,START_B,SPLIT,DETECT,DELAY_BRANCH,SWITCH,GATE,TURN_A,RECV_A,DELAY_B,TURN_B1,TURN_B2,RECV_B};
typedef struct {int sx,gx,ax,win,launch,first,minGap,maxGap,mx,my;} Course;
static const Course courses[9]={
 {2,5,6,2,1,1,1,2,0,0},
 {2,6,7,2,2,1,1,2,1,0},
 {3,6,8,1,1,1,1,2,0,1},
 {2,6,7,1,1,2,1,3,1,1},
 {2,5,6,1,1,2,2,2,0,0},
 {3,6,8,2,2,1,1,3,1,0},
 {2,6,7,1,3,2,1,2,0,1},
 {3,6,8,1,3,1,2,2,1,1},
 {2,5,6,2,1,1,1,3,0,0}
};
typedef struct {int active,x,y,dir,tag,wait;} Packet;
static const int dx[4]={1,0,-1,0},dy[4]={0,1,0,-1};
static Packet p[MAXP];
static int tile[N],setting[N],level,trial,untimed,phase,ticks,cursor,running,batchTick,attempts,edits,liveEdits,batches,splits,detected,switchHits,gatePass,gateUntil,arrivalA,arrivalB,reason,started,score,event,failures,spawned,holdTicks,routeMoves,lastArrival;
static const Course *course(void){return &courses[level];}
static int valid(int x,int y){return x>=0&&x<W&&y>=0&&y<H;}
static int index_xy(int x,int y){return y*W+x;}
static int cell(int x,int y){const Course*q=course();return index_xy(q->mx?W-1-x:x,q->my?H-1-y:y);}
static int direction(int d){const Course*q=course();if(q->mx&&(d==0||d==2))d=2-d;if(q->my&&(d==1||d==3))d=4-d;return d;}
static void put(int x,int y,int t){tile[cell(x,y)]=t;}
static int editable(int t){return t==DELAY_BRANCH||t==DELAY_B||t==TURN_A||t==TURN_B1||t==TURN_B2;}
static int choices(int t){return t==DELAY_BRANCH?4:t==DELAY_B?5:3;}
static void clear_packets(void){for(int i=0;i<MAXP;i++)p[i]=(Packet){0,-1,-1,-1,-1,0};}
static int n_active(void){int n=0;for(int i=0;i<MAXP;i++)n+=p[i].active;return n;}
static int add_packet(int x,int y,int d,int tag){for(int i=0;i<MAXP;i++)if(!p[i].active){p[i]=(Packet){1,x,y,d,tag,0};return 1;}return 0;}
static void remove_packet(int i){p[i]=(Packet){0,-1,-1,-1,-1,0};}
static void layout(void){
 const Course*q=course();for(int i=0;i<N;i++){tile[i]=SPACE;setting[i]=0;}
 put(0,2,START_A);put(8,4,START_B);put(1,2,DETECT);put(q->sx,2,SPLIT);
 put(q->sx,3,DELAY_BRANCH);put(q->sx,4,SWITCH);put(q->gx,2,GATE);
 put(q->ax,2,TURN_A);put(q->ax,0,RECV_A);
 put(7,4,DELAY_B);put(6,4,TURN_B1);put(6,3,TURN_B2);put(5,3,RECV_B);
 cursor=cell(q->sx,3);
}
void signal_begin(int stage,int shortTrial,int hostUntimed){
 trial=!!shortTrial;level=trial?8:(stage>=0&&stage<8?stage:0);untimed=!!hostUntimed;
 phase=ticks=running=batchTick=edits=liveEdits=batches=splits=detected=switchHits=gatePass=gateUntil=arrivalA=arrivalB=reason=started=score=event=failures=spawned=holdTicks=routeMoves=lastArrival=0;
 attempts=TRIES;clear_packets();layout();
}
static void fail(int why){
 attempts--;failures++;reason=why;running=0;score=0;event=8;
 clear_packets();if(!attempts)phase=LOSS;
}
static void batch_start(void){
 running=1;batchTick=splits=detected=switchHits=gatePass=gateUntil=arrivalA=arrivalB=reason=spawned=holdTicks=routeMoves=lastArrival=0;
 batches++;started=1;event=2;clear_packets();
}
static int receive(int receiver,int tag){
 const Course*q=course();
 if(tag!=(receiver==1?1:3)||(receiver==1?arrivalA:arrivalB)){fail(5);return 0;}
 if(!arrivalA&&!arrivalB){
  if(receiver!=q->first){fail(3);return 0;}
  if(receiver==1)arrivalA=batchTick;else arrivalB=batchTick;
  lastArrival=receiver;event=6;return 1;
 }
 int first=arrivalA?arrivalA:arrivalB;
 int gap=batchTick-first;
 if(receiver==q->first||gap<q->minGap||gap>q->maxGap){fail(3);return 0;}
 if(receiver==1)arrivalA=batchTick;else arrivalB=batchTick;
 lastArrival=receiver;
 if(!splits||!detected||!switchHits||!gatePass){fail(5);return 0;}
 return 1;
}
static void step_batch(void){
 const Course*q=course();batchTick++;
 int moving[MAXP]={0},nx[MAXP]={0},ny[MAXP]={0},arrivedSwitch=0;
 /* Begin movement simultaneously; a wait is sampled at entry and is not
    retroactively edited. Check actual positions to prevent data saturation. */
 for(int i=0;i<MAXP;i++)if(p[i].active){
  nx[i]=p[i].x;ny[i]=p[i].y;
  if(p[i].wait){p[i].wait--;holdTicks++;continue;}
  nx[i]+=dx[p[i].dir];ny[i]+=dy[p[i].dir];moving[i]=1;routeMoves++;
  if(!valid(nx[i],ny[i])){fail(1);return;}
 }
 for(int i=0;i<MAXP;i++)if(p[i].active)for(int j=i+1;j<MAXP;j++)if(p[j].active&&nx[i]==nx[j]&&ny[i]==ny[j]){fail(4);return;}
 /* Same-clock arrivals at a switch open the gate before gate tests.
    This is independent of which packet occupies which array slot. */
 for(int i=0;i<MAXP;i++)if(p[i].active&&moving[i]&&tile[index_xy(nx[i],ny[i])]==SWITCH){
  if(p[i].tag!=2){fail(5);return;}
  arrivedSwitch++;moving[i]=0;remove_packet(i);
 }
 if(arrivedSwitch){switchHits+=arrivedSwitch;gateUntil=batchTick+q->win;event=4;}
 for(int i=0;i<MAXP;i++)if(p[i].active&&moving[i]){
  Packet*k=&p[i];k->x=nx[i];k->y=ny[i];int at=index_xy(k->x,k->y),t=tile[at],v=setting[at];
  if(t==SPLIT){if(k->tag!=1||splits||!add_packet(k->x,k->y,direction(1),2)){fail(4);return;}splits++;event=3;}
  else if(t==DETECT){if(k->tag==1)detected++;}
  else if(t==DELAY_BRANCH||t==DELAY_B){
   if(k->tag!=(t==DELAY_BRANCH?2:3)){fail(5);return;}
   k->wait=t==DELAY_BRANCH?v:v*2;
  }else if(t==GATE){
   if(k->tag!=1||batchTick>=gateUntil){fail(2);return;}gatePass++;event=5;
  }else if(t==TURN_A||t==TURN_B1||t==TURN_B2){
   if(v==1)k->dir=(k->dir+3)&3;else if(v==2)k->dir=(k->dir+1)&3;
  }else if(t==RECV_A||t==RECV_B){
   if(!receive(t==RECV_A?1:2,k->tag))return;
   remove_packet(i);
  }
 }
 if(batchTick==1){int a=cell(0,2);if(!add_packet(a%W,a/W,direction(0),1)){fail(4);return;}spawned|=1;}
 if(batchTick==q->launch){int b=cell(8,4);if(!add_packet(b%W,b/W,direction(2),3)){fail(4);return;}spawned|=2;}
 if(arrivalA&&arrivalB){
  if(n_active()||spawned!=3){fail(5);return;}
  phase=WIN;running=0;score=500+attempts*40;event=7;return;
 }
 if(batchTick>=MAXBATCH||(spawned==3&&n_active()==0)){fail(1);}
}
int signal_tick(int mask){
 if(phase)return phase;
 ticks++;event=0;const int was=running;
 if(trial&&!untimed&&ticks>=DEADLINE){phase=TIMEOUT;running=0;reason=6;clear_packets();return phase;}
 int x=cursor%W,y=cursor/W;
 if((mask&1)&&!(mask&2))x--;else if((mask&2)&&!(mask&1))x++;
 if((mask&4)&&!(mask&8))y--;else if((mask&8)&&!(mask&4))y++;
 if(valid(x,y))cursor=index_xy(x,y);
 if((mask&16)&&editable(tile[cursor])){
  setting[cursor]=(setting[cursor]+1)%choices(tile[cursor]);edits++;if(was)liveEdits++;started=1;event=1;
 }
 if((mask&32)&&!was){batch_start();return phase;}
 if(was)step_batch();
 return phase;
}
int signal_get(int i){
 if(i>=40&&i<85)return tile[i-40];
 if(i>=85&&i<130)return setting[i-85];
 if(i>=130&&i<166){Packet*q=&p[(i-130)/6];switch((i-130)%6){case 0:return q->active;case 1:return q->x;case 2:return q->y;case 3:return q->dir;case 4:return q->tag;default:return q->wait;}}
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return level;case 3:return trial;case 4:return untimed;
 case 5:return trial&&!untimed?DEADLINE-ticks:-1;case 6:return cursor;case 7:return running;
 case 8:return batchTick;case 9:return attempts;case 10:return edits;case 11:return liveEdits;
 case 12:return batches;case 13:return splits;case 14:return detected;case 15:return switchHits;
 case 16:return gatePass;case 17:return gateUntil;case 18:return arrivalA;case 19:return arrivalB;
 case 20:return course()->first;case 21:return course()->minGap;case 22:return course()->maxGap;
 case 23:return course()->win;case 24:return course()->launch;case 25:return reason;
 case 26:return started;case 27:return score;case 28:return n_active();case 29:return 5;
 case 30:return event;case 31:return failures;case 32:return spawned;case 33:return holdTicks;case 34:return routeMoves;
 case 35:return lastArrival;case 36:return direction(1);case 37:return direction(0);case 38:return direction(2);case 39:return course()->mx+2*course()->my;
 default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<166;i++)printf("%d%c",signal_get(i),i==165?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;signal_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;signal_tick(a);}else return 2;emit();}return 0;}
#endif
