#include <iostream>
extern "C" int arc_begin(int,int);
extern "C" int arc_tick(int);
extern "C" int arc_cancel();
extern "C" int arc_get(int);
extern "C" int arc_sample(int,int);
int main(){
 char op;int v,mode;
 while(std::cin>>op>>v){
  if(op=='b'){if(!(std::cin>>mode))return 2;arc_begin(v,mode);}
  else if(op=='t')arc_tick(v);
  else if(op=='c')arc_cancel();else return 2;
  for(int i=0;i<27;++i)std::cout<<(i?",":"")<<arc_get(i);
  for(int i=0;i<4;++i)std::cout<<','<<arc_sample(i,0)<<','<<arc_sample(i,1);
  std::cout<<'\n';
 }
}
