#include <iostream>
extern "C" int ac_begin(int,int,int),ac_tick(int),ac_get(int),ac_tile(int,int),ac_enemy(int,int),ac_room(int,int);
int main(){
 char cmd;int a,b,c;
 while(std::cin>>cmd){
  if(cmd=='B'){if(!(std::cin>>a>>b>>c))return 1;ac_begin(a,b,c);}else if(cmd=='T'){if(!(std::cin>>a))return 1;ac_tick(a);}else return 1;
  for(int i=0;i<27;++i)std::cout<<ac_get(i)<<' ';
  for(int y=0;y<24;++y)for(int x=0;x<34;++x)std::cout<<char('0'+ac_tile(x,y));
  for(int i=0;i<6;++i)for(int j=0;j<5;++j)std::cout<<' '<<ac_enemy(i,j);
  std::cout<<'\n';
 }
}