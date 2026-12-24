#include "shelves.inc"
namespace {
struct Sheet { int marks[4], exact, shifted; };
struct Round {
  int level,noTime,phase,cursor,tries,score,event,page,entry[4];
  Sheet proofs[10];
} s;
const Shelf &shelf(){return shelves[s.level];}
void copy4(int *to,const int *from){for(int i=0;i<4;++i)to[i]=from[i];}
void classify(Sheet &row,const int *marks){
  const auto &l=shelf();
  int given[7]={0,0,0,0,0,0,0}, seen[7]={0,0,0,0,0,0,0};
  row.exact=0;row.shifted=0;copy4(row.marks,marks);
  for(int i=0;i<l.n;++i){
    const int want=l.pattern[i], put=marks[i];
    if(want==put)++row.exact;
    else {++given[want];++seen[put];}
  }
  for(int i=1;i<=l.icons;++i)row.shifted+=given[i]<seen[i]?given[i]:seen[i];
}
int pages(){return (2+s.tries+2)/3;}
void submit(){
  const auto &l=shelf();
  if(!l.repeat){
    int physical=0;
    for(int i=0;i<l.n;++i){
      const int bit=1<<s.entry[i];
      if(physical&bit){s.event=5;return;}
      physical|=bit;
    }
  }
  for(int i=0;i<s.tries+2;++i){
    bool same=true;
    for(int j=0;j<l.n;++j)if(s.proofs[i].marks[j]!=s.entry[j]){same=false;break;}
    if(same){s.event=4;return;}
  }
  auto &row=s.proofs[2+s.tries++];
  classify(row,s.entry);s.page=0;s.event=2;
  if(row.exact==l.n){
    s.phase=1;s.event=6;s.score=300-20*(s.tries-1);
  }else if(s.tries>=l.limit){s.phase=2;s.event=7;}
}
}
extern "C" void shelf_begin(int level,int noTime){
  s.level=level>=0&&level<=8?level:0;s.noTime=!!noTime;
  s.phase=0;s.cursor=0;s.tries=0;s.score=0;s.event=0;s.page=0;
  const auto &l=shelf();
  for(int i=0;i<4;++i)s.entry[i]=i<l.n?i+1:0;
  classify(s.proofs[0],l.probes[0]);classify(s.proofs[1],l.probes[1]);
}
extern "C" int shelf_tick(int bit,int expired){
  const auto &l=shelf();
  s.event=0;
  if(s.phase)return s.phase;
  if(expired&&!s.noTime){s.phase=3;return s.phase;}
  if(bit&1){s.cursor=(s.cursor+l.n-1)%l.n;s.event=1;}
  else if(bit&2){s.cursor=(s.cursor+1)%l.n;s.event=1;}
  else if(bit&4){s.entry[s.cursor]=s.entry[s.cursor]%l.icons+1;s.event=1;}
  else if(bit&8){s.entry[s.cursor]=(s.entry[s.cursor]+l.icons-2)%l.icons+1;s.event=1;}
  else if(bit&16)submit();
  else if(bit&32){s.page=(s.page+1)%pages();s.event=3;}
  return s.phase;
}
extern "C" int shelf_get(int k){
  const auto &l=shelf();
  if(k>=16&&k<20)return s.entry[k-16];
  if(k>=20&&k<24)return s.phase==1||s.phase==2?l.pattern[k-20]:0;
  if(k>=32&&k<92){
    const int row=(k-32)/6,col=(k-32)%6;
    if(row>=2+s.tries)return 0;
    const auto &proof=s.proofs[row];
    return col<4?proof.marks[col]:col==4?proof.exact:proof.shifted;
  }
  switch(k){
    case 0:return s.phase;case 1:return s.level;case 2:return s.noTime;case 3:return l.n;case 4:return l.icons;case 5:return l.limit;
    case 6:return s.cursor;case 7:return s.tries;case 8:return s.score;case 9:return s.event;case 10:return s.page;
    case 11:return l.repeat;case 12:return 2+s.tries;default:return 0;
  }
}
