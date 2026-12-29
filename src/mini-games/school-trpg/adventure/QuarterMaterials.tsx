import React from 'react';

// Original procedural materials: one small repeat pattern per finish, projected onto each
// face. No bitmap is required for terrain, floors, blocks, stairs or walls.
export type QuarterMaterial='timber'|'stone'|'brick'|'celadon'|'plaster'|'slate'|'bamboo'|'mosaic'|'grass'|'soil';
type Face='top'|'left'|'right';
const palette:Record<QuarterMaterial,readonly [string,string,string,string]> = {
 timber:['#a88459','#765837','#c39b67','#987246'],
 stone:['#929b8e','#626b66','#bbc2ad','#889385'],
 brick:['#a96955','#744e43','#c88669','#955946'],
 celadon:['#699e8c','#427569','#a1bca0','#598d7a'],
 plaster:['#d3c8ad','#aaa18c','#f5e7cd','#c0b69c'],
 slate:['#536f92','#344966','#9db3c9','#667f9e'],
 bamboo:['#9aaf59','#5d793f','#d5d995','#7d9a4b'],
 mosaic:['#bb8b63','#705846','#e3c5a0','#925b48'],
 grass:['#63834e','#48613d','#8eaa64','#557646'],
 soil:['#827052','#5a4938','#a18c67','#74624b'],
};
export const quarterFinishes:readonly QuarterMaterial[]=['timber','stone','brick','celadon','plaster','slate','bamboo','mosaic'];
const transforms:Record<Face,string> = {
 top:'matrix(1 .5 -1 .5 0 -20)',
 left:'matrix(1 .5 0 1 -40 0)',
 right:'matrix(1 -.5 0 1 0 20)',
};
const materialId=(prefix:string,m:QuarterMaterial,face:Face)=>prefix+'-'+m+'-'+face;
const fill=(prefix:string,m:QuarterMaterial,face:Face)=>'url(#'+materialId(prefix,m,face)+')';
const meadowOffsets=[[0,0],[7,13],[21,3],[13,29]] as const;
const meadowId=(prefix:string,variant:number)=>prefix+'-meadow-'+variant;
const waterId=(prefix:string,depth:number)=>prefix+'-water-'+depth;
const roofId=(prefix:string,material:QuarterMaterial)=>prefix+'-roof-'+material;
const waterColours=[
 ['#77c2ba','#448e94','#b8ded2','#5fb0ad'],
 ['#4a9aa9','#376e88','#92c9cc','#559aa7'],
 ['#336879','#24566c','#77b6c4','#427f93'],
] as const;
function WaterGrain({depth}:{depth:number}){
 const [base,shade,light,mid]=waterColours[depth-1];
 return <>
  <rect width="40" height="40" fill={base}/>
  <path d="M0 11Q6 8 12 11T24 11T36 11Q38 10 40 11M0 32Q6 29 12 32T24 32T36 32Q38 31 40 32" stroke={shade} opacity=".36" strokeWidth="2.8" fill="none"/>
  <path d="M3 5q4 1 8-1m12 4q5 2 10-1M13 19q5 2 9-1m7-2q5-2 8 0M2 26l6-1m13 11q5 2 11-1" stroke={light} strokeOpacity=".57" strokeWidth=".8" fill="none" strokeLinecap="round"/>
  <path d="M1 13q6-1 13 1m9 9q6-2 11 0M10 30q4-2 10 0" stroke={mid} strokeWidth="1.25" opacity=".78" fill="none"/>
  <path d="M14 2h2m17 24h3M6 37h2m17-23h2" stroke={light} strokeWidth=".85" opacity=".65"/>
 </>;
}

