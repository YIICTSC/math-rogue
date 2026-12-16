#!/usr/bin/env node
/** Real-data, read-only Earth expressway smoke audit. Not a full census of Japan.
 *  node scripts/audit-rpg-earth-expressways.mjs tomisato
 *  node scripts/audit-rpg-earth-expressways.mjs --all
 *  Route names: https://www.mlit.go.jp/road/sign/numbering/list/
 *  Coordinate pins are interchange centres, snapped to the game’s source geometry.
 *  E51 reference: https://www.e-nexco.co.jp/news/cms_assets/news/2022/08/22/42.pdf#page=2
 */
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {brotliDecompressSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {stat,readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const builtInRoutes = [
  ['tomisato', 'E51 富里IC → 東京方面', 35.7438, 140.3113, 720, -1],
  ['hokkaido', 'E5 札幌南IC', 43.0149, 141.4643, 180, 0],
  ['tohoku', 'E4 古川IC', 38.5907, 140.9316, 180, 0],
  ['chubu', 'E1 一宮JCT', 35.2836, 136.7737, 180, 0],
  ['kinki', 'E2/E2A 神戸JCT', 34.8498, 135.2226, 180, 0],
  ['chugoku', 'E2 広島JCT', 34.4492, 132.4124, 180, 0],
  ['shikoku', 'E11 善通寺IC', 34.2425, 133.7862, 180, 0],
  ['kyushu', 'E3 太宰府IC', 33.5306, 130.4971, 180, 0],
  ['okinawa', 'E58 北中城IC', 26.2904, 127.7886, 180, 0],
];
const args=process.argv.slice(2);
if(args.includes('--help')){
  console.log([
    'Usage: node scripts/audit-rpg-earth-expressways.mjs [route IDs | --all | --self-test]',
    'Default: tomisato. Built-ins: '+builtInRoutes.map(([id])=>id).join(', '),
    'Use --anchors=routes.json to replace built-ins with a JSON array of 1–64 records:',
    '  {id, label, lat, lon, metres: 25..900 (multiple of 5), westbound?: boolean}',
    'Without route IDs, a supplied manifest runs its first record only; use --all for its full batch.',
    'Optional --trace outputs centerline cuts and chosen cells with world/geographic coordinates.',
    'Use --record=DIR for bounded public map-response snapshots; --replay=DIR never fetches the network.',
    'Use the same complete recorded responses for controlled baseline/candidate comparison.',
    'Uses production map sources with a fixed request budget. Provider failures are inconclusive, not a pass.',
    'Metrics apply to sampled mapped corridors, not every roadway in a region.',
  ].join('\n'));
  process.exit(0);
}
const manifests=args.filter(arg=>arg.startsWith('--anchors='));
if(manifests.length>1) throw new Error('Specify at most one anchor manifest');
const routes=manifests.length?await readAnchors(manifests[0].slice(10)):builtInRoutes;
const modes=args.filter(arg=>arg.startsWith('--record=')||arg.startsWith('--replay='));
if(modes.length>1||modes.some(arg=>!arg.split('=').slice(1).join('='))) throw Error('Specify one snapshot mode with a directory');
const snapshot=modes.length?{replay:modes[0].startsWith('--replay='),dir:modes[0].slice(9)}:undefined;
const showTrace=args.includes('--trace');
const names=args.filter(arg=>arg!=='--trace'&&!/^(--anchors|--record|--replay)=/.test(arg));
if (names.some(name=>name!=='--all'&&name!=='--self-test'&&!routes.some(([id])=>id===name))) {
  console.error('Use --help or choose: '+routes.map(([id])=>id).join(', '));
  process.exit(2);
}
const requested=routes.filter(([id],index)=>names.includes('--all')||names.includes(id)||(!names.length&&index===0));
async function readAnchors(path){
  if((await stat(path)).size>64*1024) throw new Error('Anchor manifest over 64 KiB');
  const records=JSON.parse(await readFile(path,'utf8'));
  if(!Array.isArray(records)||!records.length||records.length>64) throw new Error('Expected 1–64 anchor records');
  const ids=new Set();
  return records.map((record)=>{
    const {id,label,lat,lon,metres,westbound=false}=record??{};
    if(typeof id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(id)||ids.has(id)||
       typeof label!=='string'||!label.trim()||label.length>80||!Number.isFinite(lat)||!Number.isFinite(lon)||
       lat<23||lat>47||lon<122||lon>154||!Number.isInteger(metres)||metres<25||metres>900||metres%5||
       typeof westbound!=='boolean') throw new Error('Invalid or duplicate audit anchor '+String(id));
    ids.add(id);
    return [id,label,lat,lon,metres,westbound?-1:0];
  });
}
const root=fileURLToPath(new URL('..',import.meta.url));
const {outputFiles}=await build({
  stdin:{resolveDir:root,loader:'ts',contents:[
    'atlas','atlasChunk','atlasStream','atlasRuntime','atlasWorld','rasterAtlas',
    'vectorAtlas','vectorArchive','vectorTiles','roadDriving','roadConnectivity',
    'expresswayGrades',
  ].map(name=>'export * from "./src/rpg/earthWorld/'+name+'";').join('\n')},
  define:{'import.meta.env':JSON.stringify({BASE_URL:'/',DEV:false,PROD:true,MODE:'production',SSR:true})},
  bundle:true,platform:'node',format:'esm',write:false,
});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64')).catch(error=>{console.error('Audit bootstrap: '+error.message);process.exit(2);});
const publicBase='https://yiictsc.github.io/math-rogue/';
const decompress=async(bytes,limit)=>new Uint8Array(brotliDecompressSync(bytes,{maxOutputLength:limit}));
async function run(){
  const stop=new AbortController();
  // Limit the opt-in audit to the same public range assets the game reads. Never retry
  // a complete 60+ GiB archive or fall back to hammering the live Overpass API.
  let requests=0,savedBytes=0;
  const captured=new Map();
  if(snapshot&&!snapshot.replay) await mkdir(snapshot.dir,{recursive:true});
  const transportErrors=new Map();
  const note=(key)=>transportErrors.set(key,(transportErrors.get(key)??0)+1);
  const limitedFetch=async(url,options)=>{
    if (++requests>360) throw new Error('Audit request budget exceeded');
    const host=new URL(url).hostname;
    try {
      if(!snapshot) return await request(url,options);
      const file=join(snapshot.dir,hash(String(url)+'\n'+(new Headers(options?.headers).get('range')??''))+'.json');
      if(!captured.has(file)) captured.set(file,(async()=>{
        if(snapshot.replay){
          try {
            if((await stat(file)).size>12*1024*1024) throw Error('Snapshot exceeds response limit');
            const payload=JSON.parse(await readFile(file,'utf8'));
            const bytes=Buffer.from(payload.body,'base64');
            if(hash(bytes)!==payload.sha256||bytes.length>8*1024*1024) throw Error('Snapshot digest mismatch');
            return {...payload,bytes};
          } catch(error) {throw Error('Missing or invalid snapshot from '+host+': '+error.message);}
        }
        const response=await request(url,options);
        const bytes=Buffer.from(response.body?await m.readBoundedBytes(response.body,8*1024*1024):[]);
        savedBytes+=bytes.length;
        if(savedBytes>48*1024*1024) throw Error('Total audit snapshot limit exceeded');
        const headers=Object.fromEntries(['content-range','content-type','retry-after']
          .flatMap(key=>response.headers.has(key)?[[key,response.headers.get(key)]]:[]));
        const payload={status:response.status,headers,sha256:hash(bytes),body:bytes.toString('base64')};
        await writeFile(file,JSON.stringify(payload)+'\n',{flag:'wx'});
        return {...payload,bytes};
      })());
      const capturedResponse=await captured.get(file);
      return new Response(capturedResponse.status===204||capturedResponse.status===304?null:capturedResponse.bytes,
        {status:capturedResponse.status,headers:capturedResponse.headers});
    } catch(error) { note(host+' '+error.name);throw error; }
  };
  const request=async(url,options)=>{
      const host=new URL(url).hostname;
      const response=await fetch(url,{...options,signal:AbortSignal.any([options?.signal??stop.signal,AbortSignal.timeout(15000)])});
      if(!response.ok&&response.status!==404) note(host+' HTTP '+response.status);
      return response;
  };
  const archive=new m.EarthVectorArchive(decompress,stop.signal,limitedFetch);
  const raster=new m.EarthRasterSource(stop.signal,false,undefined,limitedFetch);
  const decoded=new Map(),assets=new Map();
  const tile=(at)=>{
    const key=at.x+','+at.y;
    if (!decoded.has(key)) decoded.set(key,archive.tile(at));
    return decoded.get(key);
  };
  const asset=(path,max)=>{
    if(!assets.has(path)) assets.set(path,(async()=>{
      const response=await limitedFetch(new URL(path,publicBase));
      if(!response.ok||!response.body) throw new Error('Local vector pack HTTP '+response.status);
      return m.readBoundedBytes(response.body,max);
    })());
    return assets.get(path);
  };
  for(const [id,label,lat,lon,length,west] of requested) {
    try {
      const project=m.makeEarthProject(label,{lat,lon},4000);
      const tiles=new m.EarthVectorTiles(project,tile,decompress);
      const vectors=new m.EarthVectorSource(project,asset,undefined,false,undefined,tiles);
      const data=new m.EarthDataset(project,raster,vectors,stop.signal);
      const chunks=new m.EarthChunks(project);
      const world=m.createEarthWorld(project,undefined,10_000);
      m.attachEarthChunks(world,chunks);
      // Select the line in the archived nationwide geometry, then check the *normal*
      // dataset load for each chunk (including regional pack preference/halo).
      const vector=await tiles.chunk([-length-150,-length-150,west?150:length+150,length+150]);
      if(vector.state!=='ready') throw unavailable('Nationwide vector tiles are '+vector.state);
      const main=vector.features.filter(s=>s.type==='line'&&m.earthExpresswayMain(s));
      const path=trace(main,length,west);
      if(!path) throw unavailable('No continuous mapped expressway found from the audit pin; refine the pin or inspect the tile');
      const used=new Set();
      const chunksToLoad=[];
      for(const p of path) for(const dx of [-8,0,8]) for(const dz of [-8,0,8]){
        const {cx,cz}=m.earthChunkAt(p.x+dx,p.z+dz), key=cx+','+cz;
        if (!used.has(key)) {used.add(key);chunksToLoad.push([cx,cz]);}
      }
      let missing=0;
      for(let i=0;i<chunksToLoad.length;i+=3) await Promise.all(chunksToLoad.slice(i,i+3).map(async([cx,cz])=>{
        const c=await data.load(cx,cz,stop.signal);
        chunks.put(c);
        if(c.status!=='ready'||!c.sources.some(Boolean)) missing++;
      }));
      if(missing) throw unavailable(missing+' road-corridor chunks lack mapped vectors or terrain');
      const lookup=(x,z)=>chunks.column(x,z);
      const frontier=(sample,y)=>validNear(sample,y,lookup,world,m);
      let candidates=frontier(path[0]);
      let furthest=0,firstFailure;
      const cutLinks=[new Map()];
      if(!candidates.length) firstFailure={reason:'No usable road at start',point:path[0]};
      for(let i=1;candidates.length&&i<path.length;i++){
        const origins=new Map();
        const reached=nextCut(candidates,path[i-1],path[i],lookup,world,m,origins);
        if (!reached.length) {firstFailure={reason:'No legal car path between cuts',point:path[i]};break;}
        candidates=reached;furthest=i;cutLinks.push(origins);
      }
      // Backtrack one proven legal path across cuts. Do not sample independent
      // cells that can alternate between two vertically separated carriageways.
      const selected=new Array(furthest+1);
      let selectedCell=candidates[0];
      for(let i=furthest;i>=0&&selectedCell;i--){
        selected[i]=selectedCell;
        selectedCell=cutLinks[i].get(key(selectedCell));
      }
      const rates=selected.slice(4).map((cell,i)=>Math.abs(cell.y-selected[i].y));
      const itinerary=showTrace?path.slice(0,furthest+(firstFailure?2:1)).map((p,i)=>({...p,geo:m.earthGeo(project,p),cell:selected[i]})):undefined;
      const result={id,label,vectorVersion:project.vectorVersion,rasterVersion:project.dataVersion,
        status:firstFailure?'no-car-path':'car-pass',snapshot:snapshot?(snapshot.replay?'replay':'record'):'live',chunks:used.size,metres:Math.round(path.at(-1).s),
        traversed:Math.round(path[furthest].s),
        start:m.earthGeo(project,path[0]),end:m.earthGeo(project,path.at(-1)),
        maxVerticalChangePerApprox20m:rates.length?Math.max(...rates):null,
        ...(showTrace&&{origin:{lat,lon},itinerary}),
        ...(firstFailure&&{reason:firstFailure.reason,location:m.earthGeo(project,firstFailure.point),
          cell:failureDetails(firstFailure.point,lookup)}),
      };
      console.log(JSON.stringify(result));
      if(firstFailure) process.exitCode=1;
    } catch (error) {
      console.log(JSON.stringify({id,label,status:error.dataUnavailable?'data-unavailable':'audit-error',reason:error.message}));
      process.exitCode=1;
    }
  }
  console.error('Audit provider requests: '+requests+'; compressed vector bytes: '+archive.bytes);
  if(transportErrors.size) console.error(JSON.stringify(Object.fromEntries(transportErrors)));

  stop.abort();
}

function hash(value){return createHash('sha256').update(value).digest('hex');}
function unavailable(message){return Object.assign(new Error(message),{dataUnavailable:true});}
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function trace(lines,length,west){
  const ranked=lines.map(line=>{
    const {a,b}=line,dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,-(a.x*dx+a.z*dz)/(dx*dx+dz*dz)));
    const p={x:a.x+t*dx,z:a.z+t*dz};
    return {line,p,dist:Math.hypot(p.x,p.z)};
  }).filter(v=>v.dist<=100).sort((a,b)=>a.dist-b.dist);
  for(const {line,p} of ranked.slice(0,12)) {
    const directions=[line.a,line.b].filter(end=>!west||west*(end.x-p.x)>.01);
    let best;
    for(const end of directions){
      const first={...p,s:0}, points=[first];
      let at=p,to=end,visited=new Set([line]),distance=0,target=5;
      while(distance<length){
        const span=d(at,to);
        while(span>0&&target<=distance+span&&target<=length){
          const q=(target-distance)/span;
          points.push({x:at.x+q*(to.x-at.x),z:at.z+q*(to.z-at.z),s:target});
          target+=5;
        }
        if(distance+span>=length) break;
        if(span<.01) break;
        const candidates=[];
        for(const next of lines){
          if(visited.has(next)) continue;
          for(const [a,b] of [[next.a,next.b],[next.b,next.a]]){
            const gap=d(a,to), nextSpan=d(a,b);
            if(gap>1.7||nextSpan<.1)continue;
            const turn=((to.x-at.x)*(b.x-a.x)+(to.z-at.z)*(b.z-a.z))/(span*nextSpan);
            if (turn>.35) candidates.push({next,b,score:turn-gap*.2});
          }
        }
        candidates.sort((a,b)=>b.score-a.score);
        if(!candidates.length) break;
        distance+=span;at=to;to=candidates[0].b;visited.add(candidates[0].next);
      }
      if(!best||points.length>best.length) best=points;
      if(best.at(-1).s>=length) return best;
    }
  }
}
function failureDetails(p,lookup){
  const x=Math.floor(p.x),z=Math.floor(p.z),row=lookup(x,z);
  if(!row) return {x,z,loaded:false};
  const {chunk:c,index:i}=row;
  return {x,z,cx:c.cx,cz:c.cz,ground:c.heights[i],deck:c.deck[i],lower:c.roadBelow?.[i]??null,
    cover:c.cover[i],water:c.water[i],building:c.building[i],track:c.track[i]};
}
const cardinal=[[1,0],[-1,0],[0,1],[0,-1]];
const key=(p)=>p.x+','+p.y+','+p.z;
function validNear(p,y,lookup,world,m){
  const rows=[];
  const x0=Math.floor(p.x),z0=Math.floor(p.z);
  for(let x=x0-2;x<=x0+2;x++)for(let z=z0-2;z<=z0+2;z++){
    if(d(p,{x:x+.5,z:z+.5})>2.2)continue;
    const col=lookup(x,z);
    if(!col) continue;
    const {chunk:c,index:i}=col;
    const heights=y===undefined?new Set([c.deck[i],c.roadBelow?.[i]]):[y];
    for(const hint of heights){
      if(hint===undefined||hint===m.MISSING_HEIGHT)continue;
      const road=m.earthRoadCell(x,z,lookup,hint);
      const point=road&&m.earthRoadParkingPoint(world,{x:x+.5,y:road.y,z:z+.5});
      if(point&&!rows.some(row=>key(row)===key(point))) rows.push(point);
    }
  }
  return rows;
}
function nextCut(start,a,b,lookup,world,m,origins=new Map()){
  // Keep car traversal on a narrow swath around the same mapped centreline.
  // Never allow a parallel carriageway or side road elsewhere to hide a crack.
  const corridor=(p)=>{
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
    return d(p,{x:a.x+t*dx,z:a.z+t*dz})<=3.4;
  };
  const visited=new Set(start.map(key)), q=[...start], reached=[];
  for(const p of start) origins.set(key(p),p);
  for(let i=0;i<q.length;i++){
    const point=q[i];
    if(d(point,b)<=2.2) reached.push(point);
    for(const [dx,dz] of cardinal){
      if(!corridor({x:point.x+dx,z:point.z+dz})) continue;
      const result=m.earthRoadDriveStep(world,point,dx,dz);
      if(!result.ok||visited.has(key(result.point))) continue;
      visited.add(key(result.point));q.push(result.point);
      origins.set(key(result.point),origins.get(key(point)));
    }
  }
  return reached.sort((p,q)=>d(p,b)-d(q,b));
}

