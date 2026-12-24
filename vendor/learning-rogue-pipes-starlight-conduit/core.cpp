// Independent implementation of Pipes' non-overlapping paired routes (Simon Holmes, BSD-3).
namespace{
constexpr int L=1,R=2,U=4,D=8,A=16,B=32,MAX=81,P=6;
struct Board{int size,count,ends[12];};
constexpr Board levels[8]={
 {5,3,{0,7,6,18,17,24}},
 {5,4,{4,23,22,0,1,13,18,12}},
 {6,4,{35,25,26,19,18,9,8,5}},
 {6,5,{30,12,6,2,3,35,34,9,10,21}},
 {7,5,{6,7,14,47,48,8,15,33,26,24}},
 {7,5,{48,19,26,18,11,44,37,29,36,0}},
 {8,6,{56,47,39,1,0,50,51,11,10,45,37,27}},
 {9,6,{0,46,37,75,66,31,40,5,6,52,43,80}}
};
constexpr Board trialBoard={5,2,{0,12,4,20}};
int status,n,pairs,cursor,active,connected,faults,limit,laid,stage,score,age,variant;
int endpoint[MAX],owner[MAX],links[MAX],path[P][MAX],length[P],closed[P],starts[P],ends[P];
int transform(int pos,int k,int v){int x=pos%k,y=pos/k;if(v&4)x=k-1-x;for(int j=0;j<(v&3);j++){int a=x;x=k-1-y;y=a;}return y*k+x;}
int opposite(int k){return k==L?R:k==R?L:k==U?D:U;}
int step(int pos,int k){if(k==L)return pos%n?pos-1:-1;if(k==R)return pos%n<n-1?pos+1:-1;if(k==U)return pos>=n?pos-n:-1;if(k==D)return pos+n<n*n?pos+n:-1;return -1;}
void clear(int id){if(id<1||id>pairs)return;int i=id-1;if(closed[i]){closed[i]=0;connected--;}
 for(int k=0;k<length[i];k++){int q=path[i][k];links[q]=0;if(!endpoint[q])owner[q]=0;}
 length[i]=0;if(active==id)active=0;
}
void reject(){faults++;if(faults>=limit)status=2;}
}
extern "C" void pipe_begin(int trial,int level,int seed){
 stage=trial?8:(level>=0&&level<8?level:0);const Board& b=trial?trialBoard:levels[stage];n=b.size;pairs=b.count;variant=trial?((seed%8)+8)%8:0;
 status=active=connected=faults=laid=score=age=0;limit=trial?3:5;
 for(int i=0;i<MAX;i++)endpoint[i]=owner[i]=links[i]=0;
 for(int p=0;p<P;p++){length[p]=closed[p]=0;starts[p]=ends[p]=-1;}
 for(int p=0;p<pairs;p++){int a=transform(b.ends[2*p],n,variant),z=transform(b.ends[2*p+1],n,variant);starts[p]=a;ends[p]=z;endpoint[a]=endpoint[z]=owner[a]=owner[z]=p+1;}
 cursor=starts[0];
}
extern "C" int pipe_key(int key){
 if(status)return 0;
 if(key==A){
  if(active||!endpoint[cursor])return 0;
  const int p=endpoint[cursor];if(closed[p-1])clear(p);active=p;path[p-1][0]=cursor;length[p-1]=1;return 2;
 }
 if(key==B){
  if(active){int start=path[active-1][0];clear(active);cursor=start;return 2;}
  if(owner[cursor]&&closed[owner[cursor]-1]){clear(owner[cursor]);return 2;}
  return 0;
 }
 const int to=step(cursor,key);if(to<0)return 0;
 if(!active){cursor=to;return 1;}
 const int p=active-1,len=length[p],start=path[p][0],target=start==starts[p]?ends[p]:starts[p];
 if(len>1&&to==path[p][len-2]){
   links[cursor]&=~key;links[to]&=~opposite(key);
   if(!endpoint[cursor])owner[cursor]=0;
   links[cursor]=0;length[p]--;cursor=to;if(length[p]==1)clear(active);
   return 2;
 }
 if((owner[to]&&(to!=target||endpoint[to]!=active))||len>=MAX){reject();return 3;}
 links[cursor]|=key;links[to]|=opposite(key);owner[to]=active;path[p][len]=to;length[p]++;cursor=to;laid++;
 if(to==target){closed[p]=1;active=0;connected++;if(connected==pairs){status=1;score=100*pairs+50*(limit-faults);}}
 return 2;
}
extern "C" int pipe_tick(int expired){if(!status){if(expired)status=3;else age++;}return status;}
extern "C" int pipe_get(int k){
 switch(k){case 0:return status;case 1:return n;case 2:return pairs;case 3:return cursor;case 4:return active;case 5:return connected;case 6:return faults;case 7:return limit;case 8:return laid;case 9:return stage;case 10:return score;case 11:return age;case 12:return variant;}
 if(k>=20&&k<101)return owner[k-20];
 if(k>=101&&k<182)return links[k-101];
 if(k>=182&&k<263)return endpoint[k-182];
 if(k>=263&&k<269)return length[k-263];
 if(k>=269&&k<275)return closed[k-269];
 if(k>=275&&k<281)return starts[k-275];
 if(k>=281&&k<287)return ends[k-281];
 return -1;
}
