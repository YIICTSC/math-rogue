#include <iostream>
#include <string>
extern "C" void pipe_begin(int,int,int);
extern "C" int pipe_key(int);
extern "C" int pipe_tick(int);
extern "C" int pipe_get(int);
int main(){std::string cmd;int a,b,c;while(std::cin>>cmd>>a>>b>>c){if(cmd=="B")pipe_begin(a,b,c);else if(cmd=="K")pipe_key(a);else if(cmd=="T")pipe_tick(a);else return 2;for(int i=0;i<287;i++){if(i)std::cout<<',';std::cout<<pipe_get(i);}std::cout<<'\n';}}
