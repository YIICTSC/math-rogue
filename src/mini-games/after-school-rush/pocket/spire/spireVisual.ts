import {drawLcdKana,lcdKanaWidth} from '../lcdKana';
import type {HopperScreen} from './spireCore';

export const SPIRE_WIDTH=128, SPIRE_HEIGHT=64;
type Ink=Pick<CanvasRenderingContext2D,'fillStyle'|'fillRect'>;
type Floor=HopperScreen['floor'][number];
type Options={phaseLabel?:boolean;locale?:'en'|'kana'};
const CX=SPIRE_WIDTH/2,CY=SPIRE_HEIGHT/2;
const paper='#f5f5f5',ink='#111111',soot='#080808';
const pixel=(g:Ink,x:number,y:number,w:number,h:number,tone:string)=>{
  if(w<=0||h<=0||x>=SPIRE_WIDTH||y>=SPIRE_HEIGHT||x+w<=0||y+h<=0)return;
  g.fillStyle=tone;g.fillRect(x,y,w,h);
};
const dot=(g:Ink,x:number,y:number,tone:string)=>pixel(g,x,y,1,1,tone);

/** The original game supplies world coordinates, support kind and size; the painter has no physics. */
export function projectSpireFloor(f:Floor) {
  const q=256+f.z,side=Math.max(1,Math.trunc(f.size*256/q));
  return {x:CX+Math.trunc(f.x/q)-(side>>1),y:CY+Math.trunc(f.y/q)-(side>>1),side};
}
const markedFloor=(k:number)=>{
  // Far = quiet gray; near = chalk. Each floor type also carries its own pattern.
  if(k===5)return ['#a8a8a8','#f8f8f8','#303030','#676767'];
  if(k===2)return ['#777777','#f0f0f0','#292929','#858585'];
  if(k===3)return ['#737373','#dfdfdf','#2d2d2d','#797979'];
  if(k===4)return ['#696969','#e2e2e2','#202020','#858585'];
  return ['#757575','#e9e9e9','#363636','#717171'];
};
function drawFloor(g:Ink,f:Floor){
  if(f.z<0||f.size<=0)return;
  const {x,y,side:s}=projectSpireFloor(f),cx=x+(s>>1),cy=y+(s>>1);
  const [dark,light,bed,texture]=markedFloor(f.kind);
  if(s<3){pixel(g,x,y,s,s,f.kind===5?light:dark);return;}
  const edge=s>=10||f.kind===5?light:dark,mid=s>=10?texture:dark;
  pixel(g,x,y,s,s,edge);
  pixel(g,x+1,y+1,s-2,s-2,bed);
  if(s<5)return;
  if(f.kind===5){
    // Wind compass in glass, with a reliable solid shape instead of a flashing finish tile.
    const r=Math.max(1,Math.floor(s/4));
    pixel(g,cx-r,cy,2*r+1,1,paper);pixel(g,cx,cy-r,1,2*r+1,paper);
    if(s>=10)for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]])dot(g,cx+dx,cy+dy,mid);
    return;
  }
  for(let j=Math.max(y+2,0);j<Math.min(y+s-2,SPIRE_HEIGHT);j++){
    for(let i=Math.max(x+2,0);i<Math.min(x+s-2,SPIRE_WIDTH);i++){
      const dx=i-x,dy=j-y;
      const pattern=f.kind===2?((dy&3)===1 && (dx%5)<3)
        :f.kind===3?((dx+dy)%6===0)
        :f.kind===4?((dx+dy)%3===0&&(dx&1)===1)
        :((dx+dy*2)%5===0&&(dy&1)===0);
      if(pattern)dot(g,i,j,mid);
    }
  }
  if(f.kind===2){
    pixel(g,cx-1,cy,3,1,edge);dot(g,x+1,cy,edge);dot(g,x+s-2,cy,edge);
  }else if(f.kind===3){
    // Interrupted rim reads as a fragile platform even in complete grayscale.
    for(let i=2;i<s-2;i+=4){
      dot(g,x+i,y,bed);dot(g,x+i,y+s-1,bed);
      dot(g,x,y+i,bed);dot(g,x+s-1,y+i,bed);
    }
  }else if(f.kind===4){
    dot(g,cx,cy,edge);
  }
}
function sky(g:Ink,s:HopperScreen){
  pixel(g,0,0,SPIRE_WIDTH,SPIRE_HEIGHT,ink);
  // Original fixed sky-court perspective wash: no engine tick/RNG consumption.
  const stretch=Math.max(0,Math.min(3,Math.floor(Math.abs(s.spring)/25)));
  for(let i=0;i<39;i++){
    const rank=i%3, x=(i*37+7+i%6)%128, y=(i*19+9+(i>>2))%59;
    if(Math.abs(x-CX)<10&&Math.abs(y-CY)<10)continue;
    const dx=Math.sign(x-CX),dy=Math.sign(y-CY);
    dot(g,x,y,rank===0?'#4e4e4e':'#353535');
    if(rank===0&&stretch>=2)dot(g,x+dx,y+dy,'#292929');
  }
  // Restrict building silhouettes to the bottom margin, far behind the active platforms.
  for(const [x,h,w] of [[0,5,17],[20,3,13],[39,6,11],[83,4,16],[103,7,11],[116,3,12]]){
    const y=SPIRE_HEIGHT-h;
    pixel(g,x,y,w,h,'#242424');pixel(g,x+1,y-1,w-2,1,'#393939');
    for(let i=x+3;i<x+w-2;i+=5)dot(g,i,y+1,'#515151');
  }
}
const tones:Record<string,string>={
  H:'#707070', h:'#a7a7a7', F:'#f8f8f8', C:'#dadada', c:'#9b9b9b', U:'#595959', B:'#cccccc', T:'#fdfdfd',
};
/*
 * The existing Learning Rogue guest is 風森こはる (Koharu): swept-back long hair,
 * pale scarf and gold hair pins. Original tiny bitmaps, not derived from
 * Hopper's bitmap data. Inputs are just the game's facing and airborne phase.
 */
