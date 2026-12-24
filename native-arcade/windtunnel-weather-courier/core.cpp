// Learning Rogue: original wind tunnel, boundary splines, fixed-point flight and event protocol.
// The ONLY Helii concept used is continuous lift in a side-scrolling passage. No upstream code/data.
namespace {
constexpr int Q=256, Block=16, Slots=19, Limit=390;
constexpr int A=16, B=32;
struct Course {int ringX[3],ringY[3], middle[Slots],gap[Slots],wind;};
// Coordinates are authored for this game. 19 points, 16 px apart; all ring centres are in safe air.
constexpr Course courses[]={
 {{72,152,240},{29,37,29},{36,36,35,33,30,29,31,33,37,39,38,36,33,30,29,28,32,34,36},{20,20,19,17,15,13,14,17,16,13,14,13,15,14,13,12,16,18,19},0},
 {{72,160,242},{39,27,38},{34,35,37,40,42,40,37,32,30,26,27,30,34,36,37,38,36,34,34},{20,18,18,14,13,13,14,16,14,12,12,12,13,15,13,12,15,17,19},2},
 {{78,152,234},{25,44,32},{32,32,30,28,26,24,29,36,40,43,44,43,42,38,34,30,31,33,34},{20,18,15,13,12,12,15,15,12,10,11,12,13,13,12,12,14,16,18},-2},
 {{78,150,242},{42,33,21},{36,36,39,42,43,43,39,36,34,32,32,29,25,23,21,21,24,29,34},{19,18,16,14,11,12,12,11,11,10,12,13,13,12,10,10,12,15,17},3},
 {{68,136,218},{24,44,28},{32,32,28,25,23,27,34,39,43,44,41,37,32,30,27,30,33,35,33},{19,17,15,13,11,12,14,12,10,11,11,13,12,11,12,12,13,15,17},-3},
 {{74,156,234},{43,28,42},{35,36,39,42,44,43,39,35,31,27,27,29,32,37,41,43,38,33,32},{18,17,16,13,11,11,10,11,11,11,10,10,11,11,10,11,12,14,16},4},
 {{74,155,235},{23,40,22},{31,31,29,25,22,23,27,33,38,40,41,38,34,29,23,21,22,28,33},{18,16,14,12,10,11,11,12,10,10,9,10,11,10,10,10,12,15,16},-4},
 {{72,149,230},{42,24,43},{34,34,37,40,42,42,39,34,29,24,23,26,31,36,41,44,40,33,33},{18,16,13,12,10,10,10,10,12,10,9,10,10,10,9,10,12,14,16},5},
 {{72,153,0},{29,38,0},{35,35,34,32,30,28,29,34,37,40,39,37,34,36,36,36,36,36,36},{20,20,19,17,15,14,15,15,14,13,13,14,16,18,18,18,18,18,18},0},
};
int room,shortRun,external,phase,age,x,y,v,shields,ringMask,score,charge,guard,sfx,serial,active,trim,motor,passed;
constexpr int min(int n,int m){return n<m?n:m;}
constexpr int max(int n,int m){return n>m?n:m;}
constexpr int bounded(int n,int lo,int hi){return min(hi,max(lo,n));}
constexpr int abs(int n){return n<0?-n:n;}
const Course& course(){return courses[room];}
int wall(int at,int side){
 at=bounded(at,0,(Slots-1)*Block);const int i=min(Slots-2,at/Block),t=at-i*Block;
 const auto& c=course();const int a=c.middle[i]+side*c.gap[i],b=c.middle[i+1]+side*c.gap[i+1];
 return (a*(Block-t)+b*t)*Q/Block;
}
int draft(int at){const int trend=(at/24)%4;return trend==0?course().wind:trend==2?-course().wind:0;}
void sound(int k){sfx=k;++serial;}
void finish(int p,int event){phase=p;trim=motor=0;sound(event);}
int total(){return shortRun?2:3;}
}
extern "C" void tunnel_begin(int stage,int brief,int ownDeadline){
 shortRun=brief!=0;external=ownDeadline!=0;room=shortRun?8:bounded(stage,0,7);
 phase=age=v=ringMask=score=guard=sfx=serial=active=trim=motor=passed=0;
 x=12*Q;y=course().middle[0]*Q;shields=3;charge=56;
}
extern "C" int tunnel_tick(int input){
 if(phase)return phase;
 if(age<360000)++age;
 if(shortRun&&!external&&age>=Limit){finish(3,7);return phase;}
 if(!active){if(!(input&B))return 0;active=1;sound(1);}
 const int oldX=x,oldY=y;
 const int oldTrim=trim;trim=(input&A)&&charge>0;motor=!!(input&B);
 if(trim){--charge;if(!oldTrim)sound(2);}else if((age&7)==0&&charge<56)++charge;
 x+=trim?152:350;
 if(guard)--guard;
 v=bounded(v+(motor?-20:22)+draft(x/Q),-327,325);
 if(trim)v=v*7/8;
 y+=v;
 const int front=x/Q+4,back=x/Q-4;
 const int ceiling=max(wall(front,-1),wall(back,-1))+3*Q;
 const int floor=min(wall(front,1),wall(back,1))-3*Q;
 bool clean=true;
 if(y<ceiling||y>floor){
  clean=false;
  if(!guard){--shields;guard=26;sound(4);}
  if(shields<=0){y=bounded(y,ceiling,floor);finish(2,6);return phase;}
  y=(ceiling+floor)/2;v=0;
 }
 for(int i=0;i<total();++i){
  const int center=course().ringX[i]*Q;
  if(oldX>=center||x<center)continue;
  ++passed;
  const int cross=oldY+(y-oldY)*(center-oldX)/(x-oldX);
  const int error=abs(cross-course().ringY[i]*Q);
  if(clean&&error<=6*Q){ringMask|=1<<i;score+=100+(6-error/Q)*3;sound(3);}else sound(5);
 }
 if(x>=(shortRun?213:276)*Q){
  if(ringMask==(1<<total())-1){score+=shields*16;finish(1,8);}else finish(2,6);
 }
 return phase;
}
extern "C" int tunnel_wall(int xPosition,int isFloor){return wall(xPosition,isFloor?1:-1);}
extern "C" int tunnel_get(int key){
 const auto& c=course();
 switch(key){
 case 0:return phase;case 1:return age;case 2:return x;case 3:return y;case 4:return v;
 case 5:return shields;case 6:return ringMask;case 7:return score;case 8:return charge;
 case 9:return guard;case 10:return sfx;case 11:return serial;case 12:return active;
 case 13:return trim;case 14:return motor;case 15:return passed;case 16:return total();
 case 17:return shortRun?213:276;case 18:return shortRun&&!external?max(0,Limit-age):0;
 case 19:return draft(x/Q);case 20:return room;case 21:return x/Q+4;
 default:if(key>=22&&key<28){const int i=(key-22)/2;return (key&1)?c.ringY[i]:c.ringX[i];}return 0;
 }
}
