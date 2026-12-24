#include <cstdio>
extern "C" { void crown_begin(int,int); void crown_end(); int crown_step(int); int crown_get(int); }
int main(){int op,a,b;while(std::scanf("%d %d %d",&op,&a,&b)==3){int result=0;if(op==0)crown_begin(a,b);else if(op==1)result=crown_step(a);else if(op==2)crown_end();else return 2;std::printf("%d",result);for(int i=0;i<160;i++)std::printf(" %d",crown_get(i));std::puts("");}return 0;}
