/*
 * Independent Stack Leap Relay simulation for Learning Rogue.
 * Quarter pixel coordinates; original formation, values, obstacles and rules.
 * No source program or assets from the referenced game.
 */
enum { L=1,R=2,U=4,D=8,A=16,B=32,MENU=64, N=4,H=40,GROUND=-1,AIR=-2,ISOLATED=90 };
typedef struct { int x,y,v,support,alive,origin,clears,kind; } Robot;
typedef struct { int low,high,speed0,speed1,rest,gap,shift; } Course;
static const Course courses[9]={
 {19, 96,12,12,36,36,0}, {21, 98,13,12,42,40,-8},
 {24,100,12,13,30,32,4}, {23, 99,14,14,45,40,-4},
 {25,102,13,13,28,36,8}, {21,103,11,14,32,32,0},
 {27,104,14,15,24,40,4}, {26,105,14,14,23,36,-8},
 {19, 96,12,12,38,36,0}
};
static Robot robots[N];
static int phase,stage,age,gate,passed,gx,gh,gs,delay,alive,lost,launches,supportedJumps,maxAltitude,supportCount,landings,offset,preview,score,reason,host,hint,shortMode,lastJump,highestOrigin,ready;
static int absn(int x){return x<0?-x:x;}
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int topX(void){int m=0;for(int i=0;i<N;i++)if(robots[i].alive)m=max(m,robots[i].x);return m;}
static int bottomX(void){int m=1000;for(int i=0;i<N;i++) m=min(m,robots[i].x);return m;}
static void setup_gate(int which){
 gate=which;gx=476;gh=which?courses[stage].high:courses[stage].low;gs=which?courses[stage].speed1:courses[stage].speed0;
}
static void indicators(void){
 hint=0;
 // Predict clearance for a leap made now at the present formation. This is
 // a visible timing aid, not automatic input or collision authority.
 if(!phase&&!ready&&!delay&&alive){
  int safe=0;
  for(int i=0;i<N;i++){Robot *r=&robots[i];if(!r->alive||r->support==AIR)continue;
   int seen=0,ok=1,v=r->kind?18:14;
   for(int t=1;t<=40;t++){int delta=gx-gs*t-r->x;
    if(absn(delta)<=14){seen=1;if(max(0,r->y+v*t-t*(t-1))<gh)ok=0;}
    if(delta< -14)break;
   }
   if(seen&&ok)safe++;
  }
  hint=safe>=(gate?2:alive);
 }
 supportCount=0;for(int i=0;i<N;i++) if(robots[i].alive&&robots[i].support>=0)supportCount++;
}
void stack_begin(int lev,int short_flag,int own_deadline){
 shortMode=short_flag!=0;stage=shortMode?8:max(0,min(7,lev));host=own_deadline!=0;
 phase=age=passed=lost=launches=supportedJumps=maxAltitude=supportCount=landings=offset=preview=score=reason=lastJump=highestOrigin=0;
 alive=N;delay=0;ready=44;setup_gate(0);
 for(int i=0;i<N;i++){
  Robot r={192+courses[stage].shift+(i/2)*courses[stage].gap+(i%2)*16,0,0,GROUND,1,0,0,i%2};
  robots[i]=r;
 }
 indicators();
}
int stack_tick(int held,int edge){
 if(phase||edge==MENU)return phase;
 age++; preview=(held&B)&&(ready||delay||gx-topX()>=128);
 int drift=((held&R)!=0)-((held&L)!=0),newOffset=max(-24,min(24,offset+drift*2));
 for(int i=0;i<N;i++)robots[i].x+=newOffset-offset;
 offset=newOffset;
 // Snapshot prior foot heights and support. Any current supporting robot
 // can launch on the same A edge. Flight alone never grants another jump.
 int oldY[N],oldSupport[N],jumping[N],order[N];
 for(int i=0;i<N;i++){oldY[i]=robots[i].y;oldSupport[i]=robots[i].support;jumping[i]=0;order[i]=i;}
 if(edge&A){
  int any=0;
  for(int i=0;i<N;i++){Robot *r=&robots[i];if(!r->alive||oldSupport[i]==AIR)continue;
   if(oldSupport[i]>=0&&(!robots[oldSupport[i]].alive||absn(r->x-robots[oldSupport[i]].x)>18))continue;
   if(oldSupport[i]>=0)supportedJumps++;
   r->origin=r->y;highestOrigin=max(highestOrigin,r->origin);r->v=r->kind?18:14;r->support=AIR;jumping[i]=1;launches++;any=1;
  }
  if(any)lastJump=age;
 }
 // Resolve lower bodies first using the previous physical levels. A descending
 // foot crossing an overlapping head establishes a real support link; the
 // link tracks the supporting robot until the next leap or loss. No bonus
 // altitude is granted by a timer, a score, or pressing A in mid-air.
 for(int i=1;i<N;i++){int k=order[i],j=i;while(j>0&&oldY[order[j-1]]>oldY[k]){order[j]=order[j-1];j--;}order[j]=k;}
 for(int oi=0;oi<N;oi++){
  int i=order[oi];Robot *r=&robots[i];if(!r->alive)continue;
  if(!jumping[i]&&oldSupport[i]==GROUND){r->y=0;r->v=0;r->support=GROUND;continue;}
#ifndef STACK_DISABLED
  if(!jumping[i]&&oldSupport[i]>=0){
   Robot *b=&robots[oldSupport[i]];
   if(b->alive&&absn(r->x-b->x)<=18){r->y=b->y+H;r->v=0;r->support=oldSupport[i];maxAltitude=max(maxAltitude,r->y);continue;}
  }
#endif
  int next=r->y+r->v,fall=r->v<=0; r->v-=2;r->support=AIR;
#ifndef STACK_DISABLED
  int best=-1,high=-1;
  if(fall){for(int j=0;j<N;j++){
    Robot *b=&robots[j];if(j==i||!b->alive||b->support==AIR||absn(r->x-b->x)>18||oldY[i]<oldY[j]+H)continue;
    int head=b->y+H;if(next<=head&&head>high){high=head;best=j;}
   }}
  if(best>=0){r->y=high;r->v=0;r->support=best;landings++;maxAltitude=max(maxAltitude,r->y);continue;}
#else
  (void)fall;
#endif
  if(next<=0){r->y=0;r->v=0;r->support=GROUND;}else r->y=next;
  maxAltitude=max(maxAltitude,r->y);
 }
 if(!preview){
  if(ready)ready--;
  else if(delay){delay--;if(!delay)setup_gate(1); }
  else{
   gx-=gs;
   for(int i=0;i<N;i++){Robot *r=&robots[i];if(r->alive&&absn(r->x-gx)<=14&&r->y<gh){r->alive=0;r->support=AIR;alive--;lost++;}}
   for(int i=0;i<N;i++)if(robots[i].alive&&robots[i].support>=0&&!robots[robots[i].support].alive)robots[i].support=AIR;
   if(alive==0){phase=2;reason=1;}
   else if(gx<bottomX()-18){
    if(alive<2){phase=2;reason=2;indicators();return phase;}
    passed++;for(int i=0;i<N;i++)if(robots[i].alive)robots[i].clears++;
    if(passed==2){phase=1;score=100*alive+10*min(2,supportedJumps)+10*passed;}
    else delay=courses[stage].rest;
   }
  }
 }
 if(!phase&&shortMode&&!host&&age>=1200){phase=2;reason=3;}
 indicators();return phase;
}
int stack_fields(void){return 27+N*8;}
int stack_get(int field){
 switch(field){
 case 0:return phase;case 1:return stage;case 2:return age;case 3:return gate;case 4:return passed;case 5:return gx;case 6:return gh;case 7:return gs;case 8:return delay;case 9:return alive;case 10:return lost;case 11:return launches;case 12:return supportedJumps;case 13:return maxAltitude;case 14:return supportCount;case 15:return landings;case 16:return offset;case 17:return preview;case 18:return score;case 19:return reason;case 20:return host;case 21:return hint;case 22:return 2;case 23:return ISOLATED;case 24:return lastJump;case 25:return highestOrigin;case 26:return ready;
 default:break;
 }
 int k=field-27;if(k<0||k>=N*8)return 0;Robot *r=&robots[k/8];switch(k%8){case 0:return r->x;case 1:return r->y;case 2:return r->v;case 3:return r->support;case 4:return r->alive;case 5:return r->origin;case 6:return r->clears;default:return r->kind;}
}
#ifdef STACK_NATIVE
#include <stdio.h>
int main(void){char op;int a,b,c;while(scanf(" %c",&op)==1){
 if(op=='B'){if(scanf("%d%d%d",&a,&b,&c)!=3)return 1;stack_begin(a,b,c);}
 else if(op=='T'){if(scanf("%d%d",&a,&b)!=2)return 1;stack_tick(a,b);}else return 1;
 for(int i=0;i<stack_fields();i++)printf("%s%d",i?" ":"",stack_get(i));
 putchar('\n');
 }return 0;}
#endif
