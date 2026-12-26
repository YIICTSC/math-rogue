/* Original Learning Rogue paper-folding circle puzzle (independent implementation).
   Public mechanical ideas only; no upstream code, imagery, music or ROM. */
enum{L=1,R=2,U=4,D=8,A=16,B=32,N=16,PACK=12};
enum {PHASE,LEVEL,TRIAL,AGE,CURSOR,COUNT,CAPACITY,BUDGET,MOVES,REMAINING,TARGET,GOALCHAIN,GOALFOLDS,FINISH,GOALHELD,GOALSWAPS,GOALWRAPS,PARK,SOURCE,DRAW,NEXT,NEXT2,PACKETS,PLACED,HELDPLACED,REMOVED,SWAPS,LASTCHAIN,MAXCHAIN,CRAFTED,FOLDS,WRAPS,SCORE,STARS,REASON,EVENT,INVALID,PREVIEW,PREVIEWRANK,PREVIEWWRAPS,QUALIFIED,CLEARREADY};
typedef struct{int n,deckn,park,cap,budget,target,chain,folds,finish,held,swap,wrap;int ring[N],deck[PACK];} Course;
static const Course courses[9]={
 {5,8,-1,7,5,3,2,2,3,0,0,0,{2,1,1,2,5},{0,3,1,0,4,2,0,3}},
 {7,9,-1,8,8,4,3,3,4,1,0,0,{3,2,1,5,2,3,6},{1,0,2,1,0,4,3,0,2}},
 {7,8,5,9,7,4,3,3,3,1,0,1,{1,2,3,6,3,2,1},{0,3,0,2,4,1,0,3}},
 {10,11,-1,11,11,4,2,4,5,1,1,0,{2,1,5,2,6,3,2,2,3,4},{1,0,0,3,0,1,2,4,0,3,2}},
 {9,10,-1,10,9,5,4,4,3,1,0,0,{4,3,2,1,5,2,3,4,6},{1,0,2,0,3,1,4,0,2,3}},
 {10,10,-1,11,9,5,2,4,3,1,0,0,{2,1,1,2,0,4,3,3,4,6},{0,5,1,0,3,2,4,0,5,2}},
 {9,9,1,10,8,5,4,4,3,1,1,0,{4,3,2,1,5,2,3,4,6},{0,2,0,1,3,4,0,2,5}},
 {14,12,2,15,11,7,5,7,4,1,1,0,{5,4,3,2,7,3,4,5,6,2,1,1,2,6},{0,0,1,2,3,0,4,1,5,0,6,2}},
 {7,9,-1,8,8,4,3,3,4,1,0,0,{3,2,1,5,2,3,6},{1,0,2,1,0,4,3,0,2}}
};
static int f[42],ring[N],deck[PACK];
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int mod(int v,int n){return n?((v%n)+n)%n:0;}
typedef struct{int n,i,chain,crafted,wraps,score;} Fold;
static Fold fold(int*r,int n,int i){
 Fold v={n,i,0,0,0,0};
 while(v.n>=3){
  n=v.n;i=v.i;
  const int l=mod(i-1,n),rr=(i+1)%n,pair=r[l],middle=r[i];
  /* A ribbon starts a fold from two equal positive patterns.
     After the first fold, both flanks must exactly match the newly formed rank. */
  if(pair<1||pair>=7||r[rr]!=pair||(middle!=0&&middle!=pair))break;
  const int next=pair+1;if(l>i||rr<i)v.wraps++;
  int w=0,newi=0,tmp[N];
  for(int j=0;j<n;j++){if(j==l||j==rr)continue;if(j==i){newi=w;tmp[w++]=next;}else tmp[w++]=r[j];}
  for(int j=0;j<w;j++)r[j]=tmp[j];
  for(int j=w;j<N;j++)r[j]=-1;
  v.n=w;v.i=newi;v.chain++;v.crafted=max(v.crafted,next);v.score+=next*40+15*(v.chain-1);
 }
 return v;
}
static void insert(int *r,int n,int i,int token){for(int j=n;j>i;j--)r[j]=r[j-1];r[i]=token;}
static int ready(void){
 return f[CRAFTED]>=f[TARGET]&&f[MAXCHAIN]>=f[GOALCHAIN]&&f[FOLDS]>=f[GOALFOLDS]&&f[COUNT]<=f[FINISH]&&
 f[HELDPLACED]>=f[GOALHELD]&&f[SWAPS]>=f[GOALSWAPS]&&f[WRAPS]>=f[GOALWRAPS];
}
static void inspect(void){
 f[REMAINING]=max(0,f[BUDGET]-f[MOVES]);
 f[NEXT]=f[DRAW]<f[PACKETS]?deck[f[DRAW]]:-1;
 f[NEXT2]=f[DRAW]+1<f[PACKETS]?deck[f[DRAW]+1]:-1;
 f[CLEARREADY]=ready();f[PREVIEW]=f[PREVIEWRANK]=f[PREVIEWWRAPS]=0;
 if(f[PHASE]==0&&f[COUNT]<N&&(f[SOURCE]?f[PARK]:f[NEXT])==0){
  int copy[N];for(int j=0;j<N;j++)copy[j]=ring[j];
  insert(copy,f[COUNT],f[CURSOR],0);
  const Fold v=fold(copy,f[COUNT]+1,f[CURSOR]);f[PREVIEW]=v.chain;f[PREVIEWRANK]=v.crafted;f[PREVIEWWRAPS]=v.wraps;
 }
}
void ring_begin(int stage,int trial){
 for(int j=0;j<42;j++)f[j]=0;
 stage=min(7,max(0,stage));const Course*c=&courses[trial?8:stage];
 f[LEVEL]=stage;f[TRIAL]=!!trial;f[COUNT]=c->n;f[CAPACITY]=c->cap;f[BUDGET]=c->budget;f[TARGET]=c->target;f[GOALCHAIN]=c->chain;f[GOALFOLDS]=c->folds;f[FINISH]=c->finish;f[GOALHELD]=c->held;f[GOALSWAPS]=c->swap;f[GOALWRAPS]=c->wrap;f[PARK]=c->park;f[PACKETS]=c->deckn;
 for(int j=0;j<N;j++)ring[j]=j<c->n?c->ring[j]:-1;
 for(int j=0;j<PACK;j++)deck[j]=j<c->deckn?c->deck[j]:-1;
 inspect();
}
int ring_tick(int edge){
 if(f[PHASE]||!(edge&63))return f[PHASE];
 edge&=63;f[AGE]=min(10000000,f[AGE]+1);f[EVENT]=0;
 if(edge&L){f[CURSOR]=mod(f[CURSOR]-1,f[COUNT]);inspect();return 0;}
 if(edge&R){f[CURSOR]=mod(f[CURSOR]+1,f[COUNT]);inspect();return 0;}
 if(edge&(U|D)){f[SOURCE]=f[PARK]>=0?1-f[SOURCE]:0;if(f[PARK]>=0)f[EVENT]=5;inspect();return 0;}
 if(edge&B){
  if(!f[COUNT]||f[PARK]==ring[f[CURSOR]]){f[INVALID]++;f[EVENT]=6;inspect();return 0;}
  const int old=ring[f[CURSOR]];
  if(f[PARK]<0){
   for(int j=f[CURSOR];j+1<f[COUNT];j++)ring[j]=ring[j+1];
   ring[--f[COUNT]]=-1;f[CURSOR]=mod(f[CURSOR],f[COUNT]);f[REMOVED]++;f[EVENT]=3;
  }else{ring[f[CURSOR]]=f[PARK];f[SWAPS]++;f[EVENT]=4;}
  f[PARK]=old;f[MOVES]++;f[LASTCHAIN]=0;
 }else if(edge&A){
  const int token=f[SOURCE]?f[PARK]:(f[DRAW]<f[PACKETS]?deck[f[DRAW]]:-1);
  if(token<0||f[COUNT]>=N){f[INVALID]++;f[EVENT]=6;inspect();return 0;}
  if(f[SOURCE]){f[HELDPLACED]++;f[PARK]=-1;f[SOURCE]=0;}else f[DRAW]++;
  insert(ring,f[COUNT],f[CURSOR],token);f[COUNT]++;f[MOVES]++;f[PLACED]++;f[SCORE]+=10;f[LASTCHAIN]=0;f[EVENT]=1;
  if(token==0){
   const Fold v=fold(ring,f[COUNT],f[CURSOR]);f[COUNT]=v.n;f[CURSOR]=v.i;f[LASTCHAIN]=v.chain;f[MAXCHAIN]=max(f[MAXCHAIN],v.chain);f[CRAFTED]=max(f[CRAFTED],v.crafted);f[FOLDS]+=v.chain;f[WRAPS]+=v.wraps;f[SCORE]+=v.score;if(v.chain)f[EVENT]=2;
  }
 }else {inspect();return 0;}
 f[QUALIFIED]=1;
 if(f[COUNT]>f[CAPACITY]){f[PHASE]=2;f[REASON]=1;f[EVENT]=8;}
 else if(ready()){f[PHASE]=1;f[STARS]=f[MOVES]*3<=f[BUDGET]*2?3:f[MOVES]<f[BUDGET]?2:1;f[SCORE]+=100+(f[BUDGET]-f[MOVES])*15;f[EVENT]=7;}
 else if(f[MOVES]>=f[BUDGET]){f[PHASE]=2;f[REASON]=2;f[EVENT]=8;}
 inspect();return f[PHASE];
}
int ring_get(int i){if(i>=0&&i<42)return f[i];if(i>=64&&i<80)return ring[i-64];if(i>=80&&i<92)return deck[i-80];return -1;}
