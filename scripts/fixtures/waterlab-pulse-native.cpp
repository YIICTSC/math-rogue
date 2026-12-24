#include <cstdio>
extern "C" void pulse_begin(int,int,int);
extern "C" int pulse_tick(int);
extern "C" int pulse_get(int);
int main(){
 int op,a,b,c;
 while(std::scanf("%d",&op)==1){
  if(op==0){if(std::scanf("%d %d %d",&a,&b,&c)!=3)return 1;pulse_begin(a,b,c);}
  else if(op==1){if(std::scanf("%d",&a)!=1)return 1;pulse_tick(a);}
  else return 2;
  for(int i=0;i<145;i++){
   if((i>=69&&i<=71)||(i>=117&&i<=119))continue;
   std::printf(i==144?"%d\n":"%d ",pulse_get(i));
  }
 }
}
