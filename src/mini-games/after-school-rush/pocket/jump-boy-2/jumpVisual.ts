import {type JumpFrame,type JumpInk} from './jumpCore';
export type JumpScene='cover'|'select'|'jump'|'end';
type Theme=readonly [string,string,string,string,string];
const mono:Theme=['#161c29','#343d51','#8594a1','#fff8e2','#b7c1d1'];
const colors:readonly Theme[]=[
 ['#111a2d','#27395d','#7b9eb5','#fff2d0','#f1c678'],
 ['#233447','#385467','#8bb69f','#eff4d8','#f8cc95'],
 ['#212641','#463d70','#a38db6','#fff1dc','#ea9cae'],
 ['#292139','#543b61','#c197aa','#ffefcd','#a3cdd4'],
];
const glyph:Readonly<Record<string,string>>={
 'か':'01001/11101/01010/10010/10100','ぎ':'01101/00110/11111/00100/01110','を':'01000/11111/01100/00110/01111',
 'み':'01110/00010/11111/10101/10010','つ':'00000/11110/00001/00010/00100','け':'10010/10111/10010/10010/10100',
 'よ':'00100/00111/00100/11110/11101','う':'00110/00000/01110/10001/00110','に':'10000/10011/10000/10000/10011',
 'げ':'10011/10110/10010/10010/10100','ロ':'11111/10001/10001/10001/11111','ぐ':'00101/01010/10000/01000/00110',
 'ち':'00100/11111/01100/00010/01100','ゃ':'00000/10100/11110/01001/01000','あ':'00100/11111/00100/11111/10101',
 'し':'10000/10000/10000/10001/01110','い':'10001/10001/10001/10100/01000','も':'01110/00100/11110/00101/00110',
 'ど':'10011/01010/01100/10000/01110','る':'01110/00010/11110/10101/01110','く':'00010/00100/01000/00100/00010',
 'や':'01010/11111/01001/01000/00100','す':'00100/11111/00100/01100/00100','ひ':'10001/11011/01001/10001/01110',
 'と':'00001/01010/10100/10000/01111','マ':'11111/00010/00100/01000/00110','の':'01110/10101/10101/11001/00010',
 'え':'01110/00000/11110/00100/11011','ら':'01110/10000/11110/00001/01110','ぶ':'01101/00010/10101/00100/10001',
 'ば':'10001/11010/10111/10010/11010','ん':'01000/01000/11100/10101/10010','ご':'01101/00010/00000/10000/01111',
 'り':'10010/10010/01010/00010/00100','お':'00100/11110/00101/01110/10101','ま':'01110/00100/11111/00100/11011',
 'イ':'00001/00010/00100/11100/00100','ン':'10001/01001/00010/00100/11000','チ':'01110/00100/11111/00100/01000',
 'ー':'00000/00000/11111/00000/00000','ク':'00100/01111/10001/00010/01100','リ':'10001/10001/01010/00010/00100',
 'ア':'11111/00001/00110/00100/01000','れ':'01000/01010/11101/01001/01001',
 'ほ':'10010/11111/01110/11010/10011','ね':'01000/01010/11101/01011/01001','き':'01110/11111/00100/10000/01110',
 'わ':'01000/01010/11101/01001/01010','プ':'01101/00001/11110/00010/01100','ラ':'11111/00000/11111/00010/01100',
};

const jpLetters={...glyph,'ジ':'10001/10010/10000/10001/01110','ャ':'00000/01000/11111/01001/00100','ン':'10001/01001/00010/00100/11000',
 'プ':'01101/00001/11110/00010/01100','ボ':'10011/11110/00100/10101/00100','つ':'00000/11110/00001/00010/00100',
 'ば':'10001/11010/10111/10010/11010','ル':'01010/01010/01011/01001/10110','ぜ':'01011/11110/01010/01000/01111','イ':'00001/00010/00100/11100/00100'};
const words=[['ジャンプボーイ','JUMP BOY'],['つきの ばね','MOON SPRING'],['とびばを えらぶ','SELECT HALL'],
 ['かぎ','KEY'],['てき','SENTRY'],['クリア','CLEAR'],['おしまい','GAME OVER'],['やすみ','PAUSE'],
 ['ぜんぶ クリア','ALL CLEAR'],['つぎ','NEXT']] as const;
