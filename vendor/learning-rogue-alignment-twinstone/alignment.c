/* Independently authored Learning Rogue twin-crystal inventory sorter.
   Only factual mechanics from the pinned Alignment README were consulted. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define COLS 4
#define CAP 5
#define SCRIPT 80
#define LIVE 0
#define CLEAR 1
#define LOSS 2
typedef struct {int len;int kind[CAP];} Stack;
typedef struct {int lane[2];int kind[2];} Pair;
static Stack racks[COLS];
static Pair pairs[SCRIPT];
static int level,trial,untimed,phase,ticks,cursor,period,fall,health,goal,matched,score,wave,swaps,overflows,clearMask,spillMask,lastSwap,dropCount;
static unsigned int rng;
static unsigned int next_rand(void){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;}
static int randn(int n){return (int)(next_rand()%(unsigned int)n);}
static int top(const Stack *s){return s->len?s->kind[s->len-1]:0;}
static void swap_stack(Stack *a,Stack *b){Stack t=*a;*a=*b;*b=t;}
static void blank(Stack *s){s->len=0;for(int i=0;i<CAP;i++)s->kind[i]=0;}
static int feed(Stack *s,int c){if(top(s)==c){s->kind[--s->len]=0;return 1;}if(s->len==CAP){blank(s);return -1;}s->kind[s->len++]=c;return 0;}
static int boundary(int stage,int w){return (w+stage*2)%3;}
static int use_swap(int w){return w%3!=2;}
static Pair current_pair(void){
 if(wave<SCRIPT)return pairs[wave];
 /* After the authored batch, independent deterministic fallback pairs are
    derived only from level + wave, never from the player's board. */
 unsigned int a=(unsigned int)(wave+1)*2654435761u+(unsigned int)(level+17)*2246822519u;
 a^=a>>15;a*=3266489917u;a^=a>>16;
 Pair p={{(int)(a%4u),0},{1+(int)((a>>8)%4u),1+(int)((a>>16)%4u)}};
 p.lane[1]=(p.lane[0]+1+(int)((a>>24)%3u))%4;return p;
}
static void prepare(void){
 Stack plan[COLS];
 rng=0x5a17e49bu+(unsigned int)(level+1)*0x9e3779b9u;
 for(int c=0;c<COLS;c++){
  blank(&racks[c]);int h=trial?4:2+(level%2);
  for(int k=0;k<h-1;k++)racks[c].kind[k]=1+randn(4);
  racks[c].kind[h-1]=1+(c+level)%4;racks[c].len=h;plan[c]=racks[c];
 }
 /* The authored pair stream is generated once from an independent planning
    rack. It never inspects or adapts to the real player's mistakes. */
 for(int w=0;w<SCRIPT;w++){
  if(use_swap(w)){int b=boundary(level,w);swap_stack(&plan[b],&plan[b+1]);}
  Pair p;
  if(w==0){p.lane[0]=boundary(level,w);p.lane[1]=p.lane[0]+1;}
  else{p.lane[0]=randn(4);p.lane[1]=(p.lane[0]+1+randn(3))%4;}
  for(int i=0;i<2;i++){
   Stack *s=&plan[p.lane[i]];int prev=top(s);
   int agree=prev&&(w==0||s->len>=4||((w+2*i+level)%4)!=1);
   int g=agree?prev:1+randn(4);
   if(!agree&&g==prev)g=g%4+1;
   p.kind[i]=g;
  }
  for(int i=0;i<2;i++)(void)feed(&plan[p.lane[i]],p.kind[i]);
  pairs[w]=p;
 }
}
void alignment_begin(int stage,int shortTrial,int hostUntimed){
 trial=!!shortTrial;level=trial?8:(stage>=0&&stage<8?stage:0);untimed=!!hostUntimed;
 phase=ticks=cursor=fall=matched=score=wave=swaps=overflows=clearMask=spillMask=dropCount=0;
 lastSwap=-1;health=3;goal=trial?6:8+level*2;period=trial?16:18-level;
 prepare();
}
static int land(void){
 Pair p=current_pair();clearMask=spillMask=0;
 /* Both destinations are distinct; apply the pair together, then decide
    terminal state after both contact results have been assessed. */
 for(int i=0;i<2;i++){
  int lane=p.lane[i],result=feed(&racks[lane],p.kind[i]);
  if(result>0){matched++;clearMask|=1<<lane;}
  else if(result<0){health--;overflows++;spillMask|=1<<lane;}
 }
 if(health<0)health=0;
 wave++;fall=0;score=matched*100;
 if(!health){phase=LOSS;return phase;}
 if(matched>=goal){phase=CLEAR;score+=health*60+(wave<40?200-wave*5:0);}
 return phase;
}
int alignment_tick(int mask){
 if(phase)return phase;
 ticks++;
 if((mask&1)&&!(mask&2)&&cursor>0)cursor--;
 if((mask&2)&&!(mask&1)&&cursor<COLS-2)cursor++;
 if(mask&(16|4)){swap_stack(&racks[cursor],&racks[cursor+1]);swaps++;lastSwap=cursor;}
 if(mask&(32|8)){dropCount++;return land();}
 fall++;if(fall>=period)return land();
 return phase;
}
int alignment_get(int i){
 if(i>=32&&i<52){int c=(i-32)/CAP,k=(i-32)%CAP;return racks[c].kind[k];}
 if(i>=52&&i<56)return racks[i-52].len;
 Pair p=current_pair();
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return cursor;case 3:return fall;case 4:return period;
 case 5:return health;case 6:return goal;case 7:return matched;case 8:return score;case 9:return wave;
 case 10:return swaps;case 11:return overflows;case 12:return clearMask;case 13:return spillMask;case 14:return lastSwap;
 case 15:return level;case 16:return trial;case 17:return untimed;case 18:return -1;case 19:return phase==LOSS?1:0;
 case 20:return p.lane[0];case 21:return p.lane[1];case 22:return p.kind[0];case 23:return p.kind[1];
 case 24:return dropCount;default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<56;i++)printf("%d%c",alignment_get(i),i==55?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;alignment_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;alignment_tick(a);}else return 2;emit();}return 0;}
#endif
