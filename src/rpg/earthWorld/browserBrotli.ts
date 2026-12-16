import {readBoundedBytes} from './rasterAtlas';
import type {DecodeBrotli} from './vectorArchive';

const initDecoder=async()=>{
  const [module,asset]=await Promise.all([import('brotli-dec-wasm/web'),import('brotli-dec-wasm/web/bg.wasm?url')]);
  await module.default({module_or_path:asset.default});
  return module;
};
let decoder:ReturnType<typeof initDecoder>|undefined;

export const decodeBrowserBrotli:DecodeBrotli=async(bytes,limit)=>{
  let native:DecompressionStream|undefined;
  try {native=new DecompressionStream('brotli' as CompressionFormat);}
  catch { /* Older WebViews use the bundled decoder. */ }
  if (native) return readBoundedBytes(new Blob([bytes]).stream().pipeThrough(native),limit);
  decoder??=initDecoder().catch(error=>{decoder=undefined;throw error;});
  const module=await decoder;
  const stream=new module.BrotliDecStream();
  try {
    const result=stream.dec(bytes,limit+1);
    try {
      if (result.code!==module.BrotliStreamResultCode.ResultSuccess||result.input_offset!==bytes.length||result.buf.length>limit) {
        throw new Error('Invalid or oversized Earth Brotli payload');
      }
      return new Uint8Array(result.buf);
    } finally {result.free();}
  } finally {stream.free();}
};
