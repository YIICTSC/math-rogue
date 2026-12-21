#include <iostream>
extern "C" {int duet_begin(int,int);int duet_tick(int);int duet_get(int);}
int main(){int op,a,b;while(std::cin>>op>>a>>b){if(!op)duet_begin(a,b);else duet_tick(a);for(int i=0;i<21;i++)std::cout<<duet_get(i)<<(i==20?'\n':' ');}}