async function selfTest(){
  const project=m.makeEarthProject('Synthetic audit harness',{lat:35.7438,lon:140.3113});
  const chunks=new m.EarthChunks(project);
  const world=m.createEarthWorld(project,undefined,10_000);
  m.attachEarthChunks(world,chunks);
  const line=(a,b)=>({type:'line',kind:'road',id:1,a,b,bounds:[Math.min(a.x,b.x),a.z,Math.max(a.x,b.x),a.z],tags:{highway:'motorway'}});
  const features=[line({x:-50,z:.5},{x:-16,z:.5}),line({x:-16,z:.5},{x:20,z:.5})];
  const traced=trace(features,35,-1);
  assert.equal(traced.at(-1).s,35);
  assert.equal(traced.at(-1).x,-35);
  const lookup=(x,z)=>chunks.column(x,z);
  const source={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  for(let x=-3;x<=0;x++)for(let z=-1;z<=0;z++)chunks.put(await m.generateEarthChunk(project,x,z,source,features,'ready',async()=>42));
  const drive=()=>{
    let points=validNear(traced[0],undefined,lookup,world,m);
    assert.ok(points.length);
    for(let i=1;i<traced.length&&points.length;i++) points=nextCut(points,traced[i-1],traced[i],lookup,world,m);
    return points.length>0;
  };
  assert.ok(drive(),'A solid motorway follows the westbound line across negative chunk boundaries');
  // Seed both bridge decks at the first cut. The upper transverse deck has no
  // exit to the next cut, whereas the hidden carriageway is continuous at y=42.
  const stacking=[];
  for(let x=-2;x<=3;x++)for(let z=-6;z<=6;z++){
    const at=lookup(x,z), {chunk:c,index:i}=at;
    if(c.deck[i]!==42)continue;
    c.roadBelow??=new Int16Array(256).fill(m.MISSING_HEIGHT);
    c.roadBelow[i]=42;c.deck[i]=50;
    stacking.push(at);
  }
  assert.ok(validNear(traced[0],undefined,lookup,world,m).some(p=>p.y===50),'Upper deck seed exists');
  assert.ok(validNear(traced[0],undefined,lookup,world,m).some(p=>p.y===42),'Lower deck seed exists');
  assert.ok(drive(),'The checker follows the continuous lower deck rather than falsely failing on a perpendicular high deck');
  for(const {chunk:c,index:i} of stacking){c.deck[i]=42;c.roadBelow[i]=m.MISSING_HEIGHT;}
  // Remove a complete column of supporting blocks; an adjacent unmapped route cannot mask it.
  for(let z=-6;z<=6;z++) {
    const at=lookup(-16,z);
    const y=at.chunk.deck[at.index];
    if(y!==m.MISSING_HEIGHT) world.voxels.edits['-16,'+(y-1)+','+z]=null;
  }
  assert.equal(drive(),false,'Audit detects a one-block-wide discontinuity across the entire carriageway');
  assert.equal(trace(features,55,-1),undefined,'Missing source road geometry is not a pass');
  console.log('PASS: audit harness detects westbound cross-chunk drive, missing support, stacked start decks, and incomplete vector geometry');
}

if(names.includes('--self-test')) await selfTest();
else await run();
