// Original Learning Rogue specimen-tray puzzle; see nearby published SOURCE.txt.
namespace {
struct Desk { int size; unsigned char anchors[3][2]; unsigned char specimens[6]; };
static constexpr Desk desks[]={
 {3,{{0,6},{2,7},{4,7}}, {1,6,4,0,5,3}},
 {3,{{1,7},{2,6},{0,3}}, {0,7,2,5,4,3}},
 {3,{{0,3},{7,6},{5,1}}, {4,6,1,0,7,3}},
 {3,{{1,4},{3,2},{0,2}}, {6,0,3,1,4,2}},
 {3,{{3,7},{1,3},{4,0}}, {2,7,4,3,6,5}},
 {3,{{5,7},{2,4},{2,3}}, {0,6,5,2,1,7}},
 {3,{{6,2},{0,4},{5,6}}, {3,0,2,7,5,4}},
 {3,{{0,1},{1,5},{2,6}}, {5,1,0,2,3,6}},
 {2,{{0,2},{1,5},{0,0}}, {4,1,2,7,5,6}}
};
enum Event { Idle=0, Cursor=1, Tag=2, Place=3, Lift=4, Taken=5, Missing=6, Mismatch=7, Repeated=8, Clear=9, Timeout=10 };
static struct Run {
 int phase,age,row,token,left,ink,event,serial,score,room,fault,inserts,checks;
 int tray[3],tag[3];
} r;
const Desk& desk(){return desks[r.room];}
void signal(int event){r.event=event;r.serial++;}
int wrap(int n,int bound){return (n+bound)%bound;}
int assigned(){int mask=0;for(int i=0;i<desk().size;i++)if(r.tray[i]>=0)mask|=1<<i;return mask;}
int used(){int mask=0;for(int i=0;i<desk().size;i++)if(r.tray[i]>=0)mask|=1<<r.tray[i];return mask;}
int shared(int i){
 if(i>=desk().size||r.tray[i]<0)return 0;
 const auto a=desk().anchors[i][0],b=desk().anchors[i][1],c=desk().specimens[r.tray[i]];
 return 7&~((a^b)|(a^c));
}
int valid(){int mask=0;for(int i=0;i<desk().size;i++)if(shared(i)&(1<<r.tag[i]))mask|=1<<i;return mask;}
int inspection(){
 const int all=(1<<desk().size)-1;
 if(assigned()!=all)return 1;
 if(valid()!=all)return 2;
 int seen=0;
 for(int i=0;i<desk().size;i++){
  const int m=1<<r.tag[i];if(seen&m)return 3;seen|=m;
 }
 return 0;
}
}
extern "C" {
void trait_begin(int stage,int brief,int external){
 r.phase=r.age=r.row=r.token=r.event=r.serial=r.score=r.fault=r.inserts=r.checks=0;
 r.room=brief?8:(stage>=0&&stage<8?stage:0);r.ink=3;r.left=brief&&!external?360:-1;
 for(int i=0;i<3;i++){r.tray[i]=-1;r.tag[i]=0;}
}
int trait_tick(int key){
 if(r.phase)return 0;
 if(r.age<2000000000)r.age++;
 if(r.left>=0&&--r.left==0){signal(Timeout);return r.phase=3;}
 if(key==1||key==2){r.token=wrap(r.token+(key==1?-1:1),6);signal(Cursor);return 0;}
 if(key==4||key==8){r.row=wrap(r.row+(key==4?-1:1),desk().size+1);signal(Cursor);return 0;}
 if(key==32&&r.row<desk().size){r.tag[r.row]=wrap(r.tag[r.row]+1,3);r.fault=0;signal(Tag);return 0;}
 if(key!=16)return 0;
 if(r.row==desk().size){
  r.checks++;r.fault=inspection();
  if(r.fault){signal(Missing+r.fault-1);return --r.ink==0?(r.phase=2):0;}
  r.score=desk().size*75+r.ink*15;signal(Clear);return r.phase=1;
 }
 if(r.tray[r.row]==r.token){r.tray[r.row]=-1;r.fault=0;signal(Lift);return 0;}
 if((used()&(1<<r.token))!=0){signal(Taken);return 0;}
 r.tray[r.row]=r.token;r.inserts++;r.fault=0;signal(Place);return 0;
}
int trait_get(int k){
 switch(k){
  case 0:return r.phase;case 1:return r.age;case 2:return r.row;case 3:return r.token;case 4:return r.left;
  case 5:return r.ink;case 6:return r.event;case 7:return r.serial;case 8:return r.score;case 9:return r.room;
  case 10:return desk().size;case 11:return assigned();case 12:return valid();case 13:return used();
  case 14:return r.fault;case 15:return r.inserts;case 16:return r.checks;
  default:if(k>=17&&k<20)return r.tray[k-17];if(k>=20&&k<23)return r.tag[k-20];if(k>=23&&k<26)return shared(k-23);return 0;
 }
}
}
#ifdef TRAIT_NATIVE
#include <cstdio>
int main(){
 char c;int a,b,d;
 while(std::scanf(" %c",&c)==1){
  int value=0;
  if(c=='B'){if(std::scanf("%d%d%d",&a,&b,&d)!=3)return 1;trait_begin(a,b,d);}
  else if(c=='T'){if(std::scanf("%d",&a)!=1)return 1;value=trait_tick(a);}
  else return 1;
  std::printf("%d",value);for(int k=0;k<26;k++)std::printf(" %d",trait_get(k));std::putchar('\n');
 }
}
#endif
