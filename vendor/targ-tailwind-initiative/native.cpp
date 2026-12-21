#include <iostream>
extern "C" {int tailwind_begin(int,int);int tailwind_tick(int);int tailwind_get(int);}
int main(){int op,a,b;while(std::cin>>op>>a>>b){if(!op)tailwind_begin(a,b);else tailwind_tick(a);for(int i=0;i<22;i++)std::cout<<tailwind_get(i)<<(i==21?'\n':' ');}}
