/**
 * Canvas compatibility renderer for RE:CHRONICLE.
 * The same PixelCore room bakes, authored batch geometry, effects and sprite
 * compositor are used. It does not simulate, substitute or unlock any rooms.
 * Advanced GPU lighting is deliberately approximated when WebGL2 cannot run.
 */

// Match only identifiable CPU rasterisers; generic/hidden renderer names and
// real AMD, Intel, NVIDIA, Apple or mobile GPU identities stay on WebGL2.
export function isKnownSoftwareWebGL(renderer){
  const label=String(renderer??'');
  return /swiftshader|llvmpipe|softpipe|microsoft basic render(?: driver)?|(?:microsoft|direct3d|d3d)[^\n]*\bwarp\b|\bsoftware (?:rasteri[sz]er|renderer)\b/i.test(label);
}

const TILE=1024;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const hex=c=>'#'+(Number(c)>>>0).toString(16).padStart(6,'0').slice(-6);
const srgb=n=>Math.round(255*clamp(n<=.0031308?12.92*n:1.055*Math.pow(n,1/2.4)-.055,0,1));
const linearColor=rgb=>rgb.map(srgb);
const rgb=values=>`rgb(${values.join(',')})`;
const ratio=(value,fallback=1)=>Number.isFinite(value)?value:fallback;
const position=(cam,par,offset)=>Math.round(offset-Math.floor(cam*par));
const pointList=p=>typeof p[0]==='number'?Array.from({length:p.length>>1},(_,i)=>[p[i*2],p[i*2+1]]):Array.from(p,q=>Array.isArray(q)||ArrayBuffer.isView(q)?[q[0],q[1]]:[q.x,q.y]);

// PixelCore albedo alpha is the occluder, NOT transparency. Depth 0 is empty.
// Convert real baked layers to bounded tiles on first use of each room. This
// preserves windows, cutouts, original shapes and parallax without GPU reads.
function bakeLayer(layer,env,onRestore){
  const tiles=[],{width,height,albedo,aux}=layer;
  const far=layer.z>.65,ambient=env.ambient?.[far?'far':'near']??[.3,.3,.3];
  const sky=env.sun?.color??[1,1,1],sun=env.sun?.dir??[-.4,.85];
  const intensity=ratio(env.sun?.intensity,.5);
  for(let y=0;y<height;y+=TILE)for(let x=0;x<width;x+=TILE){
    const w=Math.min(TILE,width-x),h=Math.min(TILE,height-y);
    const image=new ImageData(w,h),d=image.data;let visible=false;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const src=((y+j)*width+x+i)*4,dst=(j*w+i)*4,z=aux[src];
      if(!z)continue;visible=true;
      // Soft ambient + the baked surface normal and emissive channel. Keep
      // room paths and small coloured cues readable; sky is already authored.
      const nx=(aux[src+2]-128)/127,ny=(aux[src+3]-128)/127,emis=aux[src+1]/255;
      const direction=clamp(nx*sun[0]+ny*sun[1],-.6,1);
      const key=.17+intensity*(.15+.15*direction);
      for(let k=0;k<3;k++){
        const shade=z===255?1:clamp(.73+.19*Math.sqrt(Math.max(0,ambient[k]))+key*Math.sqrt(Math.max(0,sky[k]??1))+.18*emis,.68,1.32);
        d[dst+k]=albedo[src+k]*shade;
      }
      d[dst+3]=255;
    }
    if(!visible)continue;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    // A failed GL program/context can invalidate accelerated 2D tile backing
    // on ANGLE/D3D11 without throwing when drawImage reads the tile. Keep the
    // baked terrain on a software-backed 2D surface instead.
    const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Compatibility layer canvas unavailable');
    ctx.putImageData(image,0,0);
    canvas.addEventListener('contextrestored',onRestore);
    tiles.push({x,y,w,h,canvas});
  }
  return {layer,tiles};
}

