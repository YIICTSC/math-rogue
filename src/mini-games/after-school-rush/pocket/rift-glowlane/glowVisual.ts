import {GLOW_LEVELS,type GlowFrame,type GlowInk} from './glowCore';
export type GlowScene='cover'|'select'|'gallery'|'end';
const words=[['リフト','RIFT'],['ひかりの めいろ','GLOWLANE'],['はいる','ENTER'],['えらぶ','SELECT'],['ひかり','RELAYS'],['クリア','CLEAR'],['おしまい','TRY AGAIN'],['おやすみ','PAUSED'],['ぜんぶ クリア','ALL CLEAR'],['しらべる','SCAN'],['よこへ','STRAFE']] as const;
const glyph:Record<string,string>={
 'リ':'10010/10010/00010/00100/01000',
 'フ':'11111/00001/00010/00100/11000','ト':'10000/10000/11100/10011/10000',
 'ひ':'10001/11011/01001/10001/01110','か':'01001/11101/01010/10010/10100','り':'10010/10010/01010/00010/00100',
 'の':'01110/10101/10101/11001/00010','め':'01010/01111/10101/11001/10010',
 'い':'10001/10001/10001/10100/01000','ろ':'11110/00100/01110/10001/00110',
 'は':'10010/10111/10010/10111/11011','る':'01110/00010/11110/10101/01110',
 'え':'01110/00000/11110/00100/11011','ら':'01110/10000/11110/00001/01110','ぶ':'01101/00010/10101/00100/10001',
 'ク':'00100/01111/10001/00010/01100','ア':'11111/00001/00110/00100/01000',
 'お':'01001/11100/01110/01001/10110','し':'10000/10000/10000/10001/01110',
 'ま':'01110/00100/11111/00100/11011','や':'01010/11111/01001/01000/00100',
 'す':'00100/11111/00100/01100/00100','み':'01110/00010/11111/10101/10010',
 'ぜ':'10011/10100/11110/10100/01110','ん':'01000/01000/11100/10101/10010',
 'べ':'00011/01001/10100/00010/00001','よ':'00100/00111/00100/11100/11011',
 'こ':'01111/00000/00000/10000/01111','へ':'00000/01000/10100/00010/00001',
};
export const allGlowKana=()=>words.every(([j])=>[...j].every(c=>c===' '||Object.hasOwn(glyph,c)));
type Tone=readonly [string,string,string,string,string,string,string,string];
const themes:readonly Tone[]=[
 ['#0f161d','#25333a','#384953','#58717a','#94aca9','#c4d7ca','#eef2de','#f3e5ad'],
 ['#141c36','#273453','#3d5174','#576f8d','#82a2bb','#b3d3df','#e8faf1','#f7bf83'],
 ['#171e29','#2b3a39','#41534b','#60775f','#8bac7d','#c7dca4','#f3f9e4','#fee09a'],
 ['#232139','#352d52','#554772','#70639a','#a390be','#d7bfdc','#fff1f7','#ffcf98'],
 ['#18292e','#26404a','#345865','#4f7b83','#7abcad','#bee0cb','#f3fff0','#f4c684'],
];
const PI=Math.PI;
export function drawGlow(c:CanvasRenderingContext2D,scene:GlowScene,f:GlowFrame|undefined,stage:number,unlocked:number,paused:boolean,ink:GlowInk,jp:boolean,clock:number,trial=false){
 const [base,low,muted,mid,sharp,pale,light,focus]=themes[ink==='original'?0:1+(f?.a[25]??stage)%4];
 const rect=(co:string,x:number,y:number,w=1,h=1)=>{c.fillStyle=co;c.fillRect(Math.round(x),Math.round(y),w,h);};
 const edge=(co:string,x:number,y:number,w:number,h:number)=>{rect(co,x,y,w);rect(co,x,y+h-1,w);rect(co,x,y,1,h);rect(co,x+w-1,y,1,h);};
 const ascii=(s:string,x:number,y:number,col:string=light)=>{c.font='bold 6px monospace';c.textBaseline='top';c.fillStyle=col;c.fillText(s,x,y);};
 const word=(i:number,x:number,y:number,col:string=light,s=1)=>{
  if(!jp){ascii(words[i][1],x,y,col);return;}
  for(const ch of words[i][0]){glyph[ch]?.split('/').forEach((row,j)=>[...row].forEach((n,k)=>{if(n==='1')rect(col,x+k*s,y+j*s,s,s);}));x+=(ch===' '?3:6)*s;}
 };
 const diamond=(x:number,y:number,r:number,co:string)=>{
  for(let d=-r;d<=r;d++){const w=r-Math.abs(d);rect(co,x-w,y+d,2*w+1);}
 };
 rect(base,0,0,128,64);
 if(scene==='cover'||scene==='end'){
  for(let i=0;i<8;i++){const t=i*3;edge(i%2===0?mid:muted,4+t,4+t,120-t*2,56-t*2);}
  for(let i=0;i<13;i++)rect(i%4===0?focus:muted,(i*37+clock)%118+5,10+(i*13)%42);
  diamond(102,31,11,sharp);diamond(102,31,8,base);diamond(102,31,5,focus);diamond(102,31,2,light);
  rect(base,9,15,79,34);edge(mid,9,15,79,34);
  word(scene==='end'?8:0,14,20,focus,2);word(1,14,34);ascii('A',15,42,focus);word(2,24,42,sharp);return;
 }
 if(scene==='select'){
  edge(mid,6,8,116,47);word(3,12,13,focus);
  for(let i=0;i<GLOW_LEVELS;i++){const x=13+i*13,y=30;rect(i===stage?focus:low,x,y,10,12);edge(i===stage?light:mid,x,y,10,12);ascii(''+(i+1),x+3,y+3,i===stage?base:i<unlocked?light:mid);}
  ascii('<  A    B  >',35,47,pale);return;
 }
 if(!f)return;
 const a=f.a,ox=a[2]/256,oy=a[3]/256,heading=a[4]*PI/64,t=a[1];
 const dy=Math.sin(heading),dx=Math.cos(heading),wall=(x:number,y:number)=>f.grid[Math.floor(y)]?.[Math.floor(x)]!=='0';
 const gradient=[low,muted,mid,sharp,pale] as const;
 // Independent software projection in 2:1 LCD. Ray depths occlude the markers and use only newly authored wall cells.
 rect(low,0,10,128,23);
 for(let y=34;y<63;y++){
  if(y%5===0||y===62)rect(muted,0,y,128);
  if(y%4===1){const width=5+(y-33)*4;rect(base,64-width/2,y,width);}
 }
 const depths=new Float32Array(128);
 for(let x=0;x<128;x++){
  const offset=Math.atan((x-63.5)/87),angle=heading+offset,u=Math.cos(angle),v=Math.sin(angle);
  let len=.035,oldX=ox,oldY=oy,newX=ox,newY=oy;
  for(let i=0;i<260;i++){
   newX=ox+u*len;newY=oy+v*len;
   if(wall(newX,newY))break;
   oldX=newX;oldY=newY;len+=.038;
  }
  const side=Math.floor(oldY)!==Math.floor(newY);
  const dep=Math.max(.13,len*Math.cos(offset));depths[x]=dep;
  const h=Math.min(111,Math.floor(36/dep)),y0=Math.max(10,33-Math.floor(h/2)),y1=Math.min(62,33+Math.floor(h/2));
  const tex=Math.floor((side?newX:newY)*9);
  const value=Math.max(0,Math.min(4,4-Math.floor(dep*.74)-Number(side)-Number(tex%9===0)));
  rect(gradient[value],x,y0,1,Math.max(1,y1-y0));
  if(h>7){
   rect(gradient[Math.max(0,value-1)],x,y0+Math.floor((y1-y0)/3),1);
   if(tex%9===0)rect(base,x,y0+1,1,Math.max(0,y1-y0-2));
   if((x+tex)%4===0)rect(gradient[Math.max(0,value-1)],x,y1-1);
  }
 }
 const marks=[...f.lamps.map(([x,y],id)=>({x,y,id})),{x:a[23],y:a[24],id:-1}].map(z=>{
  const rx=z.x+.5-ox,ry=z.y+.5-oy;
  return {...z,d:rx*dx+ry*dy,s:-rx*dy+ry*dx};
 }).filter(z=>z.d>.1).sort((aa,bb)=>bb.d-aa.d);
 for(const {d,s,id} of marks){
  const cx=Math.round(64+87*s/d),rad=Math.max(2,Math.min(16,Math.round(9/d)));
  const lit=id<0?a[8]===a[22]:Boolean(a[7]&(1<<id));const top=id<0?32:30;
  for(let px=Math.max(0,cx-rad);px<Math.min(128,cx+rad+1);px++){
   if(depths[px]+.06<d)continue;
   const width=Math.abs(px-cx),height=id<0?rad:rad-width;
   const co=id<0?(lit?focus:mid):lit?sharp:(id===a[18]?focus:pale);
   rect(co,px,top-height,1,height*2+1);
   if(width<rad*.53&&height>3)rect(base,px,top-height+2,1,height*2-3);
   if(width<Math.max(1,rad>>2))rect(lit?light:focus,px,top-1,1,3);
  }
 }
 rect(base,0,0,128,10);rect(mid,0,9,128);
 word(4,3,2);ascii(a[8]+'/'+a[22],45,2,focus);
 const remain=Math.ceil(Math.max(0,a[21]-t)/30);if(a[21])ascii(String(remain).padStart(2,'0')+'s',112,2,remain<6?focus:light);
 const cx=63,cy=33,ret=a[18]>=0?focus:light;
 rect(ret,cx-5,cy,3);rect(ret,cx+3,cy,3);rect(ret,cx,cy-4,1,2);rect(ret,cx,cy+2,1,2);
 if(a[16]>0){const d=9+(13-a[16])*2;if(a[14]===3&&d<22)edge(focus,cx-d,cy-d/2,d*2+1,d+1);}
 if(a[18]>=0){
  rect(base,42,52,43,8);word(9,44,54,focus);
 } else if((a[12]>0&&a[12]%12<6)&&Math.abs(a[5])+Math.abs(a[6])>130){
  rect(base,42,52,43,8);word(10,44,54,pale);
 }
 const mx=104,my=40;rect(base,mx-1,my-1,23,23);edge(mid,mx-1,my-1,23,23);
 for(let j=0;j<10;j++)for(let i=0;i<10;i++)if(f.grid[j][i]==='0')rect(muted,mx+i*2,my+j*2,2,2);
 f.lamps.forEach(([lx,ly],i)=>rect(a[7]&(1<<i)?pale:focus,mx+lx*2,my+ly*2,2,2));
 rect(a[8]===a[22]?focus:mid,mx+a[23]*2,my+a[24]*2,2,2);
 const playerX=mx+Math.floor(ox*2),playerY=my+Math.floor(oy*2);
 rect(light,playerX-1,playerY-1,3,3);rect(sharp,playerX+dx*2,playerY+dy*2);
 if(paused||a[0]){
  rect(base,27,21,74,24);edge(a[0]===1?focus:mid,27,21,74,24);
  word(paused?7:a[0]===1?5:6,44,27,a[0]===1?focus:light);
  if(!paused&&!trial){ascii('A',47,36);ascii('B',74,36);}
 }
}
