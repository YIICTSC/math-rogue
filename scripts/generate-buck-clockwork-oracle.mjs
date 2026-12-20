import {readFileSync,writeFileSync} from 'node:fs';
const [inPath,outPath]=process.argv.slice(2);
const raw=readFileSync(inPath,'utf8');
const win=raw.match(/uint8_t windowFrames\(\)[^\n]*\n[\s\S]*?\n}/)?.[0];
const points=raw.match(/uint8_t pts = 10 \+ \(\(uint32_t\)90 \* \(winMs - rt\) \+ winMs \/ 2\) \/ winMs;/)?.[0];
if(!win||!points)throw Error('The exact source expressions did not match.');
writeFileSync(outPath,'#include <cstdint>\n#include <cstdio>\nuint16_t rideT;\n'+win+'\nint main() { unsigned sec, n; while(std::scanf("%u %u",&sec,&n)==2) { rideT=sec*60; uint16_t rt=n,winMs=(uint16_t)windowFrames()*50/3; '+points+' std::printf("%d %d\\n",int(winMs),rt<winMs?int(pts):-1); }}\n');
