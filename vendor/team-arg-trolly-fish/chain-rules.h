#pragma once
// TEAM a.r.g. original MIT timer and streak conditions, scoped to powerups.h
// at c0ab6628e65795fb8db2938a9158a38b326e1d75, L211–240 and L429–457.
namespace trolly_author {
constexpr bool timerFrame(int frame){return frame%3==0;}
constexpr bool tickTimer(int& stage){
 if(stage>0){--stage;return stage==0;}
 return false;
}
constexpr void miss(int& streak){streak=0;}
constexpr bool catchOne(int& streak){
 ++streak;
 if(streak>=8){streak=0;return true;}
 return false;
}
}
