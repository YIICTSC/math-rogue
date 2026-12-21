export const saltwindHarbors=[{"en":"Gulls at Dawn","ka":"あさの カモメ","map":["..L.....",".0..1.2.",".##..##.","...3...."],"start":8,"cargo":[0,0],"need":[2,3],"offers":[[[0,1],[1,2]],[[3,0]],[[0,3]],[[1,0]]],"limit":24,"route":[2,16,16,2,2,2,2,2,32,16,1,1,1,1,4,16]},{"en":"Reedwater Reach","ka":"あしの いりえ","map":["...#..3.","0..>.##L","...#2...","..1...<."],"start":9,"cargo":[2,0],"need":[1,3],"offers":[[[2,1],[0,3]],[[1,0]],[[3,2]],[[0,2]]],"limit":31,"route":[1,16,32,16,2,2,2,4,2,2,2,8,16]},{"en":"Glass Islet","ka":"ガラスの こじま","map":["..2..#..",".<....3.","L.###...",".0...1.."],"start":31,"cargo":[3,2],"need":[0,1],"offers":[[[3,1]],[[2,0],[1,2]],[[3,2]],[[2,0]]],"limit":32,"route":[1,1,32,16,1,1,1,1,32,16,1,4,16]},{"en":"Twin Bell Cove","ka":"ふたつの すず","map":["0...#.1<",".>.#....","...3#.L.","2......."],"start":26,"cargo":[1,0],"need":[2,3],"offers":[[[0,2],[2,1]],[[2,3]],[[1,2]],[[0,3],[3,1]]],"limit":32,"route":[1,1,16,2,2,2,4,32,16,8,2,2,2,4,16]},{"en":"Low Tide Market","ka":"ひきしおの いち","map":["...L.#..","1..>...3","..###...",".0...2.."],"start":27,"cargo":[0,1],"need":[2,3],"offers":[[[0,3],[3,1]],[[1,0]],[[1,2]],[[0,2],[2,0]]],"limit":36,"route":[1,1,16,2,2,2,2,32,16,4,4,1,4,1,16]},{"en":"Northwind Harbor","ka":"きたかぜの みなと","map":["...0..2.","3...##..","...>.1.L",".#......"],"start":24,"cargo":[3,3],"need":[0,2],"offers":[[[3,1],[1,2]],[[3,0]],[[2,1]],[[0,3]]],"limit":37,"route":[4,2,2,4,2,4,16,16,8,8,2,32,16,2,2,16]},{"en":"Catkin Sandbar","ka":"ねこの すなはま","map":["1....L..","..##.<2.","3..>....","..0.##.."],"start":31,"cargo":[0,2],"need":[1,3],"offers":[[[0,3]],[[2,0],[0,1]],[[3,1]],[[2,1]]],"limit":39,"route":[1,4,1,4,4,1,1,1,1,8,8,32,16,2,2,8,32,16,2,4,4,4,2,16]},{"en":"Lantern Estuary","ka":"あかりの かわぐち","map":["0..#..L.","...2>...","..##..1.","..3...<."],"start":24,"cargo":[1,0],"need":[2,3],"offers":[[[0,1],[1,3]],[[0,2]],[[1,2],[2,0]],[[3,1]]],"limit":41,"route":[4,4,4,32,16,16,2,2,8,2,32,16,2,2,4,16]},{"en":"First Barter","ka":"はじめの こうかん","map":["......L.",".0..1.2.",".##..##.","...3...."],"start":8,"cargo":[0,0],"need":[2,3],"offers":[[[0,1],[1,2]],[[0,1]],[[0,3]],[[1,0]]],"limit":20,"route":[2,16,16,2,2,2,2,2,32,16,4,16]}];
export const saltFields=['phase','tick','pos','active','cargo0','cargo1','dock','ask','give','need0','need1','steps','limit','left','serial','evt','score','stage','trades','denied','drift','posts','pair','light','stock','repeat','dir'];
export function saltState(stage,host){
 const b=saltwindHarbors[stage];
 return {phase:0,tick:0,pos:b.start,active:0,cargo:[...b.cargo],takes:[0,0,0,0],steps:0,limit:b.limit,left:host?-1:stage===8?270:1800,serial:0,evt:0,score:0,stage,trades:0,denied:0,drift:0,posts:0,repeat:0,dir:0};
}
export function saltRead(s,p){
 const h=saltwindHarbors[s.stage],c=h.map.join('')[s.pos],d=/^[0123]$/.test(c)?Number(c):-1,off=d<0?undefined:h.offers[d][s.takes[d]];
 if(p==='dock')return d;
 if(p==='ask'||p==='give')return off?.[p==='ask'?0:1]??-1;
 if(p==='cargo0'||p==='cargo1')return s.cargo[p==='cargo0'?0:1];
 if(p==='need0'||p==='need1')return h.need[p==='need0'?0:1];
 if(p==='light')return +(c==='L');
 if(p==='pair')return +h.need.every(n=>s.cargo.includes(n));
 if(p==='stock')return s.takes.reduce((a,b,i)=>a+b*3**i,0);
 return s[p];
}
export function saltOracle(s,held,edge){
 if(s.phase)return s.phase;
 ++s.tick;
 if(s.left>0){--s.left;if(s.left===0){s.phase=3;return s.phase;}}
 const pulse=n=>{s.evt=n;s.serial++;return s.phase;};
 if(edge&32){s.active=1-s.active;return pulse(2);}
 if(edge&16){
  if(saltRead(s,'light')){
   if(!saltRead(s,'pair')){s.denied++;return pulse(6);}
   s.posts++;s.score=240+(s.limit-s.steps)*3+s.trades*7;s.phase=1;return pulse(8);
  }
  const d=saltRead(s,'dock'),a=saltRead(s,'ask'),b=saltRead(s,'give');
  if(d<0){s.denied++;return pulse(9);}
  if(a<0){s.denied++;return pulse(5);}
  if(a!==s.cargo[s.active]){s.denied++;return pulse(4);}
  s.cargo[s.active]=b;s.takes[d]++;s.trades++;return pulse(3);
 }
 const k=held&15;
 if(![1,2,4,8].includes(k)){s.dir=s.repeat=0;return 0;}
 if(!(edge&k)&&k===s.dir&&--s.repeat>0)return 0;
 s.repeat=6;s.dir=k;
 const map=saltwindHarbors[s.stage].map.join('');
 const move=(d)=>{
  const [dx,dy]=({1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]})[d];
  const x=s.pos%8+dx,y=(s.pos>>3)+dy,id=x+y*8;
  if(x<0||x>=8||y<0||y>=4||map[id]==='#')return false;
  s.pos=id;return true;
 };
 if(!move(k))return pulse(10);
 s.steps++;const current=map[s.pos];let shifted=0;
 if(current==='<'||current==='>')shifted=+move(current==='<'?1:2);
 s.drift+=shifted;pulse(shifted?7:1);
 if(s.steps===s.limit){s.phase=2;return pulse(11);}
 return s.phase;
}
