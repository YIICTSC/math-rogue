// Clean-room campus survey game. See public/arcade/campus-cart-survey/SOURCE.txt.
static constexpr int WIDTH=10, HEIGHT=6, CELLS=WIDTH*HEIGHT, NORMAL_TICKS=360;
static const char board[9][CELLS+1]={
  "##########" "#wwwwwwww#" "#S.1..3.H#" "#w.w.w.ww#" "#ww2ww4ww#" "##########",
  "##########" "#w2ww#4ww#" "#S.1.....#" "#.w#ww#.w#" "#....3..H#" "##########",
  "##########" "#H.......#" "#ww#.w.w.#" "#w4w.#2w.#" "#3.....1S#" "##########",
  "##########" "#S.1..4ww#" "#w.w....H#" "#2www..3.#" "#ww#www..#" "##########",
  "##########" "#S.#w.w4w#" "#..1...w.#" "#w#2w3...#" "#wwww.#.H#" "##########",
  "##########" "#w2..3..H#" "#ww.#w#w.#" "#S.1.w4w.#" "#ww..wwww#" "##########",
  "##########" "#w4w3...H#" "#w#.ww.w.#" "#2ww.w.w.#" "#S..1....#" "##########",
  "##########" "#S.1...w2#" "###w.#ww.#" "#w4w.3...#" "#wwww...H#" "##########",
  "##########" "###w###w##" "#S..1...H#" "###.w#w..#" "#wwww2...#" "##########"
};
static constexpr int delta[4]={-WIDTH,1,WIDTH,-1};
enum Event {None=0,Move=1,Park=2,Mount=3,Record=4,WrongStamp=5,Boxed=6,TooFar=7,Blocked=8,Clear=9,Timeout=10};
static struct Run {
 int phase,age,walker,cart,heading,mounted,stamped,tickets,left,event,serial,steps,goal,score,room,side,parkings,boards,boxed,bumps,mask;
} r;
static char tile(int where) {return where>=0&&where<CELLS ? board[r.room][where] : '#';}
static bool road(int cell){char t=tile(cell);return t=='.'||t=='S'||t=='H'||t=='1'||t=='3';}
static bool foot(int cell){return tile(cell)!='#'&&cell!=r.cart;}
static bool near(){for(int k=0;k<4;k++)if(r.walker+delta[k]==r.cart)return true;return false;}
static void note(int event){r.event=event;r.serial++;}
static int active(){return r.mounted?r.cart:r.walker;}
static int target(){return r.stamped==r.goal?'H':r.stamped<r.goal?'1'+r.stamped:0;}
extern "C" {
void cart_begin(int stage,int short_game,int externally_timed){
 r.phase=r.age=r.stamped=r.event=r.serial=r.steps=r.score=r.side=r.parkings=r.boards=r.boxed=r.bumps=r.mask=0;
 r.tickets=3;r.heading=1;r.mounted=1;r.goal=short_game?2:4;
 r.room=short_game?8:(stage>=0&&stage<8?stage:0);r.left=short_game&&!externally_timed?NORMAL_TICKS:-1;
 for(int j=0;j<CELLS;j++)if(tile(j)=='S'){r.cart=r.walker=j;break;}
}
int cart_tick(int k){
 if(r.phase)return 0;
 // Saturate counters: an untimed room never wraps into a deadline.
 if(r.age<2000000000)r.age++;
 if(r.left>=0&&--r.left==0){note(Timeout);return r.phase=3;}
 if(k==16){
  if(r.mounted){
   const int left=r.cart+delta[(r.heading+3)%4],right=r.cart+delta[(r.heading+1)%4];
   if(foot(left)||foot(right)){
    r.side=foot(left)?-1:1;r.walker=r.side<0?left:right;r.mounted=0;r.parkings++;note(Park);
   }else{r.boxed++;note(Boxed);}
  }else if(near()){
   r.mounted=1;r.walker=r.cart;r.boards++;note(Mount);
  }else note(TooFar);
  return 0;
 }
 if(k==32){
  const bool final=r.stamped==r.goal;
  if(tile(active())==target() && r.mounted==(final||!(r.stamped&1))){
   if(final){
    r.stamped++;r.score+=60+r.tickets*10;note(Clear);return r.phase=1;
   }
   r.mask|=1<<r.stamped;r.stamped++;r.score+=70;note(Record);
  }else{
   note(WrongStamp);if(--r.tickets==0)return r.phase=2;
  }
  return 0;
 }
 const int heading=k==4?0:k==2?1:k==8?2:k==1?3:-1;
 if(heading<0)return 0;
 const int dest=active()+delta[heading];
 if(r.mounted?road(dest):foot(dest)){
  if(r.mounted){r.cart=dest;r.heading=heading;}r.walker=dest;r.steps++;note(Move);
 }else{r.bumps++;note(Blocked);}
 return 0;
}
int cart_get(int index){
 switch(index){
 case 0:return r.phase;case 1:return r.age;case 2:return active();case 3:return r.cart;case 4:return r.heading;
 case 5:return r.mounted;case 6:return r.stamped;case 7:return r.tickets;case 8:return r.left;case 9:return r.event;
 case 10:return r.serial;case 11:return r.steps;case 12:return r.goal+1;case 13:return r.score;case 14:return r.room;
 case 15:return r.side;case 16:return r.parkings;case 17:return r.boards;case 18:return r.boxed;case 19:return r.bumps;
 case 20:return r.mask;case 21:return target();default:return 0;
 }
}
}
#ifdef CART_NATIVE
#include <cstdio>
int main(){
 char c;int a,b,d;
 while(std::scanf(" %c",&c)==1){
  int out=0;
  if(c=='B'){if(std::scanf("%d%d%d",&a,&b,&d)!=3)return 1;cart_begin(a,b,d);}
  else if(c=='T'){if(std::scanf("%d",&a)!=1)return 1;out=cart_tick(a);}
  else return 1;
  std::printf("%d",out);for(int k=0;k<22;k++)std::printf(" %d",cart_get(k));std::putchar('\n');
 }
}
#endif
