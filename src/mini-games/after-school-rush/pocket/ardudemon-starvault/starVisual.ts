import {STAR_W,STAR_H,STAR_ROOMS,type StarFrame,type StarInk} from './starCore';
export type StarScene='cover'|'select'|'arena'|'epilogue';
type Colors=readonly [string,string,string,string,string,string,string];
const mono:Colors=['#141b27','#283348','#465570','#7b8991','#e0edf0','#fbffff','#b8c6cc'];
const inkboxes:readonly Colors[]=[
 ['#161a30','#2d2e50','#4c4b69','#9a8493','#f8e9c9','#fff7b6','#e29881'],
 ['#15242c','#294051','#3e6067','#66989b','#daeee0','#fff5ab','#ff9e80'],
 ['#241e36','#493758','#685072','#947f9d','#f9e8e5','#fbe498','#fa9eae'],
];
const words=[["アーデュデーモン","ARDUDEMON"],["ほしの めいきゅう","STARVAULT"],["めいきゅうを えらぶ","CHOOSE VAULT"],["クリア","CLEAR"],["おしまい","GAME OVER"],["やすみ","PAUSE"],["ほし","STAR"],["でぐち","EXIT"],["ぜんぶ クリア","ALL CLEAR"],["つぎ","NEXT"],["ダッシュ","DASH"]] as const;
const kana:Record<string,string>={
 "ア": "11111/00001/00110/00100/01000",
 "ー": "00000/00000/11111/00000/00000",
 "デ": "11101/00011/11110/00100/01000",
 "ュ": "00000/00000/11100/00100/11111",
 "モ": "11111/00100/11111/00100/00011",
 "ン": "10001/01001/00010/00100/11000",
 "ほ": "10010/11111/01110/11010/10011",
 "し": "10000/10000/10000/10001/01110",
 "の": "01110/10101/10101/11001/00010",
 "め": "10100/11110/10101/11001/00110",
 "い": "10001/10001/10001/10100/01000",
 "き": "01110/11111/00100/10000/01110",
 "ゅ": "00000/00100/11110/01101/00110",
 "う": "00110/00000/01110/10001/00110",
 "を": "01000/11111/01100/00110/01111",
 "え": "01110/00000/11110/00100/11011",
 "ら": "01110/10000/11110/00001/01110",
 "ぶ": "01101/00010/10101/00100/10001",
 "ク": "00100/01111/10001/00010/01100",
 "リ": "10001/10001/01010/00010/00100",
 "お": "00100/11110/00101/01110/10101",
 "ま": "01110/00100/11111/00100/11011",
 "や": "01010/11111/01001/01000/00100",
 "す": "00100/11111/00100/01100/00100",
 "み": "01110/00010/11111/10101/10010",
 "で": "11101/00011/00100/01000/00111",
 "ぐ": "00101/01010/10000/01000/00110",
 "ち": "00100/11111/01100/00010/01100",
 "ぜ": "10011/10100/11110/10100/01110",
 "ん": "01000/01000/11100/10101/10010",
 "つ": "00000/11110/00001/00010/00100",
 "ぎ": "01101/00110/11111/00100/01110",
 "ダ": "01101/11111/10100/01000/10000",
 "ッ": "00000/10101/00001/00010/01100",
 "シ": "10001/00101/10010/00100/11000"
};
export const allStarKana=()=>words.every(row=>[...row[0]].every(c=>c===' '||Object.hasOwn(kana,c)));
const cloak=['..11..','.1221.','.2525.','132231','13..31','.1..1.'];
const foes=[
 ['1....1','12..21','.2222.','2.44.2','.2332.','..11..'],
 ['.1221.','123321','2.44.2','234432','.2332.','.1..1.'],
 ['..11..','.1231.','124421','222222','.2332.','..22..'],
];
const lm=(x:number,low:number,high:number)=>Math.min(high,Math.max(low,x));
export function drawStar(ctx:CanvasRenderingContext2D,scene:StarScene,f:StarFrame|undefined,stage:number,unlocked:number,pause:boolean,palette:StarInk,jp:boolean,clock:number,cam:{x:number;y:number}) {
 const [bg,brick,shadow,grout,white,gold,red]=palette==='pocket'?inkboxes[Math.floor(stage/3)%inkboxes.length]:mono;
 const px=(c:string,x:number,y:number,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);};
 const box=(c:string,x:number,y:number,w:number,h:number)=>{px(c,x,y,w);px(c,x,y+h-1,w);px(c,x,y,1,h);px(c,x+w-1,y,1,h);};
 const txt=(s:string,x:number,y:number,c=white)=>{ctx.font='5px monospace';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);};
 const letters=(line:number,x:number,y:number,c=white,scale=1)=>{
  const s=words[line][jp?0:1];
  if(!jp){ctx.font='bold '+(scale*6)+'px monospace';ctx.textBaseline='top';ctx.fillStyle=c;ctx.fillText(s,x,y);return;}
  [...s].forEach((g,i)=>{kana[g]?.split('/').forEach((row,j)=>[...row].forEach((b,k)=>{if(b==='1')px(c,x+(i*6+k)*scale,y+j*scale,scale,scale);}));});
 };
 const art=(map:readonly string[],x:number,y:number,swap=false,highlight=false)=>{
  const pal=[bg,brick,shadow,grout,highlight?red:gold,white];
  map.forEach((a,j)=>[...a].forEach((b,k)=>{if(b!=='.')px(pal[Number(b)],x+(swap?a.length-k-1:k),y+j);}));
 };
 px(bg,0,0,128,64);
 if(scene!=='arena'||!f){
  for(let k=0;k<31;++k){const xx=(17+k*k*19)%128,yy=(7+k*23)%64;px((k+(clock>>2))%7===0?white:shadow,xx,yy);}
  for(let i=0;i<5;++i){const x=1+i*7;px(brick,x,43+i,126-x*2,21-i);if(i%2===0)px(grout,x,43+i,126-x*2,1);}
  const word=scene==='cover'?0:scene==='select'?2:8;
  for(let i=0;i<6;++i){const n=8+i*3;px(i%2?brick:shadow,116-n,28+n/4,n/2,25-n/4);}
  box(grout,4,3,120,43);
  letters(word,8,9,white,scene==='cover'?2:1);
  if(scene==='cover'){
   letters(1,9,24,gold);
   px(gold,107,12,7);px(gold,110,9,1,7);px(white,110,12);art(cloak,105,29);txt('A  >',9,34);
  }else if(scene==='select'){
   txt(String(stage+1).padStart(2,'0')+' / '+String(STAR_ROOMS),9,20,gold);
   for(let i=0;i<STAR_ROOMS;++i){const x=8+i*12;box(i===stage?gold:grout,x,32,9,7);if(i<unlocked)px(i===stage?white:grout,x+3,34,3,3);}
  }else{
   for(let i=0;i<9;++i){px(gold,12+i*12,27,4,4);px(white,13+i*12,26,2,6);}art(cloak,69,35);
  }
  return;
 }
 const a=f.a,heroX=a[2],heroY=a[3],face=a[4],tick=a[1];
 const tx=lm(heroX*8-56,0,STAR_W*8-128),ty=lm(heroY*8-23,0,STAR_H*8-54);
 if(Math.abs(cam.x-tx)>17||Math.abs(cam.y-ty)>17){cam.x=tx;cam.y=ty;}
 else if(!pause){cam.x+=(tx-cam.x)*.55;cam.y+=(ty-cam.y)*.55;}
 const cx=Math.round(cam.x),cy=Math.round(cam.y),xx=(x:number)=>x*8-cx,yy=(y:number)=>y*8-cy;
 const tile=(x:number,y:number)=>x>=0&&x<STAR_W&&y>=0&&y<STAR_H?f.map[x+y*STAR_W]:0;
 ctx.save();ctx.beginPath();ctx.rect(0,0,128,53);ctx.clip();
 for(let y=Math.floor(cy/8);y<=Math.floor((cy+53)/8);++y)for(let x=Math.floor(cx/8);x<=Math.floor((cx+127)/8);++x){
  const t=tile(x,y),u=xx(x),v=yy(y),n=(x*17+y*29)&7;
  if(t){
   px(brick,u,v,8,8);px(shadow,u+(y%2?1:5),v+1,2,1);
   if(n===1)px(grout,u+1,v+6);
   if(!tile(x,y-1)){px(grout,u,v,8,1);px(shadow,u,v+1,8,1);}
   if(!tile(x-1,y))px(shadow,u,v,1,8);
   if(!tile(x+1,y))px(shadow,u+7,v,1,8);
   if(t===2){px(gold,u+3,v+1,2,6);px(gold,u+1,v+3,6,2);px(white,u+3,v+3,2,2);}
   if(t===3){
    box(a[6]===a[7]?gold:grout,u+1,v+1,6,6);
    if(a[6]===a[7]){px(gold,u+3,v+2,2,4);if(tick%8<4)px(white,u+2,v+3,4,2);}
    else{px(white,u+3,v+3,2,2);px(grout,u+3,v+2,1,1);}
   }
  }else if(n<2){px(shadow,u+1,v+1,6,2);if(n===0)px(brick,u+2,v+4,4,1);}
 }
 for(const [x,y,hp,tell,kind] of f.enemies){
  if(hp<=0)continue;
  const u=xx(x),v=yy(y);
  if(tell){box(tell%3?red:white,u-1,v-1,10,10);px(white,u+3,v-3,2,2);}
  art(foes[kind],u+1,v+1,false,!!tell);px(bg,u+1,v+7,6);px(gold,u+1,v+7,hp*2);
 }
 const hx=xx(heroX),hy=yy(heroY),dx=[0,-1,1,0,0][face],dy=[0,0,0,-1,1][face];
 if(!a[21]||tick%4<2)art(cloak,hx+1,hy+1,face===1);
 if(a[19]>7){const u=hx+dx*10,v=hy+dy*10;px(gold,u+1,v+2,6,3);px(white,u+2,v+3,4,1);px(gold,u+2,v,1);px(white,u+5,v+6,1);}
 if(a[20]>22){px(grout,hx-dx*4,hy-dy*4,2,2);px(white,hx-dx*8+2,hy-dy*8+2,2,2);}
 ctx.restore();
 px(bg,0,53,128,11);px(shadow,0,53,128);
 for(let i=0;i<(a[18]?3:5);++i){const q=2+i*7;px(i<a[5]?red:grout,q,57,5,4);px(bg,q+2,57);px(bg,q,60);px(bg,q+4,60);}
 letters(a[6]===a[7]?7:6,42,57,a[6]===a[7]?gold:white);txt(a[6]+'/'+a[7],61,57);
 for(let y=0;y<STAR_H;y+=3)for(let x=0;x<STAR_W;x+=2)if(tile(x,y))px(shadow,106+Math.floor(x/2),55+Math.floor(y/3));
 px(gold,106+Math.floor(heroX/2),55+Math.floor(heroY/3));px(grout,82,58,13);if(a[20]===0)px(gold,82,58,13);
 if(a[0]||pause){
  px(bg,23,15,82,32);box(gold,23,15,82,32);letters(pause?5:a[0]===1?3:4,29,20,white,2);
  if(a[0]===1){letters(9,31,34,gold);txt('A  '+a[8],48,35,gold);}
  else if(!pause)txt('A / B',30,35);
 }
}