const rising=[
  '..hHHH...',
  '.HHHHHh..',
  '..HHhHFF.',
  '.hHHCFTF.',
  'HHhCCUc..',
  '.hCUUU...',
  '..cUBUc..',
  '...U.BB..',
  '..BB.....',
] as const;
const forward=[
  '...hHH...',
  '..HHHHh..',
  '.hHHhHFF.',
  'HHHHCFTF.',
  '.hHCCUc..',
  '...CUUc..',
  '...UUcB..',
  '..BB..B..',
  '.........',
] as const;
const falling=[
  '..hHHH...',
  '.HHHHHh..',
  'HHHhhHFF.',
  '.HHHCFTF.',
  '..HCCUcc.',
  '...CUU...',
  '...UUB...',
  '..U.BB...',
  '..BB.....',
] as const;
function pilot(g:Ink,s:HopperScreen){
  const art=s.spring<0?falling:s.spring>=32?rising:forward;
  const left=s.angle>=64&&s.angle<192,ox=CX+Math.trunc(s.x/256)-4,oy=CY+Math.trunc(s.y/256)-4;
  for(const edge of [true,false]){
    for(let y=0;y<art.length;y++){
      for(let x=0;x<art[y].length;x++){
        const color=tones[art[y][x]];if(!color)continue;
        const X=ox+(left?art[y].length-1-x:x),Y=oy+y;
        if(edge){pixel(g,X-1,Y,3,1,soot);pixel(g,X,Y-1,1,3,soot);}
        else dot(g,X,Y,color);
      }
    }
  }
}
const font:Record<string,readonly number[]>={
  '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
  '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
  A:[2,5,7,5,5],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],F:[7,4,6,4,4],G:[7,4,5,5,7],I:[7,2,2,2,7],
  L:[4,4,4,4,7],N:[5,7,7,7,5],O:[7,5,5,5,7],P:[7,5,7,4,4],R:[6,5,6,5,5],S:[7,4,7,1,7],
  T:[7,2,2,2,2],U:[5,5,5,5,7],V:[5,5,5,5,2],Y:[5,5,2,2,2],
};
const textWidth=(label:string,scale:number)=>(4*label.length-1)*scale;
function tiny(g:Ink,label:string,x:number,y:number,scale=1,tone=paper){
  [...label].forEach((char,index)=>{
    const glyph=font[char];if(!glyph)return;
    glyph.forEach((row,yy)=>{
      for(let xx=0;xx<3;xx++)if(row&(4>>xx))pixel(g,x+(index*4+xx)*scale,y+yy*scale,scale,scale,tone);
    });
  });
}
function hud(g:Ink,s:HopperScreen,kana:boolean){
  const score=String(Math.max(0,Math.trunc(s.score))).slice(-8),level=String(Math.max(1,Math.trunc(s.level))).slice(-4);
  if(kana){
    const scoreWidth=lcdKanaWidth('スコア'),levelWidth=lcdKanaWidth('レベル');
    const left=Math.max(textWidth(score,2),scoreWidth),right=Math.max(textWidth(level,2),levelWidth);
    pixel(g,0,0,left+4,22,ink);pixel(g,SPIRE_WIDTH-right-4,0,right+4,22,ink);
    drawLcdKana(g,'スコア',2,2,'#cccccc');tiny(g,score,2,10,2);
    drawLcdKana(g,'レベル',SPIRE_WIDTH-2-levelWidth,2,'#cccccc');tiny(g,level,SPIRE_WIDTH-2-textWidth(level,2),10,2);
    return;
  }
  const titleWidth=textWidth('SCORE',1),left=Math.max(textWidth(score,2),titleWidth),
    right=Math.max(textWidth(level,2),titleWidth);
  pixel(g,0,0,left+4,19,ink);pixel(g,SPIRE_WIDTH-right-4,0,right+4,19,ink);
  tiny(g,'SCORE',2,2,1,'#cccccc');tiny(g,score,2,8,2);
  tiny(g,'LEVEL',SPIRE_WIDTH-2-titleWidth,2,1,'#cccccc');tiny(g,level,SPIRE_WIDTH-2-textWidth(level,2),8,2);
}
function phaseBadge(g:Ink,s:HopperScreen,kana:boolean){
  if(kana){
    const value=s.phase===0?'よーい':s.phase===2?'クリア':s.phase===3?'おしまい':s.phase===4?'いちじていし':'';
    if(!value)return;
    const width=lcdKanaWidth(value,2),x=CX-(width>>1),y=s.phase===4?47:13;
    pixel(g,x-4,y-3,width+8,20,soot);
    pixel(g,x-4,y-3,width+8,1,'#909090');
    pixel(g,x-4,y+16,width+8,1,'#909090');
    drawLcdKana(g,value,x,y,paper,2);
    return;
  }
  const value=s.phase===0?'READY':s.phase===2?'CLEAR':s.phase===3?'FALL':s.phase===4?'PAUSE':'';
  if(!value)return;
  const width=textWidth(value,2),x=CX-(width>>1),y=s.phase===4?47:13;
  // Compact backing separates each phase from the platforms: no strobe.
  pixel(g,x-4,y-3,width+8,16,soot);
  pixel(g,x-4,y-3,width+8,1,'#909090');
  pixel(g,x-4,y+12,width+8,1,'#909090');
  tiny(g,value,x,y,2);
}

/** Paint one 128×64 screenshot of the authoritative state, without side effects. */
export function renderSpire(g:CanvasRenderingContext2D,s:HopperScreen,options:Options={}){
  sky(g,s);
  if(s.phase!==4){
    for(const floor of [...s.floor].sort((a,b)=>b.z-a.z))drawFloor(g,floor);
  }
  pilot(g,s);
  const kana=options.locale==='kana';
  hud(g,s,kana);
  if(options.phaseLabel!==false)phaseBadge(g,s,kana);
}
