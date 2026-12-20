#pragma once
// Direct, scoped snippets from FreezingSnail's MIT JelliBoi, 2018.
// All adapter functions and their contexts are new. See COPYING.txt and SOURCE.txt.
namespace jelli_author {
constexpr bool sinkingFrame(int frameCounter){
  return frameCounter % 4 == 0; // larva.cpp:36
}
constexpr bool growthFrame(int frameCounter){
  return frameCounter % 15 == 0; // polyp.cpp:50; strobilates.cpp:87
}
constexpr bool grown(int growCounter){ return growCounter > 30; }
inline void strobImpulse(int direct,int& xSpeed,int& ySpeed) {
    switch (direct){
    case 0:
    ySpeed =-4;
    break;
    case 1:
    xSpeed = -4;
    break;
    case 2:
    ySpeed = 4;
    break;
    case 3:
    xSpeed = 4;
    break;
    }
}
inline void slowStrob(int& xSpeed,int& ySpeed) {
  if (xSpeed > 0){ xSpeed--;}
  else if (xSpeed < 0){ xSpeed++;}
  if (ySpeed > 0){ ySpeed--;}
  else if (ySpeed < 0){ ySpeed++;}
}
inline void medusaImpulse(int direct,int& xSpeed,int& ySpeed) {
    switch (direct){
    case 0:
    ySpeed =-2;
    xSpeed-=3;
    break;
    case 1:
    ySpeed = -2;
    xSpeed = 3;
    break;

    }
}
inline void descend(int& ySpeed){ ySpeed=2; } // medusa.cpp:79–81
// First test the body. Only a safe tentacle collision earns points.
// This is the ordering at gameEngine.cpp:200–207, separate from pellets at 189.
constexpr int contact(bool body,bool tentacle){return body?-1:tentacle?1:0;}
}
