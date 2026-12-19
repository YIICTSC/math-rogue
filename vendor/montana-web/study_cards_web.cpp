// Browser state, own decks/card handling, and exact author action shim.
using byte=unsigned char;
static constexpr byte gap=98;
static byte spel[13][4],x,y,Cx,Cy,card,tip,game;
#include "../montana/move.inc"
#include "study_decks.inc"
static constexpr int lessons=sizeof(decks)/sizeof(decks[0]);
static int mode,lesson,phase,moves,deals,flags,before,after,hinting,matched;
static bool hints[52];
static unsigned int seed;
static int position(){return Cy*13+Cx;}
static bool validCard(int a){return a>=0&&a<52&&(a%13)!=0;}
static unsigned nextRandom(){
 seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return seed;
}
static void randomize(byte* bag,int n){
 for(int i=n-1;i>0;--i){int j=nextRandom()%static_cast<unsigned>(i+1);const auto k=bag[i];bag[i]=bag[j];bag[j]=k;}
}
static int prefix(int y0){
 const int first=spel[0][y0];if(!validCard(first)||first%13!=1)return 0;
 int n=1;while(n<12&&spel[n][y0]==first+n)++n;return n;
}
static void count(){
 matched=0;for(int y0=0;y0<4;++y0)matched+=prefix(y0);
 if(matched==48)phase=1;
}
static void clearHints(){
 hinting=0;for(int i=0;i<52;++i)hints[i]=false;
}
static void fill(bool keep){
 byte bag[52];bool protectedCard[52]{};
 for(int y0=0;y0<4;++y0){
  const int stable=keep?prefix(y0):0;
  for(int x0=0;x0<13;++x0){
   if(x0<stable)protectedCard[spel[x0][y0]]=true;
   else spel[x0][y0]=99;
  }
 }
 int n=0;for(int i=0;i<52;++i)if(!protectedCard[i])bag[n++]=validCard(i)?i:gap;
 randomize(bag,n);
 int i=0;for(int y0=0;y0<4;++y0)for(int x0=0;x0<13;++x0)if(spel[x0][y0]==99)spel[x0][y0]=bag[i++];
 Cx=Cy=0;while(Cx<12&&spel[Cx][Cy]==gap)++Cx;
 before=after=-1;clearHints();count();
}
static void open(int chosenMode,int level,unsigned inputSeed,int options){
 mode=chosenMode;lesson=level;phase=0;moves=0;flags=options&3;deals=(flags&2)?3:-1;seed=inputSeed?inputSeed:0x5d212b8u;
 before=after=-1;clearHints();
 if(mode==1){fill(false);return;}
 const auto& d=decks[lesson];for(int i=0;i<52;++i)spel[i%13][i/13]=d.cards[i];
 Cx=d.start%13;Cy=d.start/13;count();
}
static void exactHints(){
 const auto priorX=Cx,priorY=Cy;
 byte old[13][4];
 for(int cx=0;cx<13;++cx)for(int cy=0;cy<4;++cy)old[cx][cy]=spel[cx][cy];
 for(int i=0;i<52;++i){
  Cx=i%13;Cy=i/13;
  if(!validCard(spel[Cx][Cy])){hints[i]=false;continue;}
  verplaats();
  hints[i]=tip==0;
  if(!tip)for(int cx=0;cx<13;++cx)for(int cy=0;cy<4;++cy)spel[cx][cy]=old[cx][cy];
 }
 Cx=priorX;Cy=priorY;hinting=1;
}
static void select(){
 if(hinting){clearHints();return;}
 const byte candidate=spel[Cx][Cy];
 if(validCard(candidate)){
  const int old=position();
  verplaats(); // original same-suit + immediately next rank, any 2 in the first open left cell
  if(tip==0){
    ++moves;before=old;after=-1;
    for(int i=0;i<52;++i)if(spel[i%13][i/13]==candidate){after=i;break;}
    count();return;
  }
 }
 if(flags&1)exactHints();
}
static void press(int key){
 if(phase)return;
 if(key==16){select();return;}
 if(mode==1&&key==32){
   if(deals>0&&--deals==0){phase=2;clearHints();return;}
   fill(true);return;
 }
 if(hinting)clearHints();
 if(key==1&&Cy>0)--Cy;
 if(key==2&&Cx>0)--Cx;
 if(key==4&&Cy<3)++Cy;
 if(key==8&&Cx<12)++Cx;
}
#if defined(__wasm__)
 #define API(n) extern "C" __attribute__((export_name(#n))) int n
#else
 #define API(n) extern "C" int n
#endif
API(mt_start)(int kind,int number,int inputSeed,int options){
 if(kind<0||kind>2||number<0||number>=lessons)return 0;
 open(kind,kind==2?0:number,static_cast<unsigned>(inputSeed),options);return 1;
}
API(mt_press)(int key){press(key);return phase;}
API(mt_get)(int key){
 switch(key){case 0:return mode;case 1:return lesson;case 2:return phase;case 3:return position();
 case 4:return moves;case 5:return deals;case 6:return hinting;case 7:return matched;case 8:return before;
 case 9:return after;case 10:return lessons;case 11:return flags;default:return -1;}
}
API(mt_card)(int pos){return pos>=0&&pos<52?spel[pos%13][pos/13]:-1;}
API(mt_hint)(int pos){return pos>=0&&pos<52&&hinting?hints[pos]:0;}
