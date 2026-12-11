import assert from 'node:assert/strict';
import {brotliCompressSync,brotliDecompressSync} from 'node:zlib';
import {createServer} from 'vite';
import {PbfWriter} from 'pbf';

const loader=await createServer({publicDir:false,server:{middlewareMode:true,hmr:false,ws:false,watch:null},appType:'custom',logLevel:'error'});
const inflate=async(data,limit)=>new Uint8Array(brotliDecompressSync(data,{maxOutputLength:limit}));
try {
  const [atlas,file,vectors,packs]=await Promise.all(['atlas','vectorArchive','vectorTiles','vectorAtlas'].map(name=>loader.ssrLoadModule(`/src/rpg/earthWorld/${name}.ts`)));
  const project=atlas.makeEarthProject('Two tile test',{lat:.01,lon:0});
  const bounds=[-64,-64,64,64];
  const positions=vectors.earthVectorTiles(project,bounds);
  assert.deepEqual(positions.map(p=>p.x),[8191,8192]);
  const dateline=atlas.makeEarthProject('Date line',{lat:.01,lon:179.99999});
  assert.deepEqual(vectors.earthVectorTiles(dateline,bounds).map(p=>p.x),[16383,0]);

  const fixture=buildArchive(positions);
  const requests=[];
  const archive=new file.EarthVectorArchive(inflate,new AbortController().signal,async(url,options)=>{
    assert.equal(url,file.EARTH_VECTOR_ARCHIVE);
    const match=options.headers.Range.match(/^bytes=(\d+)-(\d+)$/);
    assert.ok(match);
    const start=Number(match[1]),end=Number(match[2]);
    assert.ok(end<fixture.length);
    requests.push([start,end]);
    return new Response(fixture.subarray(start,end+1),{status:206,headers:{'Content-Range':`bytes ${start}-${end}/${fixture.length}`}});
  });
  const tiles=new Map();
  const cache={read:async key=>tiles.get(key),write:async(key,data)=>tiles.set(key,data)};
  const stream=new vectors.EarthVectorTiles(project,tile=>archive.tile(tile),inflate,cache);
  const [north,result]=await Promise.all([stream.chunk([-64,-64,64,0]),stream.chunk(bounds)]);
  assert.equal(north.state,'ready');
  assert.equal(result.state,'ready');
  assert.equal(result.features.filter(item=>item.kind==='building').length,1,'Boundary copies of a building merge');
  assert.ok(result.features.some(item=>item.kind==='rail'&&item.tags.tunnel===true));
  assert.ok(result.features.some(item=>item.kind==='road'&&item.tags.highway==='primary'));
  assert.equal(requests.length,6,'Each archive directory, block and tile is fetched once');
  assert.equal(tiles.size,2);
  const cached=new vectors.EarthVectorTiles(project,async()=>{throw new Error('Offline read reached the network');},inflate,cache,true);
  assert.deepEqual(await cached.chunk(bounds),result);
  const old=atlas.readEarthProject({...project,vectorVersion:undefined});
  assert.ok(old&&!old.vectorVersion);
  const manifest=async()=>new TextEncoder().encode(JSON.stringify({version:1,source:{name:'Test packs'},regions:[]}));
  const savedSource=new packs.EarthVectorSource(old,manifest,undefined,false,undefined,cached);
  const newSource=new packs.EarthVectorSource(project,manifest,undefined,false,undefined,cached);
  assert.equal((await savedSource.chunk(0,0)).state,'unmapped');
  assert.equal((await newSource.chunk(0,0)).state,'ready');

  let failedReads=0;
  const retry=new vectors.EarthVectorTiles(project,async tile=>{
    if (++failedReads<=2) throw new Error('Provider unavailable');
    return archive.tile(tile);
  },inflate);
  assert.equal((await retry.chunk(bounds)).state,'failed');
  assert.equal((await retry.chunk(bounds)).state,'failed');
  assert.equal(failedReads,2,'Unavailable tiles share a cooldown');
  retry.retry();
  assert.equal((await retry.chunk(bounds)).state,'ready');

  let refused=0;
  const unavailable=new file.EarthVectorArchive(inflate,new AbortController().signal,async()=>{
    refused++;
    return new Response('',{status:429,headers:{'Retry-After':'60'}});
  });
  await assert.rejects(unavailable.tile(positions[0]));
  await assert.rejects(unavailable.tile(positions[0]),/retry deferred/);
  assert.equal(refused,1);
  const wholeFile=new file.EarthVectorArchive(inflate,new AbortController().signal,async()=>new Response(fixture));
  await assert.rejects(wholeFile.tile(positions[0]),/requested range/);
  console.log('PASS: sample MVT geometry, archive ranges, tile seams, date line, offline reuse, provider cooldown and retry');
} finally { await loader.close(); }

