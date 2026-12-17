// A native-media compatibility path for short synthesized cues. Bake the SFX
// level into the waveform: mobile WebKit can ignore HTMLMediaElement.volume.
export function createShortPcmWave(samples:Float32Array,rate:number,level:number):ArrayBuffer{
 const out=new ArrayBuffer(44+samples.length*2)
 const view=new DataView(out)
 const tag=(offset:number,name:string)=>{for(let i=0;i<name.length;i++)view.setUint8(offset+i,name.charCodeAt(i))}
 tag(0,'RIFF');view.setUint32(4,out.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ')
 view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true)
 view.setUint32(24,rate,true);view.setUint32(28,rate*2,true)
 view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,samples.length*2,true)
 const gain=Number.isFinite(level)?Math.max(0,Math.min(1,level)):0
 for(let i=0;i<samples.length;i++){
  const value=samples[i]*gain
  const clipped=Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0
  view.setInt16(44+i*2,Math.round(clipped*(clipped<0?32768:32767)),true)
 }
 return out
}
