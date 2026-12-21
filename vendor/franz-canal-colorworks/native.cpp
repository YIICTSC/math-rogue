#include <iostream>
extern "C" {int canal_begin(int,int);int canal_tick(int);int canal_get(int);int canal_tile(int);}
int main(){int op,a,b;while(std::cin>>op>>a>>b){if(!op)canal_begin(a,b);else canal_tick(a);for(int k=0;k<16;++k)std::cout<<canal_get(k)<<' ';for(int i=0;i<35;i++)std::cout<<canal_tile(i)<<(i==34?'\n':' ');}}
