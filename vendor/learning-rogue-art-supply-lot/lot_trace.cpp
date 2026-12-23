#include <cstdio>
#include <cstdlib>
extern "C" {void lot_begin(int,int);int lot_tick(int);int lot_get(int);int lot_timeout();}
static void show(){for(int i=0;i<25;++i){if(i)std::putchar(',');std::printf("%d",lot_get(i));}std::putchar('\n');}
int main(int argc,char** argv){
 if(argc!=4)return 2;
 lot_begin(std::atoi(argv[1]),std::atoi(argv[2]));show();
 for(const char* p=argv[3];*p;++p){int k=0;
  switch(*p){case 'L':k=1;break;case 'R':k=2;break;case 'U':k=4;break;case 'D':k=8;break;case 'A':k=16;break;case 'B':k=32;break;case 'M':k=64;break;case 'T':lot_timeout();show();continue;default:break;}
  lot_tick(k);show();
 }
}