function Grain({m}:{m:QuarterMaterial}){
 const [base,shadow,light,mid]=palette[m];
 return <>
  <rect width="40" height="40" fill={base}/>
  {m==='timber'?<>
   <rect y="0" width="40" height="1" fill={shadow}/><rect y="1" width="40" height="1" fill={light}/>
   <rect y="10" width="40" height="1" fill={shadow}/><rect y="11" width="40" height="1" fill={light}/>
   <rect y="20" width="40" height="1" fill={shadow}/><rect y="21" width="40" height="1" fill={light}/>
   <rect y="30" width="40" height="1" fill={shadow}/><rect y="31" width="40" height="1" fill={light}/>
   <path d="M15 1v9M31 11v9M8 21v9M23 31v9" fill="none" stroke={shadow} strokeWidth=".8"/>
   <path d="M3 6h7m8-2h13M19 8h4M2 14h17m10 2h8M5 25h12m7 2h10M4 34h10m14 2h8" fill="none" stroke={mid} strokeWidth="1"/>
   <path d="M28 4h4l3 2-3 2h-4l-2-2zM15 24h3l3 2-3 2h-3l-2-2z" fill="none" stroke={shadow} strokeWidth=".6"/>
  </>:m==='stone'||m==='brick'?<>
   <path d={m==='brick'?'M0 0H40M0 10H40M0 20H40M0 30H40M10 0V10M30 0V10M0 10V20M20 10V20M10 20V30M30 20V30M0 30V40M20 30V40':'M0 0H40M0 20H40M20 0V20M0 20V40M30 20V40'} stroke={shadow} strokeWidth="1.15" fill="none"/>
   <path d={m==='brick'?'M1 2h8m2 0h18m2 0h8M1 12h18m2 0h18M1 22h8m2 0h18m2 0h8M1 32h18m2 0h18':'M2 2h17m3 0h17M2 22h27m3 0h7M22 3v12M2 23v12'} stroke={light} strokeWidth=".9" fill="none"/>
   <path d="M4 6h3m8 2h5m10-2h4m-22 9h6m11 3h5M2 25h6m11 3h7m5-3h5M7 37h4m18-2h4" stroke={mid} strokeWidth="1.3" fill="none"/>
  </>:m==='celadon'?<>
   <path d="M0 0h40v40M20 0v40M0 20h40M0 40h40" stroke={shadow} strokeWidth="1" fill="none"/>
   <path d="M2 2h16v16H2zM22 2h16v16H22zM2 22h16v16H2zM22 22h16v16H22z" stroke={light} strokeWidth=".85" fill="none"/>
   <path d="M5 5h9L5 14zm20 0h9l-9 9zM5 25h9l-9 9zm20 0h9l-9 9z" fill={light} opacity=".24"/>
   <path d="M12 13h4m16 16h4M8 31h3m18-17h4" stroke={shadow} opacity=".4" fill="none"/>
  </>:m==='plaster'?<>
   {/* Trowelled mineral layers, thin seams and irregular mottled aggregate. */}
   <path d="M0 1q9 2 17 0t23 0M0 20q11-2 20 0t20 0M8 0v20M30 20v20" fill="none" stroke={shadow} strokeWidth=".75" opacity=".65"/>
   <path d="M3 7q4-4 10-2l4 3-5 2-7 1zm17 7 8-3 8 3-4 3-9 1zM0 28l8-4 8 2-4 4-10 1zm24 9-4-6 7-3 10 4-2 4z" fill={mid} opacity=".53"/>
   <path d="M3 4l7-1m10 5 8-2m2 18 7 1M9 33l7-2M2 38l4-1m26-15h3" stroke={light} strokeWidth="1.4" strokeLinecap="round"/>
   <path d="M5 15h1m12 8h2m9-17h1m-10 27h2m16-10h1" stroke={shadow} opacity=".8" strokeWidth="1"/>
  </>:m==='slate'?<>
   {/* Offset slate slabs with chipped strata, not the older rectangular stone. */}
   <path d="M0 0H40M0 13H40M0 27H40M12 0l-2 6 2 7m20-13-2 7 1 6M0 13l2 7-2 7m20-14 2 8-2 6m-8 0-2 6 2 7m20-13-2 8 2 5" stroke={shadow} strokeWidth="1.2" fill="none"/>
   <path d="M1 2h9m5 1 13-1m6 1h5M3 15l14 1m6 0h15M1 29h9m4 1h16m3-1h6" stroke={light} strokeWidth=".8" opacity=".85" fill="none"/>
   <path d="M2 6l5 1 2 2m8-4 7 2 4 1m7-2 4 3M4 21l7-2 6 2m9 1 9-2M4 32l5 3m7-3 8 3 4-2m6 4h4" stroke={mid} strokeWidth="2" strokeLinecap="round" fill="none"/>
  </>:m==='bamboo'?<>
   {/* Cylindrical reeds and staggered raised fibrous nodes. */}
   <path d="M0 0V40M8 0V40M16 0V40M24 0V40M32 0V40" stroke={shadow} strokeWidth="1.3"/>
   <path d="M2 0V40M10 0V40M18 0V40M26 0V40M34 0V40" stroke={light} strokeWidth="1.15" opacity=".85"/>
   <path d="M6 0V40M14 0V40M22 0V40M30 0V40M38 0V40" stroke={mid} strokeWidth="1.7"/>
   <path d="M0 8q4 1 8 0m0 14q4 1 8 0m0-15q4 2 8 0m0 19q4 2 8 0m0-9q4 1 8 0M0 30q4 1 8 0m8 4q4 1 8 0" stroke={shadow} strokeWidth="2" fill="none"/>
   <path d="M0 6q4 1 8 0m0 14q4 1 8 0m0-15q4 2 8 0m0 19q4 2 8 0m0-9q4 1 8 0M0 28q4 1 8 0m8 4q4 1 8 0" stroke={light} strokeWidth=".8" fill="none"/>
  </>:m==='mosaic'?<>
   {/* Tile-work with octagonal clay panels and alternating inset lozenges. */}
   {[0,20].flatMap(x=>[0,20].map(y=><g key={x+':'+y} transform={`translate(${x} ${y})`}>
    <path d="M5 1h10l4 4v10l-4 4H5l-4-4V5z" fill={mid} stroke={shadow} strokeWidth=".9"/>
    <path d="M5 3h10l2 2v10l-2 2H5l-2-2V5z" fill="none" stroke={light} strokeWidth=".85"/>
    <path d="M10 4l6 6-6 6-6-6z" fill={base} stroke={shadow} strokeWidth=".65"/><path d="M10 6l4 4-4 4-4-4z" fill={light} opacity=".72"/>
   </g>))}
   <path d="M0 0l4 0-4 4zm20 0 4 0-4 4zm0 20 4-4 4 4-4 4zM0 20l4-4 4 4-4 4z" fill={shadow}/>
  </>:<>
   {/* Seamless little pigment patches and tuft/pebble flecks, never random per render. */}
   <path d="M1 4h5v3H1zM14 0h4v4h-4zM29 4h8v3h-8zM9 14h6v4H9zM23 15h7v4h-7zM1 25h7v4H1zM14 31h7v5h-7zM31 26h8v5h-8zM30 38h6v2h-6z" fill={mid}/>
   <path d="M5 12h3v2H5zM15 9h2v3h-2zM34 13h4v1h-4zM5 34h2v2H5zM19 25h4v2h-4zM27 34h3v2h-3z" fill={shadow} opacity=".77"/>
   {m==='grass'?<path d="M8 7v4l-3-2m17 2v4l3-3m11 7v4l-3-2M13 25v4l-3-2M26 28v5l3-3M6 37l2-4 2 3" stroke={light} strokeWidth="1" fill="none"/>
    :<path d="M7 9h3v1H7zM14 5h2v2h-2zM25 10h5v1h-5zM4 19h2v2H4zM20 34h4v1h-4zM32 27h2v2h-2zM34 36h4v1h-4z" fill={light} opacity=".67"/>}
  </>}
 </>;
}

