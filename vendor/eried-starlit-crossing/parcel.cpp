// Original moving-traffic control kernel for Learning Rogue. No upstream executable or assets.
namespace {
constexpr unsigned LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
constexpr int COLUMNS[]={31,63,95},CENTER_X[]={47,79};
struct Route{int start,bay[2],exit_y,speed[3],offset[3],extra[3],half[3];};
constexpr Route routes[]={
 {34,{34,34},34,{1,-2,2},{0,11,67},{0,0,0},{6,6,7}},
 {33,{24,43},30,{2,-2,3},{54,23,63},{0,0,0},{7,8,7}},
 {34,{47,21},44,{-2,2,-2},{13,50,57},{0,42,0},{7,6,8}},
 {27,{36,25},30,{3,-3,2},{50,62,29},{0,0,44},{8,8,7}},
 {28,{44,18},44,{-3,3,-2},{18,52,3},{0,43,39},{7,7,8}},
 {40,{19,46},21,{3,-2,3},{23,47,79},{44,0,39},{8,9,7}},
 {25,{26,48},37,{-3,-3,4},{52,61,27},{44,42,0},{8,7,9}},
 {34,{44,21},34,{4,-3,4},{61,3,40},{41,43,45},{7,7,8}},
 {34,{34,34},34,{1,-2,2},{0,11,67},{0,0,0},{6,6,7}},
};
int selected,x,y,ticks,phase,dispatched,cooldown,serial,event,points,bursts;
bool short_game,host_clock;
int abs(int a){return a<0?-a:a;}
int limit(int a,int lo,int hi){return a<lo?lo:a>hi?hi:a;}
const Route& route(){return routes[selected];}
int center(int lane,bool second){
 const auto& d=route();
 if(second&&!d.extra[lane])return -40;
 const int v=d.speed[lane],delta=ticks*abs(v)/2;
 int wrap=(d.offset[lane]+(v<0?-delta:delta)+(second?d.extra[lane]:0))%86;
 if(wrap<0)wrap+=86;
 return wrap-9;
}
void signal(int e){event=e;++serial;}
bool rests_in_traffic(){
 for(int i=0;i<3;i++){
  if(abs(x-COLUMNS[i])>5)continue;
  const int allowed=route().half[i]+2;
  if(abs(y-center(i,false))<=allowed||(route().extra[i]&&abs(y-center(i,true))<=allowed))return true;
 }
 return false;
}
bool certify(){
 for(int i=0;i<2;i++){
   if(!(dispatched&(1<<i))&&(i==0||dispatched==1)&&abs(x-CENTER_X[i])<=2&&abs(y-route().bay[i])<=3){
     dispatched|=1<<i;signal(1);break;
   }
 }
 if(x>=116&&abs(y-route().exit_y)<=5&&dispatched==3){
   phase=1;const int bonus=180-ticks;
   points=240+(bonus>0?bonus:0);signal(4);return true;
 }
 return false;
}
int impact(){phase=2;signal(3);return phase;}
}
extern "C" void parcel_begin(int course,int trial,int by_host){
 short_game=trial!=0;host_clock=by_host!=0;
 selected=short_game?8:limit(course,0,7);
 x=8;y=route().start;ticks=phase=dispatched=cooldown=serial=event=points=bursts=0;
}
extern "C" int parcel_tick(unsigned held,unsigned edge){
 if(phase!=0)return 0;
 ++ticks;
 if(short_game&&!host_clock&&ticks>=360){phase=3;signal(5);return phase;}
 if(cooldown>0)--cooldown;
 if(rests_in_traffic())return impact();
 int dx=(held&RIGHT?1:0)-(held&LEFT?1:0),dy=(held&DOWN?1:0)-(held&UP?1:0);
 if(held&B){dx=0;dy=0;}
 const bool burst=(edge&A)&&!cooldown&&(dx||dy);
 if(burst){cooldown=29;++bursts;signal(2);}
 for(int step=0;step<(burst?7:1);step++){
   x=limit(x+dx,4,122);
   if(rests_in_traffic())return impact();
   y=limit(y+dy,12,58);
   if(rests_in_traffic())return impact();
   if(certify())return 1;
 }
 return 0;
}
extern "C" int parcel_get(int field){
 switch(field){
 case 0:return phase;case 1:return selected;case 2:return x;case 3:return y;case 4:return ticks;case 5:return dispatched;
 case 6:return cooldown;case 7:return serial;case 8:return event;case 9:return points;case 10:return bursts;
 case 11:return short_game&&!host_clock?360-ticks:-1;
 case 12:return route().bay[0];case 13:return route().bay[1];case 14:return route().exit_y;
 }
 if(field>=16&&field<22)return center((field-16)%3,field>=19);
 if(field>=22&&field<25)return route().half[field-22];
 return -1;
}
