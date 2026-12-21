#include <iostream>
extern "C" void fold_begin(int,int,int);
extern "C" int fold_tick(unsigned,unsigned);
extern "C" int fold_get(int);
static void out(){for(int k=0;k<16;k++)std::cout<<(k?",":"")<<fold_get(k);std::cout<<'\n';}
int main(){int op,a,b,c;while(std::cin>>op>>a>>b>>c){if(op==0)fold_begin(a,b,c);else if(op==1)fold_tick(a,b);out();}}
