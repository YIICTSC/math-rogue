// Independent, declarative JS oracle for the original observation rules.
export const fields=["phase","stage","age","camX","camY","still","lastMove","film","maxFilm","count","marks","goal","threshold","score","shots","review","reviewIndex","host","reason","flags","flash","markBits","s0HomeX","s0HomeY","s0Dir","s0Shape","s0State","s0Progress","s0Curiosity","s0Gaze","s0Agitation","s0Cool","s0X","s0Y","s0Total","s0Visible","s0Qual","s0Best","s1HomeX","s1HomeY","s1Dir","s1Shape","s1State","s1Progress","s1Curiosity","s1Gaze","s1Agitation","s1Cool","s1X","s1Y","s1Total","s1Visible","s1Qual","s1Best","s2HomeX","s2HomeY","s2Dir","s2Shape","s2State","s2Progress","s2Curiosity","s2Gaze","s2Agitation","s2Cool","s2X","s2Y","s2Total","s2Visible","s2Qual","s2Best","a0CamX","a0CamY","a0Flags","a0NewBits","a0Score","a0Q0","a0Q1","a0Q2","a0V0","a0V1","a0V2","a0S0X","a0S0Y","a0S1X","a0S1Y","a0S2X","a0S2Y","a1CamX","a1CamY","a1Flags","a1NewBits","a1Score","a1Q0","a1Q1","a1Q2","a1V0","a1V1","a1V2","a1S0X","a1S0Y","a1S1X","a1S1Y","a1S2X","a1S2Y","a2CamX","a2CamY","a2Flags","a2NewBits","a2Score","a2Q0","a2Q1","a2Q2","a2V0","a2V1","a2V2","a2S0X","a2S0Y","a2S1X","a2S1Y","a2S2X","a2S2Y","a3CamX","a3CamY","a3Flags","a3NewBits","a3Score","a3Q0","a3Q1","a3Q2","a3V0","a3V1","a3V2","a3S0X","a3S0Y","a3S1X","a3S1Y","a3S2X","a3S2Y","a4CamX","a4CamY","a4Flags","a4NewBits","a4Score","a4Q0","a4Q1","a4Q2","a4V0","a4V1","a4V2","a4S0X","a4S0Y","a4S1X","a4S1Y","a4S2X","a4S2Y","a5CamX","a5CamY","a5Flags","a5NewBits","a5Score","a5Q0","a5Q1","a5Q2","a5V0","a5V1","a5V2","a5S0X","a5S0Y","a5S1X","a5S1Y","a5S2X","a5S2Y"];
const shapes=[["000010000","100111001","110111011","011111110","001111100","011111110","110111011","100010001","000010000"],["001110000","011111000","110001100","110111100","111111111","011111111","001111110","000111100","000010000"],["000110000","001111000","011111100","111011110","011111111","001111100","011111000","110010100","100000001"],["000010000","001111100","011010110","111010111","011111110","001101100","011111110","010000010","100000001"]];
const homes=[[[38,20,1,0],[130,28,-1,1]],[[46,28,-1,1],[138,18,1,2]],[[40,18,1,2],[144,28,-1,3]],[[52,26,-1,3],[130,16,1,0]],[[42,20,1,0],[96,28,-1,2],[154,18,1,1]],[[50,30,-1,1],[98,16,1,3],[148,28,-1,0]],[[38,16,1,3],[96,30,-1,0],[150,20,1,2]],[[50,20,-1,2],[102,16,1,1],[150,30,-1,3]],[[42,22,1,0],[132,28,-1,1]]];
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const px=(v)=>Math.abs(v);
export function maskPixels(shape){
 const set=[];for(let row=0;row<9;row++)for(let column=0;column<9;column++)if(shapes[shape]?.[row]?.[column]==='1')set.push([column-4,row-4]);return set;
}
export function foliage(stage,x,y){
 if(x<0||x>=192||y<0||y>=44||!homes[stage])return 0;
 const leafy=homes[stage].some(([hx,hy],i)=>{
  let dx=px(x-hx),dy=px(y-hy);if(dx>7||dy>6)return false;
  let leaf=(3*x+5*y+stage*2+i*7)%11;
  return (dx<=5&&dy<=4&&leaf!==0)||(dx+dy<=11&&leaf<7);
 });
 if(leafy)return 1;
 return +(y>=4&&y<=36&&((x>=12+stage&&x<=14+stage)||(x>=182+stage%3&&x<=184+stage%3))&&(x+y+stage)%5!==0)*2;
}
export function measure(stage,shape,sx,sy,cx,cy){
 const points=maskPixels(shape),seen=points.filter(([dx,dy])=>{
  const x=sx+dx,y=sy+dy;return x>=0&&x<192&&y>=0&&y<44&&x>=cx-18&&x<=cx+18&&y>=cy-12&&y<=cy+12&&!foliage(stage,x,y);
 });
 return {total:points.length,visible:seen.length,quality:Math.floor(100*seen.length/Math.max(1,points.length)),packed:points.length*65536+seen.length};
}
const qty=n=>[0,1,2].filter(i=>n&(1<<i)).length;
export class AlbumReference{
 constructor(stage,short=false,host=false){
  this.stage=short?8:clamp(stage,0,7);this.host=+!!host;this.phase=this.age=this.still=this.lastMove=this.markBits=this.score=this.reason=this.flags=this.flash=this.review=this.reviewIndex=0;
  this.cam=[24,22];this.maxFilm=this.stage===8?4:this.stage<4?5:6;this.film=this.maxFilm;this.limit=this.stage===8?68:66+3*(this.stage%4);
  this.subjects=homes[this.stage].map(([hx,hy,direction,shape])=>({hx,hy,direction,shape,state:0,distance:0,curiosity:0,look:0,agitation:0,cooldown:0,x:hx,y:hy,best:0}));
  this.photos=[];this.inspect();
 }
 inspect(){for(const s of this.subjects)Object.assign(s,measure(this.stage,s.shape,s.x,s.y,...this.cam));}
 update(s,moving,i){
  const near=px(this.cam[0]-s.hx)<=24&&px(this.cam[1]-s.hy)<=14;
  s.cooldown=Math.max(0,s.cooldown-1);
  const fright=()=>{s.state=3;s.curiosity=s.look=s.agitation=0;};
  switch(s.state){
   case 0:
    s.curiosity=moving?0:near&&!s.cooldown?s.curiosity+1:Math.max(0,s.curiosity-1);
    if(s.curiosity>=6+s.shape%3+this.stage%2){s.state=1;s.distance=s.agitation=0;}break;
   case 1:
    s.agitation=moving&&near?s.agitation+1:0;
    if(s.agitation>=2)fright();else if((s.distance=Math.min(14,s.distance+2))===14){s.state=2;s.look=s.agitation=0;}break;
   case 2:{
    const watching=px(this.cam[0]-s.hx-s.direction*s.distance)<=12&&px(this.cam[1]-s.hy)<=8;
    s.agitation=moving&&near?s.agitation+1:0;s.look=watching&&!moving?s.look+1:Math.max(0,s.look-1);
    if(s.agitation>=3||s.look>=16+2*(s.shape%3))fright();break;}
   case 3:
    s.distance=Math.max(0,s.distance-3);
    if(s.distance===0){s.state=0;s.cooldown=10+s.shape;s.curiosity=0;}break;
  }
  s.x=s.hx+s.direction*s.distance;s.y=s.hy+(s.state===2?(Math.floor(this.age/7)+i)%3-1:0);
 }
 photo(){
  const qualities=this.subjects.map(s=>s.quality),visible=this.subjects.map(s=>s.visible),positions=this.subjects.flatMap(s=>[s.x,s.y]);
  const flags=qualities.reduce((n,q,i)=>n|(q>=this.limit?1<<i:0),0);
  const newly=flags&~this.markBits;this.markBits|=flags;this.flags=flags;
  this.subjects.forEach((s,i)=>{s.best=Math.max(s.best,s.quality);if(newly&(1<<i))this.score+=100+s.quality*3;});
  this.photos.push({cam:[...this.cam],flags,newly,score:this.score,qualities,visible,positions});this.reviewIndex=this.photos.length-1;this.film--;this.flash=5;
  if(qty(this.markBits)===this.subjects.length)this.phase=1;else if(!this.film){this.phase=2;this.reason=1;}
 }
 tick(held,edge){
  if(edge&64)return this.phase;
  if(this.phase){if(edge&1)this.reviewIndex=Math.max(0,this.reviewIndex-1);if(edge&2)this.reviewIndex=Math.min(Math.max(0,this.photos.length-1),this.reviewIndex+1);return this.phase;}
  if(edge&16){this.review=1-this.review;this.reviewIndex=Math.max(0,this.photos.length-1);return 0;}
  if(this.review){if(edge&1)this.reviewIndex=Math.max(0,this.reviewIndex-1);if(edge&2)this.reviewIndex=Math.min(Math.max(0,this.photos.length-1),this.reviewIndex+1);return 0;}
  this.age++;this.flash=Math.max(0,this.flash-1);
  const before=this.cam;
  this.cam=[clamp(before[0]+2*(+(!!(held&2))-(+(!!(held&1)))),18,173),clamp(before[1]+2*(+(!!(held&8))-(+(!!(held&4)))),12,31)];
  this.lastMove=+(before.some((v,i)=>v!==this.cam[i]));this.still=this.lastMove?0:Math.min(999,this.still+1);
  this.subjects.forEach((s,i)=>this.update(s,this.lastMove,i));this.inspect();
  if(edge&32)this.photo();
  if(!this.phase&&this.stage===8&&!this.host&&this.age>=1500){this.phase=2;this.reason=2;}
  return this.phase;
 }
 snapshot(){
  const base=[this.phase,this.stage,this.age,...this.cam,this.still,this.lastMove,this.film,this.maxFilm,this.subjects.length,qty(this.markBits),this.subjects.length,this.limit,this.score,this.photos.length,this.review,this.reviewIndex,this.host,this.reason,this.flags,this.flash,this.markBits];
  for(let i=0;i<3;i++){const s=this.subjects[i];base.push(...(s?[s.hx,s.hy,s.direction,s.shape,s.state,s.distance,s.curiosity,s.look,s.agitation,s.cooldown,s.x,s.y,s.total,s.visible,s.quality,s.best]:Array(16).fill(0)));}
  for(let i=0;i<6;i++){
   const a=this.photos[i];if(!a){base.push(...Array(17).fill(0));continue;}
   base.push(...a.cam,a.flags,a.newly,a.score,...[0,1,2].map(j=>a.qualities[j]??0),...[0,1,2].map(j=>a.visible[j]??0),...[0,1,2,3,4,5].map(j=>a.positions[j]??0));
  }
  return base;
 }
}
export const readCore=e=>Object.fromEntries(fields.map((k,i)=>[k,e.photo_get(i)]));
