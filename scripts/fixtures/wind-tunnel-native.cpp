#include <cstdio>
extern "C" void tunnel_begin(int,int,int);
extern "C" int tunnel_tick(int);
extern "C" int tunnel_get(int);
extern "C" int tunnel_wall(int,int);
int main(){
 int op, a,b,c;
 while(std::scanf("%d",&op)==1){
  if(op==0){if(std::scanf("%d %d %d",&a,&b,&c)!=3)return 1;tunnel_begin(a,b,c);}
  else if(op==1){if(std::scanf("%d",&a)!=1)return 1;tunnel_tick(a);}
  else if(op==2){if(std::scanf("%d %d",&a,&b)!=2)return 1;std::printf("%d\n",tunnel_wall(a,b));continue;}
  else return 2;
  for(int i=0;i<28;i++)std::printf(i==27?"%d\n":"%d ",tunnel_get(i));
 }
}
