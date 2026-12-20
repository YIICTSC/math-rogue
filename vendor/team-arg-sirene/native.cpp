#include <cstdio>
extern "C" int si_begin(int,int),si_tick(int),si_get(int),si_gate(int,int),si_hazard(int,int),si_cancel();
int main(){char cmd;int a,b;while(std::scanf(" %c%d%d",&cmd,&a,&b)==3){
 if(cmd=='B')si_begin(a,b);else if(cmd=='T')for(int i=0;i<b;++i)si_tick(a);else if(cmd=='C')si_cancel();
 bool first=true;auto emit=[&](int q){std::printf(first?"%d":" %d",q);first=false;};
 for(int i=0;i<28;++i)emit(si_get(i));
 for(int i=0;i<4;++i)for(int k=0;k<3;++k)emit(si_gate(i,k));
 for(int i=0;i<3;++i)for(int k=0;k<3;++k)emit(si_hazard(i,k));
 std::puts("");
}}
