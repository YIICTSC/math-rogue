// Generates a CI-only harness around the unchanged pinned Arduboy move routines.
// The pinned original stage, display, dependencies and art are not copied into the repo.
import {readFileSync,writeFileSync} from 'node:fs';
const [source,out]=process.argv.slice(2),s=readFileSync(source,'utf8');
const rules=s.slice(s.indexOf('void lees_richtingknoppen()'),s.indexOf('// print number of pegs + control end game'));
if(!rules.includes('void  lees_A_button()')||!rules.includes('void lees_B_button()'))throw Error('Changed source boundary');
const shim=[
 '#include <iostream>','#include <string>','using byte=unsigned char;',
 'constexpr int LEFT_BUTTON=1,RIGHT_BUTTON=2,UP_BUTTON=4,DOWN_BUTTON=8,A_BUTTON=16,B_BUTTON=32;',
 'int pressed;struct {bool justPressed(int m)const {return (m&pressed)!=0;}} arduboy;',
 'byte bord[9][9],x1,y1,x2,y2,tel,mem[32][3];',
 '#pragma GCC diagnostic ignored "-Wmisleading-indentation"',
 rules,
 'int main(){std::string t;int last=0;',
 'while(std::cin>>t){',
 ' if(t=="r"){std::cin>>t;if(t.size()!=49) return 2;',
 '  for(int y=0;y<9;++y)for(int x=0;x<9;++x)bord[x][y]=2;',
 "  for(int i=0;i<49;++i)bord[1+i%7][1+i/7]=t[i]-'0';",
 '  last=0;x1=y1=4;x2=y2=0;tel=31;',
 ' }else{int held=std::stoi(t);pressed=held&~last;last=held;',
 '  lees_richtingknoppen();lees_A_button();lees_B_button();',
 ' }',
 ' std::cout<<int(31-tel)<<" "<<((x1-1)+(y1-1)*7)<<" "<<(x2?(x2-1)+(y2-1)*7:-1)<<" ";',
 ' for(int y=1;y<=7;++y)for(int x=1;x<=7;++x)std::cout<<int(bord[x][y]);',
 " std::cout<<'\\n';}",
 '}',
].join('\n');
writeFileSync(out,shim);
