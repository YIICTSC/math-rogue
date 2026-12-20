#include <cstdio>
extern "C" {
void mt_reset(int,int,int);void mt_input(int);void mt_clock(int);void mt_clear();void mt_pace(int);
int mt_read(int);int mt_cell(int,int);int mt_ink(int,int);
}
int main(){
 int op,a,b,c;
 while(std::scanf("%d",&op)==1){
  switch(op){
  case 0:if(std::scanf("%d%d%d",&a,&b,&c)!=3)return 1;mt_reset(a,b,c);break;
  case 1:if(std::scanf("%d",&a)!=1)return 1;mt_input(a);break;
  case 2:if(std::scanf("%d",&a)!=1)return 1;mt_clock(a);break;
  case 3:mt_clear();break;
  case 4:if(std::scanf("%d",&a)!=1)return 1;mt_pace(a);break;
  default:return 1;
  }
  for(int i=0;i<31;++i)std::printf("%s%d",i?" ":"",mt_read(i));
  for(int i=0;i<84;++i)for(int j=0;j<5;++j)std::printf(" %d",mt_cell(i,j));
  for(int i=0;i<13;++i)for(int j=0;j<8;++j)std::printf(" %d",mt_ink(i,j));
  std::putchar('\n');
 }
}
