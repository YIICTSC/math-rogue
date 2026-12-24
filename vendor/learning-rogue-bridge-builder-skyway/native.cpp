#include <iostream>
extern "C" void bridge_begin(int,int);
extern "C" int bridge_tick(int,int);
extern "C" int bridge_get(int);
int main(){char cmd;int first,second;while(std::cin>>cmd>>first>>second){
 if(cmd=='B')bridge_begin(first,second);else if(cmd=='T')bridge_tick(first,second);else return 2;
 for(int i=0;i<20;i++)std::cout<<(i?",":"")<<bridge_get(i);std::cout<<"\n";
}}
