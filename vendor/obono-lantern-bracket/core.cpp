// Independently written 7-by-6 lantern bracket puzzle for Learning Rogue.
namespace {
constexpr int W=7,H=6,N=W*H,ROOMS=8,TRIAL=8,LOCAL_TICKS=12*30;
enum: unsigned {Left=1, Right=2, Up=4, Down=8, Place=16, Undo=32};
constexpr const char* fixtures[]={
 "#.....#.........*L...........Lg....#.....#",
 "............L.....*......*L....g......L...",
 "#...#....L......*L............g*L..#...#..",
 ".L.*L...L.g.L....*...g#........g.....##.L.",
 ".........L.*L....*.....gL......*.......L..",
 ".gg..gg.#....#....L#L*g...g#.**g.....#LL.g",
 ".g..g...g.g.....L..#..L.gg.g.*...L.g.**..g",
 "..L.L....*.*....*.*....gL........*.....L..",
 "#Lgg..#.........*L............*L...#.....#",
};
constexpr int cap[]={1,1,2,2,2,2,2,3,2};
constexpr int start[]={15,24,15,16,22,23,23,22,15};
constexpr int step[8][2]={{0,1},{1,0},{0,-1},{-1,0},{1,1},{1,-1},{-1,1},{-1,-1}};
int stage,phase,cursor,moves,remaining,serial,event,flipped,score;
bool shortPlay,external;
unsigned char grid[N], goal[N], old[4][N];
int scope(int p,int* out) {
   if(grid[p]!=0)return 0;
   int n=0;
   for(const auto& v:step){
      int x=p%W+v[0],y=p/W+v[1],origin=n;
      while(x>=0&&x<W&&y>=0&&y<H&&grid[y*W+x]==1){
          out[n++]=y*W+x;x+=v[0];y+=v[1];
      }
      if(x<0||x>=W||y<0||y>=H||grid[y*W+x]!=2)n=origin;
   }
   return n;
}
int countMissing(){int n=0;for(int i=0;i<N;i++)if(goal[i]&&grid[i]!=2)n++;return n;}
void signal(int k){event=k;++serial;}
}
extern "C" void lantern_begin(int selected,int trial,int host_clock){
   shortPlay=trial!=0;external=host_clock!=0;
   stage=shortPlay?TRIAL:(selected>=0&&selected<ROOMS?selected:0);
   phase=moves=serial=event=flipped=score=0;cursor=start[stage];remaining=shortPlay&&!external?LOCAL_TICKS:-1;
   for(int i=0;i<N;i++){
     const char t=fixtures[stage][i];goal[i]=(t=='*');
     grid[i]=t=='#'?3:t=='L'?2:t=='.'?0:1;
   }
}
extern "C" int lantern_tick(unsigned input){
   if(phase==1||phase==3)return 0;
   if(remaining>0&&--remaining==0){phase=3;signal(5);return phase;}
   if(input&Undo){
     if(moves!=0){--moves;for(int i=0;i<N;i++)grid[i]=old[moves][i];phase=0;flipped=0;signal(4);}
     return 0;
   }
   if(phase==2)return 0;
   if((input&Left)&&cursor%W>0)--cursor;
   else if((input&Right)&&cursor%W<W-1)++cursor;
   else if((input&Up)&&cursor/W>0)cursor-=W;
   else if((input&Down)&&cursor/W<H-1)cursor+=W;
   if(!(input&Place))return 0;
   int hits[N],n=scope(cursor,hits);
   if(!n){signal(2);return 0;}
   for(int i=0;i<N;i++)old[moves][i]=grid[i];
   grid[cursor]=2;for(int j=0;j<n;j++)grid[hits[j]]=2;
   ++moves;flipped=n;
   if(!countMissing()){phase=1;score=100+(cap[stage]-moves)*40+n*10;signal(3);return phase;}
   if(moves==cap[stage]){phase=2;signal(5);return phase;}
   signal(1);return 0;
}
extern "C" int lantern_get(int field){
   switch(field){
    case 0:return phase;case 1:return stage;case 2:return cursor;case 3:return moves;
    case 4:return cap[stage];case 5:return remaining;case 6:return countMissing();
    case 7:return event;case 8:return serial;case 9:return flipped;case 10:return score;
    case 11:{int hit[N];return scope(cursor,hit);}
   }
   if(field>=16&&field<16+N)return grid[field-16]+4*goal[field-16];
   return -1;
}
