#include <iostream>
#include <string>
extern "C" void curly_begin(int,int,int,int);
extern "C" int curly_key(int);
extern "C" int curly_tick(int);
extern "C" int curly_get(int);
int main(){std::string op;int a,b,c,d;while(std::cin>>op>>a>>b>>c>>d){
 if(op=="B")curly_begin(a,b,c,d);else if(op=="K")curly_key(a);else if(op=="T")curly_tick(a);else return 2;
 for(int i=0;i<22;i++){if(i)std::cout<<',';std::cout<<curly_get(i);}std::cout<<'\n';
 }return 0;}
