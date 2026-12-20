#include <cstdio>
extern "C" int rv_begin(int,int),rv_tick(int),rv_cancel(),rv_get(int),rv_cell(int,int),rv_lamp(int,int);
int main(){char cmd;int a,b;while(std::scanf(" %c%d%d",&cmd,&a,&b)==3){
 if(cmd=='B')rv_begin(a,b);else if(cmd=='T')for(int i=0;i<b;++i)rv_tick(a);else if(cmd=='C')rv_cancel();
 bool first=true;auto emit=[&](int q){std::printf(first?"%d":" %d",q);first=false;};
 for(int i=0;i<27;++i)emit(rv_get(i));
 for(int y=0;y<10;++y)for(int x=0;x<10;++x)emit(rv_cell(x,y));
 for(int i=0;i<4;++i)for(int k=0;k<2;++k)emit(rv_lamp(i,k));
 std::puts("");
}}
