// Independent geometric timing plan, and fixture adapter for actual public fields.
export const FIELDS=166,DEADLINE=220,W=9,H=5,MAXP=6;
export const tile={SPACE:0,START_A:1,START_B:2,SPLIT:3,DETECT:4,DELAY_BRANCH:5,SWITCH:6,GATE:7,TURN_A:8,RECV_A:9,DELAY_B:10,TURN_B1:11,TURN_B2:12,RECV_B:13};
export const names=['phase','ticks','level','trial','untimed','left','cursor','running','clock','attempts','edits','liveEdits','batches','splits','detected','switchHits','gatePass','gateUntil','arrivalA','arrivalB','first','minGap','maxGap','window','launch','reason','started','score','count','slots','event','failures','spawned','holdTicks','routeMoves','lastArrival','branchDir','aDir','bDir','mirror'];
export function decodeSignal(row){
 return {...Object.fromEntries(names.map((k,i)=>[k,row[i]])),tiles:row.slice(40,85),settings:row.slice(85,130),packets:Array.from({length:6},(_,i)=>{const [active,x,y,dir,tag,wait]=row.slice(130+i*6,136+i*6);return{active,x,y,dir,tag,wait}})};
}
export function unpackSignalAttrs(attrs){
 const s=Object.fromEntries(names.map(k=>[k,Number(attrs[k.toLowerCase()])]));
 return {...s,tiles:String(attrs.tiles).split(',').map(Number),settings:String(attrs.settings).split(',').map(Number),packets:String(attrs.packets).split('|').map(z=>{const [active,x,y,dir,tag,wait]=z.split(',').map(Number);return{active,x,y,dir,tag,wait}})};
}
export const at=(s,t)=>s.tiles.indexOf(t);
export const pos=i=>({x:i%W,y:Math.floor(i/W)});
export const distance=(i,j)=>Math.abs(pos(i).x-pos(j).x)+Math.abs(pos(i).y-pos(j).y);
export const choices=t=>t===tile.DELAY_BRANCH?4:t===tile.DELAY_B?5:[tile.TURN_A,tile.TURN_B1,tile.TURN_B2].includes(t)?3:0;
export function planSignalSettings(s){
 const a=at(s,tile.START_A),b=at(s,tile.START_B),split=at(s,tile.SPLIT),gate=at(s,tile.GATE),turnA=at(s,tile.TURN_A),recvA=at(s,tile.RECV_A),turnB1=at(s,tile.TURN_B1),turnB2=at(s,tile.TURN_B2),recvB=at(s,tile.RECV_B),sw=at(s,tile.SWITCH);
 const gateTime=1+distance(a,gate),switchBase=1+distance(a,split)+distance(split,sw);
 const branch=[0,1,2,3].find(v=>switchBase+v<=gateTime&&gateTime<switchBase+v+s.window);
 const aTime=1+distance(a,turnA)+distance(turnA,recvA),bBase=s.launch+distance(b,turnB1)+distance(turnB1,turnB2)+distance(turnB2,recvB);
 const delay=[0,1,2,3,4].find(v=>{const bTime=bBase+v*2,gap=bTime-aTime;return s.first===1?gap>=s.minGap&&gap<=s.maxGap:-gap>=s.minGap&&-gap<=s.maxGap;});
 if(branch===undefined||delay===undefined)throw Error('Unsolvable timing');
 const up=(s.branchDir+2)&3,turn=(from,to)=>{const d=(to-from+4)&3;if(d===3)return 1;if(d===1)return 2;throw Error('No relative turn')};
 return {[at(s,tile.DELAY_BRANCH)]:branch,[turnA]:turn(s.aDir,up),[at(s,tile.DELAY_B)]:delay,[turnB1]:turn(s.bDir,up),[turnB2]:turn(up,s.bDir)};
}
export function cursorPath(from,to){
 let {x,y}=pos(from);const p=pos(to),cmd=[];
 while(x<p.x){cmd.push(2);x++}while(x>p.x){cmd.push(1);x--}
 while(y<p.y){cmd.push(8);y++}while(y>p.y){cmd.push(4);y--}return cmd;
}
export function configureSignals(s,settings=planSignalSettings(s),end){
 let cursor=s.cursor;const cmd=[];
 for(const [idx,value] of Object.entries(settings)){
  const k=Number(idx),n=choices(s.tiles[k]);if(!n||value<0||value>=n)throw Error('Invalid setting '+idx);
  const diff=(value-s.settings[k]+n)%n;if(!diff)continue;
  cmd.push(...cursorPath(cursor,k),...Array(diff).fill(16));cursor=k;
 }
 if(end!==undefined)cmd.push(...cursorPath(cursor,end));
 return cmd;
}