export function QuarterMaterialDefs({prefix}:{prefix:string}){
 return <defs>{(Object.keys(palette) as QuarterMaterial[]).map(m=>(Object.keys(transforms) as Face[]).map(face=>
  <pattern key={materialId(prefix,m,face)} id={materialId(prefix,m,face)} patternUnits="userSpaceOnUse"
   width="40" height="40" patternTransform={transforms[face]}>
   <Grain m={m}/>
  </pattern>
 ))}
 {meadowOffsets.map(([u,v],i)=><pattern key={meadowId(prefix,i)} id={meadowId(prefix,i)} patternUnits="userSpaceOnUse"
  width="40" height="40" patternTransform={`matrix(1 .5 -1 .5 ${u-v} ${(u+v)/2-20})`}><Grain m="grass"/></pattern>)}
 {[1,2,3].map(depth=><pattern key={waterId(prefix,depth)} id={waterId(prefix,depth)} patternUnits="userSpaceOnUse"
  width="40" height="40" patternTransform={transforms.top}><WaterGrain depth={depth}/></pattern>)}
 {quarterFinishes.map(m=><pattern key={roofId(prefix,m)} id={roofId(prefix,m)} patternUnits="userSpaceOnUse"
  width="40" height="40" patternTransform={transforms.top}>
  {['plaster','slate','bamboo','mosaic'].includes(m)?<>
    <Grain m={m}/><rect width="40" height="40" fill={palette[m][1]} opacity=".14"/>
  </>:<>
  <rect width="40" height="40" fill={palette[m][1]}/>
  <path d="M0 1H40 M0 11H40 M0 21H40 M0 31H40 M5 1V11 M25 1V11 M15 11V21 M35 11V21 M5 21V31 M25 21V31 M15 31V40 M35 31V40" stroke={palette[m][0]} strokeWidth="1.1" fill="none"/>
  <path d="M1 8H4 M7 8H23 M27 8H39 M1 18H13 M17 18H33 M37 18H39 M1 28H4 M7 28H23 M27 28H39 M1 38H13 M17 38H33 M37 38H39" stroke={palette[m][2]} opacity=".62" strokeWidth=".85" fill="none"/>
  </>}
 </pattern>)}
 </defs>;
}
const topPoints='-40,0 0,-20 40,0 0,20';
const points=(coords:readonly (readonly [number,number])[])=>coords.map(p=>p.join(',')).join(' ');
function side(prefix:string,material:QuarterMaterial,face:'left'|'right',p:string,amount:number){
 return <g><polygon points={p} fill={fill(prefix,material,face)}/><polygon points={p} fill="#24332e" opacity={amount}/><polygon points={p} fill="none" stroke="#293329" strokeOpacity=".48" strokeWidth=".55"/></g>;
}
/** Tile coordinates are relative to the finished top surface. Exposed soil walls only
 * extend to the lower neighbour; flat neighbouring grass has no artificial grid wall. */
