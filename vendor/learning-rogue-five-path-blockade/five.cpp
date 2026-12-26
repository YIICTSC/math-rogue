// Original Learning Rogue five-position blockade engine.
// Only the traditional game facts were consulted; no upstream Arduboy code.
#include <stdint.h>
namespace {
constexpr int N=5,HISTORY=64,STATES=486;
constexpr int POW[5]={1,3,9,27,81};
constexpr int EX[8]={0,0,1,3,0,1,2,2},EY[8]={1,3,4,4,2,2,3,4};
// Node order: upper left, upper right, centre, lower left, lower right.
// Cursor navigation is an explicit five-node focus graph; all nodes remain reachable regardless of route edges.
constexpr int NAV[5][4]={{0,1,0,2},{0,1,1,2},{0,4,1,3},{3,4,2,3},{3,4,2,4}};
struct Setup{int graph,code;};
constexpr Setup shortBoards[8]={{254,178},{63,226},{246,68},{187,220},{247,204},{95,204},{221,116},{249,44}};
constexpr Setup fullBoards[8]={{254,178},{63,226},{55,68},{246,68},{91,150},{187,220},{122,52},{221,116}};
int cells[5],graph,mode,stage,seed,turn,phase,reason,cue,cursor,selected,hole,age,wait,plies,lastFrom,lastTo,score;
int8_t value[STATES];uint8_t distanceOf[STATES],visit[STATES];
int moves[HISTORY];
int clamp(int x,int lo,int hi){return x<lo?lo:x>hi?hi:x;}
bool linked(int mask,int a,int b){
 for(int i=0;i<8;i++)if((mask&(1<<i))&&((EX[i]==a&&EY[i]==b)||(EX[i]==b&&EY[i]==a)))return true;
 return false;
}
bool decode(int code,int b[5]){
 int n1=0,n2=0,n0=0;for(int i=0;i<N;i++){b[i]=code%3;code/=3;n0+=b[i]==0;n1+=b[i]==1;n2+=b[i]==2;}
 return n0==1&&n1==2&&n2==2;
}
int vacancy(const int b[5]){for(int i=0;i<N;i++)if(!b[i])return i;return -1;}
int codeOf(const int b[5]){int code=0;for(int i=0;i<N;i++)code+=b[i]*POW[i];return code;}
int key(){return 2*codeOf(cells)+turn-1;}
int legalFor(const int b[5],int player){const int empty=vacancy(b);int result=0;
 if(empty<0)return 0;
 for(int i=0;i<N;i++)if(b[i]==player&&linked(graph,i,empty))result|=1<<i;
 return result;
}
int child(int code,int side,int from,int vacant){return 2*(code+side*(POW[vacant]-POW[from]))+(2-side);}
void solve(){
 // Synchronous retrograde layers over precisely the 60 position-and-turn states.
 // An unclassified strongly cyclic state is a draw, not an invented forced win.
 for(int i=0;i<STATES;i++){value[i]=0;distanceOf[i]=0;}
 for(int c=0;c<243;c++){int b[5];if(!decode(c,b))continue;for(int p=1;p<=2;p++)if(!legalFor(b,p))value[2*c+p-1]=-1;}
 int8_t pending[STATES];uint8_t dpend[STATES];
 for(int layer=0;layer<60;layer++){
  for(int i=0;i<STATES;i++){pending[i]=0;dpend[i]=0;}bool changed=false;
  for(int c=0;c<243;c++){int b[5];if(!decode(c,b))continue;const int vac=vacancy(b);
   for(int p=1;p<=2;p++){int k=2*c+p-1;if(value[k])continue;const int legal=legalFor(b,p);
    bool allWin=true,hasLoss=false;int low=127,high=0;
    for(int from=0;from<5;from++)if(legal&(1<<from)){const int next=child(c,p,from,vac);const int state=value[next],dt=distanceOf[next];
     if(state==-1){hasLoss=true;if(dt<low)low=dt;}if(state!=1)allWin=false;if(dt>high)high=dt;}
    if(hasLoss){pending[k]=1;dpend[k]=uint8_t(low+1);changed=true;}else if(allWin){pending[k]=-1;dpend[k]=uint8_t(high+1);changed=true;}
   }}
  if(!changed)break;
  for(int k=0;k<STATES;k++)if(pending[k]){value[k]=pending[k];distanceOf[k]=dpend[k];}
 }
}
void finish(int winner,int why){
 phase=winner;reason=why;selected=-1;wait=0;cue=0;score=winner==1?clamp(1000-plies*25,100,1000):0;
}
int cpuChoice(){
 const int options=legalFor(cells,turn),code=codeOf(cells);
 int best=-1,bestQuality=-32768;
 for(int from=0;from<5;from++)if(options&(1<<from)){
  const int next=child(code,turn,from,hole),out=value[next],d=distanceOf[next];
  // Win as soon as possible; resist as long as possible if losing; avoid
  // premature repetition in a drawn component. No illegal or privileged move.
  const int q=(out==-1?20000-d*50:out==0?10000-visit[next]*50:d*50)
     +int((uint32_t(seed)+uint32_t(code)*13u+uint32_t(plies)*7u+uint32_t(from)*17u)%7u);
  if(best<0||q>bestQuality){best=from;bestQuality=q;}
 }
 return best;
}
bool slide(int from){
 if(phase||from<0||from>=5||!(legalFor(cells,turn)&(1<<from)))return false;
 const int player=turn,old=hole;cells[old]=player;cells[from]=0;hole=from;
 moves[plies]=from;plies++;lastFrom=from;lastTo=old;cursor=hole;selected=-1;cue=0;turn=3-player;wait=0;
 const int k=key();visit[k]++;
 if(!legalFor(cells,turn)){finish(player,1);return true;}
 if(visit[k]>=3){finish(3,2);return true;}if(plies>=HISTORY){finish(3,3);return true;}return true;
}
void moveCursor(int dx,int dy){
 const int direction=dx<0?0:dx>0?1:dy<0?2:3;
 const int next=NAV[cursor][direction];if(next!=cursor){cursor=next;cue=0;}
}
}
extern "C" {
void five_begin(int m,int s,int rnd){
 mode=clamp(m,0,3);seed=rnd;
 stage=mode==0?int(uint32_t(rnd)%8u):clamp(s,0,7);
 const Setup setup=mode==0?shortBoards[stage]:mode==1?fullBoards[stage]:Setup{254,220};
 graph=setup.graph;decode(setup.code,cells);turn=1;phase=0;reason=0;cue=0;selected=-1;
 hole=vacancy(cells);cursor=hole;age=0;wait=0;plies=0;lastFrom=-1;lastTo=-1;score=0;
 for(int i=0;i<STATES;i++)visit[i]=0;
 for(int i=0;i<HISTORY;i++)moves[i]=-1;
 solve();visit[key()]=1;if(!legalFor(cells,turn))finish(2,1);
}
void five_step(int edge){
 if(phase)return;
 age++;
 if(mode!=3&&turn==2){if(++wait>=10){const int from=cpuChoice();if(from<0)finish(1,1);else slide(from);}return;}
 if(edge&1)moveCursor(-1,0);else if(edge&2)moveCursor(1,0);else if(edge&4)moveCursor(0,-1);else if(edge&8)moveCursor(0,1);
 if(edge&32){selected=-1;cue=0;return;}
 if(edge&16){
  if(selected>=0&&cursor==hole){slide(selected);return;}
  if(legalFor(cells,turn)&(1<<cursor)){selected=cursor;cue=1;}else cue=2;
 }
}
// Save recovery accepts only a legal piece sequence, and checks deterministic
// CPU decisions. It is not a board setter and cannot fabricate a blocked win.
int five_restore(int from){
 if(mode!=1||phase||from<0||from>=5)return 0;
 if(turn==2&&from!=cpuChoice())return 0;
 return slide(from)?1:0;
}
void five_end(){if(!phase)finish(4,4);}
int five_get(int i){
 switch(i){case 0:return phase;case 1:return mode;case 2:return stage;case 3:return turn;case 4:return plies;case 5:return score;
 case 6:return cursor;case 7:return selected;case 8:return hole;case 9:return legalFor(cells,turn);case 10:return graph;
 case 11:return lastFrom;case 12:return lastTo;case 13:return reason;case 14:return cue;case 15:return age;case 16:return wait;case 17:return visit[key()];case 18:return seed;case 19:return cpuChoice();}
 if(i>=20&&i<25)return cells[i-20];
 if(i>=25&&i<25+HISTORY)return moves[i-25];
 return 0;
}
}
