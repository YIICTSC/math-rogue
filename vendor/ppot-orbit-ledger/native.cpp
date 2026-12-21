#include <iostream>
extern "C" {int ledger_begin(int,int);int ledger_tick(int);int ledger_get(int);int ledger_card(int);}
int main(){int op,a,b;while(std::cin>>op>>a>>b){if(!op)ledger_begin(a,b);else ledger_tick(a);for(int i=0;i<22;i++)std::cout<<ledger_get(i)<<' ';for(int j=0;j<8;j++)std::cout<<ledger_card(j)<<(j==7?'\n':' ');}}
