/** Optional exploration kit. All coordinates use actor feet, in native room pixels.
 * No atlas/room graph import: no scan, including a successful one, can reveal an exit. */
type Point={x:number;y:number};
export const SURVEY_BENCH={room:'basement',x:345,y:300} as const;
export const SURVEY_PANELS=[
 {id:'chalkFold',room:'basement',x:692,y:248}, // narrow hanging shelf; approached from the floor
 {id:'caveFold',room:'cavern',x:850,y:215}, // central stone balcony
 {id:'vaultFold',room:'oreWeir',x:865,y:376}, // dry manifold on the return stairs
] as const;
type Panel=(typeof SURVEY_PANELS)[number];
type PanelId=Panel['id'];
export type SurveyKit={calibrated:boolean;opened:PanelId[];reserve:number;mode:'manual'|'auto'};
export type SurveyActor={progress:{room:string;surveyKit?:SurveyKit};player:Point&{hearts:number;invulnerable:number};tick:number;saveNeeded:boolean};
export type SurveySession={room:string;until:number;hits:PanelId[]};
export const newSurveySession=():SurveySession=>({room:'',until:-1,hits:[]});
const initial=():SurveyKit=>({calibrated:false,opened:[],reserve:0,mode:'auto'});
export function restoreSurveyKit(raw:unknown):SurveyKit{
 if(!raw||typeof raw!=='object')return initial();const s=raw as Partial<SurveyKit>;
 if(s.calibrated!==true)return initial();
 const opened=SURVEY_PANELS.filter(p=>Array.isArray(s.opened)&&s.opened.includes(p.id)).map(p=>p.id);
 return {calibrated:true,opened,reserve:typeof s.reserve==='number'&&Number.isInteger(s.reserve)?Math.min(Math.max(0,s.reserve),opened.length):0,mode:s.mode==='manual'?'manual':'auto'};
}
export const surveyKit=(g:SurveyActor)=>g.progress.surveyKit??initial();
const near=(a:Point,b:Point,x:number,y:number)=>Math.abs(a.x-b.x)<=x&&Math.abs(a.y-b.y)<=y;
export const nearSurveyBench=(g:SurveyActor)=>g.progress.room===SURVEY_BENCH.room&&near(g.player,SURVEY_BENCH,42,35);
export function calibrateSurvey(g:SurveyActor){
 if(!nearSurveyBench(g))return false;
 const kit=surveyKit(g);
 if(!kit.calibrated){kit.calibrated=true;g.progress.surveyKit=kit;g.saveNeeded=true;return true;}
 // The same bench services the cells you have actually collected. No free cell on first visit.
 if(kit.reserve>=kit.opened.length)return false;
 kit.reserve=kit.opened.length;g.saveNeeded=true;return true;
}
export function triggerSurvey(g:SurveyActor,session:SurveySession){
 if(!surveyKit(g).calibrated)return false;
 session.room=g.progress.room;session.until=g.tick+120;session.hits=SURVEY_PANELS.filter(p=>
 p.room===g.progress.room&&!surveyKit(g).opened.includes(p.id)&&((p.x-g.player.x)/160)**2+((p.y-g.player.y)/94)**2<=1).map(p=>p.id);
 return true;
}
export function visibleSurveyPanels(g:SurveyActor,session:SurveySession):ReadonlyArray<Panel>{
 if(!surveyKit(g).calibrated||session.room!==g.progress.room||g.tick>session.until)return [];
 return SURVEY_PANELS.filter(p=>p.room===g.progress.room&&session.hits.includes(p.id)&&!surveyKit(g).opened.includes(p.id));
}
export function reachableSurveyPanel(g:SurveyActor,s:SurveySession){
 return visibleSurveyPanels(g,s).find(p=>near(g.player,p,39,30));
}
export function loosenSurveyPanel(g:SurveyActor,s:SurveySession):boolean{
 const panel=reachableSurveyPanel(g,s);if(!panel)return false;
 const kit=surveyKit(g);kit.opened.push(panel.id);kit.reserve++;g.saveNeeded=true;return true;
}
export function cycleSurveyMode(g:SurveyActor){
 const kit=surveyKit(g);if(!kit.calibrated||kit.opened.length===0)return false;
 kit.mode=kit.mode==='auto'?'manual':'auto';g.saveNeeded=true;return true;
}
export function useSurveyReserve(g:SurveyActor,maxHp:number,trigger:'manual'|'lethal'){
 const kit=g.progress.surveyKit;
 if(!kit?.calibrated||!Number.isFinite(maxHp)||maxHp<1||kit.reserve<=0||g.player.hearts>=maxHp)return false;
 if(trigger==='manual'?(kit.mode!=='manual'||g.player.hearts<=0):(kit.mode!=='auto'||g.player.hearts>0))return false;
 kit.reserve--;g.player.hearts=Math.min(Math.trunc(maxHp),Math.max(0,g.player.hearts)+2);
 if(trigger==='lethal')g.player.invulnerable=Math.max(g.player.invulnerable,90);
 g.saveNeeded=true;return true;
}
