// Proof-only controller working from ordinary visible fictional pollen lanes
// and the collector position. No external tracking or device logic.
export const fields=['status','stage','trial','endless','started','age','clock','total','spawned','resolved','purified','unpurified','living','mask','activeglow','slots','cx','cy','score','event','reason','casts','expiredglow','denied','landed','gap','lastlane','serial','lastpollen','stations'];
export function steerLantern(get,{center=false}={}){
 if(!get(4))return 16;
 const lights=[];for(let i=0;i<5;i++){const k=30+i*4;if(get(k))lights.push([get(k+1)/256,get(k+2)/256,get(k+3)]);}
 const candidates=[];
 for(let i=0;i<20;i++){
  const k=50+i*5;if(!get(k))continue;const x=get(k+1)/256,y=get(k+2)/256,lane=get(k+3);
  if(!(get(13)&(1<<lane))||center&&lane!==Math.floor(get(29)/2))continue;
  if(lights.some(([gx,gy,ga])=>Math.abs(x-gx)<11&&((y-gy)**2+(x-gx)**2)<18**2||Math.abs(x-gx)<8&&y<gy&&gy-y<18&&ga<25))continue;
  candidates.push([y,x,lane]);
 }
 const cx=get(16)/256,cy=get(17)/256;
 if(center){
  const tx=get(150+Math.floor(get(29)/2)),ty=31;
  let b=(cx>tx+1?1:cx<tx-1?2:0)|(cy>ty+1?4:cy<ty-1?8:0);
  if(candidates.length){const ymax=Math.max(...candidates.map(v=>v[0]));if(ymax>18&&ymax<47&&Math.abs(cx-tx)<2&&get(15)>0&&!get(156))b|=16;}
  return b;
 }
 if(!candidates.length)return 0;candidates.sort((a,b)=>b[0]-a[0]||b[1]-a[1]||b[2]-a[2]);
 const [y,x]=candidates[0],tx=x,ty=Math.min(51,Math.max(15,y+4));
 let b=(cx>tx+1?1:cx<tx-1?2:0)|(cy>ty+1?4:cy<ty-1?8:0);
 if(Math.abs(cx-tx)<5&&Math.abs(cy-y)<10&&get(15)>0&&!get(156))b|=16;return b;
}
