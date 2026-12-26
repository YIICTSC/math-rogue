/* Learning Rogue original grid simulation; no upstream gameplay source. */
enum {W=14,H=6,N=W*H,F=43,MAX=F+N*4,LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32,TIME=300};
typedef struct {const char *grid;int head,tail,s1,s2,exit,limit;} Board;
static const Board boards[8]={
 {"......o............oo.......#oooooo...................................##############",16,15,31,32,58,24},
 {"............................#ooooooo..........o.......................##############",17,16,32,34,56,26},
 {"......................#.....#ooooooo.............o....................##############",17,16,30,35,59,34},
 {".......o.............o...........oooooooo#.........o..................##############",25,26,35,38,67,32},
 {".........oo#...........o....#oooooooooo.o#............................##############",19,18,31,36,57,40},
 {".....o#............o........#ooooo.........................#..........##############",16,15,30,33,57,36},
 {".....................#........oo.....o....#ooooooooo..................##############",33,32,43,44,57,24},
 {"....o.............o.........#ooooo..ooooo#....o....o.......#..........##############",21,22,36,38,66,34}
};
static int rock[N],earth[N],anchor[N],predict[N];
static int phase,ticks,level,trial,untimed,motion,head,tail,moves,limit,got,detach,dug,fallRounds,fallCells,crawlerFalls,groups,looseGroups,looseCount,lastFallGroups,lastFallCells,event,reason,overlay,preview,face,blocked,started,score,lastCut,committed,resumed,initialSoil,legal,previewCount,detachGroups,lastDetachCount,lastDetachGroups;
static int from(int p,int k){
 if(p<0||p>=N)return -1;int x=p%W,y=p/W;
 if(k==LEFT)return x?p-1:-1;
 if(k==RIGHT)return x<W-1?p+1:-1;
 if(k==UP)return y?p-W:-1;
 if(k==DOWN)return y<H-1?p+W:-1;
 return -1;
}
static int pop(int v){return (v&1)+((v>>1)&1);}
static int count(const int *a){int n=0;for(int i=0;i<N;i++)n+=a[i]!=0;return n;}
static int adjacent(int p,int q){for(int k=1;k<=8;k*=2)if(from(p,k)==q)return 1;return 0;}
/* Cardinal flood-fill of every connected component, not columns or particles.
 * support is a property of the entire orthogonally connected soil group. */
