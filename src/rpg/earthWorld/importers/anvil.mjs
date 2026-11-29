// Java Anvil 1.18+ selected section, read by file slices; never loads the whole .mca.
import {parseNbt,mapMinecraftBlock} from './schematic.mjs';
const MAX_BYTES=1024*1024;
export function anvilLocation(header,x,z,fileSize){
 if(!(header instanceof Uint8Array)||header.length<4096||!Number.isInteger(x)||!Number.isInteger(z)||x<0||x>31||z<0||z>31)throw Error('Invalid chunk');
 const at=(x+z*32)*4,sector=header[at]*65536+header[at+1]*256+header[at+2],count=header[at+3];
 if(sector<2||!count||sector*4096+count*4096>fileSize)throw Error('Missing or invalid chunk');
 return {offset:sector*4096,bytes:count*4096};
}
export function sectionToCells(chunk,y){
 if(!Number.isInteger(y)||y< -4||y>19||!Number.isInteger(chunk?.DataVersion)||chunk.DataVersion<2860||!Array.isArray(chunk.sections))throw Error('Requires Java 1.18+ chunk');
 const sec=chunk.sections.find(s=>s.Y===y),b=sec?.block_states,p=b?.palette;
 if(!Array.isArray(p)||p.length<1||p.length>4096)throw Error('Section missing');
 const bits=Math.max(4,Math.ceil(Math.log2(p.length))),per=Math.floor(64/bits),mask=(1n<<BigInt(bits))-1n;
 if(p.length>1&&(!Array.isArray(b.data)||b.data.length!==Math.ceil(4096/per)))throw Error('Invalid packed section');
 const cells=[],unsupported=new Set();
 for(let i=0;i<4096;i++){const n=p.length===1?0:Number((b.data[Math.floor(i/per)]>>BigInt(i%per*bits))&mask);if(n>=p.length)throw Error('Palette index');const state=p[n]?.Name;if(typeof state!=='string')throw Error('Invalid block name');if(['minecraft:air','minecraft:cave_air','minecraft:void_air'].includes(state))continue;const block=mapMinecraftBlock(state);if(!block){unsupported.add(state);continue;}cells.push({x:i%16,y:Math.floor(i/256),z:Math.floor(i/16)%16,block,rotation:0});}
 if(!cells.length)throw Error('No supported blocks');
 return {blueprint:{version:1,name:'Java chunk section',cells},unsupported:[...unsupported],nonAir:cells.length};
}
async function boundedBytes(stream){const reader=stream.getReader(),parts=[];let n=0;try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>MAX_BYTES)throw Error('Expanded chunk too large');parts.push(value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}const out=new Uint8Array(n);let a=0;for(const p of parts){out.set(p,a);a+=p.length;}return out;}
export async function readAnvilSection(file,x,z,y){
 if(file.size<8192)throw Error('Invalid region file');const header=new Uint8Array(await file.slice(0,4096).arrayBuffer());const loc=anvilLocation(header,x,z,file.size);const raw=new Uint8Array(await file.slice(loc.offset,loc.offset+5).arrayBuffer());const size=new DataView(raw.buffer).getUint32(0),mode=raw[4];if(size<2||size+4>loc.bytes||size>MAX_BYTES||![1,2,3].includes(mode))throw Error('Unsupported chunk compression');
 let stream=file.slice(loc.offset+5,loc.offset+4+size).stream();if(mode!==3)stream=stream.pipeThrough(new DecompressionStream(mode===1?'gzip':'deflate'));return sectionToCells(parseNbt(await boundedBytes(stream)),y);
}
