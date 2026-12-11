export const islandVisitorIds=['haru','komore','minamo','hotel-sora','hotel-kaede','hotel-hikaru'] as const;
export type IslandVisitorId=typeof islandVisitorIds[number];
export interface IslandVisitorVisualPose {
 readonly id:IslandVisitorId;
 readonly position:{readonly x:number;readonly z:number};
 /** Radians. +Z forward at zero; +X at π/2. */
 readonly heading:number;
 readonly moving?:boolean;
}
export const islandVisitorPalette={
 haru:{coat:'#dea451',accent:'#fff1a6',trim:'#965023',skin:'#cb875d',symbol:'sun'},
 komore:{coat:'#4e8b5f',accent:'#e0efb6',trim:'#34593c',skin:'#d5a073',symbol:'leaf'},
 minamo:{coat:'#537eb3',accent:'#ddf4ff',trim:'#2b4f7b',skin:'#c78973',symbol:'wave'},
 'hotel-sora':{coat:'#189491',accent:'#c6ece7',trim:'#245655',skin:'#e5b189',symbol:'wave'},
 'hotel-kaede':{coat:'#d08b45',accent:'#fff4b0',trim:'#805329',skin:'#e5b189',symbol:'leaf'},
 'hotel-hikaru':{coat:'#8772b0',accent:'#ffeca5',trim:'#514068',skin:'#e5b189',symbol:'sun'},
} as const;

export function islandVisitorVisualPoses(poses:readonly IslandVisitorVisualPose[]){
 const found=new Set<IslandVisitorId>();
 return poses.filter(p=>{
  if(!p||!Object.hasOwn(islandVisitorPalette,p.id)||found.has(p.id)
   ||!p.position||!Number.isFinite(p.position.x)||!Number.isFinite(p.position.z)||!Number.isFinite(p.heading))return false;
  found.add(p.id);return true;
 });
}

/** A tiny pin and directional dot. Star/sun spokes, pointed leaf and two
 * wave strokes are distinct without relying on color or localized text. */
export function drawIslandVisitor2d(ctx:CanvasRenderingContext2D,pose:IslandVisitorVisualPose,
 left:number,top:number,unit:number){
 if(!islandVisitorVisualPoses([pose]).length||!Number.isFinite(unit)||unit<=0)return;
 const palette=islandVisitorPalette[pose.id],r=Math.max(6,unit*.28);
 ctx.save();ctx.translate(left+(pose.position.x+.5)*unit,top+(pose.position.z+.5)*unit);
 ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fillStyle=palette.coat;ctx.fill();
 ctx.lineWidth=Math.max(1,r*.19);ctx.strokeStyle='#263631';ctx.stroke();
 ctx.fillStyle=ctx.strokeStyle=palette.accent;ctx.lineWidth=Math.max(1,r*.14);ctx.lineCap='round';ctx.lineJoin='round';
 if(palette.symbol==='sun'){
  ctx.beginPath();ctx.arc(0,0,.22*r,0,2*Math.PI);ctx.fill();
  ctx.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4,s=Math.sin(a)*r,c=Math.cos(a)*r;ctx.moveTo(.36*s,.36*c);ctx.lineTo(.67*s,.67*c);}
  ctx.stroke();
 }else if(palette.symbol==='leaf'){
  ctx.beginPath();ctx.moveTo(-.43*r,.43*r);ctx.quadraticCurveTo(-.54*r,-.47*r,.58*r,-.55*r);
  ctx.quadraticCurveTo(.52*r,.45*r,-.43*r,.43*r);ctx.fill();
  ctx.strokeStyle=palette.trim;ctx.beginPath();ctx.moveTo(-.30*r,.28*r);ctx.lineTo(.26*r,-.18*r);ctx.stroke();
 }else{
  ctx.beginPath();
  for(const y of [-.23*r,.25*r]){ctx.moveTo(-.56*r,y);ctx.bezierCurveTo(-.22*r,y-.48*r,.18*r,y+.46*r,.58*r,y);}
  ctx.stroke();
 }
 const fx=Math.sin(pose.heading),fy=Math.cos(pose.heading);
 ctx.beginPath();ctx.moveTo(fx*r*1.5,fy*r*1.5);ctx.lineTo(fx*r-fy*r*.28,fy*r+fx*r*.28);
 ctx.lineTo(fx*r+fy*r*.28,fy*r-fx*r*.28);ctx.closePath();ctx.fillStyle=palette.trim;ctx.fill();ctx.strokeStyle='#fff7dd';ctx.lineWidth=1;ctx.stroke();
 ctx.restore();
}
