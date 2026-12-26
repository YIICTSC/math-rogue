/* Independently authored Learning Rogue fictional sample game; generic rule facts only. */
#define N 8
#define F 35
#define ABS(x) ((x)<0?-(x):(x))
#define MIN(a,b) ((a)<(b)?(a):(b))
typedef struct {int x,y,kind,state;} Sample;
static Sample specimens[N];
static int phase,age,angle,sweep,motion,reach,locked,load,tries,energy,credit,returned,heavy,goal,need,score,starts,miss,aborts,count,stage,trial,variant,reason,prev,clockt,last,effort,reelticks,castticks,hits,px,py,heavyneed,lastreel;
static const int values[4]={3,6,4,0}, costs[4]={1,3,2,4};
static int dy(int a){return 16-a*a/30;}
static int sx(int a,int len){return 47*16+a*len;}
static int sy(int a,int len){return 8*16+dy(a)*len;}
static void point(void){px=sx(motion?locked:angle,reach);py=sy(motion?locked:angle,reach);}
static void put(int i,int a,int len,int kind){specimens[i]=(Sample){(sx(a,len)+8)/16,(sy(a,len)+8)/16,kind,0};}
void hoist_begin(int t,int s,int v){
 trial=t!=0;stage=s&7;variant=v&7;int z=trial?variant:stage,m=z&1?-1:1;
 phase=age=motion=reach=credit=returned=heavy=score=starts=miss=aborts=reason=prev=clockt=effort=reelticks=castticks=hits=lastreel=0;
 angle=-12+z%5;sweep=1;locked=angle;load=-1;last=-1;px=47*16;py=8*16;
 count=trial?7:8;tries=trial?4:6+(z>=4);energy=trial?10:16+z/2;
 goal=trial?8:(z<2?11:z<5?14:17);need=trial?2:(z<4?3:4);heavyneed=trial||z<5?1:2;
 for(int i=0;i<N;i++)specimens[i]=(Sample){0,0,0,3};
 put(0,m*(-9-z%3),25+(z*3)%7,0);
 put(1,m*(7+z%3),38+(z*2)%8,1);
 put(2,m*(-2+z%4),35+(z*3)%7,2);
 put(3,m*(-2+z%4),16+z%3,3);
 put(4,m*(-12+z%2),46-z%4,0);
 put(5,m*(11-z%2),24+z%5,1);
 put(6,m*(3+z%3),22+(z*2)%5,3);
 if(!trial)put(7,m*(-5+z%2),43-z%3,2);
}
static void settle(void){
 if(load>=0){
  int k=specimens[load].kind;
  specimens[load].state=2;
  int cost=costs[k];effort+=cost;energy=energy>cost?energy-cost:0;
  if(k==3)miss++;else{credit+=values[k];returned++;if(k==1)heavy++;}
  last=k;load=-1;
 }else {miss++;last=-1;}
 motion=0;reach=0;clockt=0;point();
 if(credit>=goal&&returned>=need&&heavy>=heavyneed&&returned>heavy){
  phase=1;score=credit*100+returned*30+tries*40+energy*12+heavy*25;
 }else if(!tries){phase=2;reason=1;}
 else if(!energy){phase=2;reason=2;}
}
static int contact(int len){
 int x=sx(locked,len),y=sy(locked,len),index=-1,dist=2147483647;
 for(int i=0;i<count;i++)if(specimens[i].state==0){
  Sample *p=specimens+i;int dx=x-p->x*16,ddy=y-p->y*16,d=dx*dx+ddy*ddy,rr=(p->kind==1||p->kind==3?3:2)*16;
  if(d<=rr*rr&&d<dist){dist=d;index=i;}
 }
 return index;
}
void hoist_tick(int mask,int stop){
 if(phase)return;
 if(stop){phase=stop==1?3:2;reason=stop==1?3:4;return;}
 age++;int edge=mask&~prev;prev=mask;
 if(!motion){
  if((edge&16)&&tries&&energy){motion=1;locked=angle;reach=0;tries--;energy--;effort++;starts++;lastreel=0;point();return;}
  if(++clockt>=5){clockt=0;angle+=sweep;if(angle>=12){angle=12;sweep=-1;}if(angle<=-12){angle=-12;sweep=1;}} 
  point();return;
 }
 if(motion==1){
  if(edge&32){aborts++;motion=2;point();return;}
  castticks++;
  for(int step=0;step<2;step++){
   reach++;point();
   int h=contact(reach);if(h>=0){load=h;specimens[h].state=1;hits++;motion=2;return;}
   if(px<3*16||px>92*16||py>60*16||reach>=72){motion=2;return;}
  }
  return;
 }
 reelticks++;lastreel++;
 int speed=4;
 if(load>=0){int k=specimens[load].kind;speed=k==0?2:k==2?1:k==1?(lastreel%2==0): (lastreel%3==0);}
 reach=reach>speed?reach-speed:0;point();
 if(!reach)settle();
}
int hoist_get(int f){
 switch(f){
 case 0:return phase;case 1:return age;case 2:return angle;case 3:return sweep;case 4:return motion;case 5:return reach;case 6:return locked;case 7:return load;case 8:return tries;case 9:return energy;case 10:return credit;case 11:return returned;case 12:return heavy;case 13:return goal;case 14:return need;case 15:return score;case 16:return starts;case 17:return miss;case 18:return aborts;case 19:return count;case 20:return stage;case 21:return trial;case 22:return variant;case 23:return reason;case 24:return prev;case 25:return clockt;case 26:return last;case 27:return effort;case 28:return reelticks;case 29:return castticks;case 30:return hits;case 31:return px;case 32:return py;case 33:return heavyneed;case 34:return lastreel;default:return -999;
 }
}
int hoist_sample(int i,int field){if(i<0||i>=N)return -999;Sample *p=specimens+i;switch(field){case 0:return p->x;case 1:return p->y;case 2:return p->kind;case 3:return p->state;default:return -999;}}
#ifdef NATIVE_TRACE
#include <stdio.h>
int main(void){int cmd,a,b,c;while(scanf("%d%d%d%d",&cmd,&a,&b,&c)==4){if(!cmd)hoist_begin(a,b,c);else hoist_tick(a,b);for(int f=0;f<F;f++)printf("%d ",hoist_get(f));for(int i=0;i<N;i++)for(int f=0;f<4;f++)printf("%d%c",hoist_sample(i,f),i==N-1&&f==3?'\n':' ');}return 0;}
#endif
