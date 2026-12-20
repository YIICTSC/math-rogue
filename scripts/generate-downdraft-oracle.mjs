import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
const src=readFileSync(process.argv[2],'utf8');
const line=src.split(/\r?\n/);
let rules=line.slice(373,392).join('\n');
assert.ok(rules.startsWith('  player.energy += 0.015;'));
assert.ok(rules.endsWith('  player.y += player.yVelocity;'));
rules=rules.replace(' jumpTimer = 8; jumpX = player.x; jumpY = player.y + 8;','').replace(/^\s*playSound[^\n]+\n/m,'');
const prologue=[
 '#include <cstdio>','#include <cmath>','enum { LEFT_BUTTON=1, RIGHT_BUTTON=2, A_BUTTON=16, B_BUTTON=32 };',
 'struct Pi { double x,y,yVelocity,energy; int maxEnergy; bool isPlummeting; } player;',
 'struct Bits { int held, edge; bool pressed(int bit){return held&bit;} bool justPressed(int bit){return edge&bit;} } arduboy;',
 'int main(){ int x,v,e,b,h,p; while (std::scanf("%d %d %d %d %d %d",&x,&v,&e,&b,&h,&p)==6){',
 'player={x/1000.,0.,v/1000.,e/1000.,3,b!=0};arduboy={h,p};'
].join('\n');
const last='std::printf("%ld %ld %ld %d\\n",std::lround(player.x*1000),std::lround(player.yVelocity*1000),std::lround(player.energy*1000),player.isPlummeting?1:0);}}';
writeFileSync(process.argv[3],prologue+'\n'+rules+'\n'+last+'\n');
