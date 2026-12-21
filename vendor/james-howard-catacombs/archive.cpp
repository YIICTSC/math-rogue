#include "layouts.inc"

namespace {
constexpr int W=15,H=9,FLOORS=8,TRIAL_TICKS=780,MAX_FINDS=5;
constexpr int L=1,R=2,U=4,D=8,A=16,B=32;
struct Find {int x,y,kind,taken;};
struct Run {
 int phase,tick,x,y,steps,bumps,taken,bad,clue,event,flash,note,score,wanted,count,level,trial,map,attempts,blocked,visible, facing,lastMove,wait,keys;
 bool seen[H][W];
 Find found[MAX_FINDS];
} r;
int absn(int v){return v<0?-v:v;}
int maxn(int a,int b){return a>b?a:b;}
int gap(int ax,int ay,int bx,int by){return maxn(absn(ax-bx),absn(ay-by));}
bool open(int x,int y){return x>0&&y>0&&x<W-1&&y<H-1&&maps[r.trial?FLOORS:r.level][y][x]!='#';}
bool terminal(int x,int y){
 return open(x,y)&&open(x-1,y)+open(x+1,y)+open(x,y-1)+open(x,y+1)==1;
}
// Adapted topology-only rule from James Howard's MIT MapGenerator.cpp
// at 929db9f... lines 7–37 and 592–604. The mazes, candidate ordering,
// presentation, item identities, separation parameters and renderer are new.
bool available(int x,int y,int kind){
 if(!terminal(x,y)||gap(x,y,1,1)<=2||gap(x,y,13,7)<=2)return false;
 for(int j=0;j<r.count;++j){
  const auto &q=r.found[j];const int d=gap(x,y,q.x,q.y);
  if(d==0||(q.kind==kind&&d<=2))return false;
 }
 return true;
}
int candidateOrder(int x,int y){
 if(r.trial)return y*16+x;
 const int v=(x*19+y*39+r.level*17)%113;
 return (r.level%2?-v:v)*144+(y*16+x);
}
void populate(){
 for(int n=0;n<r.wanted;++n){
  int bx=-1,by=-1,best=25000,kind=1+(n&1);
  for(int y=1;y<H-1;++y)for(int x=1;x<W-1;++x){
   const int order=candidateOrder(x,y);
   if(order<best&&available(x,y,kind)){best=order;bx=x;by=y;}
  }
  if(bx<0)break;
  r.found[r.count++]={bx,by,kind,0};
 }
 r.wanted=r.count;
}
void note(int id,int t){r.note=id;++r.event;r.flash=t;}
int findAt(int x,int y){
 for(int i=0;i<r.count;++i)if(r.found[i].x==x&&r.found[i].y==y)return i;
 return -1;
}
void reveal(){
 for(int y=r.y-2;y<=r.y+2;y++)for(int x=r.x-2;x<=r.x+2;x++){
  if(x<0||y<0||x>=W||y>=H||absn(x-r.x)+absn(y-r.y)>3)continue;
  if(!r.seen[y][x]){r.seen[y][x]=true;++r.visible;}
 }
 r.clue=findAt(r.x,r.y)+1;
}
void move(int key){
 const int x=r.x+((key==R)-(key==L)),y=r.y+((key==D)-(key==U));
 r.facing=key;
 if(!open(x,y)){++r.bumps;return;}
 r.x=x;r.y=y;++r.steps;reveal();
 if(x==13&&y==7&&r.taken<r.wanted){++r.blocked;note(4,23);}
}
}

extern "C" {
static bool untimedTrial;
int ca_begin(int level,int trial){
 auto* bytes=reinterpret_cast<volatile unsigned char*>(&r);
 for(unsigned i=0;i<sizeof(r);++i)bytes[i]=0;
 r.level=level<0?0:level>=FLOORS?FLOORS-1:level;r.trial=trial?1:0;untimedTrial=trial==2;r.x=r.y=1;r.facing=R;
 r.wanted=r.trial?2:3+(r.level>=2)+(r.level>=5);populate();reveal();
 return r.count;
}
int ca_cancel(){r.keys=r.lastMove=r.wait=0;return r.phase;}
int ca_tick(int mask){
 if(r.phase)return r.phase;
 ++r.tick;if(r.flash>0)--r.flash;
 const int pressed=mask&~r.keys;r.keys=mask;
 if(pressed&B){r.map=!r.map;note(5,10);}
 if(!r.map){
  const int horiz=(mask&L?1:0)-(mask&R?1:0);
  const int vert=(mask&U?1:0)-(mask&D?1:0);
  const int key=horiz>0?L:horiz<0?R:vert>0?U:vert<0?D:0;
  if(key){
   if(key!=r.lastMove||--r.wait<=0){move(key);r.wait=7;}
   r.lastMove=key;
  }else{r.lastMove=0;r.wait=0;}
  if(pressed&A){
   ++r.attempts;
   const int index=findAt(r.x,r.y);
   if(index>=0&&!r.found[index].taken){
    r.found[index].taken=1;++r.taken;note(1,25);
   }else{++r.bad;note(2,12);}
  }
  if(r.x==13&&r.y==7&&r.taken==r.wanted){
   r.phase=1;r.score=200*r.taken+maxn(0,200-r.steps*2)+(r.trial&&!untimedTrial?maxn(0,(TRIAL_TICKS-r.tick)/4):0);
   note(3,50);return 1;
  }
 }else{r.lastMove=r.wait=0;}
 if(r.trial&&!untimedTrial&&r.tick>=TRIAL_TICKS){r.phase=2;note(6,50);}
 return r.phase;
}
int ca_get(int n){
 switch(n){
 case 0:return r.phase;case 1:return r.tick;case 2:return r.x;case 3:return r.y;case 4:return r.steps;
 case 5:return r.bumps;case 6:return r.taken;case 7:return r.bad;case 8:return r.clue;case 9:return r.event;
 case 10:return r.flash;case 11:return r.note;case 12:return r.score;case 13:return r.wanted;case 14:return r.count;
 case 15:return r.level+1;case 16:return r.trial;case 17:return r.map;case 18:return r.attempts;case 19:return r.blocked;
 case 20:return r.visible;case 21:return r.facing;case 22:return untimedTrial?0:TRIAL_TICKS;
 default:return -1;
 }
}
int ca_cell(int x,int y){
 if(x<0||y<0||x>=W||y>=H)return -1;
 return (!open(x,y)?1:0)+(r.seen[y][x]?2:0)+(findAt(x,y)>=0?4:0);
}
int ca_find(int i,int field){
 if(i<0||i>=r.count)return -1;const auto &q=r.found[i];
 switch(field){case 0:return q.x;case 1:return q.y;case 2:return q.kind;case 3:return q.taken;default:return -1;}
}
}
