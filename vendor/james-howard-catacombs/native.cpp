#include <cstdio>
extern "C" {
 int ca_begin(int,int);int ca_tick(int);int ca_get(int);
 int ca_cell(int,int);int ca_find(int,int);int ca_cancel();
}
int main(){
 char cmd;int a,b;
 while(std::scanf(" %c%d%d",&cmd,&a,&b)==3){
  switch(cmd){case 'S':ca_begin(a,b);break;case 'T':ca_tick(a);break;
   case 'X':ca_cancel();break;case 'G':std::printf("%d\n",ca_cell(a,b));continue;
   case 'F':std::printf("%d\n",ca_find(a,b));continue;default:return 1;}
  for(int i=0;i<23;i++)std::printf(i==22?"%d\n":"%d,",ca_get(i));
 }
}
