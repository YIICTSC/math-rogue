#include <iostream>
extern "C" int fr_begin(int,int),fr_tick(),fr_command(int),fr_get(int),fr_hand(int,int),fr_card(int,int),fr_preview(int,int);
int main(){
 char mode;int a,b;
 while(std::cin>>mode){
  if(mode=='B'){if(!(std::cin>>a>>b))return 1;fr_begin(a,b);}else if(mode=='C'){if(!(std::cin>>a))return 1;fr_command(a);}
  else if(mode=='T')fr_tick();else return 1;
  for(int i=0;i<28;++i){if(i)std::cout<<' ';std::cout<<fr_get(i);}
  for(int i=0;i<8;++i){for(int j=0;j<3;++j)std::cout<<' '<<fr_hand(i,j);for(int j=0;j<4;++j)std::cout<<' '<<fr_preview(i,j);}
  std::cout<<'\n';
 }
}