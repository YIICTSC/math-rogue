import {canOpenWalkwayCircuit} from './finalWalkwayRooms.ts';
import type {Block,Point} from './world.ts';
export const FINAL_ECHO_ROOM='bellHomeLanding' as const;
export type EchoWords=readonly [string,string,string];
export const FINAL_ECHO_ACTIONS=['echoMirror','echoWatch','echoRescue','echoWindow'] as const;
export type FinalEchoAction=typeof FINAL_ECHO_ACTIONS[number];
export function isFinalEchoAction(value:unknown):value is FinalEchoAction{
 return (FINAL_ECHO_ACTIONS as readonly unknown[]).includes(value);
}
export type FinalEchoNotice='echoVisible'|'echoDismissed'|'echoFlight'|'echoCarrying'|'echoQuiet'|'echoLetter';
export type FinalEchoSaved={guided:true;rescued?:true;epilogue?:'quiet'|'letter'};
export type FinalEchoScene={active:true;demonstratingSince?:number;carrying?:true};
type Context={room:string;belfryMemory:boolean;daybreak:boolean;visited:readonly string[];finalEcho?:FinalEchoSaved};
export const FINAL_ECHO_POINTS={
 mirror:{x:418,y:438},watch:{x:609,y:438},bird:{x:1135,y:107},window:{x:970,y:438},
} as const satisfies Record<string,Point>;
export const FINAL_ECHO_LEDGES:readonly Block[]=[
 [547,301,146,9],[672,253,146,9],[789,205,146,9],[912,155,151,9],[1044,107,183,9],
];
export const FINAL_ECHO_WORDS={
 echoPractice:['紙鳥のリハーサル','かみどりの れんしゅう','Paper Bird Rehearsal'],
 echoPracticeHint:['敵なし。やり直しても選んだセーブに書き込まない。','てきは いないよ。れんしゅうは セーブに のこらない。','No enemies. Rehearsal never changes the selected save.'],
 echoMirror:['裏写しを切り替える','うらうつしを きりかえる','Turn the mirror'],
 echoWatch:['紙鳥の飛び方を見る','かみどりの とびかたを みる','Watch the paper bird'],
 echoRescue:['紙鳥を助ける','かみどりを たすける','Rescue the paper bird'],
 echoWindow:['窓辺の灯りを見る','まどべの あかりを みる','Visit the lit window'],
 echoVisible:['床に消えた足跡が、光の足場になった。紙鳥の見本は控えの灯りへ。','きえた あしあとが ひかりの あしばに。かみどりの みほんは あかりへ。','Lost footsteps become bridges of light. Watch the paper bird beside the lantern.'],
 echoDismissed:['裏写しを閉じた。窓辺の記録と、これまでの旅は消えない。','うらうつしを とじた。まどべの きろくは のこる。','The mirror rests. Your story and discoveries stay with you.'],
 echoFlight:['跳んでから進む方向へダッシュ。難しければ光の段を一つずつ登っても届く。','とんでから すすむ むきへ ダッシュ。むずかしければ ひかりの だんを ひとつずつ。','Jump, then dash forward. You can also climb one ledge at a time.'],
 echoCarrying:['紙鳥を抱えた。地上の窓辺へ戻ろう。','かみどりを かかえた。したの まどべへ もどろう。','You caught the paper bird. Return to the window below.'],
 echoQuiet:['窓辺には、あたたかな灯りがひとつ。紙鳥を迎えに、また戻ってこられる。','まどべに あたたかい あかり。かみどりを むかえに また こられる。','A warm light waits at the window. You can come back for the paper bird.'],
 echoLetter:['紙鳥が手紙を置いた。「今度はわたしが、帰り道を照らすね」','かみどりが てがみを おいた。「こんどは わたしが かえりみちを てらすね」','The paper bird leaves a letter: “Next time, I’ll light your way home.”'],
 echoGuide:['裏写し台にふれると、朝鐘の着地にもうひとつの道が現れる。','うらうつしだいで、もうひとつの みちが あらわれる。','Turn the mirror to discover another path in First Bell Landing.'],
 echoRouteGuide:['紙鳥が飛び方を教えてくれる。光の足場も使って進もう。','かみどりが とびかたを おしえる。ひかりの あしばを すすもう。','Watch the bird and cross the ledges of light.'],
 echoCarryGuide:['紙鳥を連れて、下の窓辺へ帰ろう。','かみどりと いっしょに、したの まどべへ。','Carry the paper bird to the window below.'],
 echoAfterGuide:['窓辺の手紙はいつでも読める。本編の帰り道もそのまま。','てがみは いつでも よめる。ほんぺんの かえりみちも そのまま。','Reread the letter anytime. The original path home remains open.'],
} as const satisfies Record<FinalEchoAction|FinalEchoNotice|'echoGuide'|'echoRouteGuide'|'echoCarryGuide'|'echoAfterGuide'|'echoPractice'|'echoPracticeHint',EchoWords>;
export const canExploreFinalEcho=(p:Context)=>p.room===FINAL_ECHO_ROOM&&p.daybreak&&canOpenWalkwayCircuit(p);
/** A rehearsal can change only a temporary copy; the caller must keep autosaving off. */
export function finalEchoRehearsal<T extends Context>(save:T):T|undefined{
 const demo={...save,room:FINAL_ECHO_ROOM,visited:[...save.visited],finalEcho:undefined};
 if(canExploreFinalEcho(demo))return demo as T;
}
export function restoreFinalEcho(raw:unknown,progress:Omit<Context,'room'>):FinalEchoSaved|undefined{
 if(!progress.daybreak||!canOpenWalkwayCircuit(progress)||!raw||typeof raw!=='object')return;
 const s=raw as Partial<FinalEchoSaved>;
 if(s.guided!==true)return;
 const rescued=s.rescued===true;
 const finale=s.epilogue==='quiet'||(s.epilogue==='letter'&&rescued)?s.epilogue:undefined;
 return {guided:true,...(rescued?{rescued:true}:{}),...(finale?{epilogue:finale}:{})};
}
const near=(a:Point,b:Point,r=35)=>Math.abs(a.x-b.x)<=r&&Math.abs(a.y-b.y)<=25;
export function finalEchoAction(p:Context,scene:FinalEchoScene|undefined,feet:Point,grounded:boolean):FinalEchoAction|undefined{
 if(!grounded||!canExploreFinalEcho(p))return;
 const q=FINAL_ECHO_POINTS;
 if(near(feet,q.mirror))return 'echoMirror';
 if(!scene?.active)return;
 if(near(feet,q.watch))return 'echoWatch';
 if(near(feet,q.bird)&&p.finalEcho?.guided&&!p.finalEcho.rescued&&!scene.carrying)return 'echoRescue';
 if(near(feet,q.window)&&p.finalEcho?.guided)return 'echoWindow';
}
export function finalEchoGoal(p:Context,scene:FinalEchoScene|undefined){
 if(!canExploreFinalEcho(p))return;
 if(scene?.carrying)return 'echoCarryGuide' as const;
 if(scene?.active)return p.finalEcho?.rescued?'echoAfterGuide' as const:'echoRouteGuide' as const;
 return 'echoGuide' as const;
}
export function applyFinalEchoAction(p:Context,now:number,action:FinalEchoAction,scene:FinalEchoScene|undefined):
 {scene?:FinalEchoScene; saved?:FinalEchoSaved;notice:FinalEchoNotice}|undefined{
 if(!canExploreFinalEcho(p))return;
 if(action==='echoMirror')return scene?.active?{notice:'echoDismissed'}:{scene:{active:true},notice:'echoVisible'};
 if(!scene?.active)return;
 if(action==='echoWatch')return {scene:{...scene,demonstratingSince:now},saved:p.finalEcho??{guided:true},notice:'echoFlight'};
 if(action==='echoRescue'&&p.finalEcho?.guided&&!p.finalEcho.rescued&&!scene.carrying)return {scene:{active:true,carrying:true},notice:'echoCarrying'};
 if(action==='echoWindow'&&p.finalEcho?.guided){
  const rescued=!!scene.carrying||p.finalEcho.rescued===true;
  if(rescued)return {scene:{active:true},saved:{guided:true,rescued:true,epilogue:'letter'},notice:'echoLetter'};
  return {scene:{active:true},saved:{guided:true,epilogue:'quiet'},notice:'echoQuiet'};
 }
}
export function paperBirdAt(scene:FinalEchoScene|undefined,now:number,player:Point,saved?:FinalEchoSaved):Point|undefined{
 if(!scene?.active)return;
 if(scene.carrying)return {x:player.x-31,y:player.y-48+Math.sin(now*.15)*3};
 if(saved?.rescued)return {x:FINAL_ECHO_POINTS.window.x+31,y:FINAL_ECHO_POINTS.window.y-64};
 if(scene.demonstratingSince!==undefined){
   const d=now-scene.demonstratingSince;
   if(d>=0&&d<98){
     const t=d/98,flap=Math.min(1,d/38),dash=Math.max(0,Math.min(1,(d-38)/22));
     return {x:604+78*flap+276*dash+178*Math.max(0,(d-60)/38),
       y:386-189*t-48*Math.sin(Math.PI*flap)-77*dash};
   }
 }
 return {x:FINAL_ECHO_POINTS.bird.x,y:FINAL_ECHO_POINTS.bird.y-13};
}
