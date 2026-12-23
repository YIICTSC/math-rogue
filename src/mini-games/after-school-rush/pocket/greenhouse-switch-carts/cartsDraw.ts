import type {Palette,Scene,CartsFrame} from './cartsCore';
const names=[['ふたつの はし','TWIN LINKS'],['たなを まわる','RACK LOOP'],['うえの はこ','HIGH BAY'],['みっつの はし','THREE LINKS'],['むこうへ まわる','SOUTH RETURN'],['うえから まわる','HIGH CIRCUIT'],['なえのれつ','SEED ROWS'],['がらすの みち','GLASS LOOP']]as const;
export function drawCarts(c:CanvasRenderingContext2D,scene:Scene,m:CartsFrame|undefined,stage:number,open:number,best:number,ja:boolean,palette:Palette,pause:boolean,cut:boolean){
 const mono=palette==='original',night=mono?'#15281e':'#121e2c',edge=mono?'#799773':'#608e83',fill=mono?'#244231':'#233e45',rail=mono?'#4c7752':'#406358';
 const leaf=mono?'#9abb7c':'#a1d472',cream=mono?'#eff7be':'#f6edbb',blue=mono?'#c7dba8':'#80dcde',orange=mono?'#e3f0b8':'#ffc477',pink=mono?'#a6bd86':'#e58a85';
 const box=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 const txt=(s:string,x:number,y:number,size=7,col=cream)=>{c.fillStyle=col;c.font='bold '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';c.textBaseline='top';c.fillText(s,x,y);};
 const triangle=(x:number,y:number,col:string)=>{box(x+3,y,2,1,col);box(x+2,y+1,4,1,col);box(x+1,y+2,6,2,col);};
 const circle=(x:number,y:number,col:string)=>{box(x+2,y,4,1,col);box(x+1,y+1,6,2,col);box(x+2,y+3,4,1,col);box(x+3,y+1,2,2,night);};
 const cart=(x:number,y:number,b:number,on:boolean)=>{
   if(on){box(x-1,y-1,2,2,cream);box(x+8,y-1,2,2,cream);box(x-1,y+7,2,2,cream);box(x+8,y+7,2,2,cream);}
   const col=b?blue:orange;box(x,y+3,9,4,col);box(x+1,y+7,2,1,night);box(x+6,y+7,2,1,night);box(x+1,y+4,7,1,night);
   if(b)circle(x,y-1,col);else triangle(x,y-1,col);
 };
 c.imageSmoothingEnabled=false;box(0,0,128,64,night);
 if(scene!=='field'||!m){
  box(3,4,122,56,fill);box(4,5,120,1,edge);box(4,58,120,1,edge);
  for(let i=0;i<3;i++){box(7+i*12,49,9,2,rail);box(10+i*12,45,2,4,leaf);box(11+i*12,43,4,2,leaf);}
  cart(10,30,0,true);cart(33,30,1,false);
  if(scene==='title'){txt(ja?'おんしつの':'GREENHOUSE',50,13,8);txt(ja?'せきがえだいしゃ':'SWITCH CARTS',50,25,8);txt(ja?'A はじめる':'A: START',50,44,7,leaf);}
  else if(scene==='levels'){txt(ja?'おんしつを えらぶ':'CHOOSE A ROOM',50,10,7);txt(String(stage+1)+'/'+open,109,10,7);txt(names[stage][ja?0:1],50,27,7);txt((ja?'きろく ':'BEST ')+best,50,43,7,leaf);}
  else{txt(ja?'ぜんぶ とどいた！':'ALL TRAYS IN!',50,24,8);txt(ja?'A おんしつへ':'A: ROOMS',50,44,7,leaf);}
  return;
 }
 box(0,0,91,9,fill);box(0,8,91,1,edge);box(91,0,1,64,edge);
 txt(ja?'なえの おんしつ':'SEED HOUSE',3,0,7);
 txt(stage===8?(ja?'おためし':'TRIAL'):String(stage+1).padStart(2,'0'),65,0,6,leaf);
 const xy=(i:number)=>[4+(i%7)*12,12+Math.floor(i/7)*10]as const;
 for(let i=0;i<35;i++){
   const t=m.tile[i],[x,y]=xy(i);
   if(!t){if(i%7!==3){box(x+1,y+5,8,4,fill);box(x+2,y+3,4,2,rail);box(x+4,y+2,1,2,leaf);}continue;}
   box(x,y,10,8,fill);box(x,y+1,10,1,rail);box(x,y+6,10,1,rail);
   for(let j=1;j<10;j+=3)box(x+j,y+1,1,6,rail);
   if(t>=2){const ready=t===2+m.locks,used=t<2+m.locks,col=ready?cream:used?leaf:edge;
     box(x,y,10,1,col);for(let p=0;p<t-1;p++)box(x+1+p*3,y+7,2,1,col);
     if(i%7===2){box(x+10,y+4,14,1,col);for(let p=0;p<t-1;p++)box(x+13+p*3,y+3,2,3,col);}
   }
   if(i===m.docka||i===m.dockb){const b=i===m.dockb,col=b?blue:orange;box(x,y,1,8,col);box(x+9,y,1,8,col);box(x,y+8,10,1,col);
    if(b)circle(x+1,y+2,col);else triangle(x+1,y+2,col);
   }
 }
 for(const [i,b] of [m.red,m.blue].map((v,i)=>[v,i])){const[x,y]=xy(i);cart(x,y,b,b===m.active);}
 txt(ja?'こうかん':'SWAPS',95,3,6,leaf);txt(m.locks+' / '+m.needed,95,11,8);
 for(let i=0;i<m.fuses;i++)box(96+i*7,25,4,2,pink);
 txt(ja?'だいしゃ':'CART',95,32,6,leaf);
 if(m.active)circle(111,40,blue);else triangle(111,40,orange);
 const cue=m.event===4?(ja?'できた':'SWAPPED'):m.event===5?(ja?'ちがう':'WRONG'):m.left>=0?Math.ceil(m.left/30)+'s':(ja?'B こうかん':'B: SWAP');
 txt(cue,95,54,6,m.event===5?pink:cream);
 if(pause||cut||m.phase){box(15,23,98,20,fill);box(15,23,98,1,edge);box(15,42,98,1,edge);txt(pause?(ja?'いちじていし':'PAUSE'):cut||m.phase===3?(ja?'じかんぎれ':'TIME'):m.phase===1?(ja?'なえが そろった！':'TRAYS IN!'):(ja?'でんちぎれ':'BATTERY OUT'),22,28,8);}
}
