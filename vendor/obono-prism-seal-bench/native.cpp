#include <iostream>
extern "C" {int prism_begin(int,int); int prism_tick(int); int prism_get(int);}
int main(){int op,a,b;while(std::cin>>op>>a>>b){if(op==0)prism_begin(a,b);else prism_tick(a);for(int k=0;k<19;k++)std::cout<<prism_get(k)<<(k==18?'\n':' ');} }
