export type GridDirection=0|1|2|3;
export const STEPS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
export const ARROWS=['↑','→','↓','←'] as const;
export const OPPOSITE=[2,3,0,1] as const;
export const GRID_PORT=4;
export function gridNeighbor(columns:number,rows:number,index:number,dir:GridDirection){
 const [dx,dy]=STEPS[dir],x=index%columns+dx,y=Math.floor(index/columns)+dy;
 return x>=0&&x<columns&&y>=0&&y<rows?y*columns+x:-1;
}
export function gridDirection(columns:number,rows:number,from:number,to:number){
 return STEPS.findIndex((_,i)=>gridNeighbor(columns,rows,from,i as GridDirection)===to);
}
export function followSignal({columns,rows,from,dir,to,goalPort,resolve}:{
 columns:number;rows:number;from:number;dir:GridDirection;to:number;goalPort:GridDirection;
 resolve:(cell:number,input:GridDirection)=>GridDirection|undefined;
}){
 let cell=from;
 const visited=new Set<number>();
 while(true){
  cell=gridNeighbor(columns,rows,cell,dir);
  if(cell<0)return false;
  const input=OPPOSITE[dir],token=cell*GRID_PORT+input;
  if(cell===to)return input===goalPort;
  if(visited.has(token))return false;
  visited.add(token);
  const output=resolve(cell,input);
  if(output===undefined)return false;
  dir=output;
 }
}
type InkBoard={
 columns:number;rows:number;current:number;goal:number;ordered:readonly number[];collected:number;
 contains:(cell:number)=>boolean;walls:ReadonlySet<number>;arrows:ReadonlyMap<number,GridDirection>;
 gates?:ReadonlyMap<number,number>;
};
export function inkCanEnter({goal,ordered,collected,contains,walls,gates}:InkBoard,cell:number){
 if(contains(cell)||walls.has(cell)||(gates?.get(cell)??0)>collected)return false;
 if(cell===goal)return collected===ordered.length;
 const stamp=ordered.indexOf(cell);
 return stamp<0||stamp===collected;
}
export function inkCanStep(board:InkBoard,cell:number){
 const d=gridDirection(board.columns,board.rows,board.current,cell);
 return d>=0&&(!board.arrows.has(board.current)||board.arrows.get(board.current)===d)
  &&inkCanEnter(board,cell);
}

