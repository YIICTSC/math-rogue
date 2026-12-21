#include "walkways.inc"
namespace {
constexpr int L=1,R=2,U=4,D=8,A=16,B=32,MAX=8,LIMIT=840,HEAVY=7,STEP=5,JUMP=6;
struct Session{
 int room,trial,untimedTrial,phase,tick,lane,col,toLane,toCol,flight,flightLength,vaultFlight,
     letters,loaded,goal,stamps,steps,vaults,falls,gloves,edge,lastDir,tries,event,note,recover,avoid,collects,crosses;
} w;
const Route& route(){return courses[w.trial?MAX:w.room];}
int range(int n,int l,int r){return n<l?l:n>r?r:n;}
void sound(int n){++w.event;w.note=n;}
int maxlife(){return w.trial?3:4;}
bool cross(int col){return (route().cross&(1<<col))!=0;}
int hue(int lane,int col){return (lane*13+col*(lane==0?9:16)+route().offset)%(route().period);}
int deckAge(int lane,int col,int ticks){return (ticks+hue(lane,col))%(route().period);}
bool supported(int lane,int col,int ticks){
 if(col<=0||col>=7||cross(col))return true;
 return deckAge(lane,col,ticks)>=route().rest;
}
int pressSchedule(int ticks){return (ticks+route().doorDelay)%76;}
bool pressOpen(int ticks){return pressSchedule(ticks)<47;}
void startFlight(int lane,int col,int frames,bool vault){
 w.toLane=lane;w.toCol=col;w.flight=w.flightLength=frames;w.vaultFlight=vault;sound(vault?2:1);
}
}
extern "C" {
int lp_begin(int room,int trial){
 auto* bytes=reinterpret_cast<volatile unsigned char*>(&w);
 for(unsigned i=0;i<sizeof(w);++i)bytes[i]=0;
 w.room=range(room,0,MAX-1);w.trial=!!trial;w.untimedTrial=trial==2;w.goal=route().goal;w.gloves=maxlife();w.lastDir=1;return w.goal;
}
int lp_cancel(){w.edge=0;return w.phase;}
int lp_tick(int buttons){
 if(w.phase)return w.phase;
 const int fresh=buttons&~w.edge;w.edge=buttons;++w.tick;
 if(w.recover>0)--w.recover;
 else if(w.flight){
  --w.flight;
  if(!w.flight){
   // Only the abstract unsafe-footing check is adapted from the BSD-3
   // positional branch in Player.cpp, L399–415. No tables or death loop.
   if(!supported(w.toLane,w.toCol,w.tick)){
    ++w.falls;--w.gloves;sound(6);
    w.lane=w.loaded||!w.letters?0:1;w.col=w.loaded||!w.letters?0:7;
    w.toLane=w.lane;w.toCol=w.col;w.recover=18;
    if(!w.gloves){w.phase=2;sound(7);}
   }else{
    if(w.toLane!=w.lane)++w.crosses;
    w.lane=w.toLane;w.col=w.toCol;++w.steps;if(w.vaultFlight)++w.vaults;
   }
  }
 }else{
  if(fresh&A){
   // Only the Boolean held/not held handover and reload gates are adapted,
   // PlayGameState.cpp L203–207, L228–229 and L239–241. The visitor,
   // cargo, receiver window, scores, stage data and explicit A are new.
   if(w.lane==0&&w.col==0&&!w.loaded){w.loaded=1;++w.collects;sound(3);}
   else if(w.lane==1&&w.col==7&&w.loaded&&pressOpen(w.tick)){
    w.loaded=0;++w.letters;w.stamps+=200+40*w.gloves;sound(5);
    if(w.letters>=w.goal){w.phase=1;sound(8);}
   }else{++w.tries;sound(4);}
  }else{
   const int h=((!!(fresh&R))-(!!(fresh&L)));
   const int v=((!!(fresh&D))-(!!(fresh&U)));
   if(h)w.lastDir=h;
   if(fresh&B){
    if(w.loaded){++w.avoid;sound(4);}
    else{const int x=range(w.col+(h?h:w.lastDir)*2,0,7);
     if(x!=w.col)startFlight(w.lane,x,JUMP,true);}
   }else if(v&&cross(w.col)&&v+w.lane>=0&&v+w.lane<=1){
    startFlight(w.lane+v,w.col,w.loaded?HEAVY:STEP,false);
   }else if(h){
    const int x=range(w.col+h,0,7);
    if(x!=w.col)startFlight(w.lane,x,w.loaded?HEAVY:STEP,false);
   }
  }
 }
 if(!w.phase&&w.trial&&!w.untimedTrial&&w.tick>=LIMIT){w.phase=3;sound(7);}
 return w.phase;
}
int lp_get(int i){
 switch(i){
  case 0:return w.phase;case 1:return w.tick;case 2:return w.lane;case 3:return w.col;case 4:return w.toLane;case 5:return w.toCol;
  case 6:return w.flight;case 7:return w.flightLength;case 8:return w.vaultFlight;case 9:return w.letters;case 10:return w.loaded;
  case 11:return w.goal;case 12:return w.stamps;case 13:return w.steps;case 14:return w.vaults;case 15:return w.falls;
  case 16:return w.gloves;case 17:return w.lastDir;case 18:return w.tries;case 19:return w.event;
  case 20:return w.note;case 21:return w.recover;case 22:return w.avoid;case 23:return w.collects;case 24:return w.crosses;
  case 25:return w.room+1;case 26:return w.trial;case 27:return w.trial&&!w.untimedTrial?LIMIT:0;case 28:return pressOpen(w.tick);case 29:return route().cross;
  case 30:return pressSchedule(w.tick);case 31:return maxlife();default:return -1;
 }
}
int lp_deck(int lane,int col,int offset){
 if(lane<0||lane>1||col<0||col>7)return -1;
 const int t=w.tick+range(offset,0,150);
 if(!supported(lane,col,t))return 0;
 if(col==0||col==7||cross(col))return 3;
 return deckAge(lane,col,t)>route().period-10?1:2;
}
}
