import React,{useEffect,useRef,useState} from 'react';
import type {MiniGameComponentProps} from '../../components/MiniGameRouter';
import AdventureProblemSheet from '../shared/AdventureProblemSheet';
import {landscape} from './landscape';
import {gates,detours,parTimes,startRace,isSpring,celebrate,readyForFestival,depart,routes,stamps,stampCount,relays,caches,assist,uncover,rush,brew,start,step,ports,nearest,night,rain,range,ruins,winds,pulse,travel,eat,cook,toggle,full,type Pilot} from './island';
import './wind.css';

const key='windletter:v1';
function saved(){
  const p=start();
  try{
    const data=JSON.parse(localStorage.getItem(key)||'0');
    if(typeof data==='number')return start(data&7);
    if(data?.v===2&&Array.isArray(data.lights)&&data.lights.length===3&&data.lights.every(Number.isInteger)
      &&Array.isArray(data.enemies)&&[7,p.enemies.length].includes(data.enemies.length)&&data.enemies.every((e:{hp:number})=>Number.isFinite(e.hp))){
      for(const k of ['mask','seals','picked','fruit','meals','ore','clock','hp','requests','found','shield','buff','post'] as const)
        if(Number.isFinite(data[k]))p[k]=Math.max(0,data[k]);
      p.rig=data.rig===2?2:1;p.post&=4095;
      p.feathers=data.feathers&31;
      p.bests=p.bests.map((_,i)=>Number.isFinite(data.bests?.[i])&&data.bests[i]>0?data.bests[i]:0);
      p.festival=data.festival===1||data.festival===2?data.festival:0;
      p.armor=!!data.armor;p.power=!!data.power;p.lights=data.lights;
      p.enemies.forEach((e,i)=>e.hp=data.enemies[i]?.hp??e.hp);
    }
  }catch{/* fresh route */}
  return p;
}
export default function Windletter({onBack,languageMode='JAPANESE',...challenge}:MiniGameComponentProps){
  const t=(ja:string,en:string,kana:string)=>languageMode==='ENGLISH'?en:languageMode==='HIRAGANA'?kana:ja;
  const canvas=useRef<HTMLCanvasElement>(null);
  const pilot=useRef<Pilot>(React.useMemo(saved,[])),keys=useRef(new Set<string>()),jump=useRef(false);
  const [mode,setMode]=useState<'title'|'result'|'letter'|'bag'|'play'|'pause'|'quiz'|'end'|'error'>('title');
  const [letter,setLetter]=useState(-1);
  const [hud,setHud]=useState({...pilot.current});
  const stick=useRef([0,0]),pitch=useRef(4.9),drag=useRef<number | undefined>(undefined);
  const reset=()=>{keys.current.clear();stick.current=[0,0];jump.current=false;drag.current=undefined;};
  const save=()=>{try{localStorage.setItem(key,JSON.stringify({...pilot.current,v:2}));}catch{/* storage optional */}};
  const act=(fn:(p:Pilot)=>void)=>{fn(pilot.current);setHud({...pilot.current});save();};
  const relay=relays.findIndex(a=>!hud.layer&&!hud.air&&range(hud,a)<=5);
  const cache=caches.findIndex((a,i)=>!hud.layer&&!hud.air&&range(hud,a)<=4&&!(hud.found&(1<<i)));
  const orders=[
    t('ミナの帆布工房　木の実2 → 滑空を長く','Mina · 2 fruit → longer glides','ミナ　きのみ2 → ながくとぶ'),
    t('トウマの山小屋　料理1 → 最大HP+2','Toma · 1 meal → +2 max HP','トウマ　りょうり1 → HP+2'),
    t('ルカの靴店　風石3 → 移動速度アップ','Luca · 3 stones → faster runs','ルカ　いし3 → はやくはしる')
  ];
  const site=ruins.findIndex((a,i)=>!hud.layer&&!hud.air&&range(hud,a)<5&&!(hud.seals&(1<<i)));
  const portrait=useRef(true);
  portrait.current=mode==='title';
  const playing=useRef(false);
  useEffect(()=>{
    playing.current=mode==='play';reset();
    if(!playing.current){if(mode!=='title')save();return;}
    const interval=setInterval(save,3000);window.addEventListener('pagehide',save);
    const down=(e:KeyboardEvent)=>{
      if(e.code==='KeyK'&&!e.repeat)rush(pilot.current);
      if(e.code==='KeyM')setMode('bag');
      if(e.code==='KeyJ'&&!e.repeat)pulse(pilot.current);
      if(e.code==='Escape')setMode('pause');
      if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump.current=true;}
      keys.current.add(e.code);
    };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.code);
    const blur=()=>setMode('pause');
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
    return ()=>{clearInterval(interval);window.removeEventListener('pagehide',save);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);};
  },[mode]);
  useEffect(()=>{
    let view:ReturnType<typeof landscape>;
    try{view=landscape(canvas.current!);}catch{setMode('error');return;}
    let frame=0,last=performance.now(),time=0,face=0,update=0;
    const loop=(now:number)=>{
      const p=pilot.current,dt=Math.min(.06,(now-last)/1000);
      if(playing.current&&p.racing)p.elapsed+=Math.max(0,(now-last)/1000-dt);
      last=now;time+=dt;
      const held=(...codes:string[])=>Number(codes.some(c=>keys.current.has(c)));
      const dx=stick.current[0]+held('KeyD')-held('KeyA');
      const dz=stick.current[1]+held('KeyW','ArrowUp')-held('KeyS','ArrowDown');
      const move=Math.min(1,Math.hypot(dx,dz));
      if(playing.current&&!p.done){
        p.yaw+=(held('ArrowRight','KeyE')-held('ArrowLeft','KeyQ'))*dt*2;
        if(move)face=p.yaw+Math.atan2(dx,dz);
        const mask=p.mask,post=p.post,racing=p.racing,feathers=p.feathers;
        step(p,dx,dz,jump.current,!!held('Space','glide'),dt);
        jump.current=false;
        if(p.mask!==mask||post!==p.post||feathers!==p.feathers)save();
        if(racing&&!p.racing){
          playing.current=false;save();setHud({...p});setMode('result');
        }
        if(p.layer>=3&&post!==p.post){
          setLetter(Math.log2(post^p.post)-6);setHud({...p});playing.current=false;setMode('letter');
        }
        if(p.done)setMode('end');
        if(now-update>60||p.done){setHud({...p});update=now;}
      }
      view.draw(p,time,playing.current?move:0,face,pitch.current,portrait.current);
      frame=requestAnimationFrame(loop);
    };
    frame=requestAnimationFrame(loop);
    return ()=>{cancelAnimationFrame(frame);view.dispose();};
  },[]);
  const steer=(e:React.PointerEvent<HTMLButtonElement>)=>{
    const r=e.currentTarget.getBoundingClientRect();
    const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,n=Math.max(27,Math.hypot(x,y));
    stick.current=[x/n,-y/n];
    e.currentTarget.style.setProperty('--sx',x/n*26+'px');e.currentTarget.style.setProperty('--sy',y/n*26+'px');
  };
  const layer=hud.layer-1;
  const letters=stampCount(hud.post);
  const routeNames=[t('雲海速達便','Cloud express','そらのびん'),t('地底の夜行便','Crystal night mail','ちかのびん'),t('珊瑚の潮路','Coral tide','さんごのみち'),t('極光の雪原','Aurora ridge','ゆきのみち')];
  const stories=[
    t('潮守カイ「瓶に入った招待状を拾った。差出人は、雪の国にいる姉さんだ。」','Kai found an invitation in a bottle, signed by his sister in the snow.','カイ「びんのなかに ねえさんの てがみだ！」'),
    t('カイ「姉さんの舟が迷わないように、浜じゅうの貝を磨いて灯りを入れよう。」','Kai: Let’s put lights in seashells to guide her boat.','カイ「かいがらに あかりをともそう」'),
    t('カイ「波が高い。空の郵便士に、一晩だけ風を借りられないかな。」','Kai: The waves are high. Could the sky couriers lend us a breeze?','カイ「そらのかぜを かりたいな」'),
    t('雪織りのユナ「弟と灯り祭を約束して、もう三度目の冬です。」','Yuna: Three winters ago I promised my brother a lantern festival.','ユナ「おとうとと おまつりの やくそくをしたの」'),
    t('ユナ「氷に閉じ込められた鐘。地底の結晶の音なら、きっと届く。」','Yuna: A crystal note from below could wake the bell inside the ice.','ユナ「ちかのおとで こおりのかねを ならそう」'),
    t('ユナ「青い灯台へ先に着いた方が、もう一人の灯りをともすの。覚えてる？」','Yuna: First to the blue tower lights the other’s lantern. Remember?','ユナ「あおいとうだいで まってるよ」')
  ];
  const atFestival=!hud.layer&&!hud.air&&range(hud,ports[3])<=8&&readyForFestival(hud)&&!hud.festival;
  const star=(hud.post&63)===63;
  const courses=[...routeNames,t('星環の終着駅','Starfall terminal','ほしのえき')];
  const race=(i:number)=>{act(p=>startRace(p,i));setMode('play')};
  const target=nearest(hud),[x,z]=hud.racing?routes[layer][gates[layer][hud.checkpoint]]:ports[target],bearing=Math.atan2(x-hud.x,hud.z-z)-hud.yaw;
  const count=[1,2,4].filter(b=>hud.mask&b).length;
  const begin=(fresh:boolean)=>{if(fresh)pilot.current=start();else if(mode==='pause')travel(pilot.current,3);save();setHud({...pilot.current});setMode('play');};
  return <main className="wl-game" data-adventure-screen>
    <canvas ref={canvas} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag.current=e.pointerId;}}
      onLostPointerCapture={()=>drag.current=undefined}
      onPointerMove={e=>{if(playing.current&&drag.current===e.pointerId){pilot.current.yaw-=e.movementX*.007;pitch.current=Math.max(2.6,Math.min(10,pitch.current+e.movementY*.035));}}}/>
    {mode==='play'?<>
      <div className="wl-top"><button onClick={()=>setMode('pause')}>Ⅱ</button>
        <strong>{hud.racing?hud.elapsed.toFixed(2)+' s':hud.layer?routeNames[layer]:t('配達','MAIL','おてがみ')} {hud.racing?hud.checkpoint:hud.layer?stampCount((hud.post>>(3*layer))&7):count}/{hud.racing?gates[layer].length:3}</strong>
        {(!hud.layer||hud.racing)&&<b><span style={{display:'inline-block',transform:'rotate('+bearing+'rad)'}}>↑</span> {Math.round(Math.hypot(x-hud.x,z-hud.z))} m</b>}
        <button onClick={()=>setMode('quiz')}>{t('学習で回復','Study','べんきょう')}</button></div>
      <div className="wl-state">{hud.racing?(hud.rescued?'+3 s':t('金の輪の中心に着地','Land inside the gold ring','きんのわに おりよう')):hud.rescued?t('救助されました','Rescued','たすかった'):hud.layer?(!hud.air&&isSpring(hud.layer,hud.anchor)?t('光の輪で高く跳べる','Jump ring · high leap','たかく とべる'):hud.bridge?Math.ceil(hud.bridge)+' s':((hud.post>>(layer*3))&7)===7?t('回収完了！手帳で帰還','Complete! Return via map','ちずでもどろう'):t('金色の光で手紙を拾おう','Collect letters at gold beams','ひかりでひろう')):hud.notice?t('木の実 +1','Fruit +1','きのみ +1'):hud.swim?t('泳ぐ','Swim','およぐ'):hud.wind?t('上昇気流','Updraft','じょうしょうきりゅう'):hud.fly?t('滑空','Glide','かっくう'):hud.climb?t('登攀','Climb','のぼる'):target===3?t('青い灯台へ帰ろう','Return to the blue tower','あおいとうだいへ'):t('金色の光を目指そう','Follow the golden lights','きんのひかりへ')}
        <div><i style={{width:hud.energy+'%'}}/></div></div>
      <button className="wl-stick" aria-label="Move" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);steer(e);}}
        onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))steer(e);}}
        onLostPointerCapture={e=>{stick.current=[0,0];e.currentTarget.removeAttribute('style');}}><i/></button>
      <button className="wl-fly" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);jump.current=true;keys.current.add('glide');}}
        onLostPointerCapture={()=>keys.current.delete('glide')}>{t('跳ぶ','Jump','とぶ')}<small>{t('長押しで滑空','Hold to glide','ながおし')}</small></button>
      <div className="wl-vitals" style={{color:hud.hurt?'#ff6955':'white'}}>{hud.shield>0?'◇ '+Math.ceil(hud.shield):''} ♥ {hud.hp}/{full(hud)} · {night(hud)?'☾':'☀'} {rain(hud)?'☂':''} {hud.buff>0?'✦ '+Math.ceil(hud.buff):''}
      {hud.seals===7&&hud.enemies[6].hp>0&&<div>◆ {hud.enemies[6].hp}/12</div>}</div>
      <button className="wl-pack" onClick={()=>setMode('bag')}>{t('地図・道具','Map & bag','ちず')}</button>
      <button className="wl-pulse" disabled={hud.layer?!hud.air||hud.energy<25||(hud.rig===1?hud.boosted:!!hud.bridge):hud.cool>0||hud.energy<12||hud.swim} onClick={()=>pulse(pilot.current)}>{hud.layer?(hud.rig===1?t('再上昇','Lift','うく'):t('足場','Raft','あしば')):t('風撃','Gust','かぜ')}</button>
      <button className="wl-rush" disabled={hud.energy<28||hud.swim} onClick={()=>rush(pilot.current)}>{t('疾走','Dash','はしる')}</button>
      {atFestival&&<button className="wl-site" onClick={()=>setMode('bag')}>{t('灯り祭を始める','Light the lanterns','おまつり')}</button>}
      {cache>=0&&<button className="wl-site" onClick={()=>act(p=>uncover(p,cache))}>{t('荷物を拾う　木の実2・風石1','Collect 2 fruit + 1 stone','ひろう きのみ2 いし1')}</button>}
      {relay>=0&&<button className="wl-site" onClick={()=>setMode('bag')}>{orders[relay]}</button>}
      {site>=0&&<button className="wl-site" onClick={()=>setMode('bag')}>{t('遺跡を調べる','Inspect','しらべる')}</button>}
    </>:mode==='result'?<section>
      <small>{courses[layer]}</small><h2>{hud.record?t('自己新記録！','New best!','しんきろく！'):t('配達完了','Delivered','とどけた')}</h2>
      <p>{hud.elapsed.toFixed(2)} s · {hud.elapsed<=parTimes[layer]?'★':'☆'} {parTimes[layer]} s</p>
      <p>{t('自己ベスト','Best','ベスト')} {hud.bests[layer].toFixed(2)} s</p>
      <button onClick={()=>race(layer)}>{t('もう一度','Retry','もういちど')}</button>
      <button onClick={()=>{act(p=>travel(p,3));setMode('bag')}}>{t('手帳へ','Journal','てちょう')}</button>
    </section>:mode==='letter'?<section><small>{routeNames[layer]}</small><h2>{t('潮と雪の便り','Letters of tide and snow','うみとゆきのてがみ')}</h2><p>{stories[letter]}</p>
      <p>{t('風石 +2','Windstones +2','いし +2')}</p><button onClick={()=>setMode('play')}>{t('旅を続ける','Continue','つづける')}</button></section>:mode==='bag'?<section className="wl-bag">
      <button onClick={()=>setMode('play')}>× {t('戻る','Back','もどる')}</button>
      <h2>{t('風渡りの手帳','Field journal','てちょう')}</h2>
      {atFestival&&<div className="wl-routes"><strong>{t('再会の灯り祭','Reunion festival','あかりまつり')}</strong>
        <p>{t('空の風が雲を払い、地底の音で鐘が鳴った。浜辺に二つの影が並ぶ。どちらの灯りをともす？','A breeze parts the clouds. A crystal rings the bell. Two shadows meet on the beach. Choose a lantern.','かねがなり ふたりが あえたよ。どちらを ともす？')}</p>
        <button onClick={()=>act(p=>celebrate(p,1))}>{t('貝殻の灯り　最大HP＋2','Shell · +2 max HP','かい HP+2')}</button>
        <button onClick={()=>act(p=>celebrate(p,2))}>{t('雪の灯り　疾走延長','Snow · longer dash','ゆき ながくはしる')}</button></div>}
      {site>=0&&<div><h2>{t('三灯をともせ','Light all three','みっつ ともそう')}</h2>
        {[0,1,2].map(n=><button key={n} onClick={()=>act(p=>toggle(p,site,n))}>{hud.lights[site]&(1<<n)?'☀':'○'} {n+1}</button>)}</div>}
      {relay>=0&&<button disabled={!!(hud.requests&(1<<relay))||[hud.fruit<2,hud.meals<1,hud.ore<3][relay]} onClick={()=>act(p=>assist(p,relay))}>{orders[relay]} {hud.requests&(1<<relay)?'✓':t('渡す','Give','わたす')}</button>}
      <div className="wl-routes">
        <strong>{t('星渡り郵便局','Star post','ほしのゆうびん')}　{letters}/12</strong>
        {routeNames.map((name,i)=><button key={i} disabled={layer===i} onClick={()=>{act(p=>depart(p,i+1));setMode('play')}}>{name} {stampCount((hud.post>>(3*i))&7)}/3</button>)}
        {!!hud.layer&&<button onClick={()=>{act(p=>travel(p,3));setMode('play')}}>{t('島へ帰る','Return to island','しまへ')}</button>}
        <div>{t('空中で J','In air · J','そらで J')}
          <button disabled={hud.rig===1} onClick={()=>act(p=>p.rig=1)}>{hud.rig===1?'✓ ':''}{t('帆＋風車で再上昇','Sail + fan · lift','ほ＋かざぐるま')}</button>
          <button disabled={hud.rig===2} onClick={()=>act(p=>p.rig=2)}>{hud.rig===2?'✓ ':''}{t('板＋浮石で足場','Plank + float · raft','いた＋うきいし')+' '+(hud.feathers===31?7:4)+'s'}</button>
        </div>
        <small>{star?t('星風撃解放！ 威力3','Star gust unlocked · power 3','ほしかぜのちから 3'):t('雲海と地底の6通で星風撃を解放。落ちても直前の島から再開。','Collect sky and cave mail for Star Gust. Falls return you to the last pad.','そらとちかの6つでほしかぜ。おちても もどれるよ。')}</small>
      </div>
      <details open={hud.racing||!!hud.festival}><summary>{t('流星速達杯','Shooting Star Cup','ほしのレース')}　{hud.bests.filter(Boolean).length}/5</summary>
        <p>{t('金の輪を順に踏もう。落下は＋3秒。各初回完走で風石5個。4コース完走で最終駅へ。','Land in each gold ring. Falls add 3s. Earn 5 stones per first finish. Finish four to unlock the terminal.','きんのわを じゅんにふもう。おちると＋3びょう。4つで さいごのえきへ。')}</p>
        {courses.map((name,i)=><button key={i} disabled={i===4&&!hud.bests.slice(0,4).every(Boolean)} onClick={()=>race(i)}>{name}　{hud.bests[i]?hud.bests[i].toFixed(2)+' s':'—'} {hud.bests[i]&&hud.bests[i]<=parTimes[i]?'★':'☆'} {parTimes[i]} s</button>)}
        <p>{t('銀羽','Silver plumes','ぎんのはね')} {stampCount(hud.feathers)}/5　{t('紫の印を探そう。全回収で足場が7秒持続。','Find violet markers. All five extend the raft to 7s.','むらさきを あつめて あしばを7びょうに。')}</p>
      </details>
      <details open={!!hud.festival}><summary>{t('灯り祭の便り','Festival letters','おまつりのてがみ')} {stampCount(hud.post>>6)}/6</summary>
        <p>{hud.festival?(hud.festival===1?t('貝殻の灯り　最大HP＋2','Shell · +2 HP','かい HP+2'):t('雪の灯り　疾走延長','Snow · longer dash','ゆき ながくはしる')):t('珊瑚・極光の全6通と、雲海・地底の各1通以上を集めて青い灯台へ。','Return to base with all coral and snow letters and one each from sky and cave.','さんごとゆきの6つ、そらとちかをひとつずつ あつめてきょてんへ。')}</p>
        {stories.map((line,i)=>hud.post&(64<<i)?<p key={i}>{line}</p>:null)}</details>
      {hud.layer?<svg viewBox="-40 -52 80 95" aria-label="Route">
        {routes[layer].map(([x,z,,r],i)=>{
          const n=stamps[layer].indexOf(i);
          return <circle key={i} cx={x} cy={z} r={r} fill={hud.racing&&i===gates[layer][hud.checkpoint]?'#ffc445':i===detours[layer]&&!(hud.feathers&(1<<layer))?'#ed97ff':!hud.racing&&n>=0&&!(hud.post&(1<<(layer*3+n)))?'#ffd675':isSpring(hud.layer,i)?'#56ffde':'#598c99'} stroke={i===hud.anchor?'white':'none'}/>;
        })}
        <path d="M0 -4 L3 3 0 2 -3 3Z" fill="white" stroke="#162437" transform={`translate(${hud.x} ${hud.z}) rotate(${hud.yaw*180/Math.PI})`}/>
      </svg>:<><svg viewBox="-90 -90 180 180" aria-label="Map">
        <circle r="76" fill="#527a58"/><ellipse rx="14" ry="17" fill="#175377"/>
        {relays.map(([x,z],i)=><rect key={i} x={x-4} y={z-4} width="8" height="8" fill={hud.requests&(1<<i)?'#aafaff':'#ffac55'}/>)}
        {caches.map(([x,z],i)=>!(hud.found&(1<<i))&&<circle key={i} cx={x} cy={z} r="2" fill="#fff195"/>)}
        {winds.map(([x,z],i)=><circle key={i} cx={x} cy={z} r="4" stroke="white" fill="none"/>)}
        {ports.map(([x,z],i)=>i===3?<path key={i} transform={`translate(${x} ${z})`} d="M0 0V-12H9L6 -9L9 -6H0" stroke="#aafaff" fill="#aafaff"/>:<text key={i} x={x} y={z} fontSize="11" fill={hud.mask&(1<<i)?'#aafaff':'#ffcb41'}>{i+1}</text>)}
        {ruins.map(([x,z],i)=><text key={i} x={x} y={z} fontSize="11" fill={hud.seals&(1<<i)?'#abffcc':'#ffadff'}>◆</text>)}
        {hud.seals===7&&hud.enemies[6].hp>0&&<circle cx="0" cy="-25" r="5" fill="#ff4455"/>}
        <path d="M0 -6 L4 5 0 3 -4 5Z" fill="white" stroke="#162437" transform={'translate('+hud.x+' '+hud.z+') rotate('+hud.yaw*180/Math.PI+')'}/>
      </svg>
      <p>{t('○ 上昇気流　◆ 遺跡　数字は灯台。配達済みの灯台へ転移できます。','○ Updraft · ◆ Ruin · Travel to delivered towers.','○ かぜ　◆ いせき　すうじは とうだい')}</p>
      <p>{t('■ 中継所　黄点は荷物','■ Relay · yellow dots are parcels','■ おみせ　きいろは にもつ')} {hud.found.toString(2).replace(/0/g,'').length}/6</p>
      {ports.map((_,i)=><button key={i} disabled={i!==3&&!(hud.mask&(1<<i))} onClick={()=>{act(p=>travel(p,i));setMode('play');}}>{i===3?t('拠点','Base','きょてん'):t('灯台','Tower','とうだい')+' '+(i+1)}</button>)}
      </>}
      <p>{t('木の実','Fruit','きのみ')} {hud.fruit}　{t('料理','Meals','りょうり')} {hud.meals}　{t('風石','Stones','いし')} {hud.ore}</p>
      <button disabled={!hud.fruit||!hud.ore||!!hud.shield} onClick={()=>act(brew)}>{t('守り茶　木の実1＋風石1で60秒以内の一撃を防ぐ','Ward tea · 1 fruit + 1 stone blocks one hit for 60s','おちゃ　きのみ1といし1で 60びょうに1かいまもる')}</button>
      <button disabled={hud.fruit<2} onClick={()=>act(cook)}>{t('木の実2個で煮込む','Cook 2 fruit','きのみ 2こで にる')}</button>
      <button disabled={!hud.meals} onClick={()=>act(eat)}>{t('食べる','Eat','たべる')} ♥+4</button>
      <button disabled={hud.ore<2||hud.power} onClick={()=>act(p=>{p.power=true;p.ore-=2;})}>{t('風撃強化','Gust II','かぜをつよく')} · 2</button>
      <button disabled={hud.ore<2||hud.armor} onClick={()=>act(p=>{p.armor=true;p.ore-=2;p.hp+=2;})}>{t('防具','Armor','ぼうぐ')} ♥+2 · 2</button>
      {orders.map((order,i)=><p key={i}>{hud.requests&(1<<i)?'✓':'○'} {order}</p>)}
      <p>{hud.seals===7?(hud.enemies[6].hp?t('赤い印に嵐の番人が現れた！','Storm keeper at the red mark!','あかいしるしに ばんにん！'):t('嵐の番人を鎮めた','Storm calmed','あらしが やんだ')):t('遺跡の三灯をすべてともして、湖の北で嵐の番人に挑もう。','Light every ruin to challenge the keeper north of the lake.','いせきに ひをともして ばんにんに いどもう。')}</p>
      <p>{t('赤い輪から逃げ、風撃で反撃。雨の日は登りで疲れやすく、夜は魔物が速くなる。','Dodge red circles. Use J for gusts. Rain makes climbing harder. Foes speed up at night.','あかいわから にげよう。あめのひは つかれやすく、よるは てきが はやい。')}</p>
    </section>: mode==='quiz'?<AdventureProblemSheet heading="WINDLETTER" mode={challenge.problemMode} modePool={challenge.problemModePool} languageMode={languageMode}
      answerMode={challenge.answerMode} assignment={challenge.assignment} isChallenge onClose={()=>setMode('play')}
      onAnswerResult={challenge.onAnswerResult} onComplete={score=>{if(score>0)pilot.current.energy=100;setMode('play');}}/>:
      <section className={mode==='title'?'wl-title':undefined}><small>GAKURO　 /　 SKY POST</small><h1>WINDLETTER</h1>
        <h2>{mode==='error'?'WebGL unavailable':mode==='end'?t('三通の返事','Three replies','みっつのへんじ'):t('風渡りの郵便士','The island courier','かぜわたりの ゆうびんし')}</h2>
        {mode==='end'?<p>{!!hud.festival&&t('浜辺には今年も、カイとユナが並べた灯りが揺れている。','Kai and Yuna’s lanterns still sway along the shore.','ふたりの あかりが ゆれている。')}{star&&t('六通の消印を重ねると、空と地底を結ぶ星座が浮かんだ。','Six postmarks traced a constellation from sky to depths. ','むっつの てがみが せいざになった。')}{hud.seals===7&&!hud.enemies[6].hp&&t('嵐が晴れ、島じゅうの風鈴がいっせいに鳴った。','Every wind chime sang as the storm lifted. ','しまじゅうの すずが なった。')}{t('灯台から届いた三通の返事。どれも最後の一行は同じだった。「また、風の日に。」','The three replies all end the same way. “See you on the next wind.”','みっつのへんじの さいごは おなじ。「また、かぜのひに。」')}</p>:
        <p>{t('三つの灯台へ手紙を届け、青い灯台に帰ろう。白い風に乗れば高く舞い上がれる。','Deliver three letters and return to the blue tower. Ride white currents to gain height.','みっつの とうだいに とどけて あおいとうだいへ。しろいかぜで たかくとぼう。')}<br/>
        {t('風撃 J　疾走 K　地図 M　移動 WASD　視点 ドラッグ / ← →　滑空 空白長押し','J gust · K dash · M map · WASD move · drag or ← → turn · hold Space to glide','かぜ J　はしる K　ちず M　いどう WASD　みまわす ← →　とぶ Space')}</p>}
        {mode==='pause'&&<button onClick={()=>setMode('play')}>{t('再開','Resume','つづける')}</button>}
        {mode==='title'&&(hud.mask!==0||hud.clock>0||hud.seals>0)&&<button onClick={()=>begin(false)}>{t('続きから','Continue','つづき')} {count}/3</button>}
        {mode!=='error'&&<button onClick={()=>begin(mode!=='pause')}>{mode==='pause'?t('出発点へ','Recall','もどる'):t('旅立つ','Depart','たびだつ')}</button>}
        <button onClick={onBack}>{t('一覧へ','Exit','おわる')}</button>
      </section>}
  </main>;
}