export function QuarterGroundTile({prefix,depthLeft=0,depthRight=0,material='grass',variation=0}:{
 prefix:string;depthLeft?:number;depthRight?:number;material?:QuarterMaterial;variation?:number;
}){
 return <g pointerEvents="none">
  {depthLeft>0&&side(prefix,'soil','left',points([[-40,0],[0,20],[0,20+depthLeft],[-40,depthLeft]]),.13)}
  {depthRight>0&&side(prefix,'soil','right',points([[0,20],[40,0],[40,depthRight],[0,20+depthRight]]),.29)}
  <polygon points={topPoints} fill={material==='grass'?'url(#'+meadowId(prefix,((Math.imul(variation,17)^(variation>>1))>>>0)%meadowOffsets.length)+')':fill(prefix,material,'top')}/>
  <polygon points={topPoints} fill={variation%3===0?'#203e35':'#c6c983'} opacity={variation%3===0?.045:variation%3===1?.025:0}/>
  {material==='grass'&&depthLeft>0&&<path d="M-40 0 0 20 0 23-13 15-25 10-40 3Z" fill="#516b42"/>}
  {material==='grass'&&depthRight>0&&<path d="M0 20 40 0 40 3 27 10 16 15 0 23Z" fill="#47633b"/>}
  {(depthLeft>0||depthRight>0)&&<path d="M-40 0 0 20 40 0" stroke={palette[material][2]} opacity=".64" strokeWidth="1" fill="none"/>}
 </g>;
}

function Solid({prefix,material,height}:{prefix:string;material:QuarterMaterial;height:number}){
 return <>
  {side(prefix,material,'left',points([[-40,-height],[0,20-height],[0,20],[-40,0]]),.12)}
  {side(prefix,material,'right',points([[0,20-height],[40,-height],[40,0],[0,20]]),.30)}
  <polygon points={topPoints} transform={`translate(0 ${-height})`} fill={fill(prefix,material,'top')}/>
  <path d={`M-40 ${-height} 0 ${-20-height} 40 ${-height} 0 ${20-height}Z`} stroke={palette[material][2]} strokeWidth=".85" fill="none"/>
 </>;
}

/** The four banks correspond to -x,-y,+x,+y in grid order. The water surface
 * remains seamless where another lake tile is at the same height. */
