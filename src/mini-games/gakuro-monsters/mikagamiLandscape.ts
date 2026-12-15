import type * as Three from 'three'

type Engine=typeof Three
export type FieldGrid={xOf:(cell:number)=>number;zOf:(cell:number)=>number;hill:(row:number)=>number}
export type FieldSite=readonly [x:number,y:number]

/** Water is a visual layer only. Meadow owns all collisions and quest state.
 * Grid: two non-walkable columns (5,9), each crossed only at row 5.
 * The single batch per primitive keeps the initial opt-in field cheap. */
export function installMikagamiLandscape(T:Engine,scene:Three.Scene,grid:FieldGrid,trees:readonly (readonly number[])[],sites:{
  gate:FieldSite;school:FieldSite;slow:FieldSite;rapid:FieldSite;exit:FieldSite
}){
  const ground=new T.Group()
  scene.add(ground)
  const d=new T.Object3D(),color=new T.Color(),pitch=grid.zOf(1)-grid.zOf(0)
  const boxes:{x:number;y:number;z:number;w:number;h:number;l:number;c:number;r:number}[]=[]
  const stones:typeof boxes=[], leaves:typeof boxes=[]
  function cell(x:number,row:number,elevation:number,w:number,h:number,l:number,c:number,r=0,out=boxes){
    out.push({x:grid.xOf(x),y:grid.hill(row)+elevation,z:grid.zOf(row),w,h,l,c,r})
  }
  for(let x=0;x<15;x++)for(let row=0;row<10;row++){
    const channel=x===5||x===9
    const green=[0x5f9e7e,0x65a97c,0x61a17d,0x70aa80]
    const trail=row===5&&x>=1&&x<=12||x===12&&row>=2&&row<=5||x===4&&row>=2&&row<=5||x===10&&row>=5&&row<=7
    if(!channel)cell(x,row,-.085,1.003,.16,pitch+.005,trail?0xd0bb87:green[(x*5+row*7)%4])
    else cell(x,row,-.18,1.003,.18,pitch+.005,x===5?0x39ada7:0x257eb0)
  }
  for(const [ci,col] of [5,9].entries()){
    for(let row=0;row<10;row++){
      if(row===5)continue
      for(const side of [-1,1]){
        const tint=(row+ci)%3===0?0xc5d4c3:0xaeb8a1
        cell(col+side*.452,row,-.02,.107,.17,.33+(row%3)*.055,tint,side*.38,stones)
      }
      if(col===5){
        const z=row+.13*(row%2)
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4
          cell(col+.22*Math.sin(a),z+.119*Math.cos(a),-.083,.135,.012,.022,0xa3eee4,-a,boxes)
        }
      }else{
        for(let k=0;k<2;k++)for(const s of [-1,1])
          cell(col+s*.135,row+(k-.5)*.32-.04,-.072,.045,.014,.386,0xa0edff,s*.74)
        if(row%3===1)cell(col+.215,row-.13,-.049,.21,.1,.28,0x547a88,.54,stones)
      }
    }
    for(let i=0;i<7;i++)
      cell(col+(i-3)*.187,5,.012,.179,.105,.94,i%2?0xc28752:0xd39758)
    for(const s of [-1,1]){
      for(const end of [-1,1])cell(col+end*.62,5+s*.374,.148,.072,.34,.084,0x634a3c)
      cell(col,5+s*.374,.231,1.34,.059,.064,0x915f41)
    }
  }
  for(const [x,row] of trees){
    cell(x,row,.34,.16,.7,.17,0x614a35)
    cell(x,row,.8,.81,.65,.72,0x267157,.39,leaves)
    cell(x-.14,row+.09,1.07,.62,.56,.58,0x438c5b,.9,leaves)
  }
  for(const [spot,src] of [[sites.slow,0x82cc5e],[sites.rapid,0x47a163]] as const){
    for(let i=0;i<11;i++){
      const a=i*2.3999,b=.25+i*.021
      const x=spot[0]+Math.cos(a)*b,row=spot[1]+Math.sin(a)*b
      cell(x,row,.17+(i%3)*.08,.048,.32+(i%3)*.12,.067,src,a,leaves)
    }
  }
  const [gx,gy]=sites.gate
  // Structure sits behind its marker; row 5 remains unobstructed visually.
  for(const off of [-.4,.4])cell(gx+off,gy-.72,.353,.19,.82,.42,0x455d70)
  cell(gx,gy-.72,.82,1.08,.18,.52,0x637f97)
  cell(gx,gy-.72,.29,.62,.49,.21,0x55bdc5)
  for(const x of [-.2,0,.2])cell(gx+x,gy-.62,.29,.041,.46,.066,0x9bf0e4)
  const [sx,sy]=sites.school
  cell(sx,sy-.64,.44,1.61,.89,.91,0xa0c4b8)
  cell(sx,sy-.64,.932,1.75,.15,1.02,0x3a617b)
  cell(sx,sy-.61,1.013,1.32,.09,.71,0x518c99)
  for(const x of [-.54,.54])cell(sx+x,sy-.222,.51,.24,.27,.068,0x3a6380)
  cell(sx,sy-.208,.25,.29,.46,.074,0x556672)
  const [ex,ey]=sites.exit
  cell(ex,ey-.39,.37,.084,.76,.11,0x774b33)
  cell(ex,ey-.37,.681,.71,.21,.12,0xffdf90)
  function batch(source:typeof boxes,geometry:Three.BufferGeometry){
    const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({flatShading:true}),source.length)
    for(let i=0;i<source.length;i++){
      const p=source[i]
      d.position.set(p.x,p.y,p.z);d.scale.set(p.w,p.h,p.l);d.rotation.set(0,p.r,0)
      d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,color.setHex(p.c))
    }
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    ground.add(mesh)
  }
  batch(boxes,new T.BoxGeometry())
  batch(stones,new T.DodecahedronGeometry(.63))
  batch(leaves,new T.DodecahedronGeometry(.63))
  return ()=>{} // Static crowns and shoreline; receives ForestStage's clearView call.
}
