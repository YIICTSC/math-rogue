#include <iostream>
extern "C" {void leword_begin(int,int,int,int);void leword_tick(int);void leword_cut();int leword_get(int);}
int main(){int a,b,c,d,m;while(std::cin>>a>>b>>c>>d){leword_begin(a,b,c,d);auto print=[](){for(int i=0;i<142;i++){if(i)std::cout<<',';std::cout<<leword_get(i);}std::cout<<'\n';};print();while(std::cin>>m&&m!=-999){if(m==-1)leword_cut();else leword_tick(m);print();}}}
