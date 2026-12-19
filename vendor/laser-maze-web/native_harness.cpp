#include <cstdio>
extern "C" {
int lm_reset(int);int lm_press(int);int lm_lock(int);int lm_cell(int);
int lm_hit(int);int lm_ray(int,int);int lm_meta(int);int lm_logic(int,int,int);
}
static void snap(){
  for(int i=0;i<11;++i)printf("%d,",lm_meta(i));
  for(int i=0;i<30;++i)printf("%d,",lm_cell(i));
  for(int i=0;i<25;++i)printf("%d,",lm_hit(i));
  // A simple rolling fingerprint of LCD states; this is not a security primitive.
  for(int j=0;j<2;++j){
    unsigned n=0;for(int i=0;i<4096;++i)n=n*31u+(unsigned)lm_ray(j,i);
    printf("%u,",n);
  }
  puts("");
}
int main(){
 char cmd;int n;
 while(scanf(" %c%d",&cmd,&n)==2){
    if(cmd=='r')lm_reset(n);else if(cmd=='l')lm_lock(n);else if(cmd=='p')lm_press(n);
    snap();
 }
}
