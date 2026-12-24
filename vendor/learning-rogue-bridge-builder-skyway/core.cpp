// New standalone integer state machine. Rule inspiration: LATE Bridge Builder,
// Vladimir Borisov (MIT). No upstream assets, brand, audio, or bundled modes.
namespace {
constexpr int A=16, CANCEL=256, PIVOT=28, TOP=44, CAP=42;
constexpr int gaps[8]={16,24,19,29,22,31,25,34};
constexpr int widths[8]={14,11,10,8,12,9,7,6};
enum Phase{Ready,Rise,Rotate,Walk,Shift,Fall};
int status,target,crossed,phase,length,nextX,nextW,frame,heroX,heroY,points,perfect,reason,seed,previous,age,center;
int tip(){return PIVOT+length-1;}
void next(){
 const int slot=(seed+crossed)%8;
 nextX=PIVOT+gaps[slot];nextW=widths[slot];phase=Ready;length=frame=reason=center=0;
 heroX=PIVOT-4;heroY=TOP;
}
void landed(){
 crossed++;points+=100;if(center){points+=50;perfect++;}
 frame=0;if(crossed==target){status=1;phase=Ready;}else phase=Shift;
}
}
extern "C" void bridge_begin(int shortRun,int route){
 target=shortRun?2:8;crossed=points=perfect=status=previous=age=0;
 seed=((route%8)+8)%8;next();
}
extern "C" int bridge_tick(int mask,int expired){
 if(status)return status;
 if(expired){status=3;return status;}
 const int held=(mask&A)!=0;
 age++;
 if(mask&CANCEL){
   if(phase==Rise){phase=Ready;length=frame=0;}
   previous=held;return status;
 }
 switch(phase){
 case Ready:
   if(held&&!previous){phase=Rise;length=1;frame=0;reason=center=0;}
   break;
 case Rise:
   if(held){frame++;if(frame%3==0&&length<CAP)length++;}
   else {
    phase=Rotate;frame=0;
    reason=tip()<nextX?1:tip()>=nextX+nextW?2:0;
    center=reason==0&&tip()==nextX+nextW/2;
   }
   break;
 case Rotate:
   if(++frame>=20){phase=Walk;frame=0;}
   break;
 case Walk:{
   const int destination=reason?tip():nextX+nextW-5;
   if(heroX<destination)heroX++;
   if(heroX>=destination){
    if(reason){phase=Fall;frame=0;}
    else landed();
   }
   break;
 }
 case Shift:
   if(++frame>=18)next();
   break;
 case Fall:
   heroY+=2;
   if(++frame>=17)status=2;
   break;
 }
 previous=held;
 return status;
}
extern "C" int bridge_get(int index){
 switch(index){
 case 0:return status;case 1:return target;case 2:return crossed;case 3:return phase;
 case 4:return length;case 5:return PIVOT;case 6:return nextX;case 7:return nextW;
 case 8:return frame;case 9:return heroX;case 10:return heroY;case 11:return points;
 case 12:return perfect;case 13:return reason;case 14:return age;case 15:return seed;
 case 16:return center;case 17:return CAP;case 18:return TOP;case 19:return previous;
 default:return -1;
 }
}
