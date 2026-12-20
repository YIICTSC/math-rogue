// New renderer-free campaign adapter. OBONO's MIT steering and landing
// rules are attributed in the accompanying COPYING and SOURCE notices.
#include <stdint.h>
#include "adapter.h"
#include "lessons.h"
namespace {
constexpr int FIELD_W=8,FIELD_H=4,FPS=60,KNIGHT_RAD_MAX=768,KNIGHT_RAD_FAST=64,KNIGHT_WAIT_MAX=8,FLOOR_OPEN=0;
constexpr int8_t velocityTable[16]={1,-2,2,-1,2,1,1,2,-1,2,-2,1,-2,-1,-1,-2};
#define circulate(n,v,m) (((n)+(v)+(m))%(m))
static int8_t pgm_read_byte(const int8_t *p){return *p;}
static int8_t knightX=0,knightY=0,knightDir=0,knightVx=0,knightVy=0;
#include "steering_rules.inc"
enum Phase:int{Title,Shelf,Ready,Moving,Falling,Result,Pause,Ending};
static Phase phase=Title,beforePause=Ready;
static int8_t field[FIELD_H][FIELD_W]{};
static int current=0,unlocked=1,beacon=0,rad=0,wait=0,frames=0,score=0,moves=0,status=0,holes=0;
static int previous=0,repeat=0,elapsed=0,pauseRow=0;
static bool fast=false,trial=false;
static void open(int s){
 current=s;beacon=rad=wait=score=moves=status=holes=0;phase=Ready;frames=FPS*2;elapsed=0;fast=false;
 auto &c=courses[current];
 for(int y=0;y<FIELD_H;y++)for(int x=0;x<FIELD_W;x++)field[y][x]=c.tiles[y*FIELD_W+x];
 knightX=c.x;knightY=c.y;knightDir=(c.dir+7)%8;steerKnight(1);
}
static void land(){
 // The original handleMoving lands by subtracting exactly one durability.
 // A previously opened (0) tile is fatal; reaching 0 this landing is safe.
 knightX+=knightVx;
 knightY+=knightVy;
 rad=0;
 fast=false;
 const int8_t next=field[knightY][knightX]-1;
 if(next<FLOOR_OPEN){status=-1;phase=Falling;frames=FPS;return;}
 field[knightY][knightX]=next;
 steerKnight(4);
 wait=KNIGHT_WAIT_MAX;
 moves++;
 if(!next)holes++;
 const auto &c=courses[current];
 if(knightY*FIELD_W+knightX==c.beacons[beacon]){
   beacon++;score+=100;
   if(beacon==c.n){
     phase=Result;status=1;
     if(!trial&&unlocked<current+2)unlocked=current+2;
   }
 }
}
}
void knight_release(){previous=repeat=0;}
void knight_reset(int progress,int shortTrial){
 current=0;unlocked=(progress>=1&&progress<=CourseCount+1)?progress:1;trial=shortTrial!=0;
 knight_release();open(0);phase=Title;
}
int knight_open(int n){
 if(n<0||n>=CourseCount||n>=unlocked)return 0;
 open(n);return 1;
}
void knight_tick(int m){
 const int now=m&63,edge=now&~previous;
 previous=now;
 if(now&15){if(++repeat>=20)repeat=15;}else repeat=0;
 const int dx=(repeat==1||repeat==15)?!!(now&2)-!!(now&1):0;
 if(phase==Title){if(edge&48)phase=Shelf;return;}
 if(phase==Shelf){
   if(dx&&current+dx>=0&&current+dx<CourseCount&&current+dx<unlocked)current+=dx;
   if(edge&16)open(current);else if(edge&32)phase=Title;
   return;
 }
 if(phase==Pause){
   if((edge&4)&&pauseRow>0)pauseRow--;
   if((edge&8)&&pauseRow<2)pauseRow++;
   if(edge&32)phase=beforePause;
   else if(edge&16){
    if(pauseRow==0)phase=beforePause;
    else if(pauseRow==1)open(current);
    else phase=Shelf;
   }
   return;
 }
 if(phase==Result){
   if(trial)return;
   if(status<0){if(edge&32)open(current);else if(edge&16)phase=Shelf;}
   else if(edge&16){if(current+1==CourseCount)phase=Ending;else open(current+1);}
   else if(edge&32)phase=Shelf;
   return;
 }
 if(phase==Ending){if(edge&48)phase=Shelf;return;}
 if(phase==Falling){if(frames&&!--frames)phase=Result;return;}
 if(!trial&&(edge&16)){
   beforePause=phase;phase=Pause;pauseRow=0;return;
 }
 elapsed++;
 if(phase==Ready){
   if(frames&&!--frames){
      field[knightY][knightX]--;
      phase=Moving;
   }
   return;
 }
 if(wait){--wait;return;}
 if(!fast){
   if(dx)steerKnight(dx);
   if(edge&32)fast=true;
 }
 rad+=fast?KNIGHT_RAD_FAST:current+2;
 if(rad>=KNIGHT_RAD_MAX)land();
}
int knight_read(int n){
 if(n>=32&&n<64)return field[(n-32)/FIELD_W][(n-32)%FIELD_W];
 if(n>=80&&n<90)return n-80<courses[current].n?courses[current].beacons[n-80]:-1;
 const auto &c=courses[current];
 const int target=beacon<c.n?c.beacons[beacon]:-1;
 switch(n) {
 case 0:return phase;case 1:return current;case 2:return unlocked;case 3:return knightX;case 4:return knightY;
 case 5:return knightX+knightVx;case 6:return knightY+knightVy;case 7:return rad;case 8:return wait;
 case 9:return target>=0?target%FIELD_W:-1;case 10:return target>=0?target/FIELD_W:-1;
 case 11:return beacon;case 12:return c.n;case 13:return score;case 14:return elapsed;case 15:return fast;
 case 16:return moves;case 17:return status;case 18:return trial;case 19:return CourseCount;case 20:return pauseRow;
 case 21:return frames;case 22:return holes;case 23:return knightDir;
 default:return 0;
 }
}
