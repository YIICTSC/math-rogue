import React,{useEffect,useRef,useState} from 'react';
import {makeStage} from './stage';
import './bell.css';
type Save={phase:0|1|2|3|4; charm:boolean; ally:boolean; hint:boolean};
const KEY='learning-rogue:starlit-bell:v1';
const fresh:Save={phase:0,charm:false,ally:false,hint:false};
const notes=['宿屋でミナに話す','森の奥、鐘の祠を調べる','鐘守をしずめる','宿に帰って鐘の音を聞く','第一章 完'];
const lines=[
 ['ミナ「星灯りの宿へようこそ。森の鐘が鳴らなくなって、夜道の灯りが消えかけてるの」','ミナ「私も行くよ。森では、小さな石灯籠が道しるべになるはず」'],
 ['石灯籠に文字が刻まれている。「鐘守が力を溜めたら、身を守れ。ひるんだところに星火を」'],
 ['倒木の根元に星のかけらがある。ポケットにしまった。鐘の前でも一度だけ使えそうだ。'],
 ['鐘を包む影が立ち上がった。ミナは息を整え、あなたの隣に立つ。'],
 ['宿へ鐘の音が届いた。窓がひとつ、またひとつと明るくなる。','ミナ「おかえり。今夜は、帰り道を見失う人はきっといないね」']
];
function read():Save{try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&Number.isInteger(s.phase)&&s.phase>=0&&s.phase<=4)return {...fresh,...s};}catch{} return fresh;}
export default function StarlitBell(){
const [save,setSave]=useState(read), [dialog,setDialog]=useState<{parts:string[];index:number;done:()=>void}|null>(null);
const [inside,setInside]=useState(false), spawn=useRef<{x:number;z:number}|undefined>(undefined);
const [intro,setIntro]=useState(true);
const [low,setLow]=useState(false),[fallback,setFallback]=useState(false),[near,setNear]=useState(''),[pos,setPos]=useState({x:7,z:14});
const [battle,setBattle]=useState<{hp:number; foe:number; turn:number; ward:number; stun:boolean; used:boolean; log:string}|null>(null);
const host=useRef<HTMLDivElement>(null), keys=useRef(new Set<string>()), state=useRef({save,dialog,battle,intro}), act=useRef<()=>void>(()=>{});
state.current={save,dialog,battle,intro};
useEffect(()=>{const f=requestAnimationFrame(()=>window.dispatchEvent(new Event('learning-rogue-ready')));return()=>cancelAnimationFrame(f);},[]);
const update=(delta:Partial<Save>)=>setSave(s=>({...s,...delta}));
useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{}},[save]);
useEffect(()=>{const d=(e:KeyboardEvent)=>{const k=e.key.toLowerCase();if(!['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','e',' '].includes(k)||e.target instanceof HTMLButtonElement&&k===' ')return;e.preventDefault();if((k==='e'||k===' ')&&!e.repeat)act.current();else keys.current.add(k);};const u=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());const blur=()=>keys.current.clear();window.addEventListener('keydown',d);window.addEventListener('keyup',u);window.addEventListener('blur',blur);return()=>{window.removeEventListener('keydown',d);window.removeEventListener('keyup',u);window.removeEventListener('blur',blur);};},[]);
useEffect(()=>{
 if(!host.current)return;
 const stage=makeStage(host.current,low,keys.current,()=>!!(state.current.intro||state.current.dialog||state.current.battle||state.current.save.phase===4),p=>setPos(p),inside,spawn.current,()=>!!state.current.battle);
 setFallback(!stage.webgl);
 return stage.dispose;
},[low,inside]);
useEffect(()=>{
 const focus=(x:number,z:number)=>Math.hypot(pos.x-x,pos.z-z)<2.1;
 let n='';
 if(inside){if(focus(7,13))n='宿の外へ出る';else if(focus(7,6.9))n='ミナと話す';}
 else if(focus(7,9))n=save.phase===3?'ミナと話す':'宿屋';
 else if(focus(13,4))n='石灯籠を読む';
 else if(focus(18,0)&&!save.charm)n='星のかけらを拾う';
 else if(focus(24,-7)&&save.phase!==3)n='鐘の祠を調べる';
 setNear(n);
},[pos,save.charm,save.phase,inside]);
const say=(parts:string[],done:()=>void=()=>{})=>{keys.current.clear();setDialog({parts,index:0,done});};
const startFight=()=>{update({phase:2});setBattle({hp:34,foe:46,turn:1,ward:0,stun:false,used:false,log:'鐘守が現れた！'});};
act.current=()=>{
 if(dialog){if(dialog.index+1<dialog.parts.length)setDialog({...dialog,index:dialog.index+1});else{setDialog(null);dialog.done();}return;}
 if(battle||save.phase===4)return;
 if(near==='宿屋'||(!inside&&near==='ミナと話す')){spawn.current={x:7,z:10.15};setInside(true);if(save.phase===0)say(lines[0],()=>update({phase:1,ally:true}));else if(save.phase===3)say(lines[4],()=>update({phase:4}));}
 else if(near==='ミナと話す')say(['ミナ「森へ行くなら、石灯籠のそばを通っていこう」']);
 if(near==='宿の外へ出る'){spawn.current={x:7,z:9.7};setInside(false);}
 if(near==='石灯籠を読む')say(lines[1],()=>update({hint:true}));
 if(near==='星のかけらを拾う')say(lines[2],()=>update({charm:true}));
 if(near==='鐘の祠を調べる'){if(save.phase===0)say(['鐘は音を失っている。まず宿屋で事情を聞こう。']);else say(lines[3],startFight);}
};
const strike=(kind:'attack'|'ward'|'spark'|'heal')=>{
 if(!battle||battle.hp<=0)return; const b={...battle};const charge=b.turn%3===2;
 if(kind==='heal'){b.hp=Math.min(34,b.hp+13);b.used=true;b.log='星のかけらが傷をいやした。';}
 if(kind==='ward'){b.ward=1;b.log='ふたりで身を守った。';}
 if(kind==='attack'||kind==='spark'){const damage=kind==='spark'?(b.stun?18:7):8;b.foe=Math.max(0,b.foe-damage);b.log=(kind==='spark'?'星火':'攻撃')+'で '+damage+' ダメージ。';}
 if(!b.foe){setBattle(null);update({phase:3});say(['鐘守の影がほどけ、金色の音が森を抜けていった。','宿へ戻ろう。ミナがあなたを待っている。']);return;}
 const oldStun=b.stun;b.stun=false;
 if(oldStun)b.log+=' 鐘守はひるんでいる。';
 else if(charge){b.hp=Math.max(0,b.hp-(b.ward?2:12));b.stun=!!b.ward;b.log+=b.ward?' 大技を受け止めた！':' 鐘鳴りの大技！';}
 else{b.hp=Math.max(0,b.hp-(b.ward?1:4));b.log+=' 鐘守が小さく打ち鳴らした。';}
 b.ward=0;b.turn++;setBattle(b);
};
const arrows=[['▲','arrowup','上'],['◀','arrowleft','左'],['▼','arrowdown','下'],['▶','arrowright','右']];
return <main className="bell-app" data-bell-room={inside?'inn':'field'} data-bell-phase={save.phase} data-bell-x={pos.x.toFixed(2)} data-bell-z={pos.z.toFixed(2)}>
 <div className="bell-view" ref={host} aria-label="星灯りの街と森の探索画面"/>
 <header className="bell-head"><div><small>HD-2D RPG　第一章</small><h1>星灯りの宿と忘れられた鐘</h1></div><a href={location.pathname}>学習ローグへ戻る</a></header>
 <div className="bell-goal"><small>次の目的</small><br/>{notes[save.phase]}{fallback&&<small>　軽量表示</small>}</div>
 <button className="bell-quality" onClick={()=>{spawn.current=pos;setLow(v=>!v);}}>{low?'標準画質':'軽量画質'}</button>
 <div className="bell-map"><span>宿と街</span><span>森</span><span>祠</span><i style={{left:Math.max(1,Math.min(98,(pos.x-3)/23*100))+'%'}}/></div>
 {!battle&&!dialog&&save.phase!==4&&<><div className="bell-pad">{arrows.map(([sym,k,label])=><button key={k} aria-label={label} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);keys.current.add(k);}} onPointerUp={()=>keys.current.delete(k)} onPointerCancel={()=>keys.current.delete(k)} onLostPointerCapture={()=>keys.current.delete(k)}>{sym}</button>)}</div><button className="bell-action" onClick={()=>act.current()} disabled={!near}>{near||'しらべる'}<small> E</small></button></>}
 {dialog&&<section className="bell-dialog" role="dialog" aria-label="会話"><p>{dialog.parts[dialog.index]}</p><button onClick={()=>act.current()}>{dialog.index+1<dialog.parts.length?'つぎへ':'とじる'}</button></section>}
 {battle&&<section className="bell-battle" role="dialog" aria-label="鐘守との戦い"><header><span className="bell-boss">◈</span><h2>忘れられた鐘守</h2><small>{battle.turn%3===2?'！鐘守が大技を溜めている':battle.stun?'弱点：星火':'鐘守の様子を見よう'}</small></header><div className="bell-hp"><label>一行 HP {battle.hp} / 34 <progress value={battle.hp} max={34}/></label><label>鐘守 HP {battle.foe} / 46 <progress value={battle.foe} max={46}/></label></div><p aria-live="polite">{battle.hp?battle.log:'力尽きた。態勢を立て直そう。'}</p><div className="bell-commands">{battle.hp?<><button onClick={()=>strike('attack')}>こうげき</button><button onClick={()=>strike('ward')}>まもる</button><button onClick={()=>strike('spark')}>星火</button><button disabled={!save.charm||battle.used} onClick={()=>strike('heal')}>星のかけら</button></>:<button onClick={startFight}>もう一度</button>}</div></section>}
 {save.phase===4&&<section className="bell-dialog" role="dialog" aria-label="第一章 完"><p>第一章　忘れられた鐘　完</p><button onClick={()=>{if(window.confirm('第一章を初めから遊びますか？'))setSave({...fresh});}}>はじめから</button><a href={location.pathname}>学習ローグへ戻る</a></section>}
 {intro&&<section className="bell-splash" style={{'--bell-title': 'url('+import.meta.env.BASE_URL+'arcade/starlit-bell/title.webp)'} as React.CSSProperties}><div><small>学習ローグ　小さな物語</small><h2>星灯りの宿と<br/>忘れられた鐘</h2><p>鐘が鳴らない夜、ひとつの灯りを持って。</p><button onClick={()=>setIntro(false)}>{save.phase?'つづきから':'旅をはじめる'}</button><a href={location.pathname}>戻る</a></div></section>}
 </main>;
}
