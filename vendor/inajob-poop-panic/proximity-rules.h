#pragma once
// Narrow adaptation from inajob (2018), Poop Panic, at c0c44a89.
// Original permission notice in COPYING.txt. No upstream media or spawn data.
namespace park_rules {
inline int abs_delta(int a,int b){return a<b?b-a:a-b;}
inline bool in_reach(int targetX,int targetY,int keeperX,int keeperY) {
  return abs_delta(targetX,keeperX)<=8&&abs_delta(targetY,keeperY)<=8;
}
inline int remaining(const bool* visible,int count) {
  int pending=0;
  for(int i=0;i<count;++i) if(visible[i]) ++pending;
  return pending;
}
}
