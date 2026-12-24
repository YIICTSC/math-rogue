#include "word-decks.inc"
namespace {
struct State {
  int level, english, untimed, phase, cursor, strikes, wordCount, score, collected, completed, event, last;
  int visible[6], chosen[6], used, len;
} g;
const Deck &deck(){ return decks[g.level][g.english]; }
void clear(){ g.used=0; g.len=0; for(int i=0;i<6;++i)g.chosen[i]=0; }
void unfold(){
  const int first=g.visible[0];
  for(int i=0;i<5;++i)g.visible[i]=g.visible[i+1];
  g.visible[5]=first;
}
int lookup(){
  const auto &d=deck();
  for(int word=0;word<d.dictionarySize;++word){
    bool equal=true;
    for(int pos=0;pos<6;++pos){
      int ch=pos<g.len?d.rack[g.chosen[pos]]:0;
      if(ch!=d.words[word][pos]){equal=false; break;}
    }
    if(equal)return word;
  }
  return -1;
}
void submit(){
  if(g.len<2){g.event=7;return;}
  const int w=lookup(), n=g.len;
  clear();
  if(w<0){g.event=4; if(++g.strikes==3)g.phase=2; return;}
  if(g.collected & (1<<w)){g.event=5;return;}
  g.collected|=1<<w;
  ++g.wordCount;g.score+=20*n;g.last=w+1;g.event=3;
  const auto &d=deck();
  for(int i=0;i<d.n;++i)if(d.lengths[i]==n && !(g.completed&(1<<i))){g.completed|=1<<i;break;}
  if(g.completed==(1<<d.n)-1){g.phase=1;g.event=6;g.score+=40-10*g.strikes;}
}
}
extern "C" void words_begin(int level,int english,int untimed){
  g.level=level>=0&&level<=8?level:0;
  g.english=!!english;g.untimed=!!untimed;
  g.phase=0;g.cursor=0;g.strikes=0;g.wordCount=0;g.score=0;
  g.collected=0;g.completed=0;g.event=0;g.last=0;
  clear();for(int i=0;i<6;++i)g.visible[i]=i;
}
extern "C" int words_tick(int bit,int cut){
  g.event=0;
  if(g.phase)return g.phase;
  if(cut&&!g.untimed){g.phase=3;return g.phase;}
  const int slot=g.visible[g.cursor];
  if(bit&1){g.cursor=(g.cursor+5)%6;g.event=1;}
  else if(bit&2){g.cursor=(g.cursor+1)%6;g.event=1;}
  else if(bit&4){
    if(!(g.used&(1<<slot)) && g.len<6){
      g.chosen[g.len++]=slot;g.used|=1<<slot;g.event=2;
    }
  }
  else if(bit&8){if(g.len>0){g.used&=~(1<<g.chosen[--g.len]);g.event=2;}}
  else if(bit&16)submit();
  else if(bit&32){if(g.len>0)clear();else unfold();g.event=2;}
  return g.phase;
}
extern "C" int words_get(int k){
  if(k>=32&&k<38)return deck().rack[g.visible[k-32]];
  if(k>=40&&k<46)return k-40<g.len?deck().rack[g.chosen[k-40]]:0;
  if(k>=48&&k<54)return g.used&(1<<g.visible[k-48])?1:0;
  if(k>=56&&k<59)return deck().lengths[k-56];
  switch(k){
    case 0:return g.phase;case 1:return g.level;case 2:return g.english;case 3:return g.untimed;
    case 4:return g.cursor;case 5:return g.strikes;case 6:return g.wordCount;case 7:return g.score;
    case 8:return g.collected;case 9:return g.completed;case 10:return g.event;case 11:return g.last;
    case 12:return g.len;default:return 0;
  }
}
