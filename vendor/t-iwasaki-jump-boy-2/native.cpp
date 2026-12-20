#include <cstdio>
extern "C" {int jb_begin(int,int,int);int jb_tick(int);int jb_get(int);int jb_enabled(int);int jb_bolt(int,int);}
int main(){char c;int a,b,d;while(std::scanf(" %c %d %d %d",&c,&a,&b,&d)==4){
 if(c=='s')jb_begin(a,b,d);else jb_tick(a);
 for(int i=0;i<30;++i)std::printf("%d,",jb_get(i));
 for(int i=0;i<16;++i)std::printf("%d,",jb_enabled(i));
 for(int i=0;i<3;++i)for(int j=0;j<2;++j)std::printf("%d,",jb_bolt(i,j));
 std::putchar('\n');
}}
