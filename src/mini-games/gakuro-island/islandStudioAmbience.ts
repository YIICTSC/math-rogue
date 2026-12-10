/** The local sound setting applies to optional samples as well as the island BGM. */
export function canPlayStudioAmbience(allowAmbience:boolean,inside:boolean,mode:number|undefined){
 return allowAmbience&&!inside&&typeof mode==='number'&&Number.isInteger(mode)&&mode>0&&mode<=3;
}

type VisibilitySource=Pick<Document,'hidden'|'addEventListener'|'removeEventListener'>;
type PageSource=Pick<Window,'addEventListener'|'removeEventListener'>;

/** Discard looping previews on departure. Becoming visible never starts a sample. */
export function watchStudioAmbienceDeparture(doc:VisibilitySource,host:PageSource,stop:()=>void){
 const onVisibility=()=>{if(doc.hidden)stop();};
 doc.addEventListener('visibilitychange',onVisibility);
 host.addEventListener('pagehide',stop);
 return ()=>{
  doc.removeEventListener('visibilitychange',onVisibility);
  host.removeEventListener('pagehide',stop);
  stop();
 };
}
