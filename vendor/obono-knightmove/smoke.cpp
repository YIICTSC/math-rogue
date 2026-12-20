#include "adapter.h"
#include "lessons.h"
#include <cassert>
#include <cstdlib>
#include <cstdio>
int r(int x){return knight_read(x);}
void tap(int n){knight_tick(n);knight_tick(0);}
void ticks(int n,int mask=0){while(n--)knight_tick(mask);}
void awaitPhase(int p,int limit){while(r(0)!=p&&limit-->0)knight_tick(0);assert(r(0)==p);}
void aim(int x,int y){
 while(r(8))knight_tick(0);
 for(int z=0;z<9;z++){
   if(r(5)==x&&r(6)==y)return;
   tap(2);
 }
 assert(false&&"Every legal L-step must be reachable through steering");
}
void jump(){
 const int moves=r(16),x=r(5),y=r(6);
 assert(std::abs(r(3)-x)*std::abs(r(4)-y)==2);
 tap(32);
 for(int j=0;j<30&&r(0)==3&&moves==r(16);j++)knight_tick(0);
 assert(r(0)!=3||r(16)==moves+1);
 assert(r(3)==x&&r(4)==y);
}
int main(){
 knight_reset(1,0);assert(!knight_open(1));tap(16);assert(r(0)==1);tap(16);assert(r(0)==2);
 const int start=r(21);tap(16);assert(r(0)==6);ticks(120);assert(r(21)==start);tap(32);
 assert(r(0)==2);awaitPhase(3,130);assert(r(32+9)==2);const auto rad=r(7);knight_tick(0);assert(r(7)==rad+2);
 assert(r(5)==3&&r(6)==2&&r(32+19)==1);
 jump();assert(r(0)==3&&r(11)==1&&r(32+19)==0);
 aim(4,0);assert(r(32+4)==0);jump();assert(r(0)==4&&r(17)==-1);awaitPhase(5,75);tap(32);assert(r(0)==2&&r(11)==0);
 for(int i=0;i<CourseCount;i++){
   knight_reset(i+1,0);assert(knight_open(i));awaitPhase(3,120);
   for(int j=0;j<courses[i].n;j++){
      const int target=courses[i].beacons[j];assert(r(9)==target%8&&r(10)==target/8);
      aim(target%8,target/8);
      const int old=r(32+target);assert(old>0);jump();assert(r(32+target)==old-1);assert(r(11)==j+1);
   }
   assert(r(0)==5&&r(17)==1&&r(2)==i+2);
   tap(16);assert(r(0)==(i+1==CourseCount?7:2));
   std::printf("Authored route %d complete: %d real beacon landings\n",i+1,courses[i].n);
 }
 knight_reset(1,1);knight_open(0);awaitPhase(3,120);tap(16);assert(r(0)==3);
 knight_tick(32);assert(r(15));const int x=r(5),y=r(6),d=r(23);knight_tick(2);
 assert(r(5)==x&&r(6)==y&&r(23)==d);
 ticks(15);aim(2,0);jump();assert(r(0)==5&&r(2)==1&&r(11)==2);
 for(int i=0;i<2048;i++){knight_tick(((i*47)^(i>>2))&63);assert(r(3)>=0&&r(3)<8&&r(4)>=0&&r(4)<4);}
}
