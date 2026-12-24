#include "boards.hpp"
#if defined(__wasm__)
// The freestanding WASM compiler may lower fixed-array initialization to copies.
// Local byte loops keep the module import-free without a libc dependency.
extern "C" __attribute__((noinline)) void* memcpy(void* dst,const void* src,__SIZE_TYPE__ n){auto* d=static_cast<volatile unsigned char*>(dst);auto* s=static_cast<const volatile unsigned char*>(src);for(__SIZE_TYPE__ i=0;i<n;i++)d[i]=s[i];return dst;}
extern "C" __attribute__((noinline)) void* memset(void* dst,int v,__SIZE_TYPE__ n){auto* d=static_cast<volatile unsigned char*>(dst);for(__SIZE_TYPE__ i=0;i<n;i++)d[i]=static_cast<unsigned char>(v);return dst;}
#endif
namespace {
constexpr int N=16, MAX_RANK=15, SHORT_FRAMES=18*30;
int tiles[N],phase,level,age,target,moves,spawn,last,mergeMask,event,left,help,index,lastSpawn;
unsigned seed,rng;
unsigned step(unsigned n){n^=n<<13;n^=n>>17;n^=n<<5;return n?n:1u;}
int merge(int a,int b){if(!a||!b)return 0;if(a+b==3&&a!=b)return 3;if(a>=3&&a==b&&a<MAX_RANK)return a+1;return 0;}
int at(int d,int lane,int i){if(d==1)return lane*4+i;if(d==2)return lane*4+3-i;if(d==4)return i*4+lane;return (3-i)*4+lane;}
void shuffle(int* q,int count,unsigned r){for(int i=count-1;i>0;--i){r=step(r);int j=int(r%unsigned(i+1)),x=q[i];q[i]=q[j];q[j]=x;}}
int nextTile(unsigned s,int i){int q[12]={1,1,1,1,2,2,2,2,3,3,3,3};shuffle(q,12,step(s+unsigned(i/12+1)*2654435761u));return q[i%12];}
int maximum(){int m=0;for(int a:tiles)if(a>m)m=a;return m;}
int score(){int total=0;for(int r:tiles)if(r>=3){int p=1;for(int j=0;j<r-2;++j)p*=3;total+=p;}return total>9999999?9999999:total;}
int empties(){int n=0;for(int a:tiles)n+=!a;return n;}
bool legal(int d){for(int lane=0;lane<4;++lane)for(int i=0;i<3;++i){int a=tiles[at(d,lane,i)],b=tiles[at(d,lane,i+1)];if((!a&&b)||merge(a,b))return true;}return false;}
int legalMask(){int mask=0;for(int d=1;d<=8;d*=2)if(legal(d))mask|=d;return mask;}
void endless(unsigned runSeed){seed=runSeed?runSeed:1502027u;target=0;int pos[N];for(int i=0;i<N;i++){pos[i]=i;tiles[i]=0;}shuffle(pos,N,step(seed^0xa53125f1u));for(int i=0;i<9;i++)tiles[pos[i]]=nextTile(seed^0xa617d5c3u,i);}
}
extern "C" {
void tm_begin(int selected,int shortMode,int timed,unsigned runSeed){
 level=shortMode?9:(selected<0?0:selected>8?8:selected);
 if(level==8)endless(runSeed);else{const auto& b=chambers[level==9?8:level];seed=b.seed;target=b.target;for(int i=0;i<N;i++)tiles[i]=b.board[i];}
 rng=step(seed);phase=age=moves=mergeMask=event=help=index=last=lastSpawn=0;spawn=-1;left=shortMode&&timed?SHORT_FRAMES:-1;
}
int tm_press(int bit){
 if(phase)return phase;
 if(bit==16){help=!help;event=3;return phase;}if(bit==32){help=0;event=4;return phase;}
 if(bit!=1&&bit!=2&&bit!=4&&bit!=8)return phase;
 int edges[4],count=0;mergeMask=0;last=0;spawn=-1;lastSpawn=0;
 for(int lane=0;lane<4;lane++){
  bool changed=false;
  for(int i=0;i<3;i++){int a=at(bit,lane,i),b=at(bit,lane,i+1),v=merge(tiles[a],tiles[b]);
   if(v){tiles[a]=v;tiles[b]=0;mergeMask|=1<<a;changed=true;}
   else if(!tiles[a]&&tiles[b]){tiles[a]=tiles[b];tiles[b]=0;changed=true;}}
  if(changed&&tiles[at(bit,lane,3)]==0)edges[count++]=at(bit,lane,3);
 }
 if(!count){event=2;return phase;}
 rng=step(rng);spawn=edges[rng%unsigned(count)];lastSpawn=nextTile(seed,index++);tiles[spawn]=lastSpawn;last=bit;++moves;event=1;
 if(target>0&&maximum()>=target)phase=1;else if(!legalMask())phase=2;
 return phase;
}
int tm_clock(){if(phase)return phase;if(age<0x7fffffff)++age;if(left>0&&--left==0)phase=3;return phase;}
int tm_cut(){if(!phase)phase=3;return phase;}
int tm_get(int k){
 switch(k){
 case 0:return phase;case 1:return level;case 2:return age;case 3:return target;case 4:return maximum();case 5:return moves;case 6:return score();
 case 7:return nextTile(seed,index);case 8:return spawn;case 9:return last;case 10:return mergeMask;case 11:return event;case 12:return left;
 case 13:return help;case 14:return legalMask();case 15:return index;case 16:return int(rng);case 17:return int(seed);case 18:return empties();case 19:return lastSpawn;
 default: return k>=32&&k<48?tiles[k-32]:0;}
}
}
