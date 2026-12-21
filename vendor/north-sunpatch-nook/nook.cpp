// Independently authored room-care actions and original floorplans.
namespace {
enum{PLAY=1,WIN=2,MISS=3,TIME=4,L=1,R=2,U=4,D=8,CARE=16,LISTEN=32};
struct Room{int seat,stations[3],walls,n,needs[5],patience;};
constexpr Room rooms[]={
 {7,{0,4,12},320,3,{1,2,0},3},
 {7,{10,4,1},544,3,{2,0,1},3},
 {7,{0,14,4},8256,4,{0,1,2,1},3},
 {7,{10,4,14},258,4,{2,1,0,2},3},
 {7,{4,0,14},2112,4,{1,2,1,0},2},
 {2,{10,14,8},544,4,{0,1,0,2},2},
 {7,{14,10,4},264,5,{2,0,1,2,1},2},
 {7,{0,14,4},2112,5,{1,0,2,0,1},2},
 {7,{0,4,12},320,2,{1,2},3},
};
struct Session{int phase,route,trial,host,ticks,slot,care,ready,attention,serial,event,score,bad,rejected,moves,clean;}g;
int clamp(int n,int a,int b){return n<a?a:n>b?b:n;}
const Room& room(){return rooms[g.route];}
int need(){return room().needs[g.care<room().n?g.care:room().n-1];}
int limit(){return g.trial?240:1260;}
void sound(int v){g.event=v;++g.serial;}
int station(int tile){for(int i=0;i<3;++i)if(room().stations[i]==tile)return i;return -1;}
void fault(){g.clean=0;++g.bad;if(--g.attention<1){g.phase=MISS;sound(5);}else sound(4);}
}
extern "C" void nook_begin(int stage,int trial,int host){
 g.route=trial?8:clamp(stage,0,7);g.trial=trial!=0;g.host=host!=0;g.phase=PLAY;
 g.ticks=g.care=g.ready=g.serial=g.event=g.score=g.bad=g.rejected=g.moves=0;
 g.attention=room().patience;g.slot=room().seat;g.clean=1;
}
extern "C" int nook_tick(int edge){
 if(g.phase!=PLAY)return g.phase;
 if(!g.host&&++g.ticks>=limit()){g.phase=TIME;sound(5);return g.phase;}
 if(g.host&&g.ticks<360000)++g.ticks;
 int next=g.slot;
 switch(edge&15){
  case L:if(g.slot%5>0)--next;break;case R:if(g.slot%5<4)++next;break;
  case U:if(g.slot>=5)next-=5;break;case D:if(g.slot<10)next+=5;break;default:break;
 }
 if(next!=g.slot&&!(room().walls&(1<<next))){g.slot=next;++g.moves;}
 if((edge&48)==LISTEN){
  if(g.slot!=room().seat){++g.rejected;sound(7);}
  else if(!g.ready){g.ready=1;sound(1);}
 }else if((edge&48)==CARE){
  const int at=station(g.slot);
  if(at<0){++g.rejected;sound(7);}
  else if(!g.ready||at!=need())fault();
  else{
   g.score+=g.clean?125:100;g.ready=0;g.clean=1;
   if(++g.care==room().n){g.phase=WIN;sound(3);}
   else sound(2);
  }
 }
 return g.phase;
}
extern "C" int nook_get(int n){
 switch(n){
  case 0:return g.phase;case 1:return g.route;case 2:return g.slot;case 3:return room().seat;
  case 4:return g.ready?need():-1;case 5:return g.care;case 6:return room().n;case 7:return g.attention;
  case 8:return g.serial;case 9:return g.event;case 10:return g.score;case 11:return g.host?-1:limit()-g.ticks;
  case 12:return room().stations[0];case 13:return room().stations[1];case 14:return room().stations[2];
  case 15:return room().walls;case 16:return g.ready;case 17:return g.bad;case 18:return g.rejected;
  case 19:return g.moves;case 20:return room().patience;case 21:return g.ticks;case 22:return g.clean;
  default:return 0;
 }
}