export function QuarterWaterTile({prefix,depth,bank,neighborDepths=[],depthLeft=0,depthRight=0}:{
 prefix:string;depth:number;bank:readonly boolean[];neighborDepths?:readonly number[];depthLeft?:number;depthRight?:number;
}){
 const [base,shade,light,mid]=waterColours[Math.max(0,Math.min(2,depth-1))];
 const edges=[[-40,0,0,-20],[0,-20,40,0],[40,0,0,20],[0,20,-40,0]] as const;
 return <g pointerEvents="none" data-water-depth={depth}>
  {([['left',depthLeft,-40,0,0,20],['right',depthRight,0,20,40,0]] as const).map(([face,exposure,x1,y1,x2,y2])=>{
   if(!exposure)return null;
   const column=Math.min(exposure,depth*7);
   return <g key={face} data-water-side={face} data-column-visible={column}>
    {side(prefix,'soil',face,points([[x1,y1],[x2,y2],[x2,y2+exposure],[x1,y1+exposure]]),face==='left'?.13:.29)}
    <polygon points={points([[x1,y1],[x2,y2],[x2,y2+column],[x1,y1+column]])} fill={shade} opacity=".55"/>
    <path d={`M${x1} ${y1+1.2}L${x2} ${y2+1.2}`} stroke={mid} strokeWidth="1.5"/>
    {column>5&&<path d={`M${x1} ${y1+column-1.5}L${x2} ${y2+column-1.5}`} stroke={base} opacity=".35" strokeWidth=".65"/>}
   </g>;
  })}
  <polygon points={topPoints} fill={'url(#'+waterId(prefix,depth)+')'}/>
  {edges.map(([x1,y1,x2,y2],i)=>{
   const near=neighborDepths[i];
   // Soft three-step colour transition at depth changes, not a shoreline.
   if(!bank[i]&&near>0&&near!==depth)return <g key={i} data-water-merge={i}>
    {[.78,.88,.95].map((a,j)=><polygon key={a} points={points([[x1,y1],[x2,y2],[x2*a,y2*a],[x1*a,y1*a]])} fill={waterColours[near-1][0]} opacity={[.10,.20,.31][j]}/>)}
   </g>;
   return bank[i]&&<g key={i} data-shore-edge={i}>
   <polygon points={points([[x1,y1],[x2,y2],[x2*.91,y2*.91],[x1*.91,y1*.91]])} fill="#8e9d71" opacity=".92"/>
   <path d={`M${x1*.87} ${y1*.87}L${x2*.87} ${y2*.87}`} stroke={light} opacity=".85" strokeWidth=".95" strokeLinecap="round"/>
   <path d={`M${x1*.78+x2*.12} ${y1*.78+y2*.12}l${(x2-x1)*.23} ${(y2-y1)*.23}`} stroke="#e5e9d2" strokeWidth=".65" opacity=".65" strokeLinecap="round"/>
  </g>;})}
 </g>;
}

/** Genuine elevated deck: water and small supports remain visible beneath the
 * planking rather than replacing the pond with a solid block. */
