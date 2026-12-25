/* Independently authored fictional form-changing courier. No upstream gameplay code, levels or media. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define MAXW 64
#define MAXOBJ 8
typedef struct {int x,form,y;} Object;
typedef struct {int width,gc,ic;int floor[MAXW];Object gate[MAXOBJ],item[MAXOBJ];} Course;
static const Course levels[9]={
 {30,3,3,{0,0,0,0,0,0,0,0,0,2,2,2,2,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,0},{{5,0,0},{11,1,0},{25,2,0}},{{3,0,0},{10,1,2},{24,2,0}}},
 {32,3,3,{0,0,0,0,2,2,2,2,2,0,0,0,0,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,0,0,0},{{6,1,0},{13,0,0},{25,2,0}},{{7,1,2},{15,0,0},{27,2,0}}},
 {34,3,3,{0,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,2,2,2,2,0,0,0,0,0,0,0,0,0,0,0,0,0},{{13,2,0},{19,1,0},{28,0,0}},{{12,2,0},{18,1,2},{30,0,0}}},
 {37,4,4,{0,0,0,0,0,0,0,2,2,2,2,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,0,2,2,2,2,2,0,0,0,0,0},{{9,1,0},{22,2,0},{24,0,0},{29,1,0}},{{8,1,2},{21,2,0},{23,0,0},{28,1,2}}},
 {39,4,4,{0,0,0,0,0,1,1,1,2,2,2,2,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0},{{4,0,0},{10,1,0},{24,2,0},{34,0,0}},{{3,0,0},{9,1,2},{23,2,0},{35,0,0}}},
 {42,4,4,{0,0,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,2,2,2,2,0,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,0,0,0},{{14,2,0},{20,1,0},{25,0,0},{36,2,0}},{{13,2,0},{19,1,2},{24,0,0},{35,2,0}}},
 {47,5,5,{0,0,0,0,0,2,2,2,2,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,2,2,2,2,2,0,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,0,0,0},{{7,1,0},{19,2,0},{20,0,0},{24,1,0},{40,2,0}},{{6,1,2},{18,2,0},{21,0,0},{23,1,2},{42,2,0}}},
 {54,7,7,{0,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,2,2,2,2,2,0,0,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,2,2,2,2,0,0,0,0,0,0,0,0,0,0,0,0},{{13,2,0},{15,0,0},{19,1,0},{34,2,0},{36,0,0},{40,1,0},{48,0,0}},{{12,2,0},{14,0,0},{18,1,2},{33,2,0},{35,0,0},{39,1,2},{49,0,0}}},
 {28,3,3,{0,0,0,0,0,0,0,0,2,2,2,2,0,0,0,-9,-9,-9,-9,-9,0,0,0,0,0,0,0,0},{{5,0,0},{11,1,0},{22,2,0}},{{3,0,0},{9,1,2},{23,2,0}}},
};
enum { LIVE,CLEAR,LOSS };
static const Course *board;
static int stage,phase,x,y,vy,ground,glide,form,itemMask,gateMask,untimed,ticks,score,moves,jumps,changes,blocked,wrongItems,glideTicks;
static int bits(int n){int r=0;while(n){r+=n&1;n>>=1;}return r;}
static int min(int a,int b){return a<b?a:b;}static int max(int a,int b){return a>b?a:b;}
void triform_begin(int which,int trial,int hostUntimed){
 stage=trial?8:(which>=0&&which<8?which:0);board=&levels[stage];untimed=!!hostUntimed;
 phase=y=vy=glide=form=itemMask=gateMask=ticks=score=moves=jumps=changes=blocked=wrongItems=glideTicks=0;x=1;ground=1;
}
/* Original 3-form tile physics. Small roller jump, spring's higher rise,
   and sail's longer low-altitude glide are genuinely different. Switching
   shape in the air never refreshes a spent jump or glide. */
int triform_tick(int m){
 if(phase)return phase;
 ticks++;
 if(m&32){form=(form+1)%3;changes++;}
 if(ground&&(m&(16|4))){vy=form==1?2:1;glide=form==2?4:0;ground=0;jumps++;}
 if(!ground){
  if(m&8){glide=0;vy=min(vy,-1);}
  int old=y;
  if(form==2&&vy<0&&glide>0){glide--;glideTicks++;}
  else{y+=vy;vy=max(-3,vy-1);}
  int h=board->floor[x];
  if(h>=0&&y<=h&&old>=h&&vy<=0){y=h;vy=0;ground=1;glide=0;}
 }
 int d=(m&1)&&!(m&2)?-1:(m&2)&&!(m&1)?1:0,q=x+d;
 if(d&&q>=0&&q<board->width){
  int can=board->floor[q]<=y,hit=-1;
  for(int j=0;j<board->gc;j++)if(board->gate[j].x==q){
   hit=j;int f=board->gate[j].form;
   if(f!=form||(f==0&&(!ground||y!=board->floor[q])))can=0;
  }
  if(can){
   x=q;moves++;if(hit>=0)gateMask|=1<<hit;
   int h=board->floor[x];
   if(ground&&h<y){ground=0;vy=-1;}
   else if(!ground&&h>=0&&y==h&&vy<=0){ground=1;vy=0;glide=0;}
  }else blocked++;
 }
 for(int j=0;j<board->ic;j++){
  const Object *it=&board->item[j];if((itemMask&(1<<j))||it->x!=x||it->y!=y)continue;
  if(it->form==form)itemMask|=1<<j;else wrongItems++;
 }
 if(y<-2){phase=LOSS;return phase;}
 if(x==board->width-2&&ground&&itemMask==(1<<board->ic)-1&&gateMask==(1<<board->gc)-1){
  phase=CLEAR;score=max(1,300+50*bits(itemMask)+30*bits(gateMask)-moves-jumps*3-changes*2);
 }
 return phase;
}
int triform_get(int i){
 if(i>=32&&i<32+MAXW)return i-32<board->width?board->floor[i-32]:-9;
 if(i>=96&&i<96+MAXW){
  int p=i-96;for(int j=0;j<board->gc;j++)if(board->gate[j].x==p)return 1+board->gate[j].form+((gateMask>>j)&1)*3;
  return 0;
 }
 if(i>=160&&i<160+MAXW){
  int p=i-160;for(int j=0;j<board->ic;j++)if(board->item[j].x==p&&!(itemMask&(1<<j)))return 1+board->item[j].form;
  return 0;
 }
 switch(i){
 case 0:return phase;case 1:return x;case 2:return y;case 3:return vy;case 4:return ground;case 5:return glide;case 6:return form;
 case 7:return bits(itemMask);case 8:return board->ic;case 9:return bits(gateMask);case 10:return board->gc;case 11:return board->width;case 12:return score;
 case 13:return -1;case 14:return untimed;case 15:return stage;case 16:return phase==LOSS?1:0;case 17:return ticks;case 18:return moves;case 19:return jumps;
 case 20:return changes;case 21:return blocked;case 22:return wrongItems;case 23:return glideTicks;case 24:return itemMask;case 25:return gateMask;default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<224;i++)printf("%d%c",triform_get(i),i==223?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;triform_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;triform_tick(a);}else return 2;emit();}return 0;}
#endif
