import type {Garden} from './state';
import type {Goods,Text} from './content';

export const SIDE_LENGTH=5;
export const LIMIT=5;
export const supplies=['timber','ore','ore','relic'] as const;
// 0..15 are atlas frames, 16..31 their reverse orientations.
// Stable save IDs, four consecutive clockwise frames per approved sheet.
export const props: {id:number;file:string;name:Text;size:number;cost:number}[]=[
 {id:32,file:'sun-chair',name:['陽だまりの椅子','Sun chair','ひだまりの いす'],size:76,cost:2},
 {id:36,file:'bakery-sign',name:['パン屋の看板','Bakery sign','ぱんやの かんばん'],size:88,cost:1},
 {id:40,file:'nest-apple',name:['巣箱のリンゴの木','Birdhouse apple tree','すばこの りんごのき'],size:108,cost:3},
];
const byId=new Map(props.map(p=>[p.id,p]));
export const propFor=(n:number)=>byId.get(n-n%4);
export const frameOf=(piece:number)=>piece%16;
export const shapeOf=(piece:number)=>piece>=32?4:piece%4;
export const costOf=(piece:number)=>propFor(piece)?.cost??[1,1,2,2][shapeOf(piece)]+Number(Math.floor(frameOf(piece)/4)===2);
export const resourceOf=(piece:number)=>piece>=32?supplies[0]:supplies[Math.floor(frameOf(piece)/4)];
const validPiece=(n:number)=>Number.isInteger(n)&&n>=0&&(n<32||!!propFor(n));
export function supports(stack:number[],piece:number){
  if(!validPiece(piece)||stack.length>=LIMIT)return false;
  const top=stack.at(-1);
  if(top===undefined)return true;
  if(shapeOf(top)>=3)return false;
  if(piece>=32)return shapeOf(top)!==1;
  if(shapeOf(top)===1)return (top>=16)=== (piece>=16) && shapeOf(piece)===1;
  return shapeOf(top)!==0||shapeOf(piece)===1;
}
export function validPlot(plot:unknown){
  return plot===undefined || (Array.isArray(plot)&&plot.length===25&&plot.every(stack=>
    Array.isArray(stack)&&stack.length<=LIMIT&&stack.every((piece,i)=>supports(stack.slice(0,i),piece))));
}
export function editPlot(home:Garden,goods:Goods,cell:number,piece:number|null){
  if(!Number.isInteger(cell)||cell<0||cell>=25)return false;
  const plot=home.plot??Array.from({length:25},():number[]=>[]);
  const stack=plot[cell];
  if(piece===null){
    const top=stack.pop();
    if(top===undefined)return false;
    goods[resourceOf(top)]+=costOf(top);
  }else{
    if(!supports(stack,piece)||goods[resourceOf(piece)]<costOf(piece))return false;
    goods[resourceOf(piece)]-=costOf(piece);
    stack.push(piece);
  }
  home.plot=plot;
  return true;
}

export function canWalk(plot:Garden['plot'],from:number,to:number){
 const delta=to-from;
 if(to<0||to>=25||![1,-1,5,-5].includes(delta)||
   (Math.abs(delta)===1&&Math.floor(from/5)!==Math.floor(to/5)))return false;
 const a=plot?.[from]??[],b=plot?.[to]??[];
 function edge(stack:number[],step:number){
   const last=stack.at(-1);
   const level=stack.filter(n=>shapeOf(n)===2).length;
   if(last===undefined||shapeOf(last)!==3)return level;
   const up=last>=16?-1:-5;
   return step===up?level+1:step===-up?level:null;
 }
 const height=edge(a,delta);
 return ![...a,...b].some(n=>shapeOf(n)===1||n>=32)&&height!==null&&height===edge(b,-delta);
}