export function QuarterBridgePiece({prefix,material,high}:{prefix:string;material:QuarterMaterial;high:boolean}){
 if(!high)return <Solid prefix={prefix} material={material} height={5}/>;
 const h=21,thick=5;
 return <g data-bridge-piece="">
  {[[0,-12],[-26,0],[26,0],[0,12]].map(([x,y],i)=><g key={i}>
   <ellipse cx={x} cy={y} rx="6" ry="3" fill="#153a48" opacity=".6"/>
   {side(prefix,material,'left',points([[x-3,y-1-h+thick],[x,y+.5-h+thick],[x,y+.5],[x-3,y-1]]),.18)}
   {side(prefix,material,'right',points([[x,y+.5-h+thick],[x+4,y-1.5-h+thick],[x+4,y-1.5],[x,y+.5]]),.35)}
  </g>)}
  {side(prefix,material,'left',points([[-40,-h],[0,20-h],[0,20-h+thick],[-40,-h+thick]]),.1)}
  {side(prefix,material,'right',points([[0,20-h],[40,-h],[40,-h+thick],[0,20-h+thick]]),.29)}
  <polygon points={topPoints} transform={`translate(0 ${-h})`} fill={fill(prefix,material,'top')}/>
  <path d={`M-40 ${-h} 0 ${-20-h} 40 ${-h} 0 ${20-h}Z`} stroke={palette[material][2]} strokeWidth=".85" fill="none"/>
 </g>;
}
function Wall({prefix,material,joinStart,joinEnd}:{prefix:string;material:QuarterMaterial;joinStart:boolean;joinEnd:boolean}){
 const h=42;
 return <>
  {side(prefix,material,'left',points([[-40,-h],[0,20-h],[0,20],[-40,0]]),.07)}
  {side(prefix,material,'right',points([[0,20-h],[6,17-h],[6,17],[0,20]]),.33)}
  <polygon points={points([[-40,-h],[0,20-h],[6,17-h],[-34,-3-h]])} fill={fill(prefix,material,'top')}/>
  <path d={`M-40 ${-h} 0 ${20-h} 6 ${17-h}`} stroke={palette[material][2]} strokeWidth="1" fill="none"/>
  {!joinStart&&<path d={`M-40 0v${-h}l6-3v${h}l-6 3`} fill={palette[material][1]} stroke="#3e402e" strokeWidth=".6"/>}
  {!joinEnd&&<path d={`M-4 18v${-h}l8 4v${h}z`} fill={palette[material][1]} stroke="#3e402e" strokeWidth=".6"/>}
 </>;
}

// Walls run along a single canonical edge, using the same light and textures as
// the building pieces. Doorways really expose the background when open.
const edgePoint=(u:number,v:number):[number,number]=>[-40+u,u/2+v];
function edgeRect(u1:number,u2:number,v1:number,v2:number){
 return points([edgePoint(u1,v1),edgePoint(u2,v1),edgePoint(u2,v2),edgePoint(u1,v2)]);
}
export function QuarterEdgeWall({prefix,material,kind,open=false,flip=false,postStart=true,postEnd=true}:{
 prefix:string;material:QuarterMaterial;kind:'wall'|'door'|'window';open?:boolean;flip?:boolean;postStart?:boolean;postEnd?:boolean;
}){
 const panel=(u1:number,u2:number,v1:number,v2:number,m=material)=>side(prefix,m,'left',edgeRect(u1,u2,v1,v2),.08);
 if(kind==='wall')return <g transform={flip?'scale(-1 1)':undefined} pointerEvents="none"><Wall prefix={prefix} material={material} joinStart={!postStart} joinEnd={!postEnd}/></g>;
 return <g transform={flip?'scale(-1 1)':undefined} pointerEvents="none">
  {panel(0,10,-42,0)}{panel(30,40,-42,0)}{panel(10,30,-42,-31)}
  {kind==='window'&&panel(10,30,-13,0)}
  <polygon points={points([[-40,-42],[0,-22],[6,-25],[-34,-45]])} fill={fill(prefix,material,'top')}/>
  <path d="M-40 -42 0 -22 6 -25" stroke={palette[material][2]} strokeWidth="1" fill="none"/>
  {postStart&&<path d="M-40 0v-42l6-3v42l-6 3" fill={palette[material][1]} stroke="#3e402e" strokeWidth=".6"/>}
  {postEnd&&<path d="M-4 18v-42l8 4v42z" fill={palette[material][1]} stroke="#3e402e" strokeWidth=".6"/>}
  {kind==='door'?<>
   <path d={`M${edgePoint(10,0).join(' ')} L${edgePoint(10,-31).join(' ')} L${edgePoint(30,-31).join(' ')} L${edgePoint(30,0).join(' ')}`} stroke="#543b2a" strokeWidth="3.3" fill="none"/>
   {open?<>
    <polygon points={points([edgePoint(10,-30),[-44,-24],[-44,6],edgePoint(10,0)])} fill="#976840" stroke="#5e412a" strokeWidth="1"/>
    <path d="M-39 -21v26m5-27v25" stroke="#d2a574" strokeWidth=".8"/>
    <circle cx="-41" cy="-7" r="1.5" fill="#e4ca74" stroke="#76552b" strokeWidth=".5"/>
   </>:<>
    <polygon points={edgeRect(11,29,-30,-.7)} fill={fill(prefix,'timber','left')} stroke="#6b4428" strokeWidth=".9"/>
    {[15,20,25].map(u=><path key={u} d={`M${edgePoint(u,-28).join(' ')} L${edgePoint(u,-2).join(' ')}`} stroke="#765333" strokeWidth=".65"/>)}
    <circle cx={edgePoint(26,-13)[0]} cy={edgePoint(26,-13)[1]} r="1.65" fill="#ead085" stroke="#72522a" strokeWidth=".5"/>
   </>}
   <path d={`M${edgePoint(10,0).join(' ')} L${edgePoint(30,0).join(' ')}`} stroke="#d3b27c" strokeWidth="1.4"/>
  </>:<>
   <polygon points={edgeRect(10,30,-31,-13)} fill="#779d9e" fillOpacity=".72" stroke="#513b2c" strokeWidth="2.6"/>
   <polygon points={edgeRect(12,28,-29,-15)} fill="#a2c9c3" opacity=".32"/>
   <path d={`M${edgePoint(20,-30).join(' ')} L${edgePoint(20,-14).join(' ')} M${edgePoint(11,-22).join(' ')} L${edgePoint(29,-22).join(' ')}`} stroke="#73533a" strokeWidth="1.3"/>
   <path d={`M${edgePoint(12,-28).join(' ')} L${edgePoint(17,-28).join(' ')} L${edgePoint(12,-23).join(' ')}`} stroke="#e1f1df" strokeWidth=".75" fill="none"/>
  </>}
 </g>;
}
/** Cohesive roof tiles generated over a detected room, using its majority wall
 * finish. Eaves only appear on exterior edges. */
