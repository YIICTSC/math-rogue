import {WATER_W,WATER_H,type WaterlineScreen,type WaterlinePalette} from './waterlineCore';

const ink={
  original:{void:'#111111',board:'#212121',grid:'#474747',dry:'#b5b5b5',wet:'#eeeeee',spring:'#ffffff',edge:'#a3a3a3',copy:'#f7f7f7',muted:'#b9b9b9',line:'#313131'},
  pocket:{void:'#12191b',board:'#202c2e',grid:'#425151',dry:'#b0b4a3',wet:'#a4e3df',spring:'#ffe3a3',edge:'#8ba2a1',copy:'#f7e7bc',muted:'#b6c3a8',line:'#334142'},
} as const;
type Plot=(x:number,y:number,w:number,h:number,c:string)=>void;
const marks:Record<string,readonly number[]>={
 '0':[7,5,5,5,7],'1':[2,6,2,2,7],'2':[7,1,7,4,7],'3':[7,1,7,1,7],'4':[5,5,7,1,1],
 '5':[7,4,7,1,7],'6':[7,4,7,5,7],'7':[7,1,1,1,1],'8':[7,5,7,5,7],'9':[7,5,7,1,7],
 '/':[1,1,2,4,4],'?':[7,1,3,0,2],'-':[0,0,7,0,0],'<':[1,2,4,2,1],'>':[4,2,1,2,4],
 A:[2,5,7,5,5],B:[6,5,6,5,6],C:[7,4,4,4,7],D:[6,5,5,5,6],E:[7,4,6,4,7],
 F:[7,4,6,4,4],G:[7,4,5,5,7],H:[5,5,7,5,5],I:[7,2,2,2,7],J:[1,1,1,5,7],
 K:[5,5,6,5,5],L:[4,4,4,4,7],M:[5,7,7,5,5],N:[5,7,7,7,5],O:[7,5,5,5,7],
 P:[7,5,7,4,4],Q:[7,5,5,7,1],R:[6,5,6,5,5],S:[7,4,7,1,7],T:[7,2,2,2,2],
 U:[5,5,5,5,7],V:[5,5,5,5,2],W:[5,5,7,7,5],X:[5,5,2,5,5],Y:[5,5,2,2,2],Z:[7,1,2,4,7],
};
const width=(t:string,k:number)=>(t.length*4-1)*k;
function word(p:Plot,text:string,x:number,y:number,k:number,color:string){
  [...text].forEach((l,i)=>marks[l]?.forEach((r,j)=>{
    for(let c=0;c<3;c++)if(r&(4>>c))p(x+(i*4+c)*k,y+j*k,k,k,color);
  }));
}
function tile(p:Plot,value:number,x:number,y:number,c:typeof ink[WaterlinePalette]){
  const wet=value>=16,d=wet?2:1,off=wet?3:4,color=wet?c.wet:c.dry;
  if(!(value&1))p(x+off,y, d,5,color);
  if(!(value&2))p(x+3,y+off,5,d,color);
  if(!(value&4))p(x+off,y+3,d,5,color);
  if(!(value&8))p(x,y+off,5,d,color);
  p(x+3,y+3,wet?2:1,wet?2:1,color);
  if(value>=32){
    p(x+4,y+1,1,6,c.spring);p(x+2,y+3,5,2,c.spring);
    p(x+2,y+2,1,4,c.void);p(x+6,y+2,1,4,c.void);
  }
}
const tilesByStage=['SEEDBEDS','TERRACES','WINDING'];
const menus=[
  ['WATERLINE','AFTER SCHOOL','A START'],
  ['ROTATE','PIPE MODE','A CONFIRM'],
  ['NORMAL','7 X 7','A CONFIRM'],
  ['LEVEL 1','SEEDBEDS','A START'],
] as const;
export function drawWaterline(ctx:CanvasRenderingContext2D,screen:WaterlineScreen,palette:WaterlinePalette='original'){
  const c=ink[palette],p:Plot=(x,y,w,h,shade)=>{ctx.fillStyle=shade;ctx.fillRect(x,y,w,h);};
  const label=(s:string,x:number,y:number,k=1,i:string=c.copy)=>word(p,s,x,y,k,i);
  const center=(s:string,y:number,k=1)=>label(s,(WATER_W-width(s,k))>>1,y,k);
  p(0,0,WATER_W,WATER_H,c.void);
  if(screen.phase<4||screen.phase===7){
    for(let x=0;x<WATER_W;x+=4){
      p(x,3,2,1,c.grid);p(x+1,60,2,1,c.grid);
    }
    const entry= Number(screen.stage);
    const lines=screen.phase===7?['FLOW SET','ALL 3 LEVELS','A MENU']
      :screen.phase===3?['LEVEL '+entry,tilesByStage[entry-1],'A START']:menus[screen.phase];
    center(lines[0],14,2);center(lines[1],34);center(lines[2],48);
    if(screen.phase===3&&screen.unlocked>1){
      if(entry>1)label('<',7,19,2);if(entry<screen.unlocked)label('>',114,19,2);
    }
    return;
  }
  const bx=3,by=4,side=8,bw=screen.width*side,bh=screen.height*side;
  p(bx-1,by-1,bw+2,bh+2,c.grid);p(bx,by,bw,bh,c.board);
  for(let i=0;i<screen.cells.length;i++){
    const x=bx+(i%screen.width)*side,y=by+Math.floor(i/screen.width)*side;
    p(x,y,1,1,c.grid);p(x+2,y+2,1,1,c.line);
    tile(p,screen.cells[i],x,y,c);
  }
  if(screen.phase===4){
    const x=bx+screen.x*side,y=by+screen.y*side;
    for(const [dx,dy] of [[0,0],[5,0],[0,7],[5,7]])p(x+dx,y+dy,3,1,c.spring);
    for(const [dx,dy] of [[0,1],[7,1],[0,5],[7,5]])p(x+dx,y+dy,1,2,c.spring);
  }
  p(63,3,1,58,c.grid);
  label('LEVEL '+screen.stage,68,4);label(tilesByStage[screen.stage-1],68,12,1,c.muted);
  label('MOVES',68,22);label(String(screen.moves).slice(-6),68,29,2);
  label('LINKED',68,44);label(screen.connected+'/'+screen.width*screen.height,68,52,2);
  if(screen.phase===5||screen.phase===6){
    p(65,18,62,45,c.void);p(66,18,60,1,c.edge);p(66,61,60,1,c.edge);
    if(screen.phase===5){
      label('QUIT?',70,24,2);label('A RESUME',70,42);label('B LEAVE',70,52);
    }else{
      label('CLEAR',70,23,2);label('A NEXT',70,41);
      label('MOVES '+String(screen.moves).slice(-5),70,52,1,c.muted);
    }
  }
}
