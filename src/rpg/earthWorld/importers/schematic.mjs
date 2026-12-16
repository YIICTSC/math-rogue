// Small Sponge v2/v3 .schem -> existing RPG blueprint. No entities, commands or NBT execution.
const LIMIT=1024*1024,MAX_NODES=20000;
export const ATLAS_IMPORT_AXIS=128,ATLAS_IMPORT_BLOCKS=60000,ATLAS_IMPORT_BYTES=8*LIMIT;
export function parseNbt(bytes,littleEndian=false,large=false){
 const byteLimit=large?ATLAS_IMPORT_BYTES:LIMIT;
 if(!(bytes instanceof Uint8Array)||bytes.length>byteLimit)throw Error('NBT size limit');
 const maxNodes=large?1200000:MAX_NODES;
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let i=0,nodes=0;
 const take=n=>{if(!Number.isSafeInteger(n)||n<0||i+n>bytes.length)throw Error('Truncated NBT');const a=i;i+=n;return a;};
 const u8=()=>view.getUint8(take(1)),u16=()=>view.getUint16(take(2),littleEndian),i32=()=>view.getInt32(take(4),littleEndian);
 const str=()=>{const n=u16(),a=take(n);return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(a,a+n));};
 const length=()=>{const n=i32();if(n<0||n>byteLimit)throw Error('Invalid NBT length');return n;};
 function payload(tag,depth){if(++nodes>maxNodes||depth>32)throw Error('NBT complexity limit');switch(tag){case 1:return view.getInt8(take(1));case 2:return view.getInt16(take(2),littleEndian);case 3:return i32();case 4:take(8);return null;case 5:return view.getFloat32(take(4),littleEndian);case 6:return view.getFloat64(take(8),littleEndian);case 7:{const n=length(),a=take(n);return bytes.slice(a,a+n);}case 8:return str();case 9:{const t=u8(),n=length();if(n>maxNodes||(!t&&n))throw Error('NBT list limit');return Array.from({length:n},()=>payload(t,depth+1));}case 10:{const out=Object.create(null);for(;;){const t=u8();if(t===0)return out;const k=str();if(Object.hasOwn(out,k))throw Error('Duplicate tag');out[k]=payload(t,depth+1);}}case 11:take(length()*4);return null;case 12:{const n=length();if(n>(large?524288:131072))throw Error('Long array limit');const a=take(n*8);return Array.from({length:n},(_,j)=>view.getBigUint64(a+j*8,littleEndian));}default:throw Error('Unknown NBT tag');}}
 if(u8()!==10)throw Error('Expected NBT compound');str();const root=payload(10,0);if(i!==bytes.length)throw Error('Trailing NBT data');return root;
}
const BLOCK_MAP={stone:'stone',cobblestone:'cobble',stone_bricks:'stonebrick',dirt:'dirt',sand:'sand',gravel:'gravel',bricks:'brick',oak_planks:'plank',birch_planks:'birchplank',acacia_planks:'acaciaplank',dark_oak_planks:'darkplank',oak_log:'wood',birch_log:'birchwood',acacia_log:'acaciawood',dark_oak_log:'darkwood',glass:'glass',obsidian:'obsidian',sandstone:'sandstone',granite:'granite',diorite:'diorite',andesite:'andesite',deepslate:'deepslate'};
export function schematicToBlueprint(root,name='Minecraft import',large=false){
 const raw=root?.Schematic??root;if(!raw||![2,3].includes(raw.Version))throw Error('Only Sponge schematic v2/v3 supported');const s=raw.Version===3?{...raw,Palette:raw.Blocks?.Palette,BlockData:raw.Blocks?.Data}:raw;
 const w=s.Width,h=s.Height,d=s.Length;if(![w,h,d].every(n=>Number.isInteger(n)&&n>=1&&n<=(large?ATLAS_IMPORT_AXIS:8)))throw Error('Structure axis limit');if(w*h*d>(large?2097152:512))throw Error('Structure volume limit');
 if(!s.Palette||typeof s.Palette!=='object'||!(s.BlockData instanceof Uint8Array))throw Error('Missing block data');
 const palette=new Map();for(const [state,id] of Object.entries(s.Palette)){if(!Number.isInteger(id)||id<0||id>4096||palette.has(id))throw Error('Invalid palette');palette.set(id,state);}
 let offset=0;const cells=[],unsupported=new Set();let count=0;
 for(let n=0;n<w*h*d;n++){let id=0,shift=0;for(;;){if(offset>=s.BlockData.length||shift>21)throw Error('Invalid block varint');const b=s.BlockData[offset++];id|=(b&127)<<shift;if(!(b&128))break;shift+=7;}const state=palette.get(id);if(!state)throw Error('Unknown palette ID');const m=/^minecraft:([a-z0-9_]+)$/.exec(state);if(m&&['air','cave_air','void_air'].includes(m[1]))continue;count++;if(count>(large?ATLAS_IMPORT_BLOCKS:48))throw Error('Structure non-air limit');const block=m&&Object.hasOwn(BLOCK_MAP,m[1])?BLOCK_MAP[m[1]]:null;if(!block){unsupported.add(state);continue;}cells.push({x:n%w,y:Math.floor(n/(w*d)),z:Math.floor(n/w)%d,block,rotation:0});}
 if(offset!==s.BlockData.length)throw Error('Unexpected block data');if(!cells.length)throw Error('No supported blocks');
 return {blueprint:{version:1,name:String(name).replace(/[\u0000-\u001f]/g,'').trim().slice(0,32)||'Minecraft import',cells},unsupported:[...unsupported],nonAir:count};
}

