// Photos are optional. Neither reading nor walking through a game should
// decode image data, and a full album must not break the existing save.
export const albumKey='learning_rogue.gakuro-monsters.album.v1'
export const choices={
 subject:['senior','chalk','golem','schoolwyrm','stray','crow','hornet','goldfish','gremlin'],
 backdrop:['room','mint','night'],
 pose:['stand','wave','study'],
 framing:['full','close'],
 angle:['front','three','side','back']
} as const
export type Frame={[K in keyof typeof choices]:typeof choices[K][number]}
export type Picture=Frame&{flat:boolean;image:string}
export type Album={version:1;slots:(Picture|null)[]}
export const limit=148000
export function blankAlbum():Album{return {version:1,slots:[null,null,null]}}
// Never feed arbitrary URLs or markup from a save to an image element.
// Only the small JPEG frames produced by the local studio are supported.
export function photoData(data:string){
 if(typeof data!=='string'||data.length>limit||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(data))return false
 try{
  const raw=atob(data.slice(data.indexOf(',')+1)),byte=(i:number)=>raw.charCodeAt(i)
  const word=(i:number)=>byte(i)*256+byte(i+1)
  if(word(raw.length-2)!==0xffd9)return false
  for(let i=2;i<raw.length-9;){
   if(byte(i)!==255||word(i+2)<2||i+2+word(i+2)>raw.length)return false
   if([192,193,194].includes(byte(i+1))){
    const w=word(i+7),h=word(i+5)
    return word(i+2)>=11&&w>=300&&w<=960&&w*2===h*3
   }
   i+=2+word(i+2)
  }
 }catch{return false}
 return false
}
export function goodPhoto(value:unknown):value is Picture{
 if(!value||typeof value!=='object')return false
 const p=value as Picture
 return Object.keys(value).length===7&&typeof p.flat==='boolean'&&
   Object.entries(choices).every(([key,options])=>(options as readonly string[]).includes(p[key as keyof Frame]))&&
   (!p.flat||p.angle==='front'&&p.pose==='stand')&&photoData(p.image)
}
export function readAlbum():Album{
 const raw=localStorage.getItem(albumKey)
 if(raw===null)return blankAlbum()
 if(raw.length>3*limit+1000)throw Error('album size')
 const a=JSON.parse(raw)
 if(a?.version!==1||!Array.isArray(a.slots)||a.slots.length!==3||!a.slots.every((p:unknown)=>p===null||goodPhoto(p)))throw Error('invalid album')
 return a as Album
}
export function savePhoto(book:Album,index:number,picture:Picture|null):Album{
 if(!Number.isInteger(index)||index<0||index>=3||picture!==null&&!goodPhoto(picture))throw Error('photo')
 const latest=readAlbum()
 if(JSON.stringify(book)!==JSON.stringify(latest))throw Error('stale album')
 latest.slots[index]=picture
 if(latest.slots.every(p=>!p))localStorage.removeItem(albumKey)
 else localStorage.setItem(albumKey,JSON.stringify(latest))
 return latest
}
