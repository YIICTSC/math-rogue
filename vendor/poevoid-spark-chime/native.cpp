#include <cstdio>
extern "C" int sc_get(int);
extern "C" int sc_claim(int);
extern "C" int sc_point(int,int);
extern "C" void sc_begin(int,int,int);
extern "C" void sc_step(int);
int main(){
 int tag,a,b,c;
 while(std::scanf("%d%d%d%d",&tag,&a,&b,&c)==4){
  if(tag==2){std::printf("%d %d\n",sc_claim(a),sc_point(b,c));continue;}
  if(tag==0)sc_begin(a,b,c);else{for(int i=0;i<b;++i)sc_step(a);}
  for(int i=0;i<18;++i)std::printf("%d%s",sc_get(i),(i==17)?"\n":" ");
 }
}