// Convert only bounded structures. Entity NBT, commands, inventory and secondary layers are never imported.
function structureCells(size,entries,name,large=false){
 if(!Array.isArray(size)||size.length!==3||!size.every(n=>Number.isInteger(n)&&n>=1&&n<=(large?ATLAS_IMPORT_AXIS:8))||size.reduce((a,b)=>a*b,1)>(large?262144:512))throw Error('Structure size limit');
 const cells=[],unsupported=new Set(),seen=new Set();let count=0;
 for(const {pos,state} of entries){if(!Array.isArray(pos)||pos.length!==3||!pos.every((n,i)=>Number.isInteger(n)&&n>=0&&n<size[i])||typeof state!=='string')throw Error('Invalid structure block');const key=pos.join(',');if(seen.has(key))throw Error('Duplicate position');seen.add(key);const m=/^minecraft:([a-z0-9_]+)$/.exec(state);if(m&&['air','cave_air','void_air','structure_void'].includes(m[1]))continue;if(++count>(large?ATLAS_IMPORT_BLOCKS:48))throw Error('Structure non-air limit');const block=m&&Object.hasOwn(BLOCK_MAP,m[1])?BLOCK_MAP[m[1]]:null;if(!block){unsupported.add(state);continue;}cells.push({x:pos[0],y:pos[1],z:pos[2],block,rotation:0});}
 if(!cells.length)throw Error('No supported blocks');return {blueprint:{version:1,name:String(name).replace(/[\u0000-\u001f]/g,'').trim().slice(0,32)||'Minecraft import',cells},unsupported:[...unsupported],nonAir:count};
}
export function javaStructureToBlueprint(s,name='Minecraft import',large=false){
 if(!Array.isArray(s?.size)||s.size.length!==3||!s.size.every(n=>Number.isInteger(n)&&n>=1&&n<=(large?ATLAS_IMPORT_AXIS:8))||s.size.reduce((a,b)=>a*b,1)>(large?262144:512)||!Array.isArray(s.blocks)||s.blocks.length>(large?262144:512))throw Error('Invalid Java structure');
 const palette=s.palette??s.palettes?.[0];if(!Array.isArray(palette)||palette.length>4096)throw Error('Invalid palette');
 const entries=s.blocks.map(b=>{if(!b||!Number.isInteger(b.state)||b.state<0||b.state>=palette.length)throw Error('Invalid palette index');const p=palette[b.state];return {pos:b.pos,state:typeof p?.Name==='string'&&p.Properties&&Object.keys(p.Properties).length&&!/^(minecraft:(?:oak|birch|acacia|dark_oak)_log)$/.test(p.Name)?p.Name+'[state]':p?.Name};});return structureCells(s.size,entries,name,large);
}
export function bedrockStructureToBlueprint(s,name='Minecraft import',large=false){
 const size=s?.size;if(s?.format_version!==1||!Array.isArray(size)||size.length!==3||!size.every(n=>Number.isInteger(n)&&n>=1&&n<=(large?ATLAS_IMPORT_AXIS:8))||size.reduce((a,b)=>a*b,1)>(large?262144:512))throw Error('Invalid Bedrock structure');const [w,h,d]=size,n=w*h*d,indices=s.structure?.block_indices,palette=s.structure?.palette?.default?.block_palette;
 if(!Array.isArray(indices)||indices.length!==2||!indices.every(a=>Array.isArray(a)&&a.length===n&&a.every(i=>Number.isInteger(i)&&i>=-1))||!Array.isArray(palette)||palette.length>4096||indices.some(a=>a.some(i=>i>=palette.length)))throw Error('Invalid Bedrock palette or layers');
 const entries=[];for(let i=0;i<n;i++){const id=indices[0][i];if(id===-1)continue;const p=palette[id];if(typeof p?.name!=='string')throw Error('Invalid block');entries.push({pos:[Math.floor(i/(h*d)),Math.floor(i/d)%h,i%d],state:p.name});}
 const result=structureCells(size,entries,name,large);if(indices[1].some(i=>i!==-1&&palette[i]?.name!=='minecraft:air'))result.unsupported.push('secondary layer');return result;
}

/** Litematica v4-v6, tight 64-bit packing. Signed region sizes extend from Position.
 * Normalize the complete bounding box; air never erases another region or the geographic world.
 * Entities, tile entities, commands, ticks and inventory are ignored. */
