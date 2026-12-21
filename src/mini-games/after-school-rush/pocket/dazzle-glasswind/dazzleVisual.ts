import {drawLcdKana,hasLcdKana} from '../lcdKana';
import {DazPhase,type DazCore,type DazPalette,type DazScreen} from './dazzleCore';
const glyph:Readonly<Record<string,readonly number[]>>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],
 '4':[5,5,7,1,1],'5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,2,2,2],
 '8':[7,5,7,5,7],'9':[7,5,7,1,7],'/':[1,1,2,4,4],':':[0,2,0,2,0],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],
 G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],K:[5,5,6,5,5],L:[4,4,4,4,7],
 M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[6,5,6,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],
 S:[7,4,7,1,7],T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],
 Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const extra:Readonly<Record<string,readonly string[]>>={
 ケ:['0100000','0111110','1001000','0001000','0001000','0010000','0100000'],
 キ:['0010000','1111110','0010000','0111111','0001000','0001000','0000100'],
 ダ:['0010101','0011100','0100010','1010010','0000100','0001000','0110000'],
 ズ:['0000101','0111000','0001000','0010000','0110000','1001000','0000100'],
 ッ:['0000000','0000000','0101010','0101010','0000010','0000100','0111000'],
 シ:['0100000','0010001','0000001','1000010','0100010','0000100','0111000'],
 ュ:['0000000','0000000','0011100','0000100','0000100','0000100','1111110'],
 プ:['0000110','0110001','0000110','0000010','0000100','0001000','0110000'],
 か:['0010010','0010001','0111001','0010100','0100100','0100100','1001000'],
 ぜ:['0001010','0100001','1111110','0101000','0101000','0100000','0011110'],
 は:['0100100','0100100','0111110','0100100','0100100','0101110','0110101'],
 づ:['0000101','0111000','1000100','0000010','0000010','0000100','0011000'],
 き:['0010000','1111100','0001000','1111110','0001000','0100000','0011100'],
 え:['0011000','0000000','0111110','0001100','0010100','0100100','1000011'],
 ら:['0011100','0000010','0100000','0111100','0100010','0000010','0011100'],
 ぶ:['0010101','0000000','0011000','0000100','0101010','1001001','0010000'],
 や:['0010100','0010110','1110001','0010001','0001000','0001000','0000100'],
 に:['0100000','0101110','0100000','0100000','0100000','0101001','0001110'],
 れ:['0100000','1110100','0101010','0110010','1100010','0100010','0100001'],
 と:['0100000','0100100','0011000','0100000','1000000','1000001','0111110'],
 そ:['0111100','0001000','0010000','0111111','0001000','0010000','0011100'],
 ふ:['0011000','0000000','0011000','0000100','0101010','1001001','0010000'],
 の:['0000000','0011100','0101010','1001001','1001001','1010010','0100100'],
};
const jp={
 title:'ダズルダッシュ',sub:'かぜのコース',resume:'つづき',start:'はじめ',choose:'えらぶ',new:'はじめから',
 halt:'ストップ',back:'もどる',retry:'やりなおす',exit:'おしまい',clear:'クリア',try:'おためし',
 left:'のこり',timeout:'じかんぎれ',key:'キー',jump:'とぶ',pick:'えらぶ',time:'タイム',
} as const;
export const dazzleKanaComplete=()=>Object.values(jp).every(w=>[...w].every(c=>!!extra[c]||hasLcdKana(c)));
type X=CanvasRenderingContext2D;
const palettes={
 original:{sky:'#142324',deep:'#233a3b',wall:'#64807a',detail:'#a0b4a1',paper:'#e8f2d5',gold:'#eff5dc'},
 pocket:{sky:'#182543',deep:'#34345c',wall:'#577d92',detail:'#8fceb1',paper:'#ece9cd',gold:'#ffc77a'},
};
export function renderDazzle(c:X,core:DazCore,s:DazScreen,palette:DazPalette,kana:boolean,untimedTrial=false){
 const p=palettes[palette];
 const f=(x:number,y:number,w:number,h:number,ink:string)=>{c.fillStyle=ink;c.fillRect(x|0,y|0,w,h);};
 const frame=(x:number,y:number,w:number,h:number,k:string)=>{
  f(x,y,w,1,k);f(x,y+h-1,w,1,k);f(x,y,1,h,k);f(x+w-1,y,1,h,k);
 };
 const ascii=(str:string,x:number,y:number,k=p.paper,scale=1)=>{
  [...str].forEach((ch,i)=>(glyph[ch]??[]).forEach((r,j)=>{
   for(let kx=0;kx<3;++kx)if(r&(4>>kx))f(x+(4*i+kx)*scale,y+j*scale,scale,scale,k);
  }));
 };
 const word=(ja:string,en:string,x:number,y:number,k=p.paper)=>{
  if(!kana){ascii(en,x,y+1,k);return;}
  [...ja].forEach((ch,i)=>{
   const g=extra[ch];
   if(!g){drawLcdKana(c,ch,x+i*8,y,k);return;}
   g.forEach((r,j)=>{for(let kx=0;kx<7;++kx)if(r[kx]==='1')f(x+8*i+kx,y+j,1,1,k);});
  });
 };
 const mid=(ja:string,en:string,y:number,k=p.paper)=>word(ja,en,(128-(kana?8*ja.length:4*en.length))>>1,y,k);
 const star=(x:number,y:number,ink:string)=>{
  f(x+3,y,1,7,ink);f(x,y+3,7,1,ink);f(x+2,y+2,3,3,ink);
 };
 const runner=(x:number,y:number,t:number,right:boolean,air:boolean)=>{
  const swing=air?1:t%2===0?0:2;const nose=right?2:7;
  f(x+3,y+1,5,3,p.gold);f(x+nose,y+4,6,2,p.paper);f(x+(right?6:4),y+2,1,1,p.sky);
  f(x+3,y+6,5,3,p.detail);f(x+2+swing,y+9,2,2,p.paper);f(x+6-swing,y+9,2,2,p.paper);
  f(x+(right?-1:8),y+6,3,2,p.gold);f(x+(right?-2:9),y+8,2,1,p.detail);
 };
 f(0,0,128,64,p.sky);
 if(s.phase===DazPhase.Title||s.phase===DazPhase.Select){
  frame(3,3,122,58,p.wall);for(const [x,y] of [[10,12],[110,51],[105,11],[15,50]])star(x,y,p.wall);
  if(s.phase===DazPhase.Title){
   mid(jp.title,'DAZZLE DASH',8,p.gold);mid(jp.sub,'GLASSWIND CIRCUIT',18,p.detail);
   runner(24,34,0,true,false);
   for(const [i,ja,en] of [[0,s.saved?jp.resume:jp.start,s.saved?'CONTINUE':'START'],[1,jp.choose,'SELECT COURSE'],[2,jp.new,'NEW RUN']] as const){
    if(i===s.menu)star(43,31+9*i,p.gold);
    word(ja,en,56,31+9*i,i===s.menu?p.gold:p.paper);
   }
  }else{
   mid(jp.choose,'SELECT COURSE',10,p.detail);
   ascii(String(s.choice+1)+'/'+String(s.courses),47,25,p.gold,2);
   word(jp.pick,'OPEN',16,46);ascii('A',9,47,p.gold);
   word(jp.back,'BACK',80,46);ascii('B',73,47,p.gold);
  }
  return;
 }
 c.save();
 c.beginPath();c.rect(0,10,128,54);c.clip();
 const skyX=(s.cx/3)|0;
 for(let i=0;i<16;++i){
  const x=(((i*17-skyX)%136)+136)%136,y=14+(i*13)%28;
  f(x,y,((i%3)===0?2:1),1,i%4===0?p.detail:p.wall);
 }
 for(let j=0;j<6;++j){
  const x=(((j*23-(skyX>>1))%138)+138)%138-8;
  f(x,46-(j%3)*5,10,24,p.deep);f(x+4,40-(j%3)*5,2,7,p.deep);
  if(j%2===0)f(x+6,45-(j%3)*5,1,8,p.wall);
 }
 const offY=s.cy-10;
 for(let y=Math.max(0,(offY/16)|0);y<s.height&&y*16-offY<64;++y){
  for(let x=Math.max(0,(s.cx/16)|0);x<s.width&&x*16-s.cx<128;++x){
   const tile=String.fromCharCode(core.daz_tile(x,y)),tx=x*16-s.cx,ty=y*16-offY;
   if(tile==='#'){
    f(tx,ty,16,16,p.deep);f(tx,ty,16,2,p.detail);f(tx,ty+2,16,2,p.wall);
    f(tx+1,ty+5,1,8,p.wall);f(tx+14,ty+5,1,8,p.wall);f(tx+6,ty+7,5,1,p.wall);
   }else if(tile==='E'){
    const open=s.keys>=s.required;
    frame(tx+2,ty+2,12,15,open?p.gold:p.wall);
    f(tx+4,ty+4,8,13,p.deep);
    if(open){star(tx+5,ty+6,p.gold);f(tx+1,ty+2,1,15,p.detail);}
    else {f(tx+5,ty+8,7,2,p.detail);f(tx+9,ty+7,2,4,p.wall);}
   }else if(tile==='^'){
    for(let i=0;i<3;++i){f(tx+i*5+2,ty+9,1,6,p.gold);f(tx+i*5+1,ty+11,3,4,p.gold);f(tx+i*5,ty+13,5,3,p.detail);}
   }else if(tile==='s'||tile==='>'||tile==='<'){
    f(tx+1,ty+13,14,3,p.gold);
    const o=(s.ticks/4|0)%4;
    f(tx+4,ty+10-o,8,1,p.detail);f(tx+6,ty+7-o,4,1,p.gold);f(tx+7,ty+4-o,2,1,p.paper);
   }else if(tile==='u'||tile==='r'||tile==='l'){
    const z=(s.ticks/5|0)%4;
    for(let i=0;i<3;++i){
     const n=3+i*4;
     if(tile==='u'){f(tx+n,ty+7-z,1,6,p.detail);f(tx+n-1,ty+8-z,3,1,p.wall);}
     else {f(tx+4+z,ty+n,7,1,p.detail);f(tx+(tile==='r'?10:4)+z,ty+n-1,1,3,p.wall);}
    }
   }
  }
 }
 for(let i=0;i<8;++i){
  if(!(s.active&(1<<i)))continue;
  const id=core.daz_object(i),type=id>>16;
  const x=(id&255)*16+5-s.cx,y=((id>>8)&255)*16+5-offY;
  if(type===1){
   frame(x,y,4,4,p.gold);f(x+3,y+2,6,1,p.gold);f(x+6,y+3,1,2,p.gold);
   if((s.ticks/12|0)%2===0)f(x+8,y-2,1,1,p.detail);
  }else if(type===2){
   f(x+2,y,1,5,p.detail);f(x,y+2,5,1,p.detail);
  }
 }
 if(s.damage===0||(s.damage/4|0)%2===0)runner(s.x-s.cx-5,s.y-offY-5,(s.ticks/5)|0,s.right,!s.ground);
 c.restore();
 f(0,0,128,10,p.deep);f(0,9,128,1,p.wall);
 if(s.trial)word(jp.try,'TRIAL',3,1,p.detail);
 else ascii(String(s.stage+1)+'/'+String(s.courses),4,2,p.detail);
 word(jp.key,'KEY',44,1,p.gold);ascii(String(s.keys)+'/'+String(s.required),63,2);
 for(let i=0;i<3;++i){frame(83+i*5,3,4,4,p.wall);if(i<s.hearts)f(84+i*5,4,2,2,p.gold);}
 if(!untimedTrial)ascii(String(Math.max(0,Math.ceil(s.remaining/50))),113,2);
 if(s.phase===DazPhase.Pause||s.phase===DazPhase.Retry||s.phase===DazPhase.Clear||s.phase===DazPhase.Finished||s.phase===DazPhase.TimeUp){
  f(13,15,102,43,p.sky);frame(13,15,102,43,p.detail);
  if(s.phase===DazPhase.Pause){
   mid(jp.halt,'PAUSED',19,p.gold);
   const opts=[[jp.resume,'RESUME'],[jp.retry,'RETRY'],[jp.exit,'TITLE']];
   opts.slice(0,s.trial?1:3).forEach(([ja,en],i)=>{
    if(i===s.menu)f(24,32+i*8,3,3,p.gold);
    word(ja,en,31,30+i*8,i===s.menu?p.gold:p.paper);
   });
   return;
  }
  if(s.phase===DazPhase.Clear){
   const t=(s.finished/50).toFixed(2).replace('.',':');
   mid(jp.clear,'CLEAR',21,p.gold);word(jp.time,'TIME',28,37);ascii(t,69,38,p.gold);star(101,37,p.detail);
  }else if(s.phase===DazPhase.Retry){
   mid(s.trial||s.lives<=0?jp.exit:jp.retry,s.trial||s.lives<=0?'GAME OVER':'TRY AGAIN',25,p.gold);
   if(!s.trial)ascii('A',62,43,p.detail);
  }else if(s.phase===DazPhase.Finished)mid(jp.exit,'ALL COURSES CLEAR',29,p.gold);
  else mid(jp.timeout,'TIME UP',29,p.gold);
 }
}
