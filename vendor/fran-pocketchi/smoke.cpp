#include "adapter.h"
#include <assert.h>
#include <cstdio>
static void step(int n,int mask=0){while(n--)pet_tick(mask);}
static void tap(int mask){pet_tick(mask);pet_tick(0);}
static int phase(){return pet_read(0);}
static void advance(unsigned goal){
 for(unsigned i=0;i<115&&unsigned(phase())!=goal;i++)pet_tick(0);
 assert(unsigned(phase())==goal);
}
static void meet(){
 assert(phase()==1);tap(32);advance(4);
}
static void strike(bool hit,int btn=16){
 assert(phase()==4);
 for(int j=0;j<28;j++){
   if(((pet_read(7)&(1<<pet_read(6)))!=0)==hit){tap(btn);return;}
   pet_tick(0);
 }
 assert(false&&"Both goal phases must have been observed.");
}
static void endBattle(){
 for(int j=0;j<9&&phase()==4;j++){
   strike(true,j%2?32:16);
   step(56);
 }
 assert(phase()==7);
}
int main(){
 assert(!pet_restore(1,-1,1,1,0,0));
 assert(!pet_restore(1,1,3,1,0,0));
 assert(!pet_restore(1,9,7,5,0,0));
 assert(!pet_restore(1,3,0,1,3,11));
 pet_reset(15);
 assert(phase()==0&&pet_read(1)==2&&pet_read(3)==1&&pet_read(4)==2);
 tap(32);
 const auto hp=pet_read(1);
 step(2000);
 assert(pet_read(1)==hp&&pet_read(4)==2);
 tap(16);advance(7);assert(pet_read(1)==2&&pet_read(9)==6);advance(1);
 const int start=pet_read(12);
 tap(2);assert(pet_read(11)>0&&pet_read(12)==start);
 tap(1);assert(pet_read(12)==start+1);
 meet();strike(false);step(56);assert(phase()==4&&pet_read(1)==2&&pet_read(5)==1);
 endBattle();assert(pet_read(4)==1&&pet_read(10)==1&&pet_read(3)==1);
 advance(1);meet();endBattle();assert(pet_read(10)==2&&pet_read(3)==2&&pet_read(4)==2&&pet_read(9)==5);
 advance(1);
 // Checkpoint still contains the route. A opens safe new-game confirmation, B cancels it.
 const int saved=pet_read(15),level=pet_read(3),distance=pet_read(4),enemy=pet_read(13);
 pet_reset(8);assert(pet_restore(saved,level,2,distance,enemy,2));
 tap(16);assert(phase()==10);tap(32);assert(phase()==0);tap(32);
 assert(pet_read(3)==2&&pet_read(4)==2&&pet_read(10)==2);
 // A miss in a one-HP close battle must not wrap HP to 65535.
 assert(pet_restore(17,3,1,1,3,5));tap(32);meet();strike(false);step(56);
 assert(phase()==8&&pet_read(1)==0&&pet_read(4)==1);
 step(45);tap(32);advance(7);assert(pet_read(1)==4&&pet_read(10)==5);advance(1);
 tap(16);advance(7);assert(pet_read(1)==4);
 // All seven actual routes by their real playable timing and original growth methods.
 pet_reset(1);tap(32);int battles=0;
 while(pet_read(3)<8&&battles<40){meet();endBattle();battles++;if(pet_read(3)<8)advance(1);}
 assert(pet_read(3)==8&&battles==23);advance(9);
 assert(pet_read(10)==23);tap(32);meet();assert(pet_read(13)>=2&&pet_read(13)<=8);
 std::printf("Pocketchi native: %d real wins, 7 chapters, rescue, saturation, continue/new and visible targeting passed\n",battles);
}
