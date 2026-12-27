/* Original school folding exhibition. No external code or media. */
#include <stdint.h>
#ifdef __wasm__
#include <stddef.h>
void *memset(void *dst,int val,size_t n){unsigned char *d=dst;for(size_t i=0;i<n;i++)d[i]=(unsigned char)val;return dst;}
#endif
enum{W=13,H=7,HOME_X=1,HOME_Y=3,L=1,R=2,U=4,D=8,A=16,B=32,LIMIT=650};
typedef struct{int ar,br,fold1,fold2,swy,farY,obsX,obsY,extraX,extraY,duration,budget;} Layout;
/* The two barriers and authored interior exhibit baffles differ by profile.
 * The permanent left refuge is connected; every barrier completely closes. */
static const Layout layouts[8]={
 {3,3,28,28,5,3,6,2,6,4,90,74},
 {2,4,22,52,1,4,6,3,10,2,94,79},
 {5,1,42,14,5,1,7,3,5,2,94,80},
 {1,5,38,50,1,5,5,3,7,2,98,82},
 {4,2,52,22,5,2,7,4,10,4,96,84},
 {2,5,14,42,1,3,6,4,7,3,98,86},
 {5,2,50,38,5,4,5,4,6,3,100,88},
 {4,1,26,22,1,2,6,2,7,4,102,90}
};
static int phase,ticks,level,trial,untimed,px,py,safeX,safeY,timer,duration,used,found,lastmark,seals,spent,moves,budget,started,blocked,forced,reason,event,hint,activated;
static int fixed[H],fold[H],sx[3],sy[3],sampleY[2]; /* two marked panels */
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int count(int n){int t=0;for(;n;n>>=1)t+=n&1;return t;}
static int pass(int x,int y){return x>=0&&x<W&&y>=0&&y<H&&!((fixed[y]|(timer?0:fold[y]))&(1<<x));}
static void build(int st,int sh){
 const Layout q=layouts[st];
 for(int y=0;y<H;y++){
  fixed[y]=y==0||y==H-1?(1<<W)-1:1|(1<<(W-1));fold[y]=0;
  if(y>0&&y<H-1){
   if(q.fold1&(1<<y))fold[y]|=1<<4;else fixed[y]|=1<<4;
   if(q.fold2&(1<<y))fold[y]|=1<<8;else fixed[y]|=1<<8;
  }
 }
 fixed[q.obsY]|=1<<q.obsX;if(!sh)fixed[q.extraY]|=1<<q.extraX;
 sx[0]=3;sy[0]=3;sx[1]=2;sy[1]=q.swy;sx[2]=10;sy[2]=q.farY;
 /* If a baffle lies on a switch, leave the switch corridor clear. */
 for(int i=0;i<3;i++)fixed[sy[i]]&=~(1<<sx[i]);
 sampleY[0]=q.ar;sampleY[1]=q.br;duration=q.duration-(sh?0:5);budget=q.budget+(sh?0:12);
}
void fold_begin(int st,int sh,int no_deadline){
 level=max(0,min(7,st));trial=!!sh;untimed=!!no_deadline;
 phase=ticks=timer=used=found=lastmark=spent=moves=started=blocked=forced=reason=event=hint=activated=0;
 px=safeX=HOME_X;py=safeY=HOME_Y;seals=trial?2:3;build(level,trial);
}
static void lose(int why){phase=2;reason=why;event=9;}
static void restore_walls(void){
 if(px>=4){ /* all cells east of the first permanently closed barrier are cut off */
  px=safeX;py=safeY;++forced;--seals;
  if(lastmark){found&=~lastmark;lastmark=(found&1)?1:(found&2)?2:0;}
  event=4;if(!seals)lose(1);
 }else event=6;
 if(!phase&&found!=3&&(used&3)==3)lose(2); /* remaining eastern switch is not accessible while shut */
}
int fold_tick(int mask){
 if(phase)return phase;
 ++ticks;event=0;activated=0;
 if(trial&&!untimed&&ticks>=LIMIT){phase=3;reason=4;event=11;return phase;}
 mask&=63;switch(mask){
 case L:case R:case U:case D:{
  int x=px+(mask==R)-(mask==L),y=py+(mask==D)-(mask==U);++spent;
  if(!pass(x,y)){++blocked;event=5;}
  else{
   px=x;py=y;++moves;started=1;event=1;
   if(px<4){safeX=px;safeY=py;}
   for(int i=0;i<3;i++)if(px==sx[i]&&py==sy[i]&&!(used&(1<<i))){used|=1<<i;timer=duration;activated=1;event=2;break;}
   if(px==HOME_X&&py==HOME_Y&&found==3){phase=1;event=8;}
  }
  if(!phase&&spent>=budget)lose(3);
  break;
 }
 case A:
  if(timer){int bit=px==4&&py==sampleY[0]?1:px==8&&py==sampleY[1]?2:0;
   if(bit&&!(found&bit)){found|=bit;lastmark=bit;event=3;}
   else if(bit)event=7;
  }break;
 case B:hint=!hint;event=10;break;
 default:break;
 }
 if(!phase&&timer&&!activated){--timer;if(!timer)restore_walls();}
 return phase;
}
int fold_get(int f){
 switch(f){
 case 0:return phase;case 1:return ticks;case 2:return level;case 3:return trial;case 4:return untimed;
 case 5:return px;case 6:return py;case 7:return safeX;case 8:return safeY;case 9:return timer;case 10:return duration;
 case 11:return used;case 12:return found;case 13:return lastmark;case 14:return seals;case 15:return spent;case 16:return moves;
 case 17:return budget;case 18:return started;case 19:return blocked;case 20:return forced;case 21:return reason;case 22:return event;
 case 23:return hint;case 24:return activated;case 25:return trial&&!untimed?max(0,LIMIT-ticks):0;
 case 26:return 200*count(found)+100*seals+max(0,budget-spent);case 27:return sampleY[0];case 28:return sampleY[1];
 case 29:return sx[0];case 30:return sy[0];case 31:return sx[1];case 32:return sy[1];case 33:return sx[2];case 34:return sy[2];case 35:return count(found);
 case 36:return 3-count(used);
 default:if(f>=37&&f<44)return fixed[f-37];if(f>=44&&f<51)return fold[f-44];
 if(f>=51&&f<58){int y=f-51;return ((1<<W)-1)&~(fixed[y]|(timer?0:fold[y]));}
 return -1;
 }
}
#ifndef __wasm__
#include <stdio.h>
static void print_row(void){for(int i=0;i<58;i++)printf("%s%d",i?" ":"",fold_get(i));puts("");}
int main(void){char op;int a,b,c;while(scanf(" %c",&op)==1){if(op=='B'&&scanf("%d%d%d",&a,&b,&c)==3)fold_begin(a,b,c);else if(op=='T'&&scanf("%d",&a)==1)fold_tick(a);else return 1;print_row();}return 0;}
#endif
