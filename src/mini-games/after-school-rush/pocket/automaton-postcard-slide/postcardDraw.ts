import type {Palette,Scene,State} from './postcardCore';
const names=[['あさの えき','Morning Station'],['おかの ふうしゃ','Hill Windmill'],['おれんじの みなと','Amber Harbor'],['ほしぞら てっきょう','Star Bridge'],['きいろい えんてい','School Garden'],['ゆきの そうこ','Snow Depot'],['ともしびの まち','Lantern Town'],['はるかぜの うみ','Sea of Spring']];
const inks={original:['#241b28','#6e4348','#f7d8a2','#fdac74'],pocket:['#121f15','#3f5d36','#e7e7ab','#a9c178']};
const skies=['#efab6e','#9fb9be','#de8d77','#3a416a','#91bfad','#a8c2d7','#745880','#78b4b9'];
const ridges=['#b35e64','#668273','#9f5361','#776f9b','#53806d','#819eb8','#8d655f','#46838a'];
const ground=['#6b4658','#46685f','#884854','#434c63','#5a7756','#7895a7','#654958','#356f79'];
export function drawPostcard(ctx:CanvasRenderingContext2D,scene:Scene,s:State|undefined,room:number,open:number,best:number,ja:boolean,palette:Palette,frozen:boolean,cut:boolean){
 const [ink,frame,cream,accent]=inks[palette];
 const box=(x:number,y:number,w:number,h:number,fill:string)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);};
 const line=(txt:string,x:number,y:number,c=cream,size=7)=>{ctx.fillStyle=c;ctx.font='bold '+size+'px sans-serif';ctx.textBaseline='top';ctx.textAlign='left';ctx.fillText(txt,x,y);};
 function landscape(x:number,y:number,r:number){
  const mono=palette==='pocket',sky=mono?'#b4c788':skies[r],hill=mono?'#759352':ridges[r],land=mono?'#4d6b37':ground[r];
  box(x,y,48,48,sky);box(x+12+r*2,y+9,10,9,cream);box(x+14+r*2,y+7,6,13,cream);
  for(let j=0;j<6;j++)box(x+j*8,y+24-(j*5+r*3)%12,8,19+(j*5+r*3)%12,hill);
  box(x,y+33,48,15,land);
  for(let k=0;k<7;k++){box(x+(k*11+7)%46,y+37+((k+r)%5),2+(k%3),1,accent);}
  if(r%4===0){box(x+5,y+25,12,9,frame);box(x+3,y+24,16,2,ink);box(x+9,y+27,4,3,cream);box(x+22,y+30,14,5,accent);box(x+24,y+27,7,5,frame);}
  else if(r%4===1){box(x+19,y+20,8,16,frame);box(x+22,y+15,2,12,ink);box(x+17,y+20,12,2,ink);box(x+26,y+16,5,2,cream);box(x+14,y+25,6,2,cream);}
  else if(r%4===2){box(x+8,y+28,16,6,frame);box(x+11,y+25,11,3,ink);box(x+26,y+32,17,3,accent);box(x+31,y+26,2,7,cream);box(x+33,y+28,6,3,cream);}
  else{box(x+2,y+26,44,3,ink);for(let j=0;j<4;j++){box(x+5+j*11,y+28,2,13,frame);box(x+8+j*11,y+20-(j%2)*3,2,2,cream);}}
 }
 box(0,0,128,64,ink);box(0,2,128,1,frame);box(0,61,128,1,frame);
 for(let y=6;y<61;y+=8){box(2,y,3,2,frame);box(123,y,3,2,frame);}
 if(scene==='field'&&s){
  const ox=40,oy=7,sz=48/s.side;
  box(38,5,52,52,cream);box(39,6,50,50,frame);
  function tile(value:number,x:number,y:number){
   const g=value-1,gx=(g%s!.side)*sz,gy=Math.floor(g/s!.side)*sz;
   ctx.save();ctx.beginPath();ctx.rect(x,y,sz-1,sz-1);ctx.clip();landscape(x-gx,y-gy,room);ctx.restore();
   box(x,y,sz-1,1,cream);box(x,y,1,sz-1,cream);
   const id=String(value);box(x+sz-3-id.length*3,y+sz-7,2+id.length*3,6,ink);
   line(id,x+sz-2-id.length*3,y+sz-7,cream,5);
  }
  if(s.preview){landscape(ox,oy,room);line(ja?'みほん':'TARGET',92,17,cream);}
  else{
   for(let i=0;i<s.cells.length;i++){
    const v=s.cells[i],x=ox+i%s.side*sz,y=oy+Math.floor(i/s.side)*sz;
    if(v){if(!(s.animation&&i===s.to))tile(v,x,y);}
    else{box(x+2,y+2,sz-4,sz-4,frame);box(x+3,y+3,sz-6,sz-6,ink);box(x+5,y+5,2,2,accent);}
   }
   if(s.animation&&s.to>=0&&s.from>=0){
    const tween=s.animation/4,xd=s.to%s.side*sz,yd=Math.floor(s.to/s.side)*sz;
    const xs=s.from%s.side*sz,ys=Math.floor(s.from/s.side)*sz;
    tile(s.cells[s.to],Math.round(ox+xd+(xs-xd)*tween),Math.round(oy+yd+(ys-yd)*tween));
   }
   line(ja?'てかず':'MOVES',92,14,cream);line(String(s.moves),94,23,cream,9);
   line(s.undo?(ja?'A: もどす':'A: UNDO'):'',92,42,accent,6);
  }
  line(ja?'からくり':'POST',4,13,cream,7);line(ja?'えはがき':'CARD',4,22,cream,7);
  line((room+1)+'/8',4,37,accent);
  if(s.ticks>=0)line(Math.ceil(s.ticks/30)+'s',4,47);
  if(frozen||cut||s.phase){
   box(23,24,82,20,frame);box(24,25,80,18,ink);
   const label=frozen?(ja?'いちじていし':'PAUSED'):s.phase===1?((ja?'クリア ':'CLEAR ')+s.score):(ja?'じかんぎれ':'TIME OUT');
   line(label,38,30,cream,8);
  }
  return;
 }
 box(8,10,112,44,frame);box(9,11,110,42,ink);
 if(scene==='title'){
  ctx.save();ctx.beginPath();ctx.rect(84,16,28,30);ctx.clip();landscape(77,4,0);ctx.restore();
  line(ja?'からくり':'AUTOMATON',15,16,cream,10);line(ja?'えはがき':'POSTCARD SLIDE',15,28,accent,8);
  line(ja?'A: はじめる':'A: START',15,43,cream,7);
 }else if(scene==='complete'){
  line(ja?'ぜんぶの えが そろった':'All postcards complete!',22,20,cream,8);line('BEST '+best,43,38,accent,8);
 }else{
  line(ja?'えはがき えらび':'PICK A POSTCARD',33,15,cream,7);
  line((room+1)+' '+names[room][ja?0:1],22,28,accent,8);
  for(let i=0;i<8;i++){const x=26+i*10;box(x,42,6,5,i===room?cream:i<open?accent:frame);}
 }
}
