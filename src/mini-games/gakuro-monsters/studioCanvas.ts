import {assetUrl} from '../../utils/assetPaths'
import {HERO_ART} from './MonsterHero'
import {name} from './biology'
import {type Frame,limit,photoData} from './album'
export const heroArt=()=>assetUrl(HERO_ART)
export const companionArt=(subject:Exclude<Frame['subject'],'senior'>)=>assetUrl('enemy-illustrations/'+name(subject).normalize('NFC')+'.svg')
const load=(url:string)=>new Promise<HTMLImageElement>((ok,bad)=>{
 const img=new Image()
 img.crossOrigin='anonymous'
 img.onload=()=>ok(img);img.onerror=()=>bad(Error('art'))
 img.src=url
})
function paint(ctx:CanvasRenderingContext2D,kind:Frame['backdrop']){
 const mint=kind!=='night',wash=ctx.createLinearGradient(0,0,0,640)
 wash.addColorStop(0,mint?'#d0eee4':'#152550');wash.addColorStop(.8,mint?'#98cfc2':'#62568e')
 wash.addColorStop(.805,mint?'#76b3af':'#383862');wash.addColorStop(1,mint?'#c4e5cf':'#605f94')
 ctx.fillStyle=wash;ctx.fillRect(0,0,960,640)
 for(let i=0;i<22;i++){
  const x=(i*79+21)%960, y=(i*147+22)%452, r=mint?22+i%5*7:3+i%3*2
  ctx.fillStyle=mint?'#ffffff42':'#fff3b6b8'
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
 }
 if(!mint){
  ctx.fillStyle='#fff1bd'
  ctx.beginPath();ctx.arc(826,103,64,0,Math.PI*2);ctx.fill()
 }
}
export async function compose(frame:Frame,render:string|null){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=640
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('canvas')
 if(frame.backdrop==='room')ctx.drawImage(await load(assetUrl('sprites/gakuro-monsters/studio.webp')),0,0,960,640)
 else paint(ctx,frame.backdrop)
 if(render)ctx.drawImage(await load(render),0,0,960,640)
 else {
  const pair=frame.subject!=='senior',near=frame.framing==='close'
  const x=pair?322:480, size=near?1130:624
  ctx.imageSmoothingEnabled=false
  ctx.fillStyle='#50372835';ctx.beginPath();ctx.ellipse(x,576,101,14,0,0,2*Math.PI);ctx.fill()
  ctx.drawImage(await load(heroArt()),x-size/2,near?-44:4,size,size)
  if(frame.subject==='gremlin'){
   const w=near?446:339
   ctx.drawImage(await load(companionArt('gremlin')),48,64,160,184,near?488:509,near?58:199,w,w*184/160)
  }else if(frame.subject==='goldfish'){
   // Only 48×40 of the original 384×256 sheet contains artwork, including bubbles.
   const w=near?408:322
   ctx.drawImage(await load(companionArt('goldfish')),172,84,56,48,near?510:534,near?85:163,w,w*48/56)
  }else if(frame.subject==='hornet'){
   const w=near?416:310
   ctx.drawImage(await load(companionArt('hornet')),60,60,136,144,near?506:534,near?30:126,w,w*144/136)
  }else if(frame.subject==='stray'){
   const w=near?1080:852
   ctx.drawImage(await load(companionArt('stray')),near?96:142,near?-2:159,w,w*2/3)
  }else if(frame.subject==='crow'){
   const w=near?630:464
   ctx.drawImage(await load(companionArt('crow')),near?376:446,near?-13:36,w,w)
  }else if(frame.subject==='schoolwyrm'){
   const span=near?740:560
   ctx.drawImage(await load(companionArt('schoolwyrm')),near?266:415,near?12:206,span,span*2/3)
  }else if(frame.subject!=='senior'){
   const ghost=frame.subject==='chalk',w=ghost?(near?730:475):(near?660:445)
   ctx.drawImage(await load(companionArt(frame.subject)),(near?720:675)-w/2,ghost?(near?-52:42):(near?36:187),w,w)
  }
 }
 // Keep three pictures under 445k characters and never write a partial image.
 for(const w of [960,768,540]){
  const shot=document.createElement('canvas');shot.width=w;shot.height=w*2/3
  const target=shot.getContext('2d')
  if(!target)throw Error('canvas')
  target.drawImage(canvas,0,0,shot.width,shot.height)
  const url=shot.toDataURL('image/jpeg',w===960?.87:.78)
  if(url.length<=limit&&photoData(url))return url
 }
 throw Error('jpeg')
}
