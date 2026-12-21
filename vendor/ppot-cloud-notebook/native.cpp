#include <iostream>
extern "C" {int cloud_begin(int,int);int cloud_tick(int);int cloud_get(int);int cloud_cell(int);}
int main(){int op,a,b;while(std::cin>>op>>a>>b){if(!op)cloud_begin(a,b);else cloud_tick(a);for(int i=0;i<17;i++)std::cout<<cloud_get(i)<<' ';for(int i=0;i<15;i++)std::cout<<cloud_cell(i)<<(i==14?'\n':' ');}}