export function litematicToBlueprint(root,name='Minecraft import',large=false){
 const maxAxis=large?ATLAS_IMPORT_AXIS:8,maxVolume=large?2097152:512,maxBlocks=large?ATLAS_IMPORT_BLOCKS:48;
 if(!root||![4,5,6].includes(root.Version)||!root.Regions||typeof root.Regions!=='object'||Array.isArray(root.Regions))throw Error('Unsupported Litematic format');
 const regions=Object.values(root.Regions);
 if(!regions.length||regions.length>64)throw Error('Litematic region limit');
 const axes=['x','y','z'],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],parts=[];
 let volume=0;
 for(const r of regions){
  const pos=axes.map(a=>r?.Position?.[a]),signed=axes.map(a=>r?.Size?.[a]);
  if(!pos.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=30000000)||!signed.every(n=>Number.isInteger(n)&&n!==0&&Math.abs(n)<=maxAxis))throw Error('Invalid Litematic bounds');
  const size=signed.map(Math.abs),start=pos.map((n,i)=>n+Math.min(0,signed[i]+1)),count=size.reduce((a,b)=>a*b,1);
  // Positive dimensions start exactly at Position; negative ones start at Position+Size+1.
  for(let i=0;i<3;i++){min[i]=Math.min(min[i],start[i]);max[i]=Math.max(max[i],start[i]+size[i]-1);}
  if((volume+=count)>maxVolume)throw Error('Litematic volume limit');
  const palette=r.BlockStatePalette,data=r.BlockStates;
  if(!Array.isArray(palette)||!palette.length||palette.length>4096||palette.some(v=>typeof v?.Name!=='string'||v.Name.length>256))throw Error('Invalid Litematic palette');
  const bits=Math.max(2,Math.ceil(Math.log2(palette.length)));
  if(!Array.isArray(data)||data.length!==Math.ceil(count*bits/64)||data.some(v=>typeof v!=='bigint'||v<0n||v>0xffffffffffffffffn))throw Error('Invalid Litematic packed data');
  parts.push({size,start,count,palette,data,bits});
 }
 if(max.some((n,i)=>n-min[i]+1>maxAxis))throw Error('Litematic combined bounds limit');
 const cells=[],unsupported=new Set(),seen=new Set();let nonAir=0;
 for(const {size:[w,h,d],start,count,palette,data,bits} of parts){
  const mask=(1n<<BigInt(bits))-1n;
  for(let i=0;i<count;i++){
   const bit=i*bits,word=Math.floor(bit/64),shift=bit%64;
   let value=data[word]>>BigInt(shift);
   if(shift+bits>64)value|=data[word+1]<<BigInt(64-shift);
   const entry=palette[Number(value&mask)];
   if(!entry)throw Error('Litematic palette index');
   const state=entry.Name;
   if(['minecraft:air','minecraft:cave_air','minecraft:void_air','minecraft:structure_void'].includes(state))continue;
   if(++nonAir>maxBlocks)throw Error('Litematic non-air limit');
   const x=start[0]-min[0]+i%w,y=start[1]-min[1]+Math.floor(i/(w*d)),z=start[2]-min[2]+Math.floor(i/w)%d;
   const key=[x,y,z].join(',');
   if(seen.has(key))throw Error('Overlapping non-air Litematic regions');
   seen.add(key);
   const block=mapMinecraftBlock(state);
   if(!block){unsupported.add(state);continue;}
   cells.push({x,y,z,block,rotation:0});
  }
 }
 if(!cells.length)throw Error('No supported blocks');
 return {blueprint:{version:1,name:String(name).replace(/[\u0000-\u001f]/g,'').trim().slice(0,32)||'Minecraft import',cells},unsupported:[...unsupported],nonAir};
}

export async function readSchematic(file,large=false){
 const byteLimit=large?ATLAS_IMPORT_BYTES:LIMIT;
 if(file.size>byteLimit)throw Error('Compressed file too large');const head=new Uint8Array(await file.slice(0,2).arrayBuffer());let stream=file.stream();if(head[0]===31&&head[1]===139)stream=stream.pipeThrough(new DecompressionStream('gzip'));const reader=stream.getReader(),chunks=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>byteLimit)throw Error('Expanded NBT too large');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}const data=new Uint8Array(size);let at=0;for(const part of chunks){data.set(part,at);at+=part.length;}const bedrock=/\.mcstructure$/i.test(file.name),java=/\.nbt$/i.test(file.name),litematic=/\.litematic$/i.test(file.name);const parsed=parseNbt(data,bedrock,large),name=file.name.replace(/\.(?:schem|nbt|mcstructure|litematic)$/i,'');return bedrock?bedrockStructureToBlueprint(parsed,name,large):java?javaStructureToBlueprint(parsed,name,large):litematic?litematicToBlueprint(parsed,name,large):schematicToBlueprint(parsed,name,large);
}

export function mapMinecraftBlock(name){return typeof name==='string'&&name.startsWith('minecraft:')&&Object.hasOwn(BLOCK_MAP,name.slice(10))?BLOCK_MAP[name.slice(10)]:null;}
