// Independently authored single-vacancy postcard slide.
namespace {
constexpr int N=16,ROOMS=8;
struct Layout{int side;int tile[N];};
constexpr Layout pages[ROOMS+1]={
 {3,{1,2,3,5,0,6,4,7,8}},
 {3,{2,3,0,1,5,6,4,7,8}},
 {3,{4,1,3,7,2,0,5,8,6}},
 {3,{1,8,3,4,0,5,7,6,2}},
 {4,{1,2,7,3,5,10,6,4,9,14,11,8,13,0,15,12}},
 {4,{0,2,3,4,1,5,7,8,13,6,10,12,14,9,11,15}},
 {4,{1,2,7,3,5,6,4,0,9,15,11,8,13,10,14,12}},
 {4,{1,2,0,3,5,7,8,4,9,6,15,12,13,10,11,14}},
 {3,{1,2,3,4,0,6,7,5,8}}
};
int cells[N],side,empty,room,ticks,phase,moves,score,event,serial,from,to,animation,undoFrom;
bool trial,preview;
void signal(int k){event=k;serial++;}
bool correct(){for(int i=0;i<side*side-1;i++)if(cells[i]!=i+1)return false;return true;}
void shift(int pos){from=pos;to=empty;animation=4;cells[empty]=cells[pos];cells[pos]=0;empty=pos;}
}
extern "C" {
void postcard_begin(int level,int mode,int host){
 room=level>=0&&level<ROOMS?level:0;trial=mode!=0;
 const Layout &s=pages[trial?ROOMS:room];
 side=s.side;empty=0;for(int i=0;i<N;i++){cells[i]=s.tile[i];if(i<side*side&&!cells[i])empty=i;}
 ticks=trial?(host?-1:300):3600;phase=moves=score=event=serial=animation=0;from=to=undoFrom=-1;preview=false;
}
int postcard_tick(int k){
 if(animation>0)animation--;
 if(phase)return 0;
 if(ticks>0&&!--ticks){phase=3;preview=false;signal(5);return -1;}
 if(k&32){preview=!preview;signal(6);return 0;}
 if(preview)return 0;
 if(k&16){
  if(undoFrom>=0){shift(undoFrom);undoFrom=-1;--moves;signal(4);}
  return 0;
 }
 if(!(k&15))return 0;
 int nxt=empty,x=empty%side,y=empty/side;
 if(k&1){if(x)nxt--;}
 else if(k&2){if(x<side-1)nxt++;}
 else if(k&4){if(y)nxt-=side;}
 else if(k&8){if(y<side-1)nxt+=side;}
 if(nxt==empty){signal(2);return 0;}
 undoFrom=empty;shift(nxt);++moves;
 if(correct()){phase=1;animation=0;const int allowance=trial?130:140+room*30;score=allowance-(moves<30?moves:30)*4;signal(3);return 1;}
 signal(1);return 0;
}
int postcard_get(int i){
 switch(i){
  case 0:return phase;case 1:return room;case 2:return empty;case 3:return side;case 4:return ticks;
  case 5:return moves;case 6:return event;case 7:return serial;case 8:return score;case 9:return preview;case 10:return undoFrom>=0;
  case 11:return from;case 12:return to;case 13:return animation;
  default:if(i>=16&&i<32)return cells[i-16];return 0;
 }
}
}
