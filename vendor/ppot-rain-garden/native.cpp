#include <iostream>
extern "C" int rain_begin(int,int);
extern "C" int rain_tick(int);
extern "C" int rain_cancel();
extern "C" int rain_get(int);
extern "C" int rain_drop(int,int);
int main(){
 char cmd;int value,trial;
 while(std::cin>>cmd>>value){
  if(cmd=='b'){if(!(std::cin>>trial))return 2;rain_begin(value,trial);}
  else if(cmd=='t')rain_tick(value);
  else if(cmd=='c')rain_cancel();
  else return 2;
  for(int i=0;i<25;++i)std::cout<<(i?",":"")<<rain_get(i);
  for(int i=0;i<3;++i)for(int j=0;j<2;++j)std::cout<<','<<rain_drop(i,j);
  std::cout<<'\n';
 }
}