function buildArchive(positions) {
  const header=Buffer.alloc(66);
  header.write('versatiles_v02');
  header[14]=32;header[15]=2;header[16]=14;header[17]=14;
  const blocks=[], directory=Buffer.alloc(positions.length*33);
  let offset=header.length;
  for (const [i,position] of positions.entries()) {
    const tile=brotliCompressSync(makeTile(i===0?4096:0));
    const tileIndex=Buffer.alloc(12);
    tileIndex.writeUInt32BE(tile.length,8);
    const index=brotliCompressSync(tileIndex);
    const row=i*33;
    directory[row]=14;
    directory.writeUInt32BE(position.x>>8,row+1);
    directory.writeUInt32BE(position.y>>8,row+5);
    directory[row+9]=directory[row+11]=position.x&255;
    directory[row+10]=directory[row+12]=position.y&255;
    directory.writeBigUInt64BE(BigInt(offset),row+13);
    directory.writeBigUInt64BE(BigInt(tile.length),row+21);
    directory.writeUInt32BE(index.length,row+29);
    offset+=tile.length+index.length;
    blocks.push(tile,index);
  }
  const index=brotliCompressSync(directory);
  header.writeBigUInt64BE(BigInt(offset),50);
  header.writeBigUInt64BE(BigInt(index.length),58);
  return Buffer.concat([header,...blocks,index]);
}

function makeTile(boundary) {
  const tile=new PbfWriter();
  const zigzag=n=>n<0?-2*n-1:2*n;
  function line(x,y,dx,dy){return [9,zigzag(x),zigzag(y),10,zigzag(dx),zigzag(dy)];}
  function layer(name,features){
    tile.writeMessage(3,(_,out)=>{
      out.writeStringField(1,name);
      out.writeVarintField(5,4096);
      out.writeVarintField(15,2);
      let tag=0;
      for (const [id,type,geometry,properties] of features) {
        const indices=[];
        for (const [key,value] of Object.entries(properties)) {
          out.writeStringField(3,key);
          out.writeMessage(4,(entry,pbf)=>{
            if(typeof entry==='string')pbf.writeStringField(1,entry);
            else if(typeof entry==='boolean')pbf.writeBooleanField(7,entry);
            else pbf.writeVarintField(5,entry);
          },value);
          indices.push(tag,tag);tag++;
        }
        out.writeMessage(2,(_,feature)=>{
          feature.writeVarintField(1,id);
          feature.writePackedVarint(2,indices);
          feature.writeVarintField(3,type);
          feature.writePackedVarint(4,geometry);
        },null);
      }
    },null);
  }
  layer('buildings',[[91,3,[9,zigzag(boundary-10),4460,26,40,0,0,40,39,0,15],{height:18}]]);
  layer('streets',[[92,2,line(boundary-45,2220,90,0),{kind:'primary'}],
    [93,2,line(boundary-45,2270,90,0),{kind:'subway',rail:true,tunnel:true}]]);
  return tile.finish();
}
