import {assetUrl} from '../../../utils/assetPaths';
import {CROP_TYPES,type CropKind} from './crops';
// 4 column types, 3 growth rows, transparent artwork.
export const CROP_ATLAS=assetUrl('sprites/frontier-quarter/codex/webp/codex/cx-000008.webp');
export function CropStageArt({kind,stage,x=0,y=0,size=54}:{kind:CropKind;stage:0|1|2;x?:number;y?:number;size?:number}){
 const rowStart=[0,345,660][stage],rowHeight=[345,315,426][stage];
 return <svg x={x} y={y} width={size} height={size} viewBox={(CROP_TYPES.indexOf(kind)*362)+' '+rowStart+' 362 '+rowHeight} overflow="hidden" aria-hidden="true" style={{flex:'0 0 auto'}}>
  <image href={CROP_ATLAS} width={1448} height={1086} preserveAspectRatio="none"/>
 </svg>;
}
export function CropStageMarker({kind,stage,height}:{kind:CropKind;stage:0|1|2;height:number}){
 return <g data-crop-marker={kind} data-crop-stage={stage} transform={'translate(16 '+(-height-45)+')'} pointerEvents="none">
  <circle r="22" fill="#253b2f" stroke="#e6df99" strokeWidth="1.2" opacity=".94"/>
  <CropStageArt kind={kind} stage={stage} x={-21} y={-21} size={42}/>
  {stage===2&&<circle cx="15" cy="-15" r="4" fill="#f8d687"/>}
 </g>;
}