export function QuarterRoofTile({prefix,material,bank}:{
 prefix:string;material:QuarterMaterial;bank:readonly boolean[];
}){
 return <g pointerEvents="none">
  {bank[3]&&side(prefix,material,'left',points([[-40,0],[0,20],[0,24],[-40,4]]),.16)}
  {bank[2]&&side(prefix,material,'right',points([[0,20],[40,0],[40,4],[0,24]]),.3)}
  <polygon points={topPoints} fill={'url(#'+roofId(prefix,material)+')'}/>
  {bank.map((b,i)=>b&&<path key={i} d={['M-40 0 0 -20','M0 -20 40 0','M40 0 0 20','M0 20 -40 0'][i]} stroke={palette[material][2]} strokeWidth="1.4" fill="none"/>)}
 </g>;
}
const uv=(u:number,v:number,h:number):[number,number]=>[u-v,(u+v)/2-20-h];
function Steps({prefix,material,reverse}:{prefix:string;material:QuarterMaterial;reverse:boolean}){
 return <>{[0,1,2,3].map(i=>{
  const h=(reverse?[5,11,16,21]:[21,16,11,5])[i],v=i*10;
  return <g key={i}>
   {side(prefix,material,'right',points([uv(40,v,h),uv(40,v+10,h),uv(40,v+10,0),uv(40,v,0)]),.3)}
   {side(prefix,material,'left',points([uv(0,v+10,h),uv(40,v+10,h),uv(40,v+10,0),uv(0,v+10,0)]),.1)}
   <polygon points={points([uv(0,v,h),uv(40,v,h),uv(40,v+10,h),uv(0,v+10,h)])} fill={fill(prefix,material,'top')}/>
   <path d={`M${uv(0,v+10,h).join(' ')}L${uv(40,v+10,h).join(' ')}`} stroke={palette[material][2]} strokeWidth=".9"/>
  </g>
 })}</>;
}

export function QuarterConstructedPiece({prefix,material,shape,flip=false,stairReverse=false,joinStart=false,joinEnd=false}:{
 prefix:string;material:QuarterMaterial;shape:number;flip?:boolean;stairReverse?:boolean;joinStart?:boolean;joinEnd?:boolean;
}){
 return <g transform={flip?'scale(-1 1)':undefined} pointerEvents="none">
  {shape===0?<Solid prefix={prefix} material={material} height={5}/>:shape===2?
   <Solid prefix={prefix} material={material} height={21}/>:shape===1?
   <Wall prefix={prefix} material={material} joinStart={joinStart} joinEnd={joinEnd}/>:
   <Steps prefix={prefix} material={material} reverse={stairReverse}/>}
 </g>;
}
