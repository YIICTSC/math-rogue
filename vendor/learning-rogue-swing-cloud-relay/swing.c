/* Original independent fixed-length sky observation relay. Integer Q8 geometry.
   No upstream gameplay code, trajectory, rates, graphics, or sound are used. */
enum{A=16,B=32,Q=256};
enum {PHASE,LEVEL,TRIAL,VARIANT,TICKS,ANCHOR,GOAL,LENGTH,GAP,DX,DY,SPEED,AMPLITUDE,GRAVITY,RADIUS,SWING,ANGLE,X,Y,VX,VY,PX,PY,NX,NY,READY,ETA,RELEASES,TRANSFERS,SCORE,STARS,FLIGHT,FLIGHTTOTAL,EVENT,DISTANCE,CAMERA,GUIDE,REASON,HITX,HITY,HITT,ORIGIN};
static const int si[256]={0,25,50,75,100,125,150,175,200,224,249,273,297,321,345,369,392,415,438,460,483,505,526,548,569,590,610,630,650,669,688,706,724,742,759,775,792,807,822,837,851,865,878,891,903,915,926,936,946,955,964,972,980,987,993,999,1004,1009,1013,1016,1019,1021,1023,1024,1024,1024,1023,1021,1019,1016,1013,1009,1004,999,993,987,980,972,964,955,946,936,926,915,903,891,878,865,851,837,822,807,792,775,759,742,724,706,688,669,650,630,610,590,569,548,526,505,483,460,438,415,392,369,345,321,297,273,249,224,200,175,150,125,100,75,50,25,0,-25,-50,-75,-100,-125,-150,-175,-200,-224,-249,-273,-297,-321,-345,-369,-392,-415,-438,-460,-483,-505,-526,-548,-569,-590,-610,-630,-650,-669,-688,-706,-724,-742,-759,-775,-792,-807,-822,-837,-851,-865,-878,-891,-903,-915,-926,-936,-946,-955,-964,-972,-980,-987,-993,-999,-1004,-1009,-1013,-1016,-1019,-1021,-1023,-1024,-1024,-1024,-1023,-1021,-1019,-1016,-1013,-1009,-1004,-999,-993,-987,-980,-972,-964,-955,-946,-936,-926,-915,-903,-891,-878,-865,-851,-837,-822,-807,-792,-775,-759,-742,-724,-706,-688,-669,-650,-630,-610,-590,-569,-548,-526,-505,-483,-460,-438,-415,-392,-369,-345,-321,-297,-273,-249,-224,-200,-175,-150,-125,-100,-75,-50,-25};
static const int full[8][9]={{3,20,43,2,1,5,45,32,4},
{3,21,45,3,2,5,44,34,4},
{4,19,39,3,1,5,46,32,4},
{4,22,46,4,2,5,40,34,4},
{4,20,41,4,2,6,43,40,4},
{5,22,43,3,2,4,47,28,4},
{5,19,40,4,3,6,42,38,4},
{5,21,42,4,3,5,46,34,4}};
static const int trial[8][9]={{2,20,43,2,1,5,45,32,4},
{2,21,44,3,2,5,44,34,4},
{2,19,39,3,1,5,46,32,4},
{2,22,46,4,2,5,40,34,4},
{2,20,41,4,2,6,43,40,4},
{2,22,43,3,2,4,47,28,4},
{2,19,40,4,3,6,42,38,4},
{2,21,42,4,3,5,46,34,4}};
static int f[42];
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int ab(int v){return v<0?-v:v;}
static int sinq(int p){return si[p&255];}
static int mul(int a,int b){return a*b/1024;}
typedef struct{int x,y;} Point;
static Point pod(int i,int t){
 Point p={(16+i*f[GAP]+(i*11)%5-2)*Q+mul(f[DX]*Q,sinq((t&255)*2+i*57)),
          (17+(i*7)%5-2)*Q+mul(f[DY]*Q,sinq((t&255)*3+i*83+31))};
 return p;
}
static Point bob(int i,int t,int phase){
 const int angle=mul(f[AMPLITUDE],sinq(phase));Point p=pod(i,t);
 p.x+=mul(f[LENGTH]*Q,sinq(angle));p.y+=mul(f[LENGTH]*Q,sinq(angle+64));return p;
}
static void fixed(int i,int t,int phase){
 Point p=bob(i,t,phase),n=bob(i,(t+1)&0x7fffffff,phase+f[SPEED]);
 f[ANGLE]=mul(f[AMPLITUDE],sinq(phase));f[X]=p.x;f[Y]=p.y;f[VX]=n.x-p.x;f[VY]=n.y-p.y;
}
static int caught(int i,int t,int x,int y,int vx){
 Point p=pod(i+1,t);const int dx=x-p.x,dy=y-p.y-f[LENGTH]*Q,r=f[RADIUS]*Q;
 return vx>0&&ab(dx)<=r&&ab(dy)<=r&&dx*dx+dy*dy<=r*r;
}
static int gone(int i,int t,int x,int y){
 if(y>64*Q)return 1;
 if(x<pod(i,t).x-55*Q||x>pod(i+1,t).x+32*Q)return 2;
 return 0;
}
static int forecast(void){
 int x=f[X],y=f[Y],vx=f[VX],vy=f[VY],t=f[TICKS],i=f[ANCHOR];
 for(int j=1;j<160;j++){t++;x+=vx;vy+=f[GRAVITY];y+=vy;if(caught(i,t,x,y,vx))return j;if(gone(i,t,x,y))return 0;}
 return 0;
}
static void update(void){
 Point p=pod(f[ANCHOR],f[TICKS]),n=pod(min(f[GOAL],f[ANCHOR]+1),f[TICKS]);
 f[PX]=p.x;f[PY]=p.y;f[NX]=n.x;f[NY]=n.y;
 f[ETA]=f[PHASE]==0?forecast():0;f[READY]=f[ETA]>0;
 f[DISTANCE]=max(f[DISTANCE],max(0,(f[X]-f[ORIGIN])/Q));
 f[CAMERA]=max(0,f[X]/Q-26);
}
void swing_begin(int level,int istrial,int seed){
 for(int i=0;i<42;i++)f[i]=0;
 level=min(7,max(0,level));const int v=seed&7;
 const int*c=istrial?trial[v]:full[level];f[LEVEL]=level;f[TRIAL]=!!istrial;f[VARIANT]=v;
 for(int i=0;i<9;i++)f[GOAL+i]=c[i];
 f[GUIDE]=1;fixed(0,0,0);f[ORIGIN]=f[X];update();
}
int swing_tick(int edge){
 if(f[PHASE]>=2)return f[PHASE];
 f[TICKS]=min(10000000,f[TICKS]+1);f[EVENT]=0;
 if(edge&B){f[GUIDE]=!f[GUIDE];f[EVENT]=5;}
 if(f[PHASE]==0&&(edge&A)){f[PHASE]=1;f[RELEASES]++;f[FLIGHT]=0;f[EVENT]=1;}
 if(f[PHASE]==0){
  f[SWING]=(f[SWING]+f[SPEED])&255;fixed(f[ANCHOR],f[TICKS],f[SWING]);
 }else{
  f[FLIGHT]++;f[FLIGHTTOTAL]++;f[X]+=f[VX];f[VY]+=f[GRAVITY];f[Y]+=f[VY];
  if(caught(f[ANCHOR],f[TICKS],f[X],f[Y],f[VX])){
   f[HITX]=f[X];f[HITY]=f[Y];f[HITT]=f[TICKS];
   f[ANCHOR]++;f[TRANSFERS]++;f[SCORE]+=100+max(0,30-f[FLIGHT]);f[SWING]=0;f[EVENT]=2;
   if(f[ANCHOR]==f[GOAL]){f[PHASE]=2;f[EVENT]=3;f[STARS]=f[TICKS]<=f[GOAL]*90?3:f[TICKS]<=f[GOAL]*180?2:1;}
   else{f[PHASE]=0;fixed(f[ANCHOR],f[TICKS],0);}
  }else{
   int reason=gone(f[ANCHOR],f[TICKS],f[X],f[Y]);if(reason){f[PHASE]=3;f[EVENT]=4;f[REASON]=reason;}
  }
 }
 update();return f[PHASE];
}
int swing_get(int i){
 if(i>=0&&i<42)return f[i];
 if(i>=64&&i<76){int index=(i-64)/2;if(index>f[GOAL])return -1;Point p=pod(index,f[TICKS]);return (i&1)?p.y:p.x;}
 return -1;
}
