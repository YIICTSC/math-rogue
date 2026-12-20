#include <iostream>
extern "C" int pc_start(int,int),pc_tick(int),pc_cancel(),pc_get(int);
int main(){char op;int a,b;while(std::cin>>op){if(op=='s'){std::cin>>a>>b;pc_start(a,b);}else if(op=='t'){std::cin>>a;pc_tick(a);}else pc_cancel();
 for(int i=0;i<31;++i){if(i)std::cout<<',';std::cout<<pc_get(i);}std::cout<<'\n';
}}
