#include <iostream>
#include <string>
extern "C" int ll_start(int,int),ll_tick(int),ll_get(int),ll_cell(int),ll_cancel();
int main(){char op;int a,b;while(std::cin>>op){if(op=='s'){std::cin>>a>>b;ll_start(a,b);}else if(op=='t'){std::cin>>a;ll_tick(a);}else if(op=='r')ll_cancel();
 for(int i=0;i<20;++i)std::cout<<ll_get(i)<<',';
 for(int i=0;i<60;++i)std::cout<<char(ll_cell(i));std::cout<<'\n';
}}
