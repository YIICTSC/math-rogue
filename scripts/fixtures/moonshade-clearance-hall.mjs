export const moonshadeRoutes=[{"rows":["...#...#.","..aa..bb.","..##..##.","..#...#.."],"en":"Sunken Skylight","kana":"しずかな あかりまど","start":9,"mark":[13,17],"limit":20,"solution":[2,32,2,2,2,32,16,2,32,2,2,2,32,16]},{"rows":["..##..##.","...#..bb.","..aa...#.","..#...##."],"en":"Comet Stairwell","kana":"ほしの かいだん","start":17,"mark":[4,18],"limit":25,"solution":[32,1,1,1,1,4,32,16,8,8,32,1,1,1,1,32,16]},{"rows":["..aa..##.","...#...#.","..##..bb.","..#...#.."],"en":"Rose Key Gallery","kana":"ばらの ろうか","start":1,"mark":[32,35,9],"limit":34,"solution":[1,8,16,2,2,32,4,2,2,2,8,8,8,32,16,4,32,2,2,2,8,32,16]},{"rows":["..##..bb.","..#...#..","...#...#.","..aa..##."],"en":"Whispered Arches","kana":"ひそひその アーチ","start":35,"mark":[27,13,8],"limit":40,"solution":[4,4,4,16,32,1,1,1,1,8,32,16,8,8,32,1,1,1,1,32,16]},{"rows":["...#..##.","..aa..#..","..#....#.","..##..bb."],"en":"Willow Lantern Room","kana":"やなぎの ともしび","start":27,"mark":[0,5,26],"limit":40,"solution":[4,4,4,16,2,2,32,8,2,2,2,4,32,16,8,8,2,32,8,2,2,4,32,16]},{"rows":["..##..bb.","..#....#.","..aa..##.","...#..#.."],"en":"Hollow Moon Window","kana":"つきの まどべ","start":26,"mark":[9,5,35],"limit":42,"solution":[8,16,4,4,4,32,1,1,1,32,16,1,8,1,32,8,1,1,1,4,32,16]},{"rows":["..#...##.","..aa...#.","...#..bb.","..##..#.."],"en":"Dawn Clock Vault","kana":"よあけの とけいべや","start":28,"mark":[0,31,8],"limit":42,"solution":[1,4,4,4,16,2,8,32,2,2,2,8,8,32,16,2,4,32,2,2,2,4,4,32,16]},{"rows":["..aa..##.","..#....#.","...#..#..","..##..bb."],"en":"Silver Trail Vault","kana":"ぎんの みちべや","start":8,"mark":[18,13,32],"limit":43,"solution":[8,8,1,32,8,1,1,32,16,1,4,4,16,1,32,4,1,1,1,8,8,32,16]},{"rows":["..##..##.","..aa..bb.","..##..##.","..##..##."],"en":"First Hall","kana":"はじめの ろうか","start":10,"mark":[13,17],"limit":20,"solution":[32,2,2,2,32,16,2,32,2,2,2,32,16]}];
export const moonshadeFields=['phase','tick','pos','low','arch','marks','required','passes','left','steps','limit','serial','evt','score','stage','blocked','standno','crawl','wrong','entry','repeat','dir'];
export function hallState(i,host){
 const m=moonshadeRoutes[i];return {phase:0,tick:0,pos:m.start,low:0,arch:0,marks:0,required:(1<<m.mark.length)-1,passes:0,left:host?-1:i===8?270:1800,steps:0,limit:m.limit,serial:0,evt:0,score:0,stage:i,blocked:0,standno:0,crawl:0,wrong:0,entry:-1,repeat:0,dir:0};
}
export function hallOracle(s,held,edge){
 if(s.phase)return s.phase;
 const m=moonshadeRoutes[s.stage],floor=m.rows.join('');s.tick++;
 const cue=v=>{s.evt=v;s.serial++;return s.phase;};
 const level=p=>({a:1,b:2})[floor[p]]??0;
 const settle=(fallback)=>{
  if(s.marks===s.required&&s.passes===3){s.score=115*m.mark.length+3*(s.limit-s.steps);s.phase=1;return cue(8);}
  return cue(fallback);
 };
 if(s.left>0){s.left--;if(s.left===0){s.phase=3;return 3;}}
 if(edge&32){
  if(s.arch&&s.low){s.standno++;return cue(4);}
  s.low^=1;return cue(s.low?2:3);
 }
 if(edge&16){
  const i=m.mark.indexOf(s.pos);
  if(s.low||i<0){s.wrong++;return cue(6);}
  const b=2**i;if(s.marks&b)return cue(11);
  s.marks|=b;return settle(7);
 }
 const d=held&15;
 if(![1,2,4,8].includes(d)){s.repeat=0;s.dir=0;return 0;}
 if(!(edge&d)&&s.dir===d){s.repeat--;if(s.repeat>0)return 0;}
 s.repeat=6;s.dir=d;
 const x=s.pos%9,y=Math.trunc(s.pos/9);
 const [dx,dy]=({1:[-1,0],2:[1,0],4:[0,-1],8:[0,1]})[d];
 const nx=x+dx,ny=y+dy,q=nx+9*ny;
 if(nx<0||nx>=9||ny<0||ny>=4||floor[q]==='#'){s.blocked++;return cue(10);}
 const h=level(q);
 if(h&&!s.low){s.blocked++;return cue(5);}
 if(h&&!s.arch)s.entry=x;
 if(!h&&s.arch){if(s.entry>=0&&Math.sign(nx-x)===Math.sign(x-s.entry)&&nx!==x)s.passes|=s.arch;s.entry=-1;}
 s.pos=q;s.arch=h;s.steps++;s.crawl+=s.low;
 if(s.steps===s.limit){s.phase=2;return cue(9);}
 return settle(1);
}
