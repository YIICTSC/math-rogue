/*
 * Independent nonviolent paper wind-ball relay, Learning Rogue.
 * All schedules, geometry, physics and objects are newly authored.
 * Quarter-pixel coordinates. No reference source or art.
 */
enum{L=1,R=2,U=4,D=8,A=16,B=32,MENU=64,N=2,MINX=40,MAXX=472,MAXY=148,ACTIVE=0,FALLING=1,SETTLED=2,COLLECTED=3};
typedef struct{int state,x,y,vx,vy,life,dir,kind,tags,collected,revived,cool;} Rival;
typedef struct{int x0,x1,s0,s1,b0,b1,peak,life,fuel,tries;} Course;
static const Course courses[9]={
 {224,360,3,3,0,4,104,92,24,3},{244,376,4,3,2,8,108,84,25,3},
 {208,340,3,4,4,0,108,78,24,3},{248,388,4,4,2,6,112,82,25,3},
 {200,364,4,3,6,2,112,75,24,3},{236,348,3,5,8,4,116,76,25,3},
 {220,380,4,4,4,8,116,70,24,3},{252,392,5,4,8,6,120,68,24,3},
 {224,360,3,3,0,4,104,92,24,3}
};
static Rival rivals[N];
static int phase,stage,age,ready,preview,host,shortMode,px,py,pv,wind,attempts,marks,tags,flaps,misses,releases,revives,lowHits,equalHits,contacts,score,reason,lastGap,lastDx,lastDy,lastTarget,cool,peakY,hint,markerBits,settles,drift;
static int ab(int x){return x<0?-x:x;}
static int min(int a,int b){return a<b?a:b;}
static int max(int a,int b){return a>b?a:b;}
static int clamp(int x,int a,int b){return max(a,min(b,x));}
static int rival_speed(int i){return i?courses[stage].s1:courses[stage].s0;}
static int rival_height(int i,int x){
 const Course *c=&courses[stage];return clamp((x-64)/3+(i?c->b1:c->b0),0,c->peak);
}
static void indicators(void){
 hint=0;if(phase||ready)return;
 for(int i=0;i<N;i++){Rival *r=&rivals[i];if(r->state==ACTIVE&&ab(px-r->x)<=36&&py-r->y>=6&&py-r->y<=26)hint=1;if(r->state==SETTLED&&ab(px-r->x)<=36&&py<=20)hint=2;}
}
void tag_begin(int lev,int short_flag,int host_clock){
 shortMode=short_flag!=0;stage=shortMode?8:clamp(lev,0,7);host=host_clock!=0;
 phase=age=preview=marks=tags=flaps=misses=releases=revives=lowHits=equalHits=contacts=score=reason=lastGap=lastDx=lastDy=cool=peakY=hint=markerBits=settles=drift=0;
 ready=40;px=96;py=pv=0;wind=courses[stage].fuel;attempts=courses[stage].tries;lastTarget=-1;
 for(int i=0;i<N;i++){
  int x=i?courses[stage].x1:courses[stage].x0;Rival r={ACTIVE,x,rival_height(i,x),-rival_speed(i),0,0,-1,i,0,0,0,0};rivals[i]=r;
 }
 indicators();
}
static void active_step(int i){
 Rival *r=&rivals[i];int previous=r->y;
 int nx=r->x+r->dir*rival_speed(i);
 if(nx<=MINX||nx>=MAXX){nx=clamp(nx,MINX,MAXX);r->dir=-r->dir;}
 r->vx=r->dir*rival_speed(i);r->x=nx;r->y=rival_height(i,nx);r->vy=r->y-previous;
}
static void ribbon_step(int i){
 Rival *r=&rivals[i];
 if(r->state==FALLING){
  r->x=clamp(r->x+r->vx,MINX,MAXX);r->y+=r->vy;r->vy=max(-12,r->vy-2);
  if(r->x==MINX||r->x==MAXX)r->vx=0;
  if(r->y<=0){r->y=0;r->vy=0;r->vx=0;r->state=SETTLED;r->life=courses[stage].life;settles++;}
 }else if(r->state==SETTLED){
  if(ab(px-r->x)<=20&&py<=16){r->state=COLLECTED;r->collected=1;marks++;markerBits|=1<<i;return;}
  r->life--;
  if(r->life<=0){r->state=ACTIVE;r->y=rival_height(i,r->x);r->vx=r->dir*rival_speed(i);r->vy=0;r->life=0;r->cool=12;r->revived++;revives++;}
 }
}
int tag_tick(int held,int edge){
 if(phase||edge==MENU)return phase;
 age++;preview=ready&&(held&B);
 if(ready){
  if(!preview)ready--;
  if(shortMode&&!host&&age>=1200){phase=2;reason=4;}
  indicators();return phase;
 }
 int dx=8*(((held&R)!=0)-((held&L)!=0));
 px=clamp(px+dx,MINX,MAXX);drift=dx;
 if(cool>0)cool--;
 if((edge&A)&&wind>0){wind--;flaps++;pv=14;}
 if(held&B)pv=min(pv,-5);
 py+=pv;
 pv=max(-12,pv-1-((held&B)!=0));
 if(py<=0){py=0;pv=0;}
 if(py>=MAXY){py=MAXY;pv=min(pv,0);}
 peakY=max(peakY,py);
 // Rival motion and released ribbon motion execute before all new contact tests.
 for(int i=0;i<N;i++){
  Rival *r=&rivals[i];if(r->cool>0)r->cool--;
  if(r->state==ACTIVE)active_step(i);else if(r->state!=COLLECTED)ribbon_step(i);
 }
 for(int i=0;i<N;i++){
  Rival *r=&rivals[i];if(r->state!=ACTIVE||r->cool||cool||ab(px-r->x)>20||ab(py-r->y)>26)continue;
  lastTarget=i;lastDx=ab(px-r->x);lastDy=ab(py-r->y);lastGap=py-r->y;contacts++;
  if(lastGap>=6){
   tags++;r->tags++;releases++;r->state=FALLING;r->vx=r->vx/2;r->vy=min(-2,r->vy);r->life=0;
  }else{
   misses++;if(lastGap<=-6)lowHits++;else equalHits++;
   attempts--;cool=14;r->cool=14;
   // No harm: the lower/equal participant loses one contest opportunity.
  }
 }
 if(marks>=2){phase=1;score=200+5*wind+20*attempts;reason=0;}
 else if(attempts<=0){phase=2;reason=1;}
 else if(wind==0&&py==0&&rivals[0].state!=SETTLED&&rivals[1].state!=SETTLED&&rivals[0].state!=FALLING&&rivals[1].state!=FALLING){phase=2;reason=2;}
 else if(shortMode&&!host&&age>=1200){phase=2;reason=4;}
 indicators();return phase;
}
int tag_fields(void){return 34+N*12;}
int tag_get(int field){
 switch(field){
 case 0:return phase;case 1:return stage;case 2:return age;case 3:return ready;case 4:return preview;case 5:return host;case 6:return px;case 7:return py;case 8:return pv;
 case 9:return wind;case 10:return attempts;case 11:return marks;case 12:return tags;case 13:return flaps;case 14:return misses;case 15:return releases;case 16:return revives;
 case 17:return lowHits;case 18:return equalHits;case 19:return contacts;case 20:return score;case 21:return reason;case 22:return lastGap;case 23:return lastDx;case 24:return lastDy;case 25:return lastTarget;
 case 26:return cool;case 27:return peakY;case 28:return hint;case 29:return markerBits;case 30:return settles;case 31:return drift;case 32:return courses[stage].fuel;case 33:return courses[stage].tries;
 default:break;}
 int k=field-34;if(k<0||k>=N*12)return 0;Rival *r=&rivals[k/12];switch(k%12){case 0:return r->state;case 1:return r->x;case 2:return r->y;case 3:return r->vx;case 4:return r->vy;case 5:return r->life;case 6:return r->dir;case 7:return r->kind;case 8:return r->tags;case 9:return r->collected;case 10:return r->revived;default:return r->cool;}
}
#ifdef AIR_TAG_NATIVE
#include <stdio.h>
int main(void){char op;int a,b,c;while(scanf(" %c",&op)==1){
 if(op=='B'){if(scanf("%d%d%d",&a,&b,&c)!=3)return 1;tag_begin(a,b,c);}
 else if(op=='T'){if(scanf("%d%d",&a,&b)!=2)return 1;tag_tick(a,b);}else return 1;
 for(int i=0;i<tag_fields();i++)printf("%s%d",i?" ":"",tag_get(i));
 putchar('\n');
 }return 0;}
#endif
