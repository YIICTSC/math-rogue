// Original Chalk Drift Relay simulation, no upstream expression or data.
namespace {
struct Gate {int distance,direction,y;};
constexpr Gate layouts[9][5]={
 {{1540,1,46},{1720,-1,18},{1430,1,44},{1690,1,47},{1810,-1,17}},
 {{1460,-1,18},{1730,1,46},{1670,-1,16},{1510,-1,19},{1970,1,48}},
 {{1680,1,45},{1750,1,47},{1540,-1,17},{1780,-1,18},{1900,1,46}},
 {{1580,-1,17},{1730,-1,19},{1520,1,46},{1790,-1,15},{1920,1,48}},
 {{1710,1,45},{1580,-1,18},{1710,1,47},{1780,1,48},{1880,-1,16}},
 {{1530,1,46},{1870,-1,17},{1450,-1,18},{1730,1,48},{1930,-1,16}},
 {{1800,-1,18},{1540,1,45},{1700,-1,17},{1850,1,47},{1950,1,48}},
 {{1710,1,47},{1830,-1,17},{1750,1,48},{1990,-1,16},{1930,-1,17}},
 {{1540,1,46},{1590,-1,17},{1720,1,46}}
};
int stage,phase,ticks,distance,pace,y,head,vel,ink,progress,points,serial,event,limit,total,index,pending,trail,carry,attempt;
int report,lastY,lastHead,lastVel,lastTrail,lastBand,marks[8];
constexpr int ab(int n){return n<0?-n:n;}
int clamp(int n,int a,int b){return n<a?a:n>b?b:n;}
int sign(int n){return (n>0)-(n<0);}
const Gate& gate(){return layouts[stage][index];}
void sfx(int k){event=k;++serial;}
int toGate(){
 int d=gate().distance-distance,s=pace,t=0;
 while(d>0){s=clamp(s-2,20,34);d-=s;++t;}
 return t;
}
bool inBand(){return ab(y-gate().y*16)<=6*16;}
void start(){
 index=progress<total?progress:total-1;
 distance=head=vel=trail=carry=attempt=0;pace=20;y=32*16;
 for(int i=0;i<8;i++)marks[i]=0;
}
}
extern "C" void chalk_begin(int level,int trial,int host){
 stage=trial?8:clamp(level,0,7);total=trial?3:5;limit=trial?(host?-1:360):860;
 phase=ticks=progress=points=serial=event=pending=report=lastY=lastHead=lastVel=lastTrail=lastBand=0;ink=2;start();
}
extern "C" int chalk_tick(int held,int edge){
 if(phase)return phase;
 if(limit>=0&&ticks>=limit){phase=3;sfx(6);return phase;}
 ++ticks;
 if(pending){if(!--pending)start();return phase;}
 if(held)attempt=1;
 if((edge&32)&&ab(vel)>=7)sfx(1);
 const int steer=((held&(8|2))?1:0)-((held&(4|1))?1:0);
 if(steer)head=clamp(head+steer*2,-8,8);
 else head-=sign(head);
 // Body angle is distinct from lateral momentum. A coast can outlast grip by one tick,
 // but a valid chalk impression must actually continue across the marking line.
 const bool grip=held&32,coast=grip||carry;
 carry=grip?1:0;
 if(coast){if(ticks%2==0)vel-=sign(vel);}
 else vel=(vel*3+head*3)/4;
 y=clamp(y+vel,13*16,51*16);
 if(y==13*16||y==51*16)vel=0;
 const auto &g=gate();
 if(grip&&g.direction*vel>=10&&g.direction*head<=-2)++trail;else trail=0;
 for(int i=7;i>0;--i)marks[i]=marks[i-1];
 marks[0]=trail?y:0;
 pace=clamp(pace+((held&16)?3:-2),20,34);
 distance+=pace;
 if(distance<g.distance)return phase;
 lastBand=+inBand();lastY=y;lastHead=head;lastVel=vel;lastTrail=trail;
 report=!lastBand?1:trail<4?2:3;
 if(report==3){
  progress++;points+=200+30*ink+trail*2;sfx(progress>=total?5:3);
  if(progress>=total)phase=1;else pending=12;
 }else{
  pending=12;
  if(attempt){ink--;sfx(2);if(!ink)phase=2;}
 }
 return phase;
}
extern "C" int chalk_get(int k){
 if(k>=28&&k<36)return marks[k-28];
 switch(k){
 case 0:return phase;case 1:return stage;case 2:return ticks;case 3:return y;case 4:return head;
 case 5:return progress;case 6:return distance;case 7:return ink;case 8:return points;case 9:return serial;case 10:return event;
 case 11:return limit<0?-1:limit-ticks;case 12:return vel;case 13:return pace;case 14:return gate().direction;
 case 15:return trail;case 16:return pending;case 17:return total;case 18:return gate().y;case 19:return toGate();
 case 20:return index;case 21:return report;case 22:return lastY;case 23:return lastHead;case 24:return lastVel;case 25:return lastTrail;
 case 26:return lastBand;case 27:return gate().distance;
 default:return 0;
 }
}
