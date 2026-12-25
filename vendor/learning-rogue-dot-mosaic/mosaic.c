/* Independent overlapping local-count puzzle. No upstream expression. */
typedef unsigned int u32;
typedef struct { int w,h; unsigned char clue[16]; } Board;
static const Board boards[9]={
 {4,4,{0,2,3,1,3,3,1,3,4}},
 {4,4,{0,1,3,2,1,1,2,1,0}},
 {5,4,{3,3,4,2,2,2,4,2,2,3,3,1}},
 {5,4,{2,1,0,1,1,0,0,0,2,0,1,1}},
 {5,4,{0,2,4,4,1,2,3,4,1,1,2,3}},
 {5,5,{1,1,1,1,1,1,1,3,3,3,3,4,3,2,3,4}},
 {5,5,{1,3,4,2,3,4,4,2,2,3,3,1,2,3,2,1}},
 {5,5,{2,2,2,2,1,0,2,3,1,1,2,1,1,3,3,1}},
 {4,3,{2,0,1,3,1,0}}
};
static int level,trial,untimed,cursor,phase,errors,checks,toggles,moves,actions,score,reason,feedback;
static u32 selected,last_checked;
static const Board *p;
static int cell_count(int i) {
 int x=i%(p->w-1),y=i/(p->w-1),k=y*p->w+x;
 return (int)(((selected>>k)&1u)+((selected>>(k+1))&1u)+((selected>>(k+p->w))&1u)+((selected>>(k+p->w+1))&1u));
}
static int satisfied(void) {
 int n=0,g=(p->w-1)*(p->h-1);
 for(int i=0;i<g;i++) if(cell_count(i)==p->clue[i]) n++;
 return n;
}
static int population(void) {
 int n=0;u32 v=selected;while(v){n+=(int)(v&1u);v>>=1;}return n;
}
void mosaic_begin(int stage,int short_game,int unlimited) {
 level=short_game?8:(stage<0?0:stage>7?7:stage);p=&boards[level];
 trial=!!short_game;untimed=!!unlimited;cursor=phase=errors=checks=toggles=moves=actions=score=reason=feedback=0;
 selected=last_checked=0;
}
int mosaic_step(int key) {
 if(phase) return phase;
 int old=cursor,x=cursor%p->w,y=cursor/p->w;
 if(key==1&&x>0) cursor--;
 else if(key==2&&x<p->w-1)cursor++;
 else if(key==4&&y>0)cursor-=p->w;
 else if(key==8&&y<p->h-1)cursor+=p->w;
 if(cursor!=old){moves++;actions++;return 0;}
 if(key==16){selected^=1u<<cursor;toggles++;actions++;feedback=0;return 0;}
 if(key==32&&selected!=last_checked){
  last_checked=selected;checks++;actions++;
  const int total=(p->w-1)*(p->h-1);
  if(satisfied()==total){phase=1;feedback=2;score=300+20*total+40*(3-errors)-2*toggles;if(score<1)score=1;}
  else{errors++;feedback=1;if(errors==3){phase=2;reason=1;}}
 }
 return phase;
}
int mosaic_get(int i) {
 switch(i){
 case 0:return phase;case 1:return cursor;case 2:return p->w;case 3:return p->h;
 case 4:return (int)selected;case 5:return population();case 6:return satisfied();case 7:return(p->w-1)*(p->h-1);
 case 8:return errors;case 9:return 3-errors;case 10:return checks;case 11:return toggles;case 12:return moves;
 case 13:return actions;case 14:return score;case 15:return -1;case 16:return untimed;case 17:return level;
 case 18:return trial;case 19:return reason;case 20:return feedback;case 21:return (int)last_checked;
 default:if(i>=22&&i<38)return i-22<(p->w-1)*(p->h-1)?p->clue[i-22]:-1;
 if(i>=38&&i<54)return i-38<(p->w-1)*(p->h-1)?cell_count(i-38):-1;
 return -1;
 }
}
#ifdef MOSAIC_NATIVE
#include <stdio.h>
static void print_state(void){for(int i=0;i<54;i++)printf("%s%d",i?",":"",mosaic_get(i));puts("");}
int main(void){
 char command;int a,b,c;
 while(scanf(" %c",&command)==1){
  if(command=='b'){if(scanf("%d%d%d",&a,&b,&c)!=3)return 1;mosaic_begin(a,b,c);print_state();}
  else if(command=='s'){if(scanf("%d",&a)!=1)return 1;mosaic_step(a);print_state();}
  else return 1;
 }
 return 0;
}
#endif
