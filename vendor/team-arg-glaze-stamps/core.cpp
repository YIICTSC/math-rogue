// Original glaze workshop game, no upstream code, media, or board data.
namespace {
enum { Left=1, Right=2, Up=4, Down=8, A=16, B=32 };
struct Goal { int p,axis,ink; };
struct Room { const char* board; int start, budget, count; Goal goal[3]; };
constexpr Room rooms[]={
 {"2300110032201002302011001",8,3,2,{{7,0,0},{12,0,0}}},
 {"3212020223213121010232113",6,4,2,{{6,0,2},{18,1,1}}},
 {"1321121131332133030313132",16,4,2,{{16,1,3},{7,0,1}}},
 {"1001020021031132321032302",9,5,3,{{8,1,1},{16,0,2},{6,1,0}}},
 {"1202230032303200332302031",1,5,3,{{6,1,0},{17,0,3},{8,1,2}}},
 {"0113110102213203213213312",23,5,3,{{22,0,3},{6,1,1},{14,1,2}}},
 {"0011020313011022022120022",19,5,3,{{18,0,2},{11,1,0},{7,1,1}}},
 {"0213123313223320113311021",15,5,3,{{16,0,1},{8,1,3},{6,1,2}}},
 {"2112313003312100320102022",22,4,3,{{22,0,2},{6,1,1},{13,1,0}}},
};
int phase,room,pos,stamps,ticks,moves,event,serial,points,glints,armed,guide,edgeBlock;
unsigned locks,recent;
unsigned char ink[25];
const Room* rule;
void emit(int n){event=n;++serial;}
int neighbor(int from,int k){
 if(k==Left&&from%5>0)return from-1;
 if(k==Right&&from%5<4)return from+1;
 if(k==Up&&from>=5)return from-5;
 if(k==Down&&from<20)return from+5;
 return -1;
}
unsigned line(int p,int axis){
 const int a=axis?Up:Left,b=axis?Down:Right;
 int n=1;unsigned mask=1u<<p;
 for(int x=neighbor(p,a);x>=0&&ink[x]==ink[p];x=neighbor(x,a)){mask|=1u<<x;++n;}
 for(int x=neighbor(p,b);x>=0&&ink[x]==ink[p];x=neighbor(x,b)){mask|=1u<<x;++n;}
 return n>=3?mask:0;
}
int swapInto(int to){
 if(to<0)return 0;
 if((locks&((1u<<pos)|(1u<<to)))!=0){armed=0;emit(6);return 0;}
 armed=0;
 const auto before=ink[pos];
 if(before==ink[to]){emit(2);return 0;}
 ink[pos]=ink[to];ink[to]=before;
 const Goal& expected=rule->goal[stamps];
 unsigned fresh=0,matched=0;
 for(int axis=0;axis<2;++axis){
  const unsigned a=line(pos,axis), b=line(to,axis);
  fresh|=a|b;
  if(axis==expected.axis){
   if(ink[pos]==expected.ink&&(a&(1u<<expected.p)))matched=a;
   if(ink[to]==expected.ink&&(b&(1u<<expected.p)))matched=b;
  }
 }
 if(!fresh){ink[to]=ink[pos];ink[pos]=before;emit(2);return 0;}
 --moves;recent=fresh;
 if(matched){
  locks|=matched;++stamps;emit(4);
  if(stamps==rule->count){phase=1;points=130+25*stamps+9*moves-7*glints;emit(5);return 1;}
 }else{++glints;emit(3);}
 if(moves==0){phase=3;emit(8);return 2;}
 return 0;
}
}
extern "C" void glaze_begin(int which,int trial,int host){
 room=trial?-1:(which>=0&&which<8?which:0);rule=&rooms[room+1];
 phase=stamps=event=serial=points=glints=armed=guide=edgeBlock=0;locks=recent=0;
 pos=rule->start;moves=rule->budget;ticks=trial?(host?-1:300):3600;
 for(int i=0;i<25;++i)ink[i]=static_cast<unsigned char>(rule->board[i]-'0');
}
extern "C" int glaze_tick(int raw){
 if(!rule||phase)return 0;
 if(ticks>0&&!--ticks){phase=3;emit(8);return 2;}
 // App inputs are already debounced key/pointer/gamepad presses. Preserve two
 // separate taps even when their packets are consumed on adjacent frames.
 const int input=raw&63;const bool pulse=(raw&128)!=0;
 const int k=pulse?input:input&~edgeBlock;edgeBlock=pulse?0:input;
 if(k&A){guide=!guide;armed=0;emit(7);return 0;}
 if(k&B){
  if(guide){guide=0;emit(7);return 0;}
  if(locks&(1u<<pos)){emit(6);return 0;}
  armed=!armed;emit(1);return 0;
 }
 const int d=k&Left?Left:k&Right?Right:k&Up?Up:k&Down?Down:0;
 if(!d)return 0;
 if(guide)guide=0;
 const int to=neighbor(pos,d);
 if(armed)return swapInto(to);
 if(to>=0){pos=to;recent=0;}
 return 0;
}
extern "C" int glaze_get(int n){
 if(!rule)return 0;
 switch(n){
 case 0:return phase;case 1:return room;case 2:return pos;case 3:return stamps;
 case 4:return ticks;case 5:return moves;case 6:return event;case 7:return serial;case 8:return points;
 case 9:return static_cast<int>(locks);case 10:return guide;case 11:return armed;case 12:return glints;
 case 13:return rule->count;case 14:return static_cast<int>(recent);
 default:
  if(n>=16&&n<41)return ink[n-16];
  if(n>=48&&n<57){const int i=(n-48)/3;if(i>=rule->count)return -1;const auto& g=rule->goal[i];return (n-48)%3==0?g.p:(n-48)%3==1?g.axis:g.ink;}
  return 0;
 }
}
