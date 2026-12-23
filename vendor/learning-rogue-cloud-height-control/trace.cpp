#include <cstdio>
#include <cstdlib>
extern "C" void height_begin(int,int);
extern "C" int height_step(int,int);
extern "C" int height_end();
extern "C" int height_get(int);
static void print(){for(int i=0;i<17;++i)std::printf("%s%d",i?",":"",height_get(i));std::putchar('\n');}
int main(int argc,char** argv){
 if(argc<3)return 2;
 height_begin(std::atoi(argv[1]),std::atoi(argv[2]));print();
 int held,edge;
 while(std::scanf("%d %d",&held,&edge)==2){if(held<0)height_end();else height_step(held,edge);print();}
}
