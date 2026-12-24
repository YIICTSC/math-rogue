/*
 * Learning Rogue: MicroCheckers / Crown Path
 * Independent portable rule core, based on the move contract in Jez Swanson's
 * MIT-licensed MicroCheckers (3bad8bd2249f2a0a2eecd764b0c96eccef3002a1).
 * No original artwork, title screen, sound, ROM or platform code.
 */
using U8=unsigned char;
using U32=unsigned int;
constexpr int LEFT=1,RIGHT=2,UP=4,DOWN=8,A=16,B=32;
constexpr int SZ=64,MAX_PATH=13,MAX_MOVES=192;
constexpr int BLACK=1,WHITE=0;
enum Phase { Active=0, BlackWon=1, WhiteWon=2, Draw=3, Cut=4 };
enum Cue { None=0, Pick=1, Cancel=2, Step=3, Capture=4, Chain=5, Crown=6, Invalid=7, End=8 };
struct Move{U8 path[MAX_PATH];U8 n;};
struct Moves{Move m[MAX_MOVES];int count;};
static U8 board[64];
static int mode,seed,phase,turn,cursor,selected,chain,mustJump,turns,blackCaptures,whiteCaptures,quiet,reason,age,lastFrom,lastTo,hopCount,cue,aiWait,aiIndex,lastCrown,lastCapture,blackCrowns,whiteCrowns;
static bool turnCapture,turnCrown;
static Move ai;
static U32 history[192];static int historyN;
static int x(int i){return i&7;}
static int y(int i){return i>>3;}
static bool valid(int i){return i>=0&&i<64;}
static bool own(U8 p,int side){return p!=0&&int((p>>1)&1)==side;}
static bool king(U8 p){return (p&4)!=0;}
static int absI(int a){return a<0?-a:a;}
static U8 piece(int side,bool isKing=false){return U8(1|(side<<1)|(isKing?4:0));}
static bool promotion(U8 p,int dst){return !king(p)&&(own(p,BLACK)?y(dst)==0:y(dst)==7);}
static void copyBoard(const U8* src,U8* out){for(int i=0;i<64;i++)out[i]=src[i];}
static int options(const U8* grid,int i,bool jump,int* out){
 if(!valid(i)||!grid[i])return 0;
 U8 p=grid[i];int n=0,side=(p>>1)&1,dist=jump?2:1;
 for(int dy=-1;dy<=1;dy+=2){
  if(!king(p)&&dy!=(side==BLACK?-1:1))continue;
  for(int dx=-1;dx<=1;dx+=2){
   int xx=x(i)+dx*dist,yy=y(i)+dy*dist;
   if(xx<0||xx>=8||yy<0||yy>=8)continue;
   int dest=yy*8+xx;if(grid[dest])continue;
   if(jump){int mid=(y(i)+dy)*8+x(i)+dx;U8 enemy=grid[mid];if(!enemy||own(enemy,side))continue;}
   out[n++]=dest;
  }
 }
 return n;
}
static bool canCapture(const U8* grid,int side){int ds[4];for(int i=0;i<64;i++)if(own(grid[i],side)&&options(grid,i,true,ds))return true;return false;}
static bool anyMove(const U8* grid,int side){int ds[4];for(int i=0;i<64;i++)if(own(grid[i],side)&&(options(grid,i,false,ds)||options(grid,i,true,ds)))return true;return false;}
static bool hop(U8* grid,int from,int to){
 U8 p=grid[from];grid[from]=0;grid[to]=p;
 if(absI(y(to)-y(from))==2)grid[(from+to)/2]=0;
 if(promotion(p,to)){grid[to]|=4;return true;}
 return false;
}
static void pushMove(Moves& all,const Move& m){if(all.count<MAX_MOVES)all.m[all.count++]=m;}
static void listChain(const U8* grid,int from,Move path,Moves& all){
 if(all.count>=MAX_MOVES)return;
 int ds[4],n=options(grid,from,true,ds);
 if(!n||path.n>=MAX_PATH){if(path.n>1)pushMove(all,path);return;}
 for(int j=0;j<n&&all.count<MAX_MOVES;j++){
  U8 next[64];copyBoard(grid,next);Move m=path;m.path[m.n++]=U8(ds[j]);
  if(hop(next,from,ds[j]))pushMove(all,m);else listChain(next,ds[j],m,all);
 }
}
static void legalTurns(const U8* grid,int side,Moves& all){
 all.count=0;bool capture=canCapture(grid,side);int ds[4];
 for(int i=0;i<64&&all.count<MAX_MOVES;i++){
  if(!own(grid[i],side))continue;
  Move m{};m.n=1;m.path[0]=U8(i);
  if(capture){listChain(grid,i,m,all);continue;}
  int n=options(grid,i,false,ds);for(int j=0;j<n;j++){m.n=2;m.path[1]=U8(ds[j]);pushMove(all,m);}
 }
}
static void applyTurn(U8* grid,const Move& m){for(int i=1;i<m.n;i++)hop(grid,m.path[i-1],m.path[i]);}
static int value(const U8* grid,int side){
 int result=0;
 for(int i=0;i<64;i++)if(grid[i]){
  int owner=(grid[i]>>1)&1;
  int worth=king(grid[i])?180:100+(owner==BLACK?7-y(i):y(i))*3;
  if(x(i)>=1&&x(i)<=6&&y(i)>=1&&y(i)<=6)worth+=5;
  result+=(owner==side?worth:-worth);
 }
 return result;
}
// Real deterministic computer player: legal compound turns only, never a scripted
// reply. Standard is greedy positional material, challenge and expert consider
// the opponent's legal full reply including forced multi-jumps.
static Move choose(const U8* grid,int side,bool lookAhead){
 Moves all;legalTurns(grid,side,all);Move best{};int bestScore=-20001;
 for(int i=0;i<all.count;i++){
  U8 next[64];copyBoard(grid,next);applyTurn(next,all.m[i]);
  int score=value(next,side);
  if(!anyMove(next,side^1))score=10000;
  else if(lookAhead){
   Moves replies;legalTurns(next,side^1,replies);score=20001;
   for(int j=0;j<replies.count;j++){
    U8 reply[64];copyBoard(next,reply);applyTurn(reply,replies.m[j]);
    int q=anyMove(reply,side)?value(reply,side):-10000;
    if(q<score)score=q;
   }
  }
  if(score>bestScore){bestScore=score;best=all.m[i];}
 }
 return best;
}
static U32 hashBoard(){
 U32 h=2166136261u;
 for(int i=0;i<64;i++)h=(h^board[i])*16777619u;
 return (h^U32(turn))*16777619u;
}
static void finish(int result,int why){phase=result;reason=why;chain=0;selected=-1;aiWait=0;cue=End;}
static int countSide(int side,bool crownsOnly=false){int n=0;for(int i=0;i<64;i++)if(own(board[i],side)&&(!crownsOnly||king(board[i])))n++;return n;}
static bool cpuTurn(){return mode!=3&&turn==WHITE;}
static void startTurn(int side){
 turn=side;selected=-1;chain=0;mustJump=canCapture(board,turn);ai.n=0;aiIndex=0;
 if(!anyMove(board,turn)){finish(turn==BLACK?WhiteWon:BlackWon,countSide(turn)?2:1);return;}
 U32 h=hashBoard();int seen=0;for(int i=0;i<historyN;i++)if(history[i]==h)seen++;
 if(seen>=2){finish(Draw,3);return;}
 if(historyN<192)history[historyN++]=h;
 if(quiet>=80||turns>=180){finish(Draw,4);return;}
 turnCapture=false;turnCrown=false;aiWait=cpuTurn()?8:0;
}
static void endTurn(){
 turns++;quiet=turnCapture||turnCrown?0:quiet+1;
 startTurn(turn^1);
}
static bool sourceLegal(int cell){
 if(!valid(cell)||!own(board[cell],turn)||phase)return false;
 if(chain&&cell!=selected)return false;
 int ds[4];return options(board,cell,chain||mustJump,ds)>0;
}
static bool targetLegal(int dst){
 if(!valid(dst)||selected<0||phase)return false;
 int ds[4],n=options(board,selected,chain||mustJump,ds);
 for(int i=0;i<n;i++)if(ds[i]==dst)return true;
 return false;
}
static void playHop(int from,int to){
 bool cap=absI(y(to)-y(from))==2;
 bool crowned=hop(board,from,to);lastFrom=from;lastTo=to;cursor=to;hopCount++;
 lastCrown=crowned;lastCapture=cap;
 if(cap){if(turn==BLACK)blackCaptures++;else whiteCaptures++;turnCapture=true;}
 if(crowned){if(turn==BLACK)blackCrowns++;else whiteCrowns++;turnCrown=true;cue=Crown;endTurn();return;}
 int ds[4];
 if(cap&&options(board,to,true,ds)){
  chain=1;selected=to;mustJump=1;cue=Chain;return;
 }
 cue=cap?Capture:Step;endTurn();
}
static void doPlayer(int edge){
 int at=cursor;
 if(edge&LEFT){if(x(at)>0)at--;}
 else if(edge&RIGHT){if(x(at)<7)at++;}
 else if(edge&UP){if(y(at)>0)at-=8;}
 else if(edge&DOWN){if(y(at)<7)at+=8;}
 cursor=at;
 if(edge&A){if(selected>=0&&!chain){selected=-1;cue=Cancel;}else if(chain)cue=Invalid;return;}
 if(!(edge&B))return;
 if(selected<0){if(sourceLegal(cursor)){selected=cursor;cue=Pick;}else cue=Invalid;return;}
 if(targetLegal(cursor)){playHop(selected,cursor);return;}
 cue=Invalid;
}
static void doCpu(){
 if(aiWait>0){aiWait--;return;}
 if(!ai.n){ai=choose(board,turn,mode!=1);aiIndex=1;if(ai.n<2){finish(BlackWon,2);return;}selected=ai.path[0];cursor=selected;aiWait=5;cue=Pick;return;}
 int from=ai.path[aiIndex-1],to=ai.path[aiIndex];
 if(!targetLegal(to)||selected!=from){finish(BlackWon,2);return;} // only possible if the internal board is corrupt
 aiIndex++;playHop(from,to);if(chain){aiWait=5;}
}
extern "C" {
void crown_begin(int how,int variant){
 mode=how>=0&&how<=3?how:1;seed=variant<0?0:variant%3;
 for(int i=0;i<64;i++)board[i]=0;
 phase=Active;turn=BLACK;cursor=56;selected=-1;chain=mustJump=turns=blackCaptures=whiteCaptures=quiet=reason=age=hopCount=cue=aiWait=aiIndex=lastCrown=lastCapture=blackCrowns=whiteCrowns=historyN=0;lastFrom=lastTo=-1;turnCapture=turnCrown=false;ai.n=0;
 if(mode==0){
  // Three original endgames with real legal alternatives; none is copied from
  // a commercial board or the source. Variant zero has a five-turn winning
  // line and a two-turn losing line with an actual compound capture.
  if(seed==0){board[21]=1;board[23]=1;board[39]=7;board[46]=7;cursor=46;}
  else if(seed==1){board[5]=7;board[19]=1;board[42]=3;board[51]=5;cursor=5;}
  else{board[21]=1;board[33]=7;board[37]=3;board[62]=5;cursor=33;}
 }else{
  for(int i=0;i<64;i++)if((x(i)+y(i))&1){if(y(i)<3)board[i]=piece(WHITE);else if(y(i)>4)board[i]=piece(BLACK);}
  cursor=40;
 }
 startTurn(BLACK);
}
void crown_end(){if(!phase)finish(Cut,5);}
int crown_step(int edge){
 if(phase)return phase;
 age++;
 if(cpuTurn())doCpu();else if(edge)doPlayer(edge&63);
 return phase;
}
int crown_get(int f){
 if(f>=32&&f<96)return board[f-32];
 if(f>=96&&f<160){int i=f-96;return (sourceLegal(i)?1:0)|(targetLegal(i)?2:0);}
 switch(f){
  case 0:return phase;case 1:return mode;case 2:return turn;case 3:return selected;case 4:return cursor;case 5:return chain;case 6:return mustJump;case 7:return turns;
  case 8:return blackCaptures;case 9:return whiteCaptures;case 10:return countSide(BLACK);case 11:return countSide(WHITE);case 12:return countSide(BLACK,true);case 13:return countSide(WHITE,true);
  case 14:return reason;case 15:return lastFrom;case 16:return lastTo;case 17:return age;case 18:return aiWait;case 19:return cue;case 20:return hopCount;
  case 21:return 100+blackCaptures*30+blackCrowns*15+countSide(BLACK)*2;case 22:return quiet;case 23:return seed;case 24:return lastCrown;case 25:return lastCapture;case 26:return blackCrowns;case 27:return whiteCrowns;
  default:return 0;
 }
}
}

#ifdef __wasm__
// Freestanding compiler support: no system libraries, allocation, or I/O.
extern "C" void* memcpy(void* to,const void* from,decltype(sizeof(0)) n){
 auto* d=static_cast<unsigned char*>(to);const auto* s=static_cast<const unsigned char*>(from);
 for(decltype(sizeof(0)) i=0;i<n;i++)d[i]=s[i];return to;
}
extern "C" void* memset(void* to,int v,decltype(sizeof(0)) n){
 auto* d=static_cast<unsigned char*>(to);for(decltype(sizeof(0)) i=0;i<n;i++)d[i]=static_cast<unsigned char>(v);return to;
}
#endif
