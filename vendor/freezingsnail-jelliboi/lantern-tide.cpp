// All course data, current, scoring and kernel wiring here are original.
#include "lifecycle-rules.h"
namespace {
enum {Title,Shelf,Play,Pause,Clear,Miss,Time,Finish};
enum {Larva,Polyp,Strob,Medusa};
enum {L=1,R=2,U=4,D=8,A=16,B=32,Menu=64};
constexpr int Courses=8,MaxAge=22*60,FullAge=70*60,GoalX=108;
struct Course{int start,depth,current,quota,rocks;};
constexpr Course routes[9]={{12,40,1,1,1},{16,34,-1,2,1},{22,38,1,2,2},{14,37,-1,2,2},
 {20,34,1,2,2},{26,38,-1,3,2},{18,39,1,3,3},{28,42,-1,3,3},{18,28,1,1,1}};
struct Mark {int x,y,active;};
Mark pearl[3],wild[3];
int phase,form,course,selected,top,elapsed,age,growth,x,y,vx,vy,dir,burst,old,earned,contactScore,qualified,pulses,contacts;
bool tiny,hostTimer;
constexpr int low(int a,int b){return a<b?a:b;}
constexpr int high(int a,int b){return a>b?a:b;}
constexpr int bounds(int n,int l,int r){return low(high(n,l),r);}
constexpr int absval(int n){return n<0?-n:n;}
const Course& route(){return routes[tiny?Courses:course];}
void formTo(int next) {
 form=next;age=growth=burst=0;vx=vy=0;
 if(next==Strob) y=low(y,42);
 if(next==Medusa){
  // Each course opens into a different current and a new diving lane.
  x=bounds(x,12,32);y=bounds(y,26,31);dir=3;
  for(int i=0;i<3;i++){
   const int tilt=((course+i)%3)-1;
   pearl[i]={bounds(x+12+i*21+(course%3)*2,16,95),y+8+tilt*2,i<route().quota};
   wild[i]={74+i*18,14+i*6+course%3,i<route().rocks};
  }
 }
}
void begin(int c){
 course=bounds(c,0,Courses-1);selected=course;phase=Play;elapsed=earned=contactScore=qualified=pulses=contacts=0;
 x=route().start;y=route().depth;dir=3;
 for(int i=0;i<3;i++){pearl[i].active=0;wild[i].active=0;}
 formTo(tiny?Strob:Larva);
 if(tiny){age=420;growth=28;}else{vx=0;}
}
void countGrowth(){if(jelli_author::growthFrame(age))++growth;}
void moveLarva(int input){
 if(input&L)vx=-1;else if(input&R)vx=1;
 if(age<=24)return;
 if(y<56){
  x+=vx;
  if(jelli_author::sinkingFrame(age))++y;
  if(x<0)vx=1;else if(x>120)vx=-1;
 }else if(++growth>30)formTo(Polyp);
}
void moveStrob(int input,int edge){
 if(!burst){
  if(input&U)dir=0;else if(input&L)dir=1;else if(input&D)dir=2;else if(input&R)dir=3;
 }
 if(jelli_author::sinkingFrame(age)&&age>28)x+=route().current;
 const int driftX=bounds(x,0,120),driftY=y;
 if((edge&B)&&age>30){
  ++pulses;burst=9;jelli_author::strobImpulse(dir,vx,vy);
 }
 x+=vx;y+=vy;jelli_author::slowStrob(vx,vy);
 y=bounds(y,8,54);
 if(burst){if(bounds(x,0,120)!=driftX||y!=driftY)qualified=1;--burst;}
 countGrowth();if(jelli_author::grown(growth))formTo(Medusa);
}
void moveMedusa(int input,int edge){
 if(!burst){
  if(input&L){dir=1;if(vx>0)vx=-1;}else if(input&R){dir=3;if(vx<0)vx=1;}
 }
 const int driftX=x,driftY=bounds(y+(age%9==0),11,44);
 if((edge&B)&&!burst){
  ++pulses;burst=9;
  jelli_author::medusaImpulse(dir==1?0:1,vx,vy);
 }
 if(!burst&&(input&A))jelli_author::descend(vy);
 if(age%9==0)++y;
 if(burst||jelli_author::sinkingFrame(age))x+=vx;
 y+=vy;
 if(vx>1)--vx;else if(vx< -1)++vx;
 if(vy<0)++vy;else if(!(input&A)&&vy>0)--vy;
 x=bounds(x,1,120);y=bounds(y,11,44);
 if(burst){if(x!=driftX||y!=driftY)qualified=1;--burst;}
 for(int i=0;i<3;i++){
  auto& obj=wild[i];if(!obj.active)continue;
  const int wave=(age/45+i)%4;
  const int yy=obj.y+(wave<2?wave:3-wave)*3,xx=obj.x+(route().current)*(wave-1);
  const bool body=absval(x-xx)<=5&&absval(y+2-yy)<=3;
  const bool tent=absval(x-xx)<=4&&absval(y+8-yy)<=5;
  const int hit=jelli_author::contact(body,tent);
  if(hit<0){phase=Miss;return;}
  if(hit>0){obj.active=0;contactScore+=3;++contacts;qualified=1;}
 }
 for(int i=0;i<3;i++){
  auto& p=pearl[i];
  if(p.active&&absval(x-p.x)<=5&&absval(y+8-p.y)<=6){
   p.active=0;++earned;++contactScore;qualified=1;
  }
 }
 if(earned>=route().quota&&x>=GoalX){
  phase=Clear;if(!tiny)top=high(top,low(Courses,course+2));
 }
}
}
extern "C" {
void jb_reset(int open,int shortRun,int owner) {
 tiny=shortRun!=0;hostTimer=owner!=0;top=bounds(open,1,Courses);old=0;begin(0);
 if(!tiny)phase=Title;
}
void jb_release(){old=0;}
void jb_tick(int mask) {
 const int edge=mask&~old;old=mask;
 switch(phase){
 case Title:if(edge&(A|B))phase=Shelf;return;
 case Shelf:
   if(edge&L)selected=(selected+top-1)%top;
   if(edge&R)selected=(selected+1)%top;
   if(edge&A)begin(selected);
   else if(edge&B)phase=Title;
   return;
 case Clear:
   if(tiny)return;
   if(edge&A){if(course==Courses-1)phase=Finish;else begin(course+1);}
   if(edge&B)phase=Shelf;
   return;
 case Pause:if(edge&Menu)phase=Play;return;
 case Miss:case Time:case Finish:
   if(tiny)return;
   if(edge&A)begin(course);else if(edge&B)phase=Shelf;return;
 default:break;
 }
 if(!tiny&&(edge&Menu)){phase=Pause;return;}
 ++elapsed;++age;
 if((tiny&&!hostTimer&&elapsed>=MaxAge)||(!tiny&&elapsed>=FullAge)){phase=Time;return;}
 if(form==Larva)moveLarva(mask);
 else if(form==Polyp){
  countGrowth();if(jelli_author::grown(growth))formTo(Strob);
 }else if(form==Strob)moveStrob(mask,edge);
 else moveMedusa(mask,edge);
 x=bounds(x,0,120);
}
int jb_read(int k){
 switch(k){
 case 0:return phase;case 1:return form;case 2:return course;case 3:return selected;
 case 4:return top;case 5:return x;case 6:return y;case 7:return dir;case 8:return burst;
 case 9:return elapsed;case 10:return age;case 11:return growth;case 12:return earned;
 case 13:return contactScore;case 14:return qualified;case 15:return route().quota;
 case 16:return pulses;case 17:return contacts;case 18:return GoalX;case 19:return route().current;case 20:return tiny?1:0;
 }
 if(k>=24&&k<33){const int i=(k-24)/3;const auto& p=pearl[i];return k%3==0?p.x:k%3==1?p.y:p.active;}
 if(k>=36&&k<45){const int i=(k-36)/3;const auto& p=wild[i];const int wave=(age/45+i)%4;
   return k%3==0?p.x+route().current*(wave-1):k%3==1?p.y+(wave<2?wave:3-wave)*3:p.active;}
 return 0;
}
}
