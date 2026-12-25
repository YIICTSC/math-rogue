/* Original Learning Rogue transit puzzle. No upstream source code or board data was used. */
typedef struct { int w,h; unsigned couriers,blocks,hills,target; int par,budget; } Board;
static const Board boards[9]={
 {4,4,12288u,2048u,112u,12u,5,7},
 {4,4,49152u,1024u,4129u,10u,8,10},
 {4,4,40960u,1024u,112u,12u,8,10},
 {5,5,10485760u,8192u,4460672u,17u,9,11},
 {5,5,11534336u,4096u,16859648u,22u,8,10},
 {5,5,19922944u,131136u,100864u,7u,9,11},
 {5,5,26214400u,4196352u,135553u,22u,11,13},
 {5,5,29360128u,384u,2115652u,11u,10,12},
 {4,4,36864u,32u,3216u,6u,7,9}
};
static Board p;
static unsigned couriers,blocks;
static int phase,cursor,selected,kind,moves,blockmoves,knightmoves,actions,score,untimed,level,trial,reason,feedback,invalid,lastfrom,lastto;
static int absval(int a){return a<0?-a:a;}
static int pop(unsigned a){int c=0;while(a){a&=a-1;c++;}return c;}
static unsigned bit(int i){return 1u<<i;}
static int piece(int i){return couriers&bit(i)?1:blocks&bit(i)?2:0;}
static unsigned legal(int from,int type){
 if(from<0||from>=p.w*p.h||!type)return 0;
 unsigned occupied=couriers|blocks|p.hills,out=0;
 for(int to=0;to<p.w*p.h;to++){
  int dx=absval(to%p.w-from%p.w),dy=absval(to/p.w-from/p.w);
  if(!(occupied&bit(to))&&((type==1&&dx*dy==2&&dx+dy==3)||(type==2&&dx+dy==1)))out|=bit(to);
 }
 return out;
}
static int anylegal(void){for(int i=0;i<p.w*p.h;i++)if(piece(i)&&legal(i,piece(i)))return 1;return 0;}
void caravan_begin(int stage,int is_trial,int no_clock){
 trial=!!is_trial;level=trial?8:(stage<0?0:stage>7?7:stage);p=boards[level];couriers=p.couriers;blocks=p.blocks;
 phase=cursor=kind=moves=blockmoves=knightmoves=actions=score=reason=feedback=invalid=0;selected=lastfrom=lastto=-1;untimed=!!no_clock;
}
int caravan_step(int edge){
 if(phase)return 0;
 int x=cursor%p.w,y=cursor/p.w,delta=0;
 if(edge==1&&x>0)delta=-1;else if(edge==2&&x<p.w-1)delta=1;else if(edge==4&&y>0)delta=-p.w;else if(edge==8&&y<p.h-1)delta=p.w;
 if(delta){cursor+=delta;actions++;feedback=0;}
 else if(edge==16){
  if(selected<0){if(piece(cursor)){selected=cursor;kind=piece(cursor);actions++;feedback=3;}else{invalid++;feedback=1;}}
  else if(cursor==selected){selected=-1;kind=0;feedback=4;actions++;}
  else if(legal(selected,kind)&bit(cursor)){
   unsigned *a=kind==1?&couriers:&blocks;*a=(*a&~bit(selected))|bit(cursor);
   lastfrom=selected;lastto=cursor;moves++;actions++;feedback=2;if(kind==1)knightmoves++;else blockmoves++;
   selected=-1;kind=0;
   if(couriers==p.target){phase=1;score=200+100*pop(p.target)+50*(p.budget-moves);return 1;}
   if(moves>=p.budget){phase=2;reason=1;return 2;}
   if(!anylegal()){phase=2;reason=2;return 2;}
  }else{invalid++;feedback=1;}
 }else if(edge==32&&selected>=0){selected=-1;kind=0;actions++;feedback=4;}
 return 0;
}
int caravan_get(int i){switch(i){
 case 0:return phase;case 1:return cursor;case 2:return p.w;case 3:return p.h;case 4:return (int)couriers;
 case 5:return (int)blocks;case 6:return (int)p.hills;case 7:return (int)p.target;case 8:return selected;
 case 9:return kind;case 10:return moves;case 11:return blockmoves;case 12:return knightmoves;case 13:return actions;
 case 14:return score;case 15:return -1;case 16:return untimed;case 17:return level;case 18:return trial;case 19:return reason;
 case 20:return feedback;case 21:return p.budget;case 22:return p.par;case 23:return pop(couriers&p.target);case 24:return pop(p.target);
 case 25:return (int)legal(selected,kind);case 26:return p.budget-moves;case 27:return invalid;case 28:return lastfrom;case 29:return lastto;
 case 30:return anylegal();default:return -1;
}}
#ifdef CARAVAN_NATIVE
#include <stdio.h>
int main(void){char command;int a,b,c;while(scanf(" %c",&command)==1){
 if(command=='b'){if(scanf("%d %d %d",&a,&b,&c)!=3)return 2;caravan_begin(a,b,c);}
 else if(command=='s'){if(scanf("%d",&a)!=1)return 2;caravan_step(a);}else return 2;
 for(int i=0;i<31;i++){printf("%s%d",i?",":"",caravan_get(i));}puts("");
}return 0;}
#endif
