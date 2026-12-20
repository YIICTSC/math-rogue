#pragma once
// Adapted only from TEAM a.r.g. (2016), MIT: MYBL_AB/player.h L145–161.
// Upstream exact pin: 2de8a577f2ecc1ebcd375a466fcdbc9a7d005c96. See COPYING.txt.
namespace mystic_author {
struct Fall {int v, offset;};
inline Fall descend(int v,int offset,int balloons,bool floating,int gravity,int terminal){
 v=v>-terminal?v-gravity:-terminal;
 if(floating){
  if(offset>0)offset-=2;
  else if(v<balloons-5)v=balloons-5;
 }
 return {v,offset};
}
}
