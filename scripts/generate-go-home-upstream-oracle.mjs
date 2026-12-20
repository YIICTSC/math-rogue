// This proof script takes the pinned, exact upstream file as input and compiles
// ONLY its state functions. No upstream assets or layouts are built or copied.
import {readFile,writeFile} from 'node:fs/promises';
const s=(await readFile(process.argv[2],'utf8')).split(/\r?\n/);
const raw=s.slice(164,251).join('\n');
for(const token of ['bool controle()', 'void undo()', 'void beweeg(int rX, int rY)', 'void invoer()'])
 if(!raw.includes(token))throw Error('Upstream source boundaries moved: '+token);
const hdr=[
'#include <cstdio>','#include <cstring>','#include <cstdint>','using std::memcpy;','using byte=uint8_t;',
'byte x,y,z,game,verplaats;', 'byte veld[16][8],veld_old[16][8],initial[16][8];', 
'int manX[3],manY[3],manX_old[3],manY_old[3];','unsigned long tijd=0; constexpr unsigned long wacht=5;',
'constexpr unsigned LEFT_BUTTON=1,RIGHT_BUTTON=2,UP_BUTTON=4,DOWN_BUTTON=8,A_BUTTON=16,B_BUTTON=32;',
'struct InputStub{unsigned mask;bool justPressed(unsigned b){return (mask&b)!=0;}void display(){}} arduboy;',
'void print_speelveld(){}','unsigned long millis(){static unsigned long clock=0;return ++clock;}'
].join('\n');
const driver=[
'int main(){unsigned n,k,v;while(std::scanf("%u",&v)==1){',
' for(int y=0;y<8;++y)for(int x=0;x<16;++x){if(x||y){if(std::scanf("%u",&v)!=1)return 3;}initial[x][y]=static_cast<byte>(v);}',
' memcpy(veld_old,initial,sizeof(initial));undo();',
' if(std::scanf("%u",&n)!=1)return 2;',
' for(unsigned i=0;i<n;++i){if(std::scanf("%u",&k)!=1)return 1;arduboy.mask=k;game=3;invoer();',
'  switch(game){case 2:memcpy(veld_old,initial,sizeof(initial));undo();break;case 4:beweeg(-1,0);break;case 5:beweeg(1,0);break;',
'   case 6:beweeg(0,-1);break;case 7:beweeg(0,1);break;case 8:undo();break;default:break;}',
'  unsigned docked=0;for(unsigned z=0;z<3;++z)if(veld[manX[z]][manY[z]]==4)++docked;',
'  if(controle()!=(docked==3))return 4;',
'  for(int y=0;y<8;++y){for(int x=0;x<16;++x){std::printf("%u ",static_cast<unsigned>(veld[x][y]));}}std::printf("%u\\n",docked);',
' }',
'}return 0;}'
].join('\n');
await writeFile(process.argv[3],hdr+'\n'+raw+'\n'+driver+'\n');
