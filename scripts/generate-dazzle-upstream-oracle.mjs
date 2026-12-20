// CI-only bridge: extract Peter Brown's fixed game input and velocity routines.
// Graphics, audio, compiler, levels and library code are never shipped or read here.
import {readFileSync,writeFileSync} from 'node:fs';
const [updatePath,varsPath,out]=process.argv.slice(2);
const source=readFileSync(updatePath,'utf8').split(/\r?\n/);
const range=(l,h)=>source.slice(l-1,h).join('\n');
const consts=readFileSync(varsPath,'utf8').match(/^constexpr (?:float|u8) (?:PLAYER_MOVE_AIR_ACCEL|PLAYER_MOVE_ACCEL|PLAYER_MAX_MOVE_VEL_X|PLAYER_JUMP_FRAMES|PLAYER_FAST_VEL|PLAYER_JUMP_VEL_FAST|PLAYER_JUMP_VEL|PLAYER_FRICTION|PLAYER_FRICTION_AIR|GRAVITY|PLAYER_MAX_VEL_X|PLAYER_MAX_VEL_Y|PLAYER_ON_GROUND_FRAMES) = [^;]+;/gm);
if(consts?.length!==13||!range(325,372).includes('PLAYER_MOVE_AIR_ACCEL')||!range(420,431).includes('ay += GRAVITY'))throw Error('Pinned ABC rules boundary changed');
const code=[
 '#include <algorithm>','#include <cmath>','#include <iostream>','#include <string>',
 'using u8=unsigned char;',
 ...consts,
 'float px,py,vx,vy;bool player_moving,player_facing_right;int player_on_ground,jump_frames_remaining;',
 'enum { LEFT_BUTTON=1, RIGHT_BUTTON=2, A_BUTTON=16 };',
 'int mask, edge, previous;',
 'bool pressed(int m){return (mask&m)!=0;} bool just_pressed(int m){return(edge&m)!=0;}',
 'void step(){',
 // Exclude only the hardware sound call and the map/renderer; use the author values unchanged.
 range(327,373).replaceAll('$pressed','pressed').replaceAll('$just_pressed','just_pressed')
  .replace(/^[ \t]*\$tones_play_auto\(SOUND_JUMP\);[ \t]*$/m,''),
 range(420,431),range(456,464),'}',
 'int main(){std::string input;while(std::cin>>input){',
 'if(input=="r"){px=39;py=90;vx=vy=0;player_on_ground=5;jump_frames_remaining=previous=0;player_moving=false;player_facing_right=true;}',
 'else{mask=std::stoi(input);edge=mask&~previous;previous=mask;step();',
 ' if(player_on_ground>0)--player_on_ground;',
 ' if(vy>0&&py+6>=96.f){vy=0;py=89.999f;player_on_ground=PLAYER_ON_GROUND_FRAMES;}',
 ' std::cout<<int(px*1000)<<" "<<int(py*1000)<<" "<<int(vx*1000)<<" "<<int(vy*1000)<<" "<<player_on_ground<<" "<<jump_frames_remaining<<"\\n";',
 '}}}',
].join('\n');
writeFileSync(out,code);
