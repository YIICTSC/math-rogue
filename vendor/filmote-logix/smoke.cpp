#include "adapter.h"
#include <cassert>
#include <cstdio>
const int solutions[12][5][2]={
 {},{},{ {4,0} },{ {4,1} },{ {3,4} },{ {5,5} },{ {3,4},{4,0} },{}, { {3,4},{6,4} },
 { {3,0},{4,2} },{ {4,0},{7,5} },{ {3,4},{6,4},{7,5} }
};
const int gateCount[12]={0,0,1,1,1,1,2,0,2,2,2,3};
const int edges[12][10][3]={
 { {1,4,1} },
 { {0,3,0},{3,9,0} },
 { {0,4,0},{1,4,1},{4,9,0} }, { {0,4,0},{1,4,1},{4,9,0} },
 { {0,3,0},{1,3,1},{3,9,0} }, { {0,5,0},{1,5,1},{5,9,0} },
 { {0,3,0},{1,3,1},{0,4,0},{1,4,1},{3,9,0},{4,10,0} },
 { {0,3,0},{1,3,1},{3,6,0},{2,6,1},{6,9,0} },
 { {0,3,0},{1,3,1},{3,6,0},{2,6,1},{6,9,0} },
 { {0,3,0},{1,3,1},{0,4,0},{1,4,1},{3,9,0},{4,10,0},{4,6,0},{6,11,0} },
 { {0,4,0},{1,4,1},{0,7,0},{2,7,1},{4,9,0},{7,10,0} },
 { {0,3,0},{1,3,1},{3,6,0},{2,6,1},{3,7,0},{2,7,1},{6,9,0},{7,10,0} },
};
const int edgeCount[]={1,2,3,3,3,3,6,5,5,8,6,8};
void tap(int k){logix_tick(k);logix_tick(0);}
void test(){for(int j=0;j<5&&logix_read(3)!=12;j++)tap(2);assert(logix_read(3)==12);tap(16);assert(logix_read(0)==3);tap(16);assert(logix_read(0)==4);}
int main(){
 logix_reset(1);assert(!logix_open(1));tap(16);tap(16);assert(logix_read(0)==2&&logix_read(3)==4);
 assert(!logix_wire(10,4,0));assert(!logix_wire(4,4,0));assert(!logix_gate(4,0));
 assert(!logix_read(20)); 
 logix_tick(16);logix_tick(17);assert(logix_read(5)==1&&logix_read(6)==4&&logix_read(18)==1);logix_tick(0);assert(logix_read(20));
 tap(1);logix_tick(32);logix_tick(36);logix_tick(0);assert(logix_read(12)==2&&logix_read(13)==1);
 logix_tick(32);logix_tick(40);logix_tick(0);assert(logix_read(12)==0&&logix_read(13)==0);
 test();assert(logix_read(16)&&logix_read(7)==4&&logix_read(2)==2);
 logix_reset(1);assert(logix_open(0));test();assert(!logix_read(16));assert(logix_read(2)==1&&logix_read(7)==3);
 assert(logix_read(34)==7);tap(32);tap(1);tap(1);tap(1);tap(8);assert(logix_read(3)==4);
 logix_tick(16);logix_tick(17);logix_tick(0);assert(logix_read(20));test();assert(logix_read(16));
 for(int i=0;i<12;i++){
  logix_reset(13);assert(logix_open(i));
  for(int j=0;j<gateCount[i];j++)assert(logix_gate(solutions[i][j][0],solutions[i][j][1]));
  for(int j=0;j<edgeCount[i];j++)assert(logix_wire(edges[i][j][0],edges[i][j][1],edges[i][j][2]));
  test();assert(logix_read(16));const int rows=logix_read(8);assert(rows==logix_read(7));
  for(int row=0;row<rows;row++)assert(logix_read(80+row)==logix_read(112+row));
  if(i==11){tap(16);assert(logix_read(0)==6);}
  std::printf("Original lesson %d solved across %d verification rows\n",i+1, rows);
 }
 // On a blank editable socket B+UP selects AND, B+DOWN returns to blank.
 logix_reset(3);assert(logix_open(2));tap(2);tap(8);assert(logix_read(3)==4);
 logix_tick(32);logix_tick(36);logix_tick(0);assert(logix_read(36)==0);
 logix_tick(32);logix_tick(40);logix_tick(0);assert(logix_read(36)==7);
 for(int i=0;i<5000;i++){logix_tick(((i*41)^(i>>3))&63);assert(logix_read(3)>=0&&logix_read(3)<=12);}
}
