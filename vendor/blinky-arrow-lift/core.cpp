// Original top-down Arrow Lift Courier puzzle; no upstream implementation compiled.
namespace {
constexpr int W=9,H=5,N=W*H,MAX=4;
struct Layout{char scene[N+1];int count;int platform[MAX];int direction[MAX];};
constexpr Layout rooms[9]={
 {"..#G...................#...S..K...#..........",2,{28,21},{2,4}},
 {"....G......#...........#...#............K...S",2,{43,31},{1,4}},
 {".S..........#.....#.............#....K....G..",2,{10,38},{8,2}},
 {"....#....S...._........K.....#............G#.",2,{10,32},{2,8}},
 {"............#K..._#..............#......S...G",3,{31,14,26},{4,2,8}},
 {"S....K..............#.........#.....G...._.#.",3,{1,14,40},{2,8,1}},
 {".G......S....#....#..............#..._......K",3,{17,43,28},{8,1,4}},
 {"GS..._....#..........#............#._....K...",4,{2,14,40,27},{2,8,1,4}},
 {"..#.G..................#...S...K..#..........",2,{28,22},{2,4}}
};
int room,ticks,position,ferry[MAX],rides,mask,event,serial,phase,score;
bool shortMode,parcel,survey;
const Layout& level(){return rooms[shortMode?8:room];}
int directionAt(int p){
 for(int i=0;i<level().count;i++)if(ferry[i]==p)return i;
 return -1;
}
int step(int p,int key){
 int x=p%W,y=p/W;
 if(key==1)return x?p-1:-1;
 if(key==2)return x<W-1?p+1:-1;
 if(key==4)return y?p-W:-1;
 if(key==8)return y<H-1?p+W:-1;
 return -1;
}
int terrain(int p){
 switch(level().scene[p]){
  case '#':return 1;case 'S':return 2;case '_':return 3;case 'K':return 4;case 'G':return 5;default:return 0;
 }
}
bool ready(){return parcel&&(mask&(mask-1))!=0;}
void restart(){
 for(int i=0;i<MAX;i++)ferry[i]=i<level().count?level().platform[i]:-1;
 position=0;for(int i=0;i<N;i++)if(level().scene[i]=='S'){position=i;break;}
 rides=mask=phase=score=0;parcel=survey=false;
}
void cue(int k){event=k;++serial;}
}
extern "C" {
void lift_begin(int r,int s,int host){
 room=r>=0&&r<8?r:0;shortMode=s!=0;
 ticks=shortMode?(host?-1:300):3600;serial=event=0;restart();
}
int lift_tick(int keys){
 if(phase)return 0;
 if(ticks>0&&!--ticks){phase=3;survey=false;cue(5);return -1;}
 if(keys&16){survey=!survey;cue(6);return 0;}
 if(survey){if(keys&32){restart();cue(7);}return 0;}
 if(keys&32){
  const int p=directionAt(position);
  if(p<0){cue(2);return 0;}
  const int next=step(position,level().direction[p]);
  if(next<0||terrain(next)||directionAt(next)>=0){cue(2);return 0;}
  ferry[p]=position=next;++rides;mask|=1<<p;cue(1);return 0;
 }
 if(!(keys&15))return 0;
 const int k=(keys&1)?1:(keys&2)?2:(keys&4)?4:8,next=step(position,k);
 if(next<0){cue(2);return 0;}
 const int floor=terrain(next);
 if((floor<2&&directionAt(next)<0)||(floor==5&&!ready())){cue(2);return 0;}
 position=next;
 if(floor==4&&!parcel){parcel=true;cue(3);}
 if(floor==5){phase=1;score=(shortMode?180:240+room*25)-(rides<24?rides:24);cue(4);return 1;}
 return 0;
}
int lift_get(int n){
 switch(n){
  case 0:return phase;case 1:return room;case 2:return position;case 3:return parcel;case 4:return ticks;case 5:return rides;
  case 6:return event;case 7:return serial;case 8:return score;case 9:return mask;case 10:return survey;case 11:return level().count;
  case 12:return directionAt(position);case 13:return ready();
  default:
   if(n>=16&&n<16+N)return terrain(n-16);
   if(n>=64&&n<64+MAX)return ferry[n-64];
   if(n>=72&&n<72+MAX)return level().direction[n-72];
   return 0;
 }
}
}
