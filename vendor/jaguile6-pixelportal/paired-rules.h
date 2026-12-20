#pragma once
// jaguile6, PixelPortal (MIT, 2022). Only the paired-transfer rule is adapted.
// Player.cpp:6–20,130–144 at cbfbbafadf4bbff4ce4df22f0d5ce3fb5b5aef93.
namespace pixel_author {
constexpr int cool(int portalCoolDown) {
  return portalCoolDown>10?10:portalCoolDown<1?0:portalCoolDown-1;
}
constexpr float carryX(float vx) { return 1.1*vx; }
constexpr float carryY(float oldvy,bool inverted) { return inverted?-1*oldvy:1*oldvy; }
constexpr int blockedFrames=10;
}
