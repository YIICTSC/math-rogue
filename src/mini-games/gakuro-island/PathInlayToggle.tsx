import {useEffect,useRef} from 'react';
import {designSize} from './islandDesignCanvasData';
import {pathInlayCanvas} from './islandPathInlayCanvas';

type Props={pixels?:string;enabled:boolean;onChange:()=>void;lang:0|1|2;blocked?:boolean};

export function PathInlayToggle({pixels,enabled,onChange,lang,blocked=false}:Props){
 const canvas=useRef<HTMLCanvasElement|null>(null);
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 useEffect(()=>{
  if(!pixels||!canvas.current)return;
  const source=pathInlayCanvas(pixels),ctx=canvas.current.getContext('2d');
  if(!source||!ctx)return;
  ctx.clearRect(0,0,source.width,source.height);ctx.drawImage(source,0,0);
 },[pixels]);
 return <div className="island-path-design-choice">
  {pixels&&<canvas width={designSize(pixels)} height={designSize(pixels)} ref={canvas} aria-hidden="true"/>}
  <div>
   <button type="button" data-path-use-design aria-pressed={enabled&&Boolean(pixels)}
    disabled={blocked||!pixels} onClick={onChange}>{L('マイデザインを重ねる','Overlay My Design','まいでざいんを かさねる')}</button>
   <small>{pixels?L('敷いた柄は保存されます。元の絵を描き直しても変わりません。材料は通常どおり。',
     'Placed designs are saved separately. Editing the original won’t change them. The path costs the same.',
     'おいた がらは、もとの えを かきなおしても かわらないよ。ざいりょうは おなじ。'):
     L('マイデザインで描いた絵を保存すると使えます。','Save a drawing in My Design to use it here.','まいでざいんで えを ほぞんしてから つかえるよ。')}</small>
  </div>
 </div>;
}
