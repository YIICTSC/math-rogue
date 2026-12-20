// NonoNano's Unlicense controls.h L6–25, at 65ddafa84865a4130848f73b81a35b55be1d9683.
// This narrow adaptation is only the throttle, coast, brake and rising edge.
#pragma once
namespace ardu_buggy_author {
constexpr int speed(int x){int v=x/3+1;return v>9?9:v;}
inline void input(int& x,int frame,bool right,bool left){
 if(right&&frame%4==0&&x<50){++x;if(x>50)x=50;}
 if(!right&&frame%15==0&&x>3)--x;
 if(left&&frame%5==0&&x>3)--x;
}
constexpr bool hop(bool justB,bool airborne){return justB&&!airborne;}
}
