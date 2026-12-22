// Original Gakuro Pocket simulation. No upstream game code or media.
constexpr int W=14,H=6,N=W*H,MAX=3,ROUTES=8,TRAIL=64;
constexpr int LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
constexpr int LIVE=1,WIN=2,FAIL=3,TIME=4;
constexpr int WAITING=0,LINE=1,LOST=2;
constexpr char maps[ROUTES][N+1]={
 "##############"
 "#........GGGG#"
 "#..o~~.......#"
 "#P...........#"
 "#......o.....#"
 "##############",
 "##############"
 "#o..#.....GGG#"
 "#...#...o.GGG#"
 "#P..~~.......#"
 "#......o.....#"
 "##############",
 "##############"
 "#.....o...GGG#"
 "#P##......GGG#"
 "#...#..~~....#"
 "#.o....#..o..#"
 "##############",
 "##############"
 "#o...#....GGG#"
 "##.#...o..GGG#"
 "#..#~~##.....#"
 "#P........o..#"
 "##############",
 "##############"
 "#o..o.....GGG#"
 "#~#...###.GGG#"
 "#P..#..~.....#"
 "#...#......o.#"
 "##############",
 "##############"
 "#P..#~...oGGG#"
 "#..##..#..GGG#"
 "#..~~..#o....#"
 "#.o..........#"
 "##############",
 "##############"
 "#P...o.#..GGG#"
 "#.~##..#..GGG#"
 "#...o..~~....#"
 "#...#.....o..#"
 "##############",
 "##############"
 "#o..#.....GGG#"
 "#P~~#.o#..GGG#"
 "#...#.~#.....#"
 "#..o.........#"
 "##############"
};
struct Walker{int pos,cursor,order,status;};
static Walker pups[MAX];
static int phase,route,shortGame,hostClock,ticks,left,leader,cool,tail,trail[TRAIL],count,heard,gathered,loss,joined,serial,eventId,score,hold,steps,matCount,formed;
static int terrain(int p){return p>=0&&p<N?maps[route][p]:'#';}
static bool mat(int p){return terrain(p)=='G';}
static int maxv(int a,int b){return a>b?a:b;}
static void emit(int n){serial++;eventId=n;}
static void witness(){
 gathered=matCount=0;
 for(int i=0;i<count;i++)if(pups[i].status==LINE){gathered++;if(mat(pups[i].pos))matCount++;}
}
extern "C" void escort_begin(int stage,int trial,int host){
 route=trial?0:stage<0?0:stage>=ROUTES?ROUTES-1:stage;
 shortGame=trial!=0;hostClock=shortGame&&host!=0;
 phase=LIVE;leader=W+1;count=0;cool=0;tail=0;ticks=0;heard=0;gathered=0;matCount=0;
 loss=joined=serial=eventId=score=hold=steps=formed=0;
 left=hostClock?-1:(shortGame?36*30:(66+route*4)*30);
 for(int i=0;i<N;i++){
  const int tile=terrain(i);
  if(tile=='P')leader=i;
  if(tile=='o'&&count<MAX){Walker& f=pups[count];f.pos=i;f.cursor=0;f.order=0;f.status=WAITING;count++;}
 }
 for(int i=0;i<TRAIL;i++)trail[i]=leader;
}
// Contact stays spatial. A named mascot joins at its actual cell, never teleports.
static void contact(){
 for(int i=0;i<count;i++){
  Walker& f=pups[i];
  if(f.status!=LINE&&f.pos==leader){
   const bool recover=f.status==LOST;
   f.status=LINE;f.cursor=tail;f.order=++joined;heard|=1<<i;
   emit(recover?2:1);
  }
 }
}
static int destination(int position,int keys){
 if(keys&LEFT)return position%W?position-1:-1;
 if(keys&RIGHT)return position%W<W-1?position+1:-1;
 if(keys&UP)return position-W;
 if(keys&DOWN)return position+W;
 return position;
}
extern "C" int escort_tick(int edge,int keys){
 if(phase!=LIVE)return phase;
 ticks++;
 if(left>0&&!--left){phase=TIME;emit(7);return phase;}
 const int bits=(edge|keys);
 const bool gathering=bits&B;
 const bool sprinting=(bits&A)&&!gathering;
 if(gathering){hold++;if(hold==1)emit(3);}
 else hold=0;
 if(cool>0)cool--;
 if(!gathering && cool==0){
  const int next=destination(leader,bits&15);
  if(next!=leader&&terrain(next)!='#'){
   leader=next;trail[++tail%TRAIL]=leader;steps++;
   cool=sprinting?2:5;
  }
 }
 contact();
 int ahead=tail,lastOrder=0;
 for(int j=0;j<count;j++){
  int id=-1;
  for(int i=0;i<count;i++)if(pups[i].status==LINE&&pups[i].order>lastOrder&&(id<0||pups[i].order<pups[id].order))id=i;
  if(id<0)break;
  Walker& f=pups[id];lastOrder=f.order;
  // A real route-length threshold, stricter where the leader sprints through a flagged gust cell.
  const int gap=tail-f.cursor;
  if(gap>10||(!gathering&&sprinting&&terrain(leader)=='~'&&gap>=2)){
   f.status=LOST;loss++;emit(4);continue;
  }
  if(ahead>f.cursor+1){
   if((ticks+id*2)%(gathering?2:6)==0)f.pos=trail[++f.cursor%TRAIL];
  }
  // A newly joined walker can physically be ahead of the prior member's trail cursor.
  // Keep downstream spacing from loosening at such switches.
  if(f.cursor<ahead)ahead=f.cursor;
 }
 witness();
 if(gathered==count&&formed==0){formed=1;emit(5);}
 if(loss>=3){phase=FAIL;emit(8);return phase;}
 if(mat(leader)&&gathered==count&&matCount==count){
  phase=WIN;score=maxv(120,180+route*12+25*count-10*loss);emit(6);
 }
 return phase;
}
extern "C" int escort_get(int field){
 switch(field){
  case 0:return phase;case 1:return route;case 2:return leader;case 3:return ticks;case 4:return left;case 5:return count;
  case 6:return heard;case 7:return gathered;case 8:return loss;case 9:return serial;case 10:return eventId;case 11:return score;
  case 12:return hold;case 13:return steps;case 14:return matCount;case 15:return formed;case 16:return hostClock;case 17:return tail;
  default:
   if(field>=32&&field<44){const int i=(field-32)/4,c=(field-32)%4;if(i>=count)return -1;const Walker& f=pups[i];return c==0?f.pos:c==1?f.status:c==2?f.cursor:f.order;}
   if(field>=100&&field<100+N)return terrain(field-100);
   return -1;
 }
}
