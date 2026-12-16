import assert from 'node:assert/strict'
import {mkdir,mkdtemp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const fixture=`<!doctype html><html lang=ja><meta charset=utf-8><style>
*{box-sizing:border-box}body{margin:0;background:#f0ead4;padding:23px;font:16px system-ui;color:#254437}
h1{font-size:34px;margin:3px 0 7px}h2{font-size:16px;margin:0 0 7px}p{margin:0}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin-top:16px}
.card{padding:9px;background:#fffae9;border-radius:12px;overflow:hidden}
#detail{display:grid;grid-template-columns:2fr 1fr}
#detail>article{padding:10px}#min{display:flex;align-items:center;gap:10px}
.large{margin-top:13px}canvas{display:block;border-radius:7px}footer{margin-top:13px;font-size:13px}
</style><header>ひろがれ学ロアイランド ／ 池の3D表示検証</header><h1>川とつながらない、小さな丸い池</h1>
<p>同じ水面を使い、1マスのくぼみに丸い岸を描く。既存の川はそのまま。</p>
<div class=grid id=compare></div>
<div id=detail class=large>
 <article class=card><h2>岸の境目・草地と砂の拡大</h2><div id=close></div></article>
 <article class=card><h2>軽量メッシュ（6点）</h2><div id=low></div><div id=min><span>52×52ピクセル</span></div></article>
</div>
<footer>独立表示の実描画。ゲーム内の掘削・移動・保存・公開は未統合。</footer>
<script type=module>
import * as T from '/node_modules/three/build/three.module.js'
import {createIslandTerrain,makeIslandWater} from '/src/mini-games/gakuro-island/islandTerrain3d.ts'
import {createIslandPondGeometry,ISLAND_POND_WATER_Y} from '/src/mini-games/gakuro-island/islandPondGeometry3d.ts'
try{
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const terrainMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.92})
 const wave=makeIslandWater(false),waveLow=makeIslandWater(true)
 const foamMat=new T.MeshBasicMaterial({color:'#e4f2d8',transparent:true,opacity:.64,depthWrite:false,side:T.DoubleSide})
 const pts=[[2,2],[5,2],[7,2],[2,5],[5,5],[7,5]].map(([x,z])=>({x,z}))
 const keyed=(x,z)=>x+','+z
 function worldOf(ponds){
  const places=new Set(ponds.map(({x,z})=>keyed(x,z)))
  return {width:12,height:9,spawn:{x:1,z:1},entities:[],tiles:Array.from({length:12*9},(_,i)=>{
   const x=i%12,z=Math.floor(i/12)
   return {x,z,terrain:x===0||x===11||z===0||z===8?'sea':x===9||places.has(keyed(x,z))?'river':(x===1||z===7)?'sand':'grass'}
  })}
 }
 function create(list,low){
  const world=worldOf(list),scene=new T.Scene()
  scene.background=new T.Color('#80c9cb')
  scene.add(new T.HemisphereLight('#fff8e8','#878b63',2.1))
  const sun=new T.DirectionalLight('#fff0d8',2.5);sun.position.set(-4,8,5);scene.add(sun)
  const rim=createIslandPondGeometry(world,list,'summer',low)
  const land=createIslandTerrain(world,'summer',low)
  const coast=new T.Mesh(land.geometry,terrainMaterial);scene.add(coast)
  const foam=new T.Mesh(land.foam,foamMat);foam.renderOrder=1;scene.add(foam)
  const water=new T.Mesh(new T.PlaneGeometry(50,50),low?waveLow:wave);water.rotation.x=-Math.PI/2;water.position.y=ISLAND_POND_WATER_Y;scene.add(water)
  const bank=rim?new T.Mesh(rim,terrainMaterial):null
  if(bank)scene.add(bank)
  scene.updateMatrixWorld()
  const rays=new T.Raycaster()
  const probe=(x,z)=>{
   rays.set(new T.Vector3(x,2,z),new T.Vector3(0,-1,0))
   const first=rays.intersectObjects([coast,water,...(bank?[bank]:[])],false)[0]
   return {which:first.object===water?'water':first.object===bank?'rim':'terrain',y:first.point.y}
  }
  const face=rim?.getAttribute('normal')
  let validNormal=true,minNy=1
  if(face)for(let i=0;i<face.count;i++){
   const len=Math.hypot(face.getX(i),face.getY(i),face.getZ(i));if(Math.abs(len-1)>1e-5||face.getY(i)<=0)validNormal=false
   minNy=Math.min(minNy,face.getY(i))
  }
  return {world,scene,bank,tri:(rim?.getAttribute('position').count??0)/3,probe,validNormal,minNy}
 }
 function render(view,x,y,z,width,height,padding,side,addon){
  const u=padding*width/height/2,v=padding/2,c=new T.OrthographicCamera(-u,u,v,-v,.1,58)
  c.position.set(x+5.8*side,9.8+y,z+10.8);c.lookAt(x,y,z)
  renderer.setSize(width,height,false);renderer.render(view.scene,c)
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d');ctx.drawImage(renderer.domElement,0,0)
  if(addon)addon.append(canvas)
  return {calls:renderer.info.render.calls,canvas}
 }
 const cases=[]
 const compare=document.querySelector('#compare')
 for(const [count,side] of [[0,1],[1,1],[6,-1]]){
  const view=create(pts.slice(0,count),false)
  const card=document.createElement('article');card.className='card';const heading=document.createElement('h2')
  heading.textContent='池 '+count+' 点・'+(side===1?'東から':'西から')
  card.append(heading);compare.append(card)
  const visible=render(view,5.5,0,4,304,189,8.1,side,card)
  if(view.bank)view.bank.visible=false
  const without=render(view,5.5,0,4,304,189,8.1,side,null)
  if(view.bank)view.bank.visible=true
  const ponds=pts.slice(0,count).map(({x,z})=>({
   center:view.probe(x,z),rim:view.probe(x+.47,z),
   seam:[[1,0],[-1,0],[0,1],[0,-1]].flatMap(([dx,dz])=>[.499,.501].map(f=>view.probe(x+f*dx,z+f*dz)))
  }))
  cases.push({count,tri:view.tri,draws:visible.calls-without.calls,ponds,river:view.probe(9,4),validNormal:view.validNormal,minNy:view.minNy})
 }
 const one=create(pts.slice(0,1),false)
 render(one,2.1,0,2,472,166,1.25,-1,document.querySelector('#close'))
 render(one,2,0,2,52,52,1.12,1,document.querySelector('#min'))
 const light=create(pts,true)
 render(light,5.1,0,3.9,304,131,6.9,1,document.querySelector('#low'))
 const noProxy=createIslandPondGeometry(worldOf([]),pts,'summer',false)
 const repeated=createIslandPondGeometry(worldOf([pts[0]]),[pts[0],pts[0],{x:NaN,z:0}], 'summer',false)
 const contact=createIslandPondGeometry(worldOf([{x:8,z:2}]),[{x:8,z:2}],'summer',false)
 window.test={cases,lowTriangleCount:light.tri,validLow:light.validNormal,invalid:noProxy===null&&contact===null&&repeated?.getAttribute('position').count===432,
 webgl:renderer.getContext().getParameter(renderer.getContext().VERSION)}
}catch(e){window.pondError=String(e.stack??e)}
</script></html>`

let server,browser
try{
 server=await createServer({configFile:false,appType:'custom',cacheDir:await mkdtemp(join(tmpdir(),'pond-display-vite-')),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'pond-preview',configureServer(s){s.middlewares.use('/preview',async(req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml('/preview',fixture))})}}]})
 await server.listen()
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 const page=await browser.newPage({viewport:{width:1040,height:685}})
 const errors=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/preview')
 await page.waitForFunction(()=>window.test||window.pondError)
 const {p,error}=await page.evaluate(()=>({p:window.test,error:window.pondError}))
 assert.ok(!error,error);assert.deepEqual(errors,[]);assert.match(p.webgl,/WebGL/)
 assert.deepEqual(p.cases.map(c=>c.draws),[0,1,1])
 assert.deepEqual(p.cases.map(c=>c.tri),[0,144,864]);assert.equal(p.lowTriangleCount,576)
 assert.ok(p.invalid&&p.validLow)
 for(const c of p.cases){
  assert.ok(c.validNormal&&c.minNy>0)
  assert.ok(c.river.which==='water'&&Math.abs(c.river.y+.131)<1e-6)
  for(const pond of c.ponds){
   assert.equal(pond.center.which,'water');assert.ok(Math.abs(pond.center.y+.131)<1e-6)
   assert.equal(pond.rim.which,'rim')
   assert.ok(pond.seam.every(h=>h.which!=='water'),'no water gap along tile boundary')
   for(let i=0;i<pond.seam.length;i+=2)assert.ok(Math.abs(pond.seam[i].y-pond.seam[i+1].y)<.002,'edge height matches across the seam')
  }
 }
 await mkdir('previews',{recursive:true})
 await page.screenshot({path:'previews/gakuro-island-pond-visual-fixture.png'})
 console.log(JSON.stringify({meshCalls:p.cases.map(x=>x.draws),triangles:p.cases.map(x=>x.tri),lowTriangles:p.lowTriangleCount,waterY:p.cases[0].river.y,validNormals:p.cases.every(c=>c.validNormal),pondCounts:p.cases.map(x=>x.ponds.length),...p},null,2))
}finally{await browser?.close();await server?.close()}
