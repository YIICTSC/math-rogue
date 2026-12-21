// An independently designed alpine meteorology sketchbook.
struct Area {const char terrain[16];int capacity;int marks[3];};
static constexpr Area areas[]={
 {"..>...#~...g...",16,{1,9,13}},
 {"..>~..#...~g...",16,{2,9,13}},
 {".<~...#....g.>.",18,{3,8,12}},
 {"..~~<..#..g....",17,{4,9,11}},
 {"..<...##.>.g~..",17,{2,8,14}},
 {"..~...#>...g~..",18,{1,7,14}},
 {".>.~..#...~g...",17,{3,7,14}},
 {"..~<...#>..g...",18,{4,8,12}},
 {".<~>..#...g...<",19,{4,8,14}}
};
static constexpr int base=5,maxReturns=3;
static int stage,trial,tick,time,pos,energy,carry,logged,sorted,phase,action,signal,sound,retreats,score,prev,lastCost,outlook;
static const Area &a(){return areas[trial?0:stage+1];}
static int bits(int v){return (v&1)+((v>>1)&1)+((v>>2)&1);}
static int mark(int pos){for(int j=0;j<3;j++)if(pos==a().marks[j])return 1<<j;return 0;}
static int cost(char tile,int d){
 if(tile=='~')return 3;
 if(tile=='>')return d==2?1:3;
 if(tile=='<')return d==1?1:3;
 if(tile=='g')return 2;
 return 1;
}
static void event(int kind,int s){action=kind;sound=s;signal++;}
static void retreat(bool snap){
 ++retreats;energy=a().capacity;pos=base;carry=0;outlook=0;
 event(snap?6:5,4);
 if(retreats>=maxReturns){phase=3;event(8,6);}
}
extern "C" int cloud_begin(int level,int shortMode){
 stage=level<0?0:level>7?7:level;trial=shortMode!=0;time=shortMode==1?600:0;
 tick=carry=logged=sorted=phase=action=signal=sound=retreats=score=prev=lastCost=outlook=0;
 pos=base;energy=a().capacity;return stage;
}
extern "C" int cloud_tick(int input){
 const int fresh=(input&63)&~prev;prev=input&63;if(phase)return phase;
 const int x=pos%5,y=pos/5;
 if(fresh==1||fresh==2||fresh==4||fresh==8){
  const int next=fresh==1?(x>0?pos-1:-1):fresh==2?(x<4?pos+1:-1):fresh==4?(y>0?pos-5:-1):(y<2?pos+5:-1);
  if(next<0||a().terrain[next]=='#'){event(3,3);lastCost=0;}
  else{
   const int drain=cost(a().terrain[next],fresh);
   lastCost=drain;outlook=fresh;
   if(energy<drain||(next!=base&&energy==drain))retreat(true);
   else{energy-=drain;pos=next;event(pos==base?9:1,1);}
  }
 }else if(fresh==16){
  if(pos==base){
   if(carry){
    const int gain=bits(carry);logged|=carry;carry=0;sorted++;
    score+=gain*110+(gain>1?55:0)+(energy>5?10:0);energy=a().capacity;
    event(4,5);
    if(bits(logged)>=(trial?2:3)){phase=1;event(7,2);}
   }else{energy=a().capacity;event(10,1);}
  }else if(const int m=mark(pos);m&&!(m&(logged|carry))){
   if(energy>1){energy--;carry|=m;event(2,2);}else retreat(true);
  }else event(3,3);
 }else if(fresh==32&&pos!=base)retreat(false);
 if(!phase&&time>0&&!--time){phase=2;event(11,6);}
 tick++;return phase;
}
extern "C" int cloud_cell(int cell){
 if(cell<0||cell>=15)return 0;
 if(cell==base)return 5;
 const char tile=a().terrain[cell];
 const int type=tile=='#'?1:tile=='g'?2:tile=='~'?3:tile=='>'?4:tile=='<'?6:0;
 const int m=mark(cell);
 return type|(m?8:0)|((m&carry)?16:0)|((m&logged)?32:0);
}
extern "C" int cloud_get(int field){
 switch(field){
  case 0:return phase;case 1:return tick;case 2:return time;case 3:return pos;case 4:return energy;
  case 5:return a().capacity;case 6:return bits(carry);case 7:return bits(logged);case 8:return trial?2:3;
  case 9:return sorted;case 10:return action;case 11:return signal;case 12:return sound;case 13:return retreats;
  case 14:return score;case 15:return lastCost;case 16:return outlook;default:return 0;
 }
}