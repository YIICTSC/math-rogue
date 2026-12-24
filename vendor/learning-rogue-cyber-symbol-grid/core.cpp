// Original fictional symbol-sequence board; no network, credentials, code execution or real computer operations.
#include "boards.hpp"
namespace {
const Board* b=&boards[0];
int stage=0,phase=0,age=0,axis=0,cursor=0,count=0,review=0,focusGoal=0;
int selected[36],buffer[8],mask=0,matched=0,score=0,eventCode=0,serial=0,left=-1,slow=0;
void signal(int e){eventCode=e;++serial;}
void scoreMatches(){
 int now=0,points=0;
 for(int n=0;n<b->count;n++){
  int l=b->lengths[n],match=0;
  for(int p=0;p+l<=count;p++){int good=1;for(int k=0;k<l;k++)if(buffer[p+k]!=b->goals[n][k])good=0;if(good)match=1;}
  if(match){now|=(1<<n);points+=b->weights[n];}
 }
 if(now!=mask)signal(3);mask=now;matched=points;score=points;
}
bool available(){
 int s=b->size;
 for(int i=0;i<s;i++){int at=axis?i*s+cursor%s:(cursor/s)*s+i;if(!selected[at])return true;}
 return false;
}
void finish(int p){phase=p;if(p==1)score=matched+10*(b->cap-count)+(stage<10?5*stage:0);signal(p==1?8:p==2?9:7);}
void choose(){
 if(selected[cursor]){signal(4);return;}
 if(count>=b->cap)return;
 buffer[count]=b->cells[cursor];selected[cursor]=++count;
 axis=1-axis;signal(2);scoreMatches();
 if(matched>=b->target)finish(1);
 else if(count==b->cap||!available())finish(2);
}
}
extern "C" {
void sg_begin(int level,int shortMode,int timed){
 stage=shortMode?10:(level<0?0:level>9?9:level);b=&boards[stage];phase=age=axis=cursor=count=review=focusGoal=mask=matched=score=eventCode=serial=0;
 for(int i=0;i<36;i++)selected[i]=0;for(int i=0;i<8;i++)buffer[i]=0;
 left=shortMode&&timed?26*30:-1;slow=left<0;
}
int sg_press(int bit){
 if(phase)return phase;
 if(bit==32){review=!review;signal(5);return phase;}
 if(review){
  if(bit==4&&focusGoal>0)--focusGoal;
  else if(bit==8&&focusGoal+1<b->count)++focusGoal;
  signal(5);return phase;
 }
 if(bit==16){choose();return phase;}
 int delta=0,s=b->size;
 if(axis==0){if(bit==1)delta=-1;if(bit==2)delta=1;}
 else{if(bit==4)delta=-s;if(bit==8)delta=s;}
 if(!delta){signal(6);return phase;}
 int row=cursor/s,col=cursor%s,at=cursor+delta;
 while(at>=0&&at<s*s&&(!axis?at/s==row:at%s==col)){
  if(!selected[at]){cursor=at;signal(1);return phase;}at+=delta;
 }
 signal(6);return phase;
}
int sg_clock(){if(!phase){++age;if(left>0&&--left==0)finish(3);}return phase;}
int sg_cut(){if(!phase)finish(3);return phase;}
int sg_get(int f){
 switch(f){
  case 0:return phase;case 1:return stage;case 2:return age;case 3:return b->size;case 4:return axis;case 5:return cursor;case 6:return review;
  case 7:return count;case 8:return b->cap;case 9:return score;case 10:return b->target;case 11:return mask;case 12:return b->count;
  case 13:return eventCode;case 14:return serial;case 15:return left;case 16:return slow;case 17:return focusGoal;case 18:return matched;case 19:return b->symbols;
 }
 if(f>=32&&f<68){int i=f-32;return i<b->size*b->size?b->cells[i]:0;}
 if(f>=68&&f<104)return selected[f-68];
 if(f>=104&&f<112)return buffer[f-104];
 if(f>=112&&f<115)return b->lengths[f-112];
 if(f>=116&&f<128){int i=f-116;return b->goals[i/4][i%4];}
 if(f>=128&&f<131)return b->weights[f-128];
 return 0;
}
}
