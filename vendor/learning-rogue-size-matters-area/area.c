/* Learning Rogue's original cell-area workshop. Independent factual maths
   puzzle; no upstream code, artwork, question layout, ROM or audio. */
#ifndef __wasm__
#include <stdio.h>
#endif
#define SIDE 6
#define CELLS 36
#define LIVE 0
#define CLEAR 1
#define LOSS 2
#define COMPARE 0
#define CUT 1
#define PAIR 2
typedef struct {int v[CELLS];} Shape;
static Shape picture[3];
static unsigned int rng;
static int level,trial,untimed,phase,ticks,number,goal,done,life,score,kind,cursor,axis,cutAt,picked,other,feedback,wrong,answers,selA,selB,subLeft,subRight;
static unsigned int next_rand(void){rng^=rng<<13;rng^=rng>>17;rng^=rng<<5;return rng;}
static int random_n(int n){return (int)(next_rand()%(unsigned int)n);}
static int area(const Shape *p){int n=0;for(int i=0;i<CELLS;i++)n+=!!p->v[i];return n;}
static void clear(Shape *p){for(int i=0;i<CELLS;i++)p->v[i]=0;}
static void put(Shape *p,int x,int y){p->v[y*SIDE+x]=1;}
static int equal_shape(const Shape *a,const Shape *b){for(int i=0;i<CELLS;i++)if(a->v[i]!=b->v[i])return 0;return 1;}
static void grow(Shape *p,int total,int x0,int x1,int y0,int y1,int sx,int sy){
 int count=area(p);if(!count){put(p,sx,sy);count=1;}
 while(count<total){
  int options[CELLS],n=0;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
   int q=y*SIDE+x;if(p->v[q])continue;
   if((x>x0&&p->v[q-1])||(x<x1&&p->v[q+1])||(y>y0&&p->v[q-SIDE])||(y<y1&&p->v[q+SIDE]))options[n++]=q;
  }
  if(!n)return;
  p->v[options[random_n(n)]]=1;count++;
 }
}
static int same_side(int x,int y,int side,int at){return side==0?x<at:y<at;}
static void split(int side,int at,int *a,int *b){
 *a=*b=0;for(int y=0;y<SIDE;y++)for(int x=0;x<SIDE;x++)if(picture[0].v[y*SIDE+x]){
  if(same_side(x,y,side,at))(*a)++;else (*b)++;
 }
}
static void make_compare(void){
 /* This first original diagram intentionally reverses bounding-box ordering:
    the sparse 5x4 L contains eight cells while the denser 3x3 block has nine. */
 if(number==0&&(trial||level==0)){
  for(int x=0;x<5;x++){put(&picture[0],x,0);}
  for(int y=1;y<4;y++){put(&picture[0],0,y);}
  for(int y=1;y<4;y++)for(int x=1;x<4;x++)put(&picture[1],x,y);
  return;
 }
 if(!trial&&level>=3&&number==0){
  /* Two equal bounding rectangles, but only one has a four-cell interior hole. */
  for(int y=1;y<=4;y++)for(int x=1;x<=4;x++){
   if(x==1||x==4||y==1||y==4)put(&picture[0],x,y);
   if(!((x==1&&y==1)||(x==4&&y==1)||(x==4&&y==4)))put(&picture[1],x,y);
  }return;
 }
 int k=trial?1:level,n=5+k+(number%4),difference=1+random_n(3),larger=random_n(2);
 for(int i=0;i<2;i++){
  int count=n+(i==larger?difference:0);
  int sx=1+random_n(4),sy=1+random_n(4);
  grow(&picture[i],count,0,SIDE-1,0,SIDE-1,sx,sy);
 }
}
static void make_cut(void){
 if(number==1&&(trial||level==0)){
  put(&picture[0],2,1);put(&picture[0],2,2);put(&picture[0],1,2);put(&picture[0],1,3);
  put(&picture[0],3,2);put(&picture[0],3,3);put(&picture[0],4,3);put(&picture[0],4,4);return;
 }
 if(!trial&&level>=3&&number==1){
  for(int y=1;y<=4;y++)for(int x=1;x<=4;x++)if(x==1||x==4||y==1||y==4)put(&picture[0],x,y);
  return;
 }
 int side=random_n(2),bar=2+random_n(3),start=1+random_n(4),n=3+(trial?1:level/2)+(number%2);
 Shape halves[2];clear(&halves[0]);clear(&halves[1]);
 if(side==0){
  grow(&halves[0],n,0,bar-1,0,SIDE-1,bar-1,start);
  grow(&halves[1],n,bar,SIDE-1,0,SIDE-1,bar,start);
 }else{
  grow(&halves[0],n,0,SIDE-1,0,bar-1,start,bar-1);
  grow(&halves[1],n,0,SIDE-1,bar,SIDE-1,start,bar);
 }
 for(int i=0;i<CELLS;i++)picture[0].v[i]=halves[0].v[i]||halves[1].v[i];
}
static void make_pair(void){
 if(number==2&&(trial||level==0)){
  for(int x=0;x<4;x++){put(&picture[0],x,1);}
  put(&picture[0],0,2);put(&picture[0],0,3);
  for(int y=1;y<4;y++)for(int x=1;x<3;x++)put(&picture[2],x,y);
  for(int y=1;y<4;y++)for(int x=1;x<3;x++)put(&picture[1],x,y);
  put(&picture[1],3,3);return;
 }
 int k=trial?1:level,n=4+k+(number%4),odd=random_n(3),difference=1+random_n(3);
 for(int i=0;i<3;i++){
  int count=n+(i==odd?difference:0);
  for(int attempt=0;attempt<12;attempt++){
   clear(&picture[i]);int sx=1+random_n(4),sy=1+random_n(4);
   grow(&picture[i],count,0,SIDE-1,0,SIDE-1,sx,sy);
   int distinct=1;for(int t=0;t<i;t++)if(equal_shape(&picture[t],&picture[i]))distinct=0;
   if(distinct)break;
  }
 }
}
static void question(void){
 for(int i=0;i<3;i++)clear(&picture[i]);
 rng=0xcd371a53u+(unsigned int)(level+1)*0x9e3779b9u+(unsigned int)(number+1)*0x85ebca6bu;
 kind=number%3;cursor=0;axis=0;cutAt=3;picked=other=-1;feedback=0;selA=selB=-1;subLeft=subRight=-1;
 if(kind==COMPARE)make_compare();else if(kind==CUT)make_cut();else make_pair();
}
void area_begin(int stage,int shortTrial,int hostUntimed){
 trial=!!shortTrial;level=trial?8:(stage>=0&&stage<8?stage:0);untimed=!!hostUntimed;
 phase=ticks=number=done=score=wrong=answers=0;life=3;goal=trial?3:3+level;
 question();
}
static int answer(int isRight){
 answers++;
 if(isRight){done++;feedback=1;score+=100+(trial?0:level*10);
  if(done==goal){phase=CLEAR;score+=life*40;}
 }else{wrong++;life--;feedback=2;if(!life)phase=LOSS;}
 return phase;
}
int area_tick(int mask){
 if(phase)return phase;
 ticks++;
 if(feedback){
  if(mask&(16|32)){if(feedback==1){number++;question();}else{feedback=0;picked=other=-1;selA=selB=-1;subLeft=subRight=-1;}}
  return phase;
 }
 if(kind==CUT){
  if((mask&1)&&!(mask&2)&&cutAt>1)cutAt--;
  if((mask&2)&&!(mask&1)&&cutAt<SIDE-1)cutAt++;
  if((mask&4)&&!(mask&8))axis=1;
  if((mask&8)&&!(mask&4))axis=0;
  if(mask&32)axis=1-axis;
  if(mask&16){split(axis,cutAt,&subLeft,&subRight);return answer(subLeft>0&&subLeft==subRight);}
  return phase;
 }
 int upper=kind==COMPARE?1:2;
 if((mask&1)&&!(mask&2)&&cursor>0)cursor--;
 if((mask&2)&&!(mask&1)&&cursor<upper)cursor++;
 if((mask&4)&&!(mask&8))cursor=0;
 if((mask&8)&&!(mask&4))cursor=upper;
 if(mask&32){if(kind==PAIR)picked=-1;else cursor=1-cursor;}
 if(mask&16){
  if(kind==COMPARE){selA=cursor;selB=1-cursor;subLeft=area(&picture[selA]);subRight=area(&picture[selB]);return answer(subLeft>subRight);}
  if(picked<0)picked=cursor;
  else if(picked==cursor)picked=-1;
  else {other=cursor;selA=picked;selB=other;subLeft=area(&picture[selA]);subRight=area(&picture[selB]);return answer(subLeft==subRight);}
 }
 return phase;
}
int area_get(int i){
 if(i>=40&&i<148){int k=(i-40)/CELLS,p=(i-40)%CELLS;return picture[k].v[p];}
 switch(i){
 case 0:return phase;case 1:return ticks;case 2:return number;case 3:return goal;case 4:return done;case 5:return life;case 6:return score;
 case 7:return kind;case 8:return cursor;case 9:return axis;case 10:return cutAt;case 11:return picked;case 12:return other;case 13:return feedback;
 case 14:return wrong;case 15:return answers;case 16:return level;case 17:return trial;case 18:return untimed;case 19:return -1;
 case 20:return selA;case 21:return selB;case 22:return subLeft;case 23:return subRight;case 24:return area(&picture[0]);case 25:return area(&picture[1]);case 26:return area(&picture[2]);case 27:return phase==LOSS?1:0;default:return -1;
 }
}
#ifndef __wasm__
static void emit(void){for(int i=0;i<148;i++)printf("%d%c",area_get(i),i==147?'\n':',');}
int main(void){int op,a,b,c;while(scanf("%d",&op)==1){if(op==0){if(scanf("%d%d%d",&a,&b,&c)!=3)return 2;area_begin(a,b,c);}else if(op==1){if(scanf("%d",&a)!=1)return 2;area_tick(a);}else return 2;emit();}return 0;}
#endif
