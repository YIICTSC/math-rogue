// Independently authored conveyor sorting engine; no upstream Row Farm code or data compiled.
namespace {
struct Shipment{int shape,lane,start,rotation;};
constexpr Shipment rooms[9][3]={
 {{0,1,2,0},{2,2,0,1},{4,3,2,2}},
 {{3,0,3,1},{5,1,1,2},{7,2,3,0}},
 {{6,3,0,2},{0,0,2,0},{2,1,0,1}},
 {{1,2,1,0},{3,3,3,1},{5,0,1,2}},
 {{4,1,2,1},{6,2,0,2},{0,3,2,0}},
 {{7,0,3,2},{1,1,1,0},{3,2,3,1}},
 {{2,3,0,0},{4,0,2,1},{6,1,0,2}},
 {{5,2,1,1},{7,3,3,2},{1,0,1,0}},
 {{0,2,1,1},{1,0,1,2}}
};
constexpr int patterns[8][3]={{1,2,3},{2,4,1},{4,3,2},{3,1,4},{2,1,3},{1,4,2},{4,2,3},{3,2,1}};
int room,ticks,index,count,sent,gap,pos,track,spin,phase,score,event,serial,braked,penalty;
bool trial;
const Shipment& plan(){return rooms[trial?8:room][index];}
int target(int x){return patterns[plan().shape][x];}
int fitted(int x){return patterns[plan().shape][(x+spin)%3];}
void cue(int k){event=k;serial++;}
void spawn(){const auto& s=plan();track=s.start;spin=s.rotation;pos=96-(trial?0:room*3);braked=0;}
}
extern "C" {
void trio_begin(int r,int t,int host){
 room=r>=0&&r<8?r:0;trial=t!=0;count=trial?2:3;ticks=trial?(host?-1:300):3600;
 index=sent=gap=phase=score=event=serial=penalty=0;spawn();
}
int trio_tick(int k){
 if(phase)return 0;
 if(ticks>0&&!--ticks){phase=3;cue(6);return -1;}
 if(gap){
  if(!--gap){index++;spawn();}
  return 0;
 }
 if(k&4){if(track>0){--track;cue(1);}}
 else if(k&8){if(track<3){++track;cue(1);}}
 if(k&16){spin=(spin+2)%3;cue(2);}
 if(k&32&&!braked){braked=1;penalty++;pos+=18;cue(3);}
 pos-=(k&1)?4:1;
 if(pos>0)return 0;
 pos=0;
 if(track!=plan().lane||spin){phase=2;cue(6);return -1;}
 ++sent;
 if(sent==count){phase=1;score=(trial?160:220+room*25)-penalty*5;cue(5);return 1;}
 gap=12;cue(4);return 0;
}
int trio_get(int n){
 switch(n){
  case 0:return phase;case 1:return room;case 2:return index;case 3:return track;case 4:return ticks;case 5:return sent;
  case 6:return event;case 7:return serial;case 8:return score;case 9:return pos;case 10:return plan().lane;case 11:return spin;
  case 12:return gap;case 13:return braked;case 14:return count;
  default:if(n>=16&&n<19)return fitted(n-16);if(n>=24&&n<27)return target(n-24);return 0;
 }
}
}
