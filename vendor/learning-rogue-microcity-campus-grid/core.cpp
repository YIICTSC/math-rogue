// Original educational campus grid. Only public MicroCity release/README facts were referenced.
namespace{
constexpr int W=8,H=6,N=48;
enum Kind{LAND,WATER,SOURCE,WIRE,HOME,SCHOOL,FIRESTATION,PARK,SHOP,RUBBLE};
constexpr int costs[8]={2,4,5,3,4,6,1,0};
constexpr int kinds[8]={WIRE,HOME,FIRESTATION,PARK,SHOP,SOURCE,LAND,LAND};
constexpr int shortTools[5]={0,2,1,6,7},fullTools[8]={0,1,2,3,4,5,6,7};
constexpr int goals[8]={8,10,12,14,16,18,20,22};
struct Shore{int count,cells[20];};
constexpr Shore shores[8]={
 {9,{0,8,16,24,32,40,5,6,7}},
 {9,{5,6,7,13,14,15,22,23,40}},
 {18,{0,1,2,3,4,5,6,7,8,15,16,23,24,31,32,39,40,47}},
 {8,{0,8,13,21,29,37,45,47}},
 {8,{5,13,29,37,45,0,8,40}},
 {10,{0,1,6,7,8,15,40,41,46,47}},
 {14,{0,8,5,6,7,13,14,15,37,38,39,45,46,47}},
 {13,{6,7,14,15,22,23,30,31,38,39,46,47,45}}
};
int kind[N],powered[N],coverage[N],burn[N],health[N],residents[N],status,cursor,tool,year,funds,population,poweredHomes,schoolIndex,sourceIndex,income,upkeep,balance,target,stage,score,minYear,maxYears,reason,variant,actions,buildings,liveWires,rescues,message,age,sources,freeMode,trial,wireCount,schoolSafe;
int dist(int a,int b){int dx=a%W-b%W,dy=a/W-b/W;return (dx<0?-dx:dx)+(dy<0?-dy:dy);}
int transform(int p,int v){int x=p%W,y=p/W;if(v&1)x=W-1-x;if(v&2)y=H-1-y;return y*W+x;}
int adjacent(int a,int bit){if(bit==1)return a%W?a-1:-1;if(bit==2)return a%W<W-1?a+1:-1;if(bit==4)return a>=W?a-W:-1;if(bit==8)return a+W<N?a+W:-1;return -1;}
int durability(int k){return k==SOURCE||k==FIRESTATION||k==SCHOOL?3:k==HOME||k==SHOP?2:1;}
void place(int at,int k){kind[at]=k;burn[at]=residents[at]=0;health[at]=k==LAND||k==WATER||k==RUBBLE?0:durability(k);}
bool special(int p){constexpr int known[]={17,20,11,27,18,19,10,25,33,26,34,42,44,30,4,6,12};for(int z:known)if(z==p)return true;return false;}
bool relay(int k){return k==SOURCE||k==WIRE;}
void power(){
 int queue[N],head=0,tail=0;for(int i=0;i<N;i++){powered[i]=coverage[i]=0;if(kind[i]==SOURCE){powered[i]=1;queue[tail++]=i;}}
 while(head<tail){int a=queue[head++];for(int bit=1;bit<=8;bit*=2){int b=adjacent(a,bit);if(b>=0&&!powered[b]&&relay(kind[b])){powered[b]=1;queue[tail++]=b;}}}
 for(int i=0;i<N;i++)if(kind[i]==HOME||kind[i]==SCHOOL||kind[i]==FIRESTATION||kind[i]==PARK||kind[i]==SHOP){
  for(int bit=1;bit<=8;bit*=2){int b=adjacent(i,bit);if(b>=0&&relay(kind[b])&&powered[b])powered[i]=1;}
 }
 for(int i=0;i<N;i++)if(kind[i]==FIRESTATION&&powered[i]&&!burn[i])for(int a=0;a<N;a++)if(dist(a,i)<=3)coverage[a]=1;
}
void stats(){
 power();population=poweredHomes=buildings=liveWires=sources=wireCount=income=upkeep=0;
 for(int i=0;i<N;i++){
  const int k=kind[i];if(k>=SOURCE&&k<=SHOP)buildings++;
  if(k==SOURCE){sources++;upkeep+=2;}if(k==WIRE){wireCount++;if(powered[i])liveWires++;}
  if(k==SCHOOL||k==FIRESTATION)upkeep++;
  if(k==HOME){population+=residents[i];if(powered[i]&&!burn[i]){poweredHomes++;income+=2;}}
  if(k==SHOP&&powered[i]&&!burn[i])income+=3;
 }
 upkeep+=wireCount/6;balance=income-upkeep;schoolSafe=kind[schoolIndex]==SCHOOL&&health[schoolIndex]>0&&powered[schoolIndex]&&coverage[schoolIndex]&&!burn[schoolIndex];
 int cash=funds<0?0:funds>99?99:funds;
 score=population*100+poweredHomes*20+rescues*25+2*cash+year*10;
}
bool parkNear(int at){for(int i=0;i<N;i++)if(kind[i]==PARK&&dist(i,at)<=2)return true;return false;}
void lose(int r){status=2;reason=r;message=5;}
void annual(){
 if(status)return;year++;actions++;message=4;
 stats();
 // Independent deterministic city-event schedule. The initial school is already at risk.
 if(!trial&&year%2==0){
  int homes[N],count=0;for(int i=0;i<N;i++)if(kind[i]==HOME||kind[i]==SHOP)homes[count++]=i;
  if(count){int a=homes[(year+stage+variant)%count];burn[a]=1;}
 }
 for(int i=0;i<N;i++)if(burn[i]){
  if(coverage[i]){burn[i]=0;rescues++;}
  else if(--health[i]<=0){place(i,RUBBLE);}
 }
 stats();
 for(int i=0;i<N;i++)if(kind[i]==HOME){
  if(powered[i]&&!burn[i]){int n=residents[i]+2+(schoolSafe?2:0)+(parkNear(i)?1:0);residents[i]=n>6?6:n;}
  else residents[i]=residents[i]>2?residents[i]-2:0;
 }
 stats();funds+=balance;stats();
 if(kind[schoolIndex]!=SCHOOL){lose(1);return;}
 if(funds<0){lose(2);return;}
 if(!freeMode&&year>=minYear&&schoolSafe&&poweredHomes>=2&&population>=target){status=1;return;}
 if(!trial&&!freeMode&&year>=maxYears){lose(3);return;}
}
}
extern "C" void city_begin(int isTrial,int level,int seed){
 trial=isTrial!=0;stage=trial?9:(level>=0&&level<=8?level:0);freeMode=!trial&&stage==8;
 variant=trial?((seed%8)+8)%8:stage;int flip=variant&3,shape=trial?variant:(freeMode?6:stage);
 for(int i=0;i<N;i++){kind[i]=LAND;powered[i]=coverage[i]=burn[i]=health[i]=residents[i]=0;}
 const auto& s=shores[shape%8];
 for(int j=0;j<s.count;j++)if(!special(s.cells[j]))place(transform(s.cells[j],flip),WATER);
 sourceIndex=transform(17,flip);schoolIndex=transform(20,flip);place(sourceIndex,SOURCE);place(schoolIndex,SCHOOL);
 place(transform(11,flip),HOME);place(transform(27,flip),HOME);
 if(!trial&&!freeMode&&(stage==3||stage==6))place(transform(30,flip),SOURCE);
 if(!trial&&stage==5)place(transform(12,flip),PARK);
 burn[schoolIndex]=1;health[schoolIndex]=trial?2:3;
 cursor=sourceIndex;tool=0;status=year=reason=actions=rescues=message=age=0;
 funds=trial?10:(freeMode?60:16+stage*2);target=trial?8:(freeMode?0:goals[stage]);
 minYear=trial?1:(freeMode?0:stage==0?1:stage>=6?3:2);maxYears=trial||freeMode?0:5+stage/2;stats();
}
extern "C" int city_key(int bit){
 if(status)return 0;
 if(bit==1||bit==2||bit==4||bit==8){int a=adjacent(cursor,bit);if(a<0)return 0;cursor=a;message=0;return 1;}
 if(bit==32){const int* a=trial?shortTools:fullTools;int count=trial?5:8;for(int i=0;i<count;i++)if(a[i]==tool){tool=a[(i+1)%count];message=0;return 1;}return 0;}
 if(bit!=16)return 0;
 if(tool==7){annual();return 2;}
 if(funds<costs[tool]){message=2;return 3;}
 if(tool==6){
  if(cursor==schoolIndex||cursor==sourceIndex||kind[cursor]<SOURCE){message=3;return 3;}
  place(cursor,LAND);
 }else{
  if(kind[cursor]!=LAND){message=3;return 3;}
  place(cursor,kinds[tool]);
 }
 funds-=costs[tool];actions++;message=1;stats();return 2;
}
extern "C" int city_tick(int expired){if(!status){if(expired)status=3;else if(age<2147483646)age++;}return status;}
extern "C" int city_get(int k){
 switch(k){case 0:return status;case 1:return cursor;case 2:return tool;case 3:return year;case 4:return funds;case 5:return population;case 6:return poweredHomes;case 7:return health[schoolIndex];case 8:return powered[schoolIndex];case 9:return coverage[schoolIndex];case 10:return income;case 11:return upkeep;case 12:return balance;case 13:return target;case 14:return stage;case 15:return score;case 16:return minYear;case 17:return maxYears;case 18:return reason;case 19:return variant;case 20:return actions;case 21:return buildings;case 22:return liveWires;case 23:return rescues;case 24:return message;case 25:return age;case 26:return schoolIndex;case 27:return sources;case 28:return freeMode;case 29:return trial;case 30:return schoolSafe;case 31:return wireCount;case 32:return sourceIndex;}
 if(k>=40&&k<88)return kind[k-40];
 if(k>=88&&k<136)return powered[k-88];
 if(k>=136&&k<184)return coverage[k-136];
 if(k>=184&&k<232)return burn[k-184];
 if(k>=232&&k<280)return health[k-232];
 if(k>=280&&k<328)return residents[k-280];
 return -1;
}
