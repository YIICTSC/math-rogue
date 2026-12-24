#include <iostream>
#include <string>
extern "C" void block_begin(int,int);extern "C" int block_key(int);extern "C" int block_tick(int);extern "C" int block_get(int);
extern "C" void block_restore_begin(int,int,int,int,int,int,int,int,int,int);
extern "C" int block_restore_cell(int,int);extern "C" int block_restore_end();
int main(){std::string cmd;int a[10];while(std::cin>>cmd){for(auto& n:a)if(!(std::cin>>n))return 2;
 if(cmd=="B")block_begin(a[0],a[1]);else if(cmd=="K")block_key(a[0]);else if(cmd=="T")block_tick(a[0]);else if(cmd=="R")block_restore_begin(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9]);else if(cmd=="C")block_restore_cell(a[0],a[1]);else if(cmd=="E")block_restore_end();else return 2;
 for(int i=0;i<70;i++){if(i)std::cout<<',';std::cout<<block_get(i);}std::cout<<'\n';}}
