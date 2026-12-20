#include <iostream>
extern "C" int dk_score(unsigned,int);
extern "C" void dk_begin(int,int);
extern "C" void dk_tick(int);
extern "C" int dk_get(int);
int main(){char op;while(std::cin>>op){
 int a,b;
 if(op=='s'){std::cin>>a>>b;std::cout<<dk_score(unsigned(a),b)<<'\n';continue;}
 if(op=='b'){std::cin>>a>>b;dk_begin(a,b);}
 if(op=='t'){std::cin>>a;dk_tick(a);}
 for(int i=0;i<23;++i){if(i)std::cout<<',';std::cout<<dk_get(i);}std::cout<<'\n';
}}
