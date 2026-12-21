#include <cstdio>
extern "C" void sm_start(int,int);
extern "C" void sm_tick(int);
extern "C" int sm_get(int);
extern "C" int sm_route(int);
int main(){
 int cmd,arg2=0,arg3=0;
 while(std::scanf("%d",&cmd)==1){
  if(cmd==0){if(std::scanf("%d%d",&arg2,&arg3)!=2)return 1;sm_start(arg2,arg3);}
  else sm_tick(cmd-1);
  for(int field=0;field<21;++field)std::printf("%d,",sm_get(field));
  for(int i=0;i<=sm_get(8);++i)std::printf("%d%s",sm_route(i),i==sm_get(8)?"\n":",");
 }
}