const roman={...jpLetters,'び':'10011/11010/01001/10001/01110','て':'11111/00010/00100/00100/00011','と':'00001/01010/10100/10000/01111','え':'01110/00000/11110/00100/11011'};
export const jumpKanaComplete=()=>words.every(([s])=>[...s].every(c=>c===' '||c in roman));
const runner=['..####..','.###@#..','.#@@@@#.','..#####.','.+###...','.++###..','..#.#...','.##.##..'];
const sentry=['...++...','..+##+..','.###@##.','##@##@##','.+####+.','..+..+..','.#....#.'];
export function drawJump(ctx:CanvasRenderingContext2D,scene:JumpScene,frame:JumpFrame|undefined,stage:number,unlocked:number,stopped:boolean,ink:JumpInk,jp:boolean){
 const [bg,deep,mid,pale,glow]=ink==='pocket'?colors[Math.floor(stage/2)%colors.length]:mono;
 const p=(color:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(x|0,y|0,w,h);};
 const border=(c:string,x:number,y:number,w:number,h:number)=>{p(c,x,y,w);p(c,x,y+h-1,w);p(c,x,y,1,h);p(c,x+w-1,y,1,h);};
 const draw=(shape:readonly string[],x:number,y:number,scale=1,flip=false)=>{
  shape.forEach((row,j)=>[...row].forEach((b,i)=>{if(b!=='.')p(b==='#'?pale:b==='+'?glow:bg,x+(flip?row.length-i-1:i)*scale,y+j*scale,scale,scale);}));
 };
 const text=(s:string,x:number,y:number,c=pale,k=1)=>{
  if([...s].every(ch=>ch===' '||ch in roman)){[...s].forEach((ch,i)=>roman[ch as keyof typeof roman]?.split('/').forEach((r,j)=>[...r].forEach((bit,l)=>{if(bit==='1')p(c,x+(i*6+l)*k,y+j*k,k,k);})));}
  else{ctx.font=(k===2?'bold 14px':'7px')+' monospace';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);}
 };
 const centered=(id:number,y:number,k=1)=>{
  const s=words[id][jp?0:1];text(s,Math.floor((128-s.length*(jp?6*k:k===2?8:4.2))/2),y,pale,k);
 };
 p(bg,0,0,128,64);
 const a=frame?.a,t=a?.[1]??0;
 for(let i=0;i<23;i++){
  const x=(i*53+3-((t>>2)%128)+128)%128,y=11+(i*23)%44;
  p(i%4===0?mid:deep,x,y);
 }
 for(let i=0;i<8;i++){
  const x=(18*i-((t>>3)%128)+128)%128;
  p(deep,x,44,5,11);p(deep,x+1,41,2,3);p(mid,x+2,47);
 }
 if(scene==='cover'||scene==='end'){
  border(mid,3,3,122,58);p(bg,7,7,114,31);centered(scene==='end'?8:0,12,2);
  if(scene==='cover')text('2',60,25,glow,2);
  draw(runner,19,38,2);draw(sentry,92,38,2);centered(1,48);
  return;
 }
 if(scene==='select'){
  border(mid,3,3,122,58);p(bg,9,9,110,44);centered(2,12);text(String(stage+1).padStart(2,'0'),55,27,glow,2);
  for(let i=0;i<8;i++){border(i<unlocked?mid:deep,21+i*11,49,8,6);if(i===stage)p(glow,23+i*11,51,4,2);}
  return;
 }
 if(!frame||!a)return;
 const [phase,,px,py,vy,scroll,lives,runes,,target,cx,cy,key,kx,ky,enemy,ex,ey]=a;
 p(deep,0,9,128);p(deep,0,55,128);
 frame.deck.forEach((n,i)=>{
  const sx=(scroll-i*8+128)%128;
  function deck(x:number){
   if(n===0){p(deep,x+1,62,6);return;}
   p(mid,x,60,8,3);p(pale,x+1,56,6);
   for(let j=0;j<n;++j)p(j%2?glow:mid,x+1+j,58,1,2);
   if(i===a[19]&&vy<0&&py>85)p(glow,x,55,8);
  }
  deck(sx);if(sx>120)deck(sx-128);
 });
 if(phase!==3&&(phase!==1||t%8<4))draw(runner,px/2,py/2,1,false);
 if(cx>=0){border(glow,cx-3,cy-3,7,7);p(pale,cx,cy-1,1,3);p(mid,cx-1,cy,3);}
 if(key){border(pale,kx-3,ky-4,6,6);p(glow,kx,ky+1,5);p(glow,kx+4,ky+2,1,3);}
 if(enemy)draw(sentry,ex-3,ey-3);
 frame.bolts.forEach(([x,y])=>{if(x>=0){p(glow,x-1,y,5);p(pale,x+1,y-1,2,3);}});
 p(bg,0,0,128,9);
 for(let i=0;i<lives;i++){p(mid,4+i*8,1,5,5);p(glow,5+i*8,2,3,3);}
 text(String(runes)+'/'+target,105,1);
 if(key)centered(3,2);else if(enemy&&a[28])centered(4,2);
 const message=stopped?7:phase===2?5:phase===3?6:-1;
 if(message>=0){p(bg,13,22,102,19);border(glow,13,22,102,19);centered(message,29);}
}
