import sharp from 'sharp';
import * as fs from 'node:fs/promises';
const dir='public/sprites/lantern-war/';
const shared=JSON.parse(await fs.readFile('src/mini-games/lantern-war/portraitMetrics.json'));
const spec=[
 ...Object.keys(shared).map(id=>[id,dir+'dialogue-normalized/'+id+'.webp','shared']),
 ...['end-vesper','end-sable','end-hikari','end-ren'].map(id=>[id,dir+'endless/dialogue-'+id+'.png','endless']),
 ...(await fs.readdir(dir+'vacation')).filter(f=>f.startsWith('dialogue-')).map(f=>[f.slice(9,-5),dir+'vacation/'+f,'vacation']),
];
const rows=[];
for(const [id,path,source] of spec){
 const {data,info}=await sharp(path).resize(1792,704,{fit:'fill'}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(info.width!==1792||info.height!==704)throw Error(path+' unexpected size '+JSON.stringify(info));
 const frames=[];
 for(let f=0;f<4;f++){
  const runs=[];
  for(let y=0;y<704;y++){
   let a=448,b=-1,count=0;
   for(let x=0;x<448;x++)if(data[(y*1792+f*448+x)*4+3]>=96){a=Math.min(a,x);b=x;count++;}
   runs.push([a,b,count]);
  }
  const first=runs.findIndex(r=>r[2]>=12),end=runs.findLastIndex(r=>r[2]>=12);
  const scan=runs.slice(first+24,first+100).filter(r=>r[2]>=12).map(r=>[r[2],Math.round((r[0]+r[1])/2)]);
  const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
  const samples=[0,1,2].map(i=>scan.slice(i*24,(i+1)*24)).filter(a=>a.length).map(a=>median(a.map(r=>r[0])));
  frames.push([first,end,median(scan.map(r=>r[0])),median(scan.map(r=>r[1])),...samples]);
 }
 rows.push([source,id,frames]);
 console.log('AUDIT '+JSON.stringify([source,id,frames]));
}
await fs.mkdir(process.env.RUNNER_TEMP+'/portrait-audit',{recursive:true});
await fs.writeFile(process.env.RUNNER_TEMP+'/portrait-audit/alpha-audit.json',JSON.stringify(rows,null,2));
for(const source of ['shared','endless','vacation']){
 const subset=spec.filter(row=>row[2]===source),nodes=[];
 for(let i=0;i<subset.length;i++){
  const [id,path]=subset[i],left=(i%8)*150,top=Math.floor(i/8)*220;
  const md=await sharp(path).metadata();
  const thumbnail=await sharp(path).extract({left:0,top:0,width:Math.floor(md.width/4),height:md.height}).resize(130,200,{fit:'contain'}).png().toBuffer();
  nodes.push({input:thumbnail,left:left+10,top});
  nodes.push({input:Buffer.from('<svg width="150" height="19"><text x="75" y="14" fill="white" font-family="sans-serif" font-size="10" text-anchor="middle">'+id+'</text></svg>'),left,top:top+199});
 }
 await sharp({create:{width:1200,height:Math.ceil(subset.length/8)*220,channels:4,background:'#142726'}}).composite(nodes).png().toFile(process.env.RUNNER_TEMP+'/portrait-audit/'+source+'.png');
}
