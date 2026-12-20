// Narrow movement translation of sub1inear/rift@82d6266b38866da355d32c83ffefa629e3f1855f
// src/player.cpp 47–73, 83–90 (MIT). No original map, hardware/input, numeric library,
// network, combat, assets, or original fixed-point routines are included.
static void travel(int mask) {
  const int forward=((mask&4)?1:0)-((mask&8)?1:0);
  const int lateral=((mask&2)?1:0)-((mask&1)?1:0);
  const bool strafe=(mask&32)!=0;
  if(!strafe&&lateral){run.angle=(run.angle+lateral+128)&127;++run.turns;}
  if(strafe&&lateral)++run.steps;
  const int dx=cosine[run.angle],dy=cosine[(run.angle+96)&127];
  const int side=strafe?lateral:0;
  run.vx+=(dx*forward-dy*side)*5;
  run.vy+=(dy*forward+dx*side)*5;
  const int mx=run.vx/256,my=run.vy/256;
  if(clearAt(run.x+mx,run.y))run.x+=mx;else if(mx){run.vx=0;++run.bumps;}
  if(clearAt(run.x,run.y+my))run.y+=my;else if(my){run.vy=0;++run.bumps;}
  run.vx=run.vx*191/256;
  run.vy=run.vy*191/256;
}