function drawShape(ctx,command){
  const {kind,args,style,fx}=command;
  ctx.save();ctx.globalAlpha=clamp(command.alpha,0,1);
  ctx.globalCompositeOperation=fx&&style.blend==='add'?'lighter':'source-over';
  ctx.fillStyle=ctx.strokeStyle=hex(command.color);ctx.lineCap='round';ctx.lineJoin='round';
  const [x,y,a,b,c,d,e,f]=args;
  function polygon(points){if(points.length<3)return;ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();}
  function ellipse(cx,cy,rx,ry,rot=0){if(rx<=0||ry<=0)return;ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,rot,0,Math.PI*2);ctx.fill();}
  function line(x0,y0,x1,y1,w){ctx.lineWidth=Math.max(1,w);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();}
  if(kind==='rect'){
    if(!fx&&c){ctx.translate(x+a/2,y+b/2);ctx.rotate(c);ctx.fillRect(-a/2,-b/2,a,b);}
    else ctx.fillRect(Math.round(x),Math.round(y),a,b);
  }else if(kind==='line')line(x,y,a,b,c);
  else if(kind==='circle')ellipse(x,y,a,a);
  else if(kind==='ellipse')ellipse(x,y,a,b,c||0);
  else if(kind==='tri')polygon([[x,y],[a,b],[c,d]]);
  else if(kind==='poly')polygon(x);
  else if(kind==='point')ctx.fillRect(Math.round(x-a/2),Math.round(y-a/2),Math.max(1,a),Math.max(1,a));
  else if(kind==='band'){
    const length=Math.hypot(a-x,b-y);
    if(length>0){const nx=-(b-y)/length/2,ny=(a-x)/length/2;polygon([[x+nx*c,y+ny*c],[a+nx*d,b+ny*d],[a-nx*d,b-ny*d],[x-nx*c,y-ny*c]]);}
    else ellipse(x,y,Math.max(.5,c/2),Math.max(.5,d/2));
  }else if(kind==='ring'){
    if(a>0&&b>0){ctx.lineWidth=b;ctx.beginPath();ctx.ellipse(x,y,a,a*Math.max(.05,c||1),0,0,Math.PI*2);ctx.stroke();}
  }else if(kind==='star'){
    if(a>0){polygon([[x,y-a],[x+(b||1),y-(b||1)],[x+a,y],[x+(b||1),y+(b||1)],[x,y+a],[x-(b||1),y+(b||1)],[x-a,y],[x-(b||1),y-(b||1)]]);}
  }else if(kind==='glow'){
    if(a>0){const g=ctx.createRadialGradient(x,y,0,x,y,a);g.addColorStop(0,hex(command.color));g.addColorStop(.42,hex(command.color)+'70');g.addColorStop(1,hex(command.color)+'00');ctx.fillStyle=g;ctx.fillRect(x-a,y-a,2*a,2*a);}
  }
  ctx.restore();
}

