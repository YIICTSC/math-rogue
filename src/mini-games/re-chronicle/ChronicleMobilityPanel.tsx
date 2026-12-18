import React, {useEffect,useState} from 'react';
import type {MobilityAction,MobilityMessage,MobilityWard} from './chronicleMobility';
import './chronicleMobility.css';

type Words=readonly [ja:string,kana:string,en:string];
const actions:Record<MobilityAction,readonly [Words,string]> = {
 fold:[['紙片','かみへん','Fold form'],'B'],
 moth:[['灯蛾','ひが','Lantern moth'],'N'],
 mist:[['粒霧','つぶぎり','Grain mist'],'P'],
 hook:[['織糸','おりいと','Thread hook'],'H'],
 impulse:[['反響','はんきょう','Echo plate'],'J'],
 protection:[['防護具','ぼうごぐ','Protective gear'],'K'],
};
const wards:Record<MobilityWard,Words>={
 none:['なし','なし','none'],heat:['耐熱','たいねつ','heat'],pressure:['耐圧','たいあつ','pressure'],
};
const titles:Words=['工芸の試走','こうげいの しそう','Craft trial'];
const formHelp:Words=['走り続けると紙幕を破れる。光る足場で空中ジャンプ、空中攻撃で足場。紙片は狭路で戻せない。','はしると まくを やぶれる。ひかる たなで とぶか こうげき。せまい みちでは もどれない。','Keep running to tear the curtain. Jump in time at lit notes; attack in the air to make a ledge. Unfold in clear space.'];
const notices:Record<MobilityMessage,Words>={
 equipped:['試走を開始。東へ助走しよう','しそう かいし。みぎへ はしろう','Trial ready. Build speed to the east.'],
 folded:['紙片になった','かみへんに なった','Folded into paper.'],unfolded:['元の大きさに戻った','もとの おおきさに もどった','Returned to normal size.'],
 blocked:['頭上に余裕のある場所で戻そう','あたまの うえが ひろい ばしょで もどろう','Unfold where there is more room.'],
 brake:['助走からやり直そう','もういちど はしろう','Build momentum again.'],
 latch:['織糸に掛かった。左右で振り、もう一度押して外す','いとで ゆれる。もういちど おすと はなれる。','Swing left or right. Press again to release.'],
 release:['織糸を外した','いとを はなした','Thread released.'],heat:['耐熱具を装着','ねつに つよい どうぐ','Heat gear on.'],
 pressure:['耐圧具を装着','あつりょくに つよい どうぐ','Pressure gear on.'],bare:['防護具を外した','どうぐを はずした','Protective gear off.'],
 heatHit:['熱い装置。耐熱具か下段へ','あつい。どうぐを かえるか したへ。','Hot fixture: use heat gear or the lower path.'],
 pressureHit:['圧力装置。耐圧具か下段へ','あつりょく。どうぐを かえるか したへ。','Pressure fixture: use pressure gear or the lower path.'],
 cover:['反響で踏み板が開いた','ふみいたが ひらいた','Echo plate opened a bridge.'],
 beat:['刻拍跳び！','おとに あわせて とんだ','Beat jump!'],ring:['軌跡輪が足場を作った','こうげきで たなが できた','Air strike made a ledge.'],
 moth:['灯蛾：上昇流でジャンプを長押し','ひが：かぜで ジャンプを おしつづける','Lantern moth: hold jump in the updraft.'],
 mist:['粒霧：細かな格子を抜ける','つぶぎり：こまかい こうしを ぬける','Grain mist: drift through the fine grille.'],
 mothMark:['上の灯蛾棚に到着！','ひがの うえの たなへ！','Found the high lantern perch.'],
 mistMark:['格子の裏側に到着！','こうしの うらへ！','Reached the far side of the grille.'],
 needsFold:['紙片になって反響の印を押す','かみへんで しるしを おそう','Fold before pressing the echo mark.'],
 torn:['助走で紙幕を破った','はしって まくを やぶった','Momentum tore the transfer curtain.'],
};
export type MobilityHud={folded:boolean; moth:boolean;mist:boolean; ward:MobilityWard; charged:boolean; hooked:boolean; message:MobilityMessage|null};
const ix=(language:string)=>language==='ENGLISH'||language==='en'?2:language==='HIRAGANA'||language==='kana'?1:0;
const actionLabels={fold:'◈',moth:'♢',mist:'⁙',hook:'↯',impulse:'◎',protection:'◇' } as const;
export function ChronicleMobilityPanel({ready,language,onAction,disabled=false}:{ready:MobilityHud;language:string;onAction:(action:MobilityAction)=>void;disabled?:boolean}){
 const [help,setHelp]=useState(false);const k=ix(language);
 useEffect(()=>{if(disabled)setHelp(false);},[disabled]);
 return <section className="rc-mobility" aria-label={titles[k]} data-chronicle-mobility>
   <div className="rc-mobility-status">
    <button type="button" className="rc-mobility-help" aria-expanded={help} aria-label={titles[k]} onClick={()=>setHelp(!help)} disabled={disabled}>?</button>
    <span aria-live="polite">{ready.message?notices[ready.message][k]:ready.charged?(['助走完了','はしる ちからが たまった','Momentum ready'] as const)[k]:titles[k]}</span>
   </div>
   {help&&<p className="rc-mobility-instructions">{formHelp[k]}</p>}
   <div className="rc-mobility-buttons">
    {(Object.keys(actions) as MobilityAction[]).map(id=><button type="button" key={id}
      aria-pressed={id==='fold'?ready.folded:id==='moth'?ready.moth:id==='mist'?ready.mist:id==='hook'?ready.hooked:undefined} disabled={disabled}
      aria-label={actions[id][0][k]+' ('+actions[id][1]+')'} onClick={()=>onAction(id)}>
       <span aria-hidden="true">{actionLabels[id]}</span> {id==='protection'?wards[ready.ward][k]:actions[id][0][k]}<kbd>{actions[id][1]}</kbd>
     </button>)}
   </div>
 </section>;
}
