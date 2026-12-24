// Single Ennead: Starcard Court — independent classroom card arrangement.
namespace {
const int decks[9][10][4]={
{{1,5,7,9},{7,5,2,8},{1,4,9,9},{4,5,3,8},{6,1,1,4},{7,8,5,3},{3,1,7,9},{4,1,4,4},{9,9,9,7},{8,3,2,4}},
{{9,6,1,1},{3,6,7,6},{9,6,4,9},{9,2,6,4},{5,9,1,2},{4,1,3,6},{6,1,9,8},{7,8,7,5},{7,1,6,5},{5,6,7,1}},
{{8,3,5,2},{3,7,7,9},{9,7,3,4},{5,5,1,4},{4,3,1,5},{2,8,2,4},{3,5,3,1},{1,6,6,6},{9,7,2,3},{3,9,4,2}},
{{8,4,4,8},{4,8,7,7},{5,8,2,3},{9,2,9,4},{2,6,1,8},{9,6,9,8},{6,5,9,9},{5,8,8,8},{7,8,8,5},{9,6,5,4}},
{{7,5,7,9},{8,9,7,4},{4,9,2,2},{5,5,4,9},{1,5,9,2},{1,4,7,6},{8,5,2,7},{3,6,7,9},{5,9,4,3},{7,9,1,1}},
{{7,6,1,1},{9,1,3,7},{4,6,6,6},{1,7,7,1},{8,8,5,9},{8,2,5,1},{1,4,8,6},{6,4,9,1},{6,2,9,1},{4,2,7,2}},
{{2,3,9,7},{5,7,3,5},{9,7,5,5},{9,5,2,6},{7,2,5,3},{5,4,4,8},{8,4,2,4},{9,2,3,3},{4,3,2,7},{2,5,4,3}},
{{2,4,3,8},{5,8,3,2},{8,9,4,4},{5,7,6,6},{6,1,5,6},{3,2,2,3},{1,9,8,7},{7,9,1,4},{2,9,7,5},{9,8,9,9}},
{{4,9,7,2},{3,8,3,7},{2,3,4,8},{2,3,6,8},{9,5,8,3},{6,4,7,6},{4,6,9,6},{5,2,7,4},{1,1,5,1},{6,5,3,5}}
};
const int rules[9]={0,0,0,1,1,1,2,2,0};
int stage,untimed,phase,mode,cursor,pick,used,placed,flash,last,who,invalid;
int cell[9], owner[9];
int around(int pos,int d){
  int x=pos%3,y=pos/3;
  if(d==0)--y; else if(d==1)++x; else if(d==2)++y; else --x;
  return x<0||x>2||y<0||y>2?-1:y*3+x;
}
bool wins(int a,int b){
  return a>b||(rules[stage]==1&&a==b)||(rules[stage]==2&&a==1&&b==9);
}
int getCount(int side){
  int n=0;
  for(int i=0;i<9;++i) if(cell[i]&&owner[i]==side)++n;
  for(int j=side*5;j<side*5+5;++j) if(!(used&(1<<j)))++n;
  return n;
}
int nextPick(int step) {
  for(int n=1;n<=5;++n) {
    int p=(pick+step*n+10)%5;
    if(!(used&(1<<p)))return p;
  }
  return pick;
}
int firstSpace(){
  for(int p=0;p<9;++p) if(!cell[p]) return p;
  return 0;
}
void put(int id,int pos,int side){
  used|=1<<id;cell[pos]=id+1;owner[pos]=side;++placed;flash=0;last=pos;who=side;
  for(int d=0;d<4;++d){
    const int n=around(pos,d);
    if(n<0||!cell[n]||owner[n]==side)continue;
    if(wins(decks[stage][id][d],decks[stage][cell[n]-1][(d+2)%4])){
      owner[n]=side;flash|=1<<n;
    }
  }
}
void result(){
  if(placed!=9)return;
  phase=(getCount(0)>getCount(1))?1:2;
}
void rival(){
  int best=-1,bestCell=-1,high=-1;
  for(int id=5;id<10;++id){
    if(used&(1<<id))continue;
    for(int p=0;p<9;++p){
      if(cell[p])continue;
      int flips=0,guard=0;
      for(int d=0;d<4;++d){
        const int n=around(p,d);
        if(n<0)continue;
        if(!cell[n])guard+=decks[stage][id][d];
        else if(owner[n]==0&&wins(decks[stage][id][d],decks[stage][cell[n]-1][(d+2)%4]))++flips;
      }
      const int merit=128*flips+guard;
      if(merit>high){high=merit;best=id;bestCell=p;}
    }
  }
  if(best<0)return;
  put(best,bestCell,1);result();
  if(!phase){mode=0;pick=nextPick(1);cursor=firstSpace();}
}
}
extern "C" void star_begin(int n,int slow){
 stage=n>=0&&n<=8?n:0;untimed=!!slow;phase=mode=used=placed=flash=invalid=0;cursor=pick=0;last=who=-1;
 for(int i=0;i<9;++i){cell[i]=0;owner[i]=-1;}
 if(stage==8){
   // Six valid alternating placements set this compact three-space endgame.
   const int ids[6]={0,5,1,6,2,7}, sites[6]={0,1,3,4,6,7};
   for(int i=0;i<6;++i)put(ids[i],sites[i],i%2);
   flash=0;last=-1;who=-1;pick=3;cursor=firstSpace();
 }
}
extern "C" int star_tick(int key,int expired){
 if(phase)return phase;
 if(expired&&!untimed){phase=3;return phase;}
 invalid=0;
 if(mode==2){if(key==128)rival();return phase;}
 if(mode==0){
   if(key==1||key==4)pick=nextPick(-1);
   if(key==2||key==8)pick=nextPick(1);
   if(key==16){mode=1;cursor=firstSpace();}
   return phase;
 }
 if(key==32){mode=0;return phase;}
 int x=cursor%3,y=cursor/3;
 if(key==1)x=(x+2)%3; if(key==2)x=(x+1)%3;
 if(key==4)y=(y+2)%3; if(key==8)y=(y+1)%3;
 cursor=y*3+x;
 if(key==16){
   if(cell[cursor])invalid=1;
   else if(!(used&(1<<pick))){
     put(pick,cursor,0);result();
     if(!phase)mode=2;
   }
 }
 return phase;
}
extern "C" int star_get(int k){
 if(k==0)return phase;if(k==1)return stage;if(k==2)return mode;if(k==3)return cursor;if(k==4)return pick;
 if(k==5)return getCount(0);if(k==6)return getCount(1);if(k==7)return used;if(k==8)return placed;if(k==9)return rules[stage];
 if(k==10)return phase==1?200+40*(getCount(0)-5):0;if(k==11)return flash;if(k==12)return last;if(k==13)return who;if(k==14)return invalid;
 if(k>=20&&k<29)return cell[k-20];
 if(k>=30&&k<39)return owner[k-30];
 if(k>=40&&k<80)return decks[stage][(k-40)/4][(k-40)%4];
 return 0;
}
