// Small Sponge v2/v3 .schem -> existing RPG blueprint. No entities, commands or NBT execution.
const LIMIT=1024*1024,MAX_NODES=20000;
export function parseNbt(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>LIMIT)throw Error('NBT size limit');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let i=0,nodes=0;
 const take=n=>{if(!Number.isSafeInteger(n)||n<0||i+n>bytes.length)throw Error('Truncated NBT');const a=i;i+=n;return a;};
 const u8=()=>view.getUint8(take(1)),u16=()=>view.getUint16(take(2)),i32=()=>view.getInt32(take(4));
 const str=()=>{const n=u16(),a=take(n);return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(a,a+n));};
 const length=()=>{const n=i32();if(n<0||n>LIMIT)throw Error('Invalid NBT length');return n;};
 function payload(tag,depth){if(++nodes>MAX_NODES||depth>32)throw Error('NBT complexity limit');switch(tag){case 1:return view.getInt8(take(1));case 2:return view.getInt16(take(2));case 3:return i32();case 4:take(8);return null;case 5:return view.getFloat32(take(4));case 6:return view.getFloat64(take(8));case 7:{const n=length(),a=take(n);return bytes.slice(a,a+n);}case 8:return str();case 9:{const t=u8(),n=length();if(n>MAX_NODES||(!t&&n))throw Error('NBT list limit');return Array.from({length:n},()=>payload(t,depth+1));}case 10:{const out=Object.create(null);for(;;){const t=u8();if(t===0)return out;const k=str();if(Object.hasOwn(out,k))throw Error('Duplicate tag');out[k]=payload(t,depth+1);}}case 11:take(length()*4);return null;case 12:take(length()*8);return null;default:throw Error('Unknown NBT tag');}}
 if(u8()!==10)throw Error('Expected NBT compound');str();const root=payload(10,0);if(i!==bytes.length)throw Error('Trailing NBT data');return root;
}
const BLOCK_MAP={stone:'stone',cobblestone:'cobble',stone_bricks:'stonebrick',dirt:'dirt',sand:'sand',gravel:'gravel',bricks:'brick',oak_planks:'plank',birch_planks:'birchplank',acacia_planks:'acaciaplank',dark_oak_planks:'darkplank',oak_log:'wood',birch_log:'birchwood',acacia_log:'acaciawood',dark_oak_log:'darkwood',glass:'glass',obsidian:'obsidian',sandstone:'sandstone',granite:'granite',diorite:'diorite',andesite:'andesite',deepslate:'deepslate'};
export function schematicToBlueprint(root,name='Minecraft import'){
 const raw=root?.Schematic??root;if(!raw||![2,3].includes(raw.Version))throw Error('Only Sponge schematic v2/v3 supported');const s=raw.Version===3?{...raw,Palette:raw.Blocks?.Palette,BlockData:raw.Blocks?.Data}:raw;
 const w=s.Width,h=s.Height,d=s.Length;if(![w,h,d].every(n=>Number.isInteger(n)&&n>=1&&n<=8))throw Error('Each axis must be 1–8 blocks');
 if(!s.Palette||typeof s.Palette!=='object'||!(s.BlockData instanceof Uint8Array))throw Error('Missing block data');
 const palette=new Map();for(const [state,id] of Object.entries(s.Palette)){if(!Number.isInteger(id)||id<0||id>4096||palette.has(id))throw Error('Invalid palette');palette.set(id,state);}
 let offset=0;const cells=[],unsupported=new Set();let count=0;
 for(let n=0;n<w*h*d;n++){let id=0,shift=0;for(;;){if(offset>=s.BlockData.length||shift>21)throw Error('Invalid block varint');const b=s.BlockData[offset++];id|=(b&127)<<shift;if(!(b&128))break;shift+=7;}const state=palette.get(id);if(!state)throw Error('Unknown palette ID');const m=/^minecraft:([a-z0-9_]+)$/.exec(state);if(m&&['air','cave_air','void_air'].includes(m[1]))continue;count++;if(count>48)throw Error('Blueprint limit: 48 non-air blocks');const block=m&&Object.hasOwn(BLOCK_MAP,m[1])?BLOCK_MAP[m[1]]:null;if(!block){unsupported.add(state);continue;}cells.push({x:n%w,y:Math.floor(n/(w*d)),z:Math.floor(n/w)%d,block,rotation:0});}
 if(offset!==s.BlockData.length)throw Error('Unexpected block data');if(!cells.length)throw Error('No supported blocks');
 return {blueprint:{version:1,name:String(name).replace(/[\u0000-\u001f]/g,'').trim().slice(0,32)||'Minecraft import',cells},unsupported:[...unsupported],nonAir:count};
}
export async function readSchematic(file){
 if(file.size>LIMIT)throw Error('Compressed file too large');const head=new Uint8Array(await file.slice(0,2).arrayBuffer());let stream=file.stream();if(head[0]===31&&head[1]===139)stream=stream.pipeThrough(new DecompressionStream('gzip'));const reader=stream.getReader(),chunks=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>LIMIT)throw Error('Expanded NBT too large');chunks.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}const data=new Uint8Array(size);let at=0;for(const part of chunks){data.set(part,at);at+=part.length;}return schematicToBlueprint(parseNbt(data),file.name.replace(/\.schem$/i,''));
}
