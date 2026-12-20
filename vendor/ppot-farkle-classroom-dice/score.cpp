// SPDX-License-Identifier: Apache-2.0
// Score table adapted from Press Play On Tape, Farkle / PlayGameState.cpp (664–835).
// Modified for Learning Rogue: counted faces, validated input, no source media or UI.
extern "C" int dk_score(unsigned dice, int strict) {
  int tally[7]={}; int count=0, sum=0;
  for(int i=0;i<6;++i){
    int d=(dice>>(i*4))&15;
    if(d>6)return 0;
    if(d){++tally[d];++count;}
  }
  bool straight=count==6, pairs=count==6;int pairCount=0;
  for(int d=1;d<=6;++d){
    straight=straight&&tally[d]==1;
    pairs=pairs&&(tally[d]==2||tally[d]==0);
    pairCount+=tally[d]==2;
  }
  if(straight)return 1500;
  if(pairs&&pairCount==3)return 750;
  for(int d=1;d<=6;++d){
    int n=tally[d];if(!n)continue;
    if(n>=3)sum+=(d==1?1000:d*100)*(1<<(n-3));
    else if(d==1||d==5)sum+=n*(d==1?100:50);
    else if(strict)return 0;
  }
  return sum;
}
