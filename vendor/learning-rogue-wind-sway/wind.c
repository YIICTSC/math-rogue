/* Learning Rogue original Wind-Sway Tower Lab. No upstream code/art/media. */
#include <stdint.h>
#define MAX 8
#define A 16
#define B 32
typedef struct {
 int phase,stage,trial,host,age,station,stations,target,need,level,capacity,spares,carrier,dir,fallX,fallY,fall,brake,brakeLeft,wind,sway,top,amplitude,quality,placed,perfect,miss,reason,score,settle,attempts,guide;
 int cx[MAX],q[MAX];
} Wind;
static Wind w;
static const int goals[9][3]={{3,3,0},{3,4,0},{4,4,0},{4,5,0},{4,4,4},{5,5,0},{5,6,0},{5,6,6},{3,3,0}};
static int ab(int x){return x<0?-x:x;}
static int sign(int x){return (x>0)-(x<0);}
static int max(int a,int b){return a>b?a:b;}
static int min(int a,int b){return a<b?a:b;}
static int divround(int x,int q){return (x>=0?(x+q/2)/q:-(-x+q/2)/q);}
static int tri(int a){int p=a%48;return p<12?p:p<36?24-p:p-48;}
static int width(void){return w.stage>=6?18:20;}
static int base(void){return 64+(w.station%2?7:-7);}
static int surface(void){return 56-w.level*5;}
static int currentWind(int age){return (w.level/2+(w.stage==8?1:w.stage/2))*sign(tri(age/2+w.station*11+7));}
static int offset(int idx,int age){if(idx<0)return 0;return divround(w.amplitude*(idx+1)*tri(age+w.station*5),12*max(1,w.level));}
static void refresh(void){
 w.wind=currentWind(w.age);
 int sum=0;
 for(int j=0;j<w.level;j++)sum+=12-w.q[j];
 w.amplitude=w.level?min(15,(w.level*2+sum+w.stage%3+1)/3):0;
 w.sway=offset(w.level-1,w.age);
 w.top=w.level?w.cx[w.level-1]+w.sway:base();
}
static void station(void){
 w.target=goals[w.stage][w.station];w.need=w.target*8;w.level=0;w.capacity=0;w.quality=0;
 w.carrier=(base()-32)*16;w.dir=1;w.fallX=w.fallY=w.fall=0;w.brake=0;w.brakeLeft=26+(w.stage==8?4:0);w.settle=0;
 for(int j=0;j<MAX;j++)w.cx[j]=w.q[j]=0;
 refresh();
}
void wind_begin(int stage,int trial,int host){
 if(stage<0||stage>7)stage=0;
 for(unsigned i=0;i<sizeof w;i++){((volatile unsigned char*)&w)[i]=0;}
 w.stage=trial?8:stage;w.trial=!!trial;w.host=!!host;w.stations=goals[w.stage][2]?3:2;
 w.spares=3;station();
}
static int end(int r){w.reason=r;w.phase=2;return 2;}
static int award(void){w.score=100*w.station+12*w.placed+35*w.perfect+w.capacity*2+w.spares*8;return w.score;}
int wind_tick(int held,int edge){
 if(edge&64)return w.phase;
 if(w.phase)return w.phase;
 ++w.age;
 if(w.trial&&!w.host&&w.age>=1050)return end(4);
 if(w.settle){
  if(--w.settle==0){++w.station;if(w.station>=w.stations){w.phase=1;award();return 1;}station();}
  return 0;
 }
 refresh();
 w.brake=!!(held&B)&&w.brakeLeft>0;
 if(w.brake)--w.brakeLeft;
 int speed=w.brake?9:(w.stage==8?27:24+w.stage*3);
 w.carrier+=w.dir*speed;
 if(w.carrier>112*16){w.carrier=112*16-(w.carrier-112*16);w.dir=-1;}
 if(w.carrier<16*16){w.carrier=16*16+(16*16-w.carrier);w.dir=1;}
 if((edge&A)&&!w.fall){
  w.fall=1;w.fallX=w.carrier;w.fallY=15*16;w.attempts++;
 }else if((edge&B)&&!(held&B)){w.guide^=1;}
 if(w.fall){
  w.fallX+=w.wind*4;
  w.fallY+=64;
  if(w.fallY>=(surface()-5)*16){
   w.fall=0;refresh();
   const int landing=divround(w.fallX,16),d=landing-w.top,absd=ab(d);
   if(absd>width()-5){
    w.miss++;if(--w.spares<=0)return end(1);return 0;
   }
   const int q=max(0,12-absd);
   // A layer's settled position represents its offset relative to the current top.
   int center=w.level?w.cx[w.level-1]+d:base()+d;
   w.cx[w.level]=center;w.q[w.level]=q;w.level++;w.placed++;w.quality=q;w.capacity+=q;w.perfect+=absd<=2;
   refresh();
   // Gross offset/accumulated bad contact causes a genuine stability failure.
   int lean=ab(center-base());
   if(lean+w.amplitude>26 || (w.level>=3&&w.amplitude>=12))return end(2);
   if(w.level>=w.target){
    if(w.capacity<w.need)return end(3);
    w.settle=12;award();
   }
  }
 }
 return 0;
}
int wind_get(int k){
 switch(k){
 case 0:return w.phase;case 1:return w.stage;case 2:return w.age;case 3:return w.station;case 4:return w.stations;case 5:return w.level;
 case 6:return w.attempts;case 7:return w.target;case 8:return w.need;case 9:return w.capacity;case 10:return w.spares;case 11:return w.carrier;case 12:return w.dir;case 13:return w.fallX;case 14:return w.fallY;case 15:return w.fall;case 16:return w.wind;case 17:return w.sway;case 18:return w.top;case 19:return w.amplitude;case 20:return w.quality;case 21:return w.placed;case 22:return w.score;case 23:return w.perfect;case 24:return w.miss;case 25:return w.reason;case 26:return w.settle;case 27:return w.brake;case 28:return w.brakeLeft;case 29:return base();case 30:return surface();case 31:return width();case 32:return w.guide;case 33:return w.host;
 }
 if(k>=34&&k<42)return w.cx[k-34];
 if(k>=42&&k<50)return w.q[k-42];
 if(k>=50&&k<58)return offset(k-50,w.age);
 return 0;
}
