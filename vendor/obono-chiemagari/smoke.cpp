#include <cassert>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
constexpr int MAX_ACTIVE=5;
#include "boards.h"
extern "C" void joinery_reset();
extern "C" void joinery_restore(uint32_t);
extern "C" void joinery_cancel_input();
extern "C" void joinery_tick(int);
extern "C" int joinery_read(int);
static int r(int i){return joinery_read(i);}
static void tap(int m){joinery_tick(m);joinery_tick(0);}
static void cursor(int x,int y){
    for(int i=0;r(3)!=x&&i<20;i++)tap(r(3)<x?2:1);
    for(int i=0;r(4)!=y&&i<12;i++)tap(r(4)<y?8:4);
    assert(r(3)==x&&r(4)==y);
}
static void transform(const Plan& p){
    const int rot=16+3*p.id+2;
    if((r(rot)^p.rot)&4)tap(16|4);
    for(int i=0;r(rot)!=p.rot&&i<4;i++)tap(16|2);
    assert(r(rot)==p.rot);
}
static void solve(int level){
    const auto& a=stages[level];
    int total=0;
    for(const auto& s:shapes)for(int i=0;i<a.count;i++)if(a.put[i].id==s.id)total+=s.n;
    assert(r(0)==2&&r(1)==level+1&&r(9)==total);
    for(int i=0;i<a.count;i++){
        cursor(tray[i].x,tray[i].y);tap(32);
        const auto p=a.put[i];assert(r(0)==3&&r(5)==p.id);
        transform(p);cursor(p.x,p.y);tap(32);
        if(i+1<a.count)assert(r(0)==2);
    }
    assert(r(0)==5&&!r(6)&&r(8)==r(9)&&r(7)>0);
}
int main(){
    joinery_reset();tap(32);assert(r(0)==2&&r(1)==1);
    joinery_reset();tap(16);tap(16);
    tap(32);assert(r(0)==3&&r(5)==3);
    const int x=r(3),rot=r(27);
    tap(16|2);assert(x==r(3)&&r(27)==((rot+1)&3));
    for(int i=0;i<3;i++)tap(16|2);assert(r(27)==rot);
    tap(16|4);assert(r(27)!=rot);tap(16|8);assert(r(27)==rot);
    tap(32);assert(r(0)==2&&r(6));
    tap(16);assert(r(0)==4);tap(32);assert(r(0)==2);
    // Picking and dropping a non-target tray never creates a solution or locks the piece.
    const auto given=r(3);tap(32);tap(1);assert(r(3)==given-1);tap(32);
    cursor(1,2);tap(32);assert(r(0)==3&&r(5)==3);tap(32);tap(16);tap(16);tap(16);
    assert(r(0)==2&&r(3)==2);
    for(int level=0;level<8;level++){solve(level);tap(16);}
    assert(r(0)==6&&r(10)==1);tap(32);assert(r(0)==0);
    joinery_reset();joinery_restore(4);tap(16);tap(2);tap(2);tap(2);tap(2);
    assert(r(0)==1&&r(1)==4&&r(2)==4);tap(16);solve(3);
    puts("PASS native original transforms/collision, blocked trays, exit cancel and all 8 independent stage solutions");
}