// Batch and FX methods used by every existing renderSchool branch. Styles are
// sticky as in PixelCore; only actual shape drawing is exchanged.
function primitives(queue,fx=false){
  let style;
  const reset=()=>style={z:fx?.3:.36,blend:'alpha',gain:1,emis:0};
  reset();
  const emit=(kind,args,color,alpha=1)=>{if(!Number.isFinite(Number(color)))return api;queue.push({z:ratio(style.z),kind,args,color,alpha:alpha*(fx?ratio(style.gain):1),style:{...style},fx});return api;};
  const api={
    reset,
    style(next){for(const k of ['z','blend','gain','emis','outline','shade','lit'])if(next[k]!==undefined)style[k]=next[k];return api;},
    rect(x,y,w,h,col,extra=fx?1:0){return emit('rect',[x,y,w,h,fx?0:extra],col,fx?extra:1);},
    line(x,y,a,b,w,col,alpha=1){return emit('line',[x,y,a,b,w],col,fx?alpha:1);},
    circle(x,y,r,col,alpha=1){return emit('circle',[x,y,r],col,fx?alpha:1);},
    disc(x,y,r,col,alpha=1){return api.circle(x,y,r,col,alpha);},
    ellipse(x,y,rx,ry,a,b){return fx?emit('ellipse',[x,y,rx,ry],a,b??1):emit('ellipse',[x,y,rx,ry,a],b);},
    tri(x,y,a,b,c,d,col,alpha=1){return emit('tri',[x,y,a,b,c,d],col,fx?alpha:1);},
    poly(p,col,alpha=1,n=undefined){const points=pointList(p);return emit('poly',[n===undefined?points:points.slice(0,n)],col,fx?alpha:1);},
    point(x,y,size,col,alpha=1){return emit('point',[x,y,size],col,alpha);},
    band(x,y,a,b,w0,w1,col,alpha=1){return emit('band',[x,y,a,b,w0,w1],col,alpha);},
    ring(x,y,r,w,col,alpha=1,squash=1){return emit('ring',[x,y,r,w,squash],col,alpha);},
    star(x,y,r,col,alpha=1,core=1){return emit('star',[x,y,r,core],col,alpha);},
    glow(x,y,r,col,alpha=1){return emit('glow',[x,y,r],col,alpha);},
  };
  return api;
}
export function createChronicleCompatibilityRenderer(canvas,{width,height}){
  canvas.width=width;canvas.height=height;
  // Keep both the destination and its static layer tiles CPU-backed. This
  // avoids sharing the failed GPU backing while the dynamic frame recovers.
  const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});if(!ctx)throw Error('Canvas 2D is unavailable');
  ctx.imageSmoothingEnabled=false;
  let camera={x:0,y:0},env={},layers=[],sourceLayers=[],disposed=false,needsRebake=false;
  const shapes=[],lights=[],batch=primitives(shapes),fx=primitives(shapes,true);
  // A 2D context restoration also invalidates its stored bitmap. Rebuild
  // from the already-authored PixelCore layer bytes on the next frame,
  // never from a possibly emptied backing surface.
  function onRestore(){if(!disposed){needsRebake=true;ctx.imageSmoothingEnabled=false;}}
  canvas.addEventListener('contextrestored',onRestore);
  function clearLayers(){
    for(const {tiles} of layers)for(const t of tiles){
      t.canvas.removeEventListener('contextrestored',onRestore);
      t.canvas.width=0;t.canvas.height=0;
    }
    layers=[];
  }
  function rebake(){
    clearLayers();layers=sourceLayers.map(l=>bakeLayer(l,env,onRestore));needsRebake=false;
  }
  function drawLayer({layer,tiles}){
    const [px=1,py=1]=layer.parallax??[1,1],x=position(camera.x,px,layer.x||0),y=position(camera.y,py,layer.y||0);
    for(const t of tiles)if(x+t.x+t.w>0&&x+t.x<width&&y+t.y+t.h>0&&y+t.y<height)ctx.drawImage(t.canvas,x+t.x,y+t.y);
  }
  return {
    batch,fx,get contextLost(){return false;},
    // GPU-only quality and LUT controls don't change the simulation or art.
    setAutoQuality(){},preloadPalette(){},
    setEnvironment(next){env=next??{};},
    setLayers(next){sourceLayers=next;rebake();},
    begin(next){if(disposed)return;if(needsRebake)rebake();camera=next;shapes.length=0;lights.length=0;batch.reset();fx.reset();},
    addLight(light){if(light.radius>0&&light.x+light.radius>camera.x&&light.x-light.radius<camera.x+width&&light.y+light.radius>camera.y&&light.y-light.radius<camera.y+height)lights.push(light);},
    end(){
      if(disposed)return;ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      const sky=ctx.createLinearGradient(0,0,0,height),top=env.sky?.top??[.04,.035,.075],bottom=env.sky?.bottom??[.16,.09,.13];
      sky.addColorStop(0,rgb(linearColor(top)));sky.addColorStop(1,rgb(linearColor(bottom)));ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
      const render=[...layers.map(d=>({z:d.layer.z,d})),...shapes];
      render.sort((a,b)=>b.z-a.z);
      for(const item of render){
        if(item.d){ctx.setTransform(1,0,0,1,0,0);drawLayer(item.d);}
        else {ctx.setTransform(1,0,0,1,-camera.x,-camera.y);drawShape(ctx,item);}
      }
      // Restrained ambient glow on the same authored lights; hazards and
      // original character artwork remain sharp and are never obscured.
      ctx.setTransform(1,0,0,1,-camera.x,-camera.y);
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(const l of lights.slice(0,24)){
        const color=linearColor(l.color??[1,1,1]),r=l.radius,g=ctx.createRadialGradient(l.x,l.y,0,l.x,l.y,r);
        const a=clamp((l.intensity??.5)*.18,.02,.22);
        g.addColorStop(0,`rgba(${color.join(',')},${a})`);g.addColorStop(1,`rgba(${color.join(',')},0)`);ctx.fillStyle=g;ctx.fillRect(l.x-r,l.y-r,r*2,r*2);
      }
      ctx.restore();ctx.setTransform(1,0,0,1,0,0);
    },
    settle(){},capture(){return ctx.getImageData(0,0,width,height);},
    captureDataURL(_view,zoom=1){
      if(zoom===1)return canvas.toDataURL();
      const output=document.createElement('canvas');output.width=width*zoom;output.height=height*zoom;
      const target=output.getContext('2d');if(!target)return canvas.toDataURL();
      target.imageSmoothingEnabled=false;target.drawImage(canvas,0,0,output.width,output.height);return output.toDataURL();
    },
    dispose(){disposed=true;canvas.removeEventListener('contextrestored',onRestore);clearLayers();sourceLayers=[];shapes.length=0;lights.length=0;canvas.width=canvas.height=0;},
  };
}