static void classify(const int *soil,int *supported,int *ng,int *nu,int *nc){
 int visit[N],queue[N];for(int i=0;i<N;i++){visit[i]=0;supported[i]=0;}*ng=*nu=*nc=0;
 for(int i=0;i<N;i++)if(soil[i]&&!visit[i]){
  int st=0,end=1,fixed=0;visit[i]=1;queue[0]=i;
  while(st<end){int p=queue[st++];for(int k=1;k<=8;k*=2){int q=from(p,k);if(q<0)continue;
    if(rock[q])fixed=1;
    if(soil[q]&&!visit[q]){visit[q]=1;queue[end++]=q;}
  }}
  ++*ng;if(!fixed){++*nu;*nc+=end;}
  for(int j=0;j<end;j++)supported[queue[j]]=fixed;
 }
}
static int vacant(int p){return p>=0&&p<N&&!rock[p]&&!earth[p];}
static int canFall(void){return vacant(from(head,DOWN))&&vacant(from(tail,DOWN));}
static void update(void){
 classify(earth,anchor,&groups,&looseGroups,&looseCount);legal=0;for(int k=1;k<=8;k*=2){int q=from(head,k);if(q>=0&&!rock[q])legal++;}
 previewCount=0;for(int i=0;i<N;i++)predict[i]=0;
 if(preview&&!phase&&!motion){
  int q=from(head,face);
  if(q>=0&&earth[q]){int temp[N],s[N],g,u,c;for(int i=0;i<N;i++)temp[i]=earth[i];temp[q]=0;classify(temp,s,&g,&u,&c);
   for(int i=0;i<N;i++)if(temp[i]&&!s[i]){predict[i]=1;previewCount++;}
   predict[q]=2;
  }
 }
}
static int getScore(void){int n=1000-20*moves;return n>100?n:100;}
static void end(int p,int r){phase=p;reason=r;event=6;motion=0;if(p==1)score=getScore();}
void soil_begin(int stage,int isTrial,int noClock){
 if(stage<0||stage>7)stage=0;level=stage;trial=!!isTrial;untimed=!!noClock;
 const Board *b=&boards[level];
 for(int i=0;i<N;i++){rock[i]=b->grid[i]=='#';earth[i]=b->grid[i]=='o';}
 initialSoil=count(earth);head=b->head;tail=b->tail;limit=b->limit;
 phase=ticks=motion=moves=got=detach=dug=fallRounds=fallCells=crawlerFalls=lastFallGroups=lastFallCells=event=reason=overlay=preview=blocked=started=score=committed=resumed=detachGroups=lastDetachCount=lastDetachGroups=0;lastCut=-1;face=RIGHT;
 update();
}
static void stable(void){
 const Board *b=&boards[level];
 if(head==b->s1)got|=1;if(head==b->s2)got|=2;
 motion=0;committed=moves;event=5;
 if(head==b->exit&&got==3&&detach>0){end(1,0);return;}
 if(moves>=limit){end(2,2);return;}
 if(!legal)end(2,4);
}
int soil_tick(int mask){
 if(phase)return phase;
 ticks++;event=0;
 if(trial&&!untimed&&ticks>=TIME){end(3,3);update();return phase;}
 if(motion==1){
  if(!looseCount){motion=2;event=3;}
  else{
   /* Every unsupported group translates one cell together; use complete
    * previous occupancy, then commit simultaneous result. No scan-order fall. */
   int next[N];for(int i=0;i<N;i++)next[i]=earth[i]&&anchor[i];
   lastFallCells=looseCount;lastFallGroups=looseGroups;fallRounds++;fallCells+=looseCount;
   for(int i=0;i<N;i++)if(earth[i]&&!anchor[i]){
    int q=from(i,DOWN);
    /* Boundary is fixed bedrock in every authored map. Adjacent support
     * also connects orthogonally, so an unsupported group cannot hit it. */
    if(q<0||rock[q]||next[q]){end(2,4);update();return phase;}
    next[q]=1;
   }
   for(int i=0;i<N;i++)earth[i]=next[i];
   event=2;if(earth[head]||earth[tail])end(2,1);
  }
  update();return phase;
 }
 if(motion==2){
  if(canFall()){head+=W;tail+=W;crawlerFalls++;event=4;}
  else stable();
  update();return phase;
 }
 if(mask&B){overlay=!overlay;event=7;update();return phase;}
 if(mask&A){preview=!preview;event=8;update();return phase;}
 int k=0;for(int j=1;j<=8;j*=2)if(mask&j){k=j;break;}
 if(!k)return phase;
 face=k;int q=from(head,k);
 if(q<0||rock[q]){blocked++;event=9;update();return phase;}
 lastCut=-1;lastDetachCount=lastDetachGroups=0;lastFallGroups=lastFallCells=0;
 if(earth[q]){earth[q]=0;lastCut=q;dug++;}
 tail=head;head=q;started=1;moves++;motion=1;event=1;
 update();
 if(lastCut>=0&&looseCount){detach++;detachGroups+=looseGroups;lastDetachCount=looseCount;lastDetachGroups=looseGroups;}
 return phase;
}
int soil_get(int i){
 const Board *b=&boards[level];
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return level;case 3:return trial;case 4:return untimed;case 5:return trial&&!untimed?TIME-ticks:-1;
 case 6:return motion;case 7:return head;case 8:return tail;case 9:return moves;case 10:return limit;case 11:return got;case 12:return b->exit;case 13:return b->s1;case 14:return b->s2;
 case 15:return detach;case 16:return dug;case 17:return fallRounds;case 18:return fallCells;case 19:return crawlerFalls;case 20:return groups;case 21:return looseGroups;case 22:return looseCount;case 23:return lastFallGroups;case 24:return lastFallCells;case 25:return event;
 case 26:return reason;case 27:return overlay;case 28:return preview;case 29:return face;case 30:return blocked;case 31:return started;case 32:return score;case 33:return lastCut;case 34:return committed;case 35:return resumed;case 36:return initialSoil;case 37:return legal;case 38:return previewCount;case 39:return pop(got);case 40:return detachGroups;case 41:return lastDetachCount;case 42:return lastDetachGroups;
 default:if(i>=F&&i<F+N)return rock[i-F];if(i>=F+N&&i<F+2*N)return earth[i-F-N];if(i>=F+2*N&&i<F+3*N)return anchor[i-F-2*N];if(i>=F+3*N&&i<MAX)return predict[i-F-3*N];return -1;
 }
}
/* Full-game checkpoints only describe stable actually committed board state. */
static int rs[N],rh,rt,rm,rg,rd,rdu,rr,rf,rc,rface,rdg,rok;
void soil_restore_begin(int h,int t,int m,int g,int d,int du,int rounds,int cells,int crawl,int dir,int dg){
 rh=h;rt=t;rm=m;rg=g;rd=d;rdu=du;rr=rounds;rf=cells;rc=crawl;rface=dir;rdg=dg;rok=1;for(int i=0;i<N;i++)rs[i]=-1;
}
void soil_restore_cell(int i,int v){if(i<0||i>=N||(v!=0&&v!=1)){rok=0;return;}rs[i]=v;}
int soil_restore_finish(void){
 if(trial||!rok||rh<0||rh>=N||rt<0||rt>=N||!adjacent(rh,rt)||rm<1||rm>=limit||rg<0||rg>3||rd<0||rd>rdu||rdu<0||rdu>rm||rdu>initialSoil||rr<0||rr>rm*H||rf<rr||rf>rm*H*initialSoil||rc<0||rc>rm*H||rdg<rd||rdg>rdu*N||!(rface==1||rface==2||rface==4||rface==8))return 0;
 for(int i=0;i<N;i++)if(rs[i]<0||(rock[i]&&rs[i]))return 0;
 if(rs[rh]||rs[rt]||rock[rh]||rock[rt]||count(rs)!=initialSoil-rdu)return 0;
 int s[N],g,u,n;classify(rs,s,&g,&u,&n);if(n)return 0;
 int dh=from(rh,DOWN),dt=from(rt,DOWN);
 if(dh>=0&&dt>=0&&!rock[dh]&&!rock[dt]&&!rs[dh]&&!rs[dt])return 0;
 if(rg==3&&rd&&rh==boards[level].exit)return 0;
 if((rh==boards[level].s1&&!(rg&1))||(rh==boards[level].s2&&!(rg&2)))return 0;
 for(int i=0;i<N;i++)earth[i]=rs[i];
 head=rh;tail=rt;moves=committed=rm;got=rg;detach=rd;dug=rdu;fallRounds=rr;fallCells=rf;crawlerFalls=rc;face=rface;detachGroups=rdg;started=resumed=1;update();return 1;
}
#ifndef __wasm__
#include <stdio.h>
static void emit(void){for(int i=0;i<MAX;i++)printf("%s%d",i?" ":"",soil_get(i));puts("");}
int main(void){
 char cmd;int x,y,z;
 while(scanf(" %c",&cmd)==1){
  if(cmd=='B'){if(scanf("%d%d%d",&x,&y,&z)!=3)return 2;soil_begin(x,y,z);}
  else if(cmd=='T'){if(scanf("%d",&x)!=1)return 2;soil_tick(x);}
  else if(cmd=='R'){int a[11];for(int i=0;i<11;i++)if(scanf("%d",&a[i])!=1)return 2;soil_restore_begin(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],a[10]);for(int i=0;i<N;i++){if(scanf("%d",&x)!=1)return 2;soil_restore_cell(i,x);}printf("restore %d\n",soil_restore_finish());}
  else return 3;
  emit();
 }
 return 0;
}
#endif
