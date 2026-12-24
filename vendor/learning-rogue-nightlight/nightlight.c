/* Learning Rogue: independent assembly of a solvable fixed-cross light puzzle. */
#include <stdint.h>
#ifndef __wasm__
#include <stdio.h>
#endif
static uint32_t lights,initial,cross[25],rng,seed;
static int stage,untimed,phase,cursor,moves,budget,needed,preview,score,reason,actions;
static const int fallback[]={52,16777412,16782339,21041312,26280070,277577,6327652,3875091};
static int count(uint32_t x){int n=0;while(x){x&=x-1;n++;}return n;}
static uint32_t next(void){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;}
static uint32_t transform(uint32_t mask){uint32_t out=0;for(int i=0;i<25;i++)if(mask&(1u<<i))out^=cross[i];return out;}
static int minimum(uint32_t b){
 int best=26;
 /* Enumerate only the 32 top-row choices. All lower-row presses are
    forced by the still-lit row above, leaving the final check exact. */
 for(uint32_t top=0;top<32;top++){
  uint32_t state=b^transform(top),press=top;
  for(int y=1;y<5;y++){
   uint32_t row=((state>>((y-1)*5))&31u)<<(y*5);
   state^=transform(row);press|=row;
  }
  if(!state){int n=count(press);if(n<best)best=n;}
 }
 return best;
}
void nightlight_begin(int level,int trial,int hostUntimed,int serial){
 stage=trial?8:level>=0&&level<8?level:0;
 untimed=!!hostUntimed;seed=trial?160u:(serial>0?(uint32_t)serial:1u);
 for(int n=0;n<25;n++){
  uint32_t m=1u<<n;
  if(n%5)m|=1u<<(n-1);
  if(n%5<4)m|=1u<<(n+1);
  if(n>=5)m|=1u<<(n-5);
  if(n<20)m|=1u<<(n+5);
  cross[n]=m;
 }
 needed=stage==8?3:stage+3;
 const int extra[]={3,3,3,2,2,2,1,0,2};
 budget=needed+extra[stage];
 rng=(seed*0x9e3779b9u)^((uint32_t)(stage+1)*0x85ebca6bu);if(!rng)rng=1;
 lights=0;
 for(int tries=0;tries<256;tries++){
  uint32_t presses=0;while(count(presses)<needed)presses|=1u<<(next()%25u);
  uint32_t candidate=transform(presses);
  if(candidate&&minimum(candidate)==needed){lights=candidate;break;}
 }
 if(!lights)lights=transform((uint32_t)fallback[needed-3]);
 initial=lights;cursor=12;phase=moves=preview=score=reason=actions=0;
}
int nightlight_step(int edge){
 if(phase)return phase;
 if(edge==16){
  lights^=cross[cursor];moves++;actions++;
  if(!lights){phase=1;score=300-8*moves+3*(budget-moves);if(score<10)score=10;}
  else if(moves>=budget){phase=2;reason=1;}
 }else if(edge==32){preview^=1;actions++;}
 else{
  int old=cursor;
  if(edge==1&&cursor%5)cursor--;
  else if(edge==2&&cursor%5<4)cursor++;
  else if(edge==4&&cursor>=5)cursor-=5;
  else if(edge==8&&cursor<20)cursor+=5;
  if(cursor!=old)actions++;
 }
 return phase;
}
int nightlight_get(int key){
 switch(key){
 case 0:return phase;case 1:return cursor;case 2:return (int)lights;case 3:return count(lights);
 case 4:return moves;case 5:return budget;case 6:return budget-moves;
 case 7:return needed;case 8:return preview;case 9:return score;case 10:return -1;
 case 11:return untimed;case 12:return stage;case 13:return reason;case 14:return actions;
 case 15:return (int)seed;case 16:return (int)initial;case 17:return (int)cross[cursor];
 default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int k=0;k<18;k++)printf("%d%c",nightlight_get(k),k==17?'\n':',');}
int main(void){int op,a,b,c,d;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d%d",&a,&b,&c,&d)!=4)return 2;nightlight_begin(a,b,c,d);}else if(op==1){if(scanf("%d",&a)!=1)return 2;nightlight_step(a);}else return 2;emit();}return 0;}
#endif
