#include <iostream>
#include <string>
extern "C" void city_begin(int,int,int);extern "C" int city_key(int);extern "C" int city_tick(int);extern "C" int city_get(int);
int main(){std::string op;int a,b,c;while(std::cin>>op>>a>>b>>c){if(op=="B")city_begin(a,b,c);else if(op=="K")city_key(a);else if(op=="T")city_tick(a);else return 2;for(int i=0;i<328;i++){if(i)std::cout<<',';std::cout<<city_get(i);}std::cout<<'\n';}}
