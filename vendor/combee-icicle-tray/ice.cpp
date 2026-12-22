// Independent Gakuro Pocket game. No upstream code, images or level data.
constexpr int W=6,H=6,N=W*H,COURSES=8;
constexpr int LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
constexpr int LIVE=1,WIN=2,FAIL=3,TIME=4;
constexpr char EMPTY='.',ICE='o',SUPPORT='=',WALL='#';
constexpr char boards[COURSES][N+1]={
 ".o..o." ".o..o." ".=..=." "......" "......" "......",
 "..o..." "....o." "..=.o." "....=." "..=..." "......",
 "o....." "o.o..." "=.=.o." "....=." "......" "......",
 "..o..o" "..=..o" "....o=" "....=." "..=..." "......",
 ".o.o.." ".o.=.." ".=...o" "...=.o" ".....=" "......",
 "o...o." "=...o." "..o.=." "..=..." "=...=." "......",
 ".o...o" ".=...=" "...o.." "...o.." "...=.=" ".=....",
 "o.o..o" "o.=..=" "=...o." "....=." "..=..=" "=....."
};
static char cells[N];
static int route,phase,trialMode,hostClock,ticks,left,selector,tray,count,needed,hit,miss,requiredMask,caughtMask;
static int pending,age,removed,lastDrop,fallCells,fallCols,motionSerial,serial,eventId,points,held;
static void emit(int n){serial++;eventId=n;}
static int bounded(int n,int lo,int hi){return n<lo?lo:n>hi?hi:n;}
static int originalSupports(){int n=0;for(int i=0;i<N;i++)n+=cells[i]==SUPPORT;return n;}
extern "C" void ice_begin(int stage,int trial,int host){
 trialMode=trial!=0;hostClock=trialMode&&host!=0;route=trialMode?0:bounded(stage,0,COURSES-1);
 phase=LIVE;ticks=0;selector=13;tray=0;count=needed=hit=miss=requiredMask=caughtMask=0;
 pending=-1;age=removed=lastDrop=fallCells=fallCols=motionSerial=serial=eventId=points=held=0;
 left=hostClock?-1:(trialMode?33*30:(61+route*5)*30);
 for(int i=0;i<N;i++){cells[i]=boards[route][i];if(cells[i]==ICE){count++;requiredMask|=1<<(i%W);}}
 for(int i=0;i<N;i++)if(cells[i]==SUPPORT){selector=i;break;}
 needed=trialMode?3:count;
}
// Bottom to top moves each object at most one row. Contiguous unsupported
// pieces move together, while a distinct lower shelf holds them in place.
static void settle(){
 fallCols=fallCells=0;lastDrop=0;
 for(int col=0;col<W;col++){
  for(int y=H-1;y>=0;y--){
   const int i=(y*W)+col;
   if(cells[i]!=ICE)continue;
   if(y==H-1){
    cells[i]=EMPTY;lastDrop|=1<<col;
    if(tray==col){hit++;caughtMask|=1<<col;emit(4);}else{miss++;emit(5);}
   }else if(cells[i+W]==EMPTY){
    cells[i]=EMPTY;cells[i+W]=ICE;fallCols|=1<<col;fallCells++;
   }
  }
 }
 if(fallCols){motionSerial++;if(lastDrop==0)emit(3);}
}
extern "C" int ice_tick(int edge,int keys){
 if(phase!=LIVE)return phase;
 ticks++;
 if(left>0&&!--left){phase=TIME;emit(8);return phase;}
 held=(keys|edge)&B;
 int sx=selector%W,sy=selector/W;
 if(held){
  if(edge&LEFT)tray=bounded(tray-1,0,W-1);
  else if(edge&RIGHT)tray=bounded(tray+1,0,W-1);
 }else{
  if(edge&LEFT)sx=bounded(sx-1,0,W-1);
  else if(edge&RIGHT)sx=bounded(sx+1,0,W-1);
  else if(edge&UP)sy=bounded(sy-1,0,H-1);
  else if(edge&DOWN)sy=bounded(sy+1,0,H-1);
  selector=sy*W+sx;
 }
 if(edge&A){
  if(!held&&pending<0&&cells[selector]==SUPPORT){pending=selector;age=9;emit(1);}
  else emit(2);
 }
 if(age>0&&!--age){cells[pending]=EMPTY;pending=-1;removed++;emit(6);}
 if(ticks%7==0)settle();
 if(hit>=needed&&caughtMask==requiredMask){phase=WIN;points=hit*55+route*12-miss*9;emit(7);}
 else if((!trialMode&&miss>0)||(trialMode&&miss>count-needed)){phase=FAIL;emit(9);}
 return phase;
}
extern "C" int ice_get(int f){
 switch(f){
  case 0:return phase;case 1:return route;case 2:return selector;case 3:return tray;case 4:return ticks;case 5:return left;
  case 6:return hit;case 7:return miss;case 8:return needed;case 9:return pending;case 10:return age;case 11:return removed;
  case 12:return lastDrop;case 13:return fallCells;case 14:return fallCols;case 15:return motionSerial;case 16:return serial;
  case 17:return eventId;case 18:return points;case 19:return requiredMask;case 20:return caughtMask;case 21:return held?1:0;
  case 22:return originalSupports();case 23:return count;case 24:return hostClock;
  default:if(f>=100&&f<100+N)return cells[f-100];return -1;
 }
}
