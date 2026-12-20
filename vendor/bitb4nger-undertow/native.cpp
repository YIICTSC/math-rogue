#include <cstdio>
extern "C"{int ut_begin(int,int);int ut_get(int);int ut_input(int);int ut_tick();int ut_terrain(int,int);int ut_cost(int,int);int ut_unit(int,int);}
int main(){char c;int a,b;while(std::scanf(" %c %d %d",&c,&a,&b)==3){
 if(c=='s')ut_begin(a,b);else if(c=='m')ut_input(a);else if(c=='t')ut_tick();
 for(int i=0;i<25;++i)std::printf("%d,",ut_get(i));
 for(int j=0;j<7;++j)for(int i=0;i<9;++i)std::printf("%d,%d,",ut_terrain(i,j),ut_cost(i,j));
 for(int u=0;u<4;++u)for(int i=0;i<6;++i)std::printf("%d,",ut_unit(u,i));
 std::putchar('\n');
}}
