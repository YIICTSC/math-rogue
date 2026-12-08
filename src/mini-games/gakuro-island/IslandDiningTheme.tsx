import {useEffect,useRef,useState} from 'react';
import {Music2} from 'lucide-react';
const themes={islandMarket:[60,64,67,72,69,67,65,64,62,60],museum:[57,62,65,69,67,62,65,60],greenhouse:[64,67,71,74,72,69,67,64],guideHall:[60,64,67,69,67,64,62,65,64,60],park:[64,67,69,71,69,64,62,64],bakery:[60,65,69,72,74,72,69,65,62,60],cafe:[62,65,69,72,69,65,67,62],lunch:[60,64,67,69,72,74,72,67,64,60],tailor:[64,67,71,76,74,71,69,67,64],furniture:[55,60,64,67,64,62,60,55],market:[67,71,74,76,74,69,72,71,67],school:[64,67,72,74,72,69,67,64],gym:[55,62,67,67,69,67,62,64,67],library:[57,60,64,69,67,64,60,57],sky:[72,79,84,83,76,74,72]} as const;
export function IslandDiningTheme({kind,lang,enabled}:{kind:keyof typeof themes;lang:0|1|2;enabled:boolean}){
 const [playing,setPlaying]=useState(false),current=useRef<AudioContext|null>(null);
 const stop=()=>{const c=current.current;current.current=null;if(c)void c.close().catch(()=>{});};
 useEffect(()=>{if(!enabled)setPlaying(false);return stop;},[enabled]);
 function toggle(){
  if(current.current){stop();setPlaying(false);return;}
  if(!enabled)return;
  try{
   const ctx=new AudioContext(),notes=themes[kind],start=ctx.currentTime+.05;current.current=ctx;setPlaying(true);
   notes.forEach((n,i)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),t=start+i*((kind==='cafe'||kind==='library'||kind==='sky'||kind==='greenhouse'||kind==='museum')?.29:kind==='gym'?.18:.23);
    o.type=i%2?'sine':'triangle';o.frequency.value=440*2**((n-69)/12);
    g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.032,t+.045);g.gain.exponentialRampToValueAtTime(.001,t+.38);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.40);
    if(i===notes.length-1)o.onended=()=>{if(current.current===ctx){stop();setPlaying(false);}};
   });
   void ctx.resume().catch(()=>{if(current.current===ctx){stop();setPlaying(false);}});
  }catch{stop();setPlaying(false);}
 }
 const storeLabels={tailor:['仕立て屋の曲を聴く','Play the tailor theme','したてやの きょくを きく'],furniture:['家具店の曲を聴く','Play the furniture shop theme','かぐてんの きょくを きく'],market:['朝市の曲を聴く','Play the market theme','あさいちの きょくを きく']} as const;
 const civicLabels={school:['学校の曲を聴く','Play the school theme','がっこうの きょくを きく'],gym:['体育館の曲を聴く','Play the gym theme','たいいくかんの きょくを きく'],library:['図書館の曲を聴く','Play the library theme','としょかんの きょくを きく'],sky:['天文台の曲を聴く','Play the observatory theme','てんもんだいの きょくを きく']} as const;
 const labels=playing?['音楽を止める','Stop music','おんがくを とめる']:kind==='islandMarket'?['商店の曲を聴く','Play the island shop theme','しょうてんの きょくを きく']:kind==='school'||kind==='gym'||kind==='library'||kind==='sky'?civicLabels[kind]:kind==='tailor'||kind==='furniture'||kind==='market'?storeLabels[kind]:kind==='museum'?['博物館の曲を聴く','Play the museum theme','はくぶつかんの きょくを きく']:kind==='greenhouse'?['温室の曲を聴く','Play the greenhouse theme','おんしつの きょくを きく']:kind==='guideHall'?['案内所の曲を聴く','Play the resident services theme','あんないじょの きょくを きく']:kind==='park'?['公園の曲を聴く','Play the park theme','こうえんの きょくを きく']:kind==='cafe'?['喫茶店の曲を聴く','Play the café theme','きっさの きょくを きく']:kind==='lunch'?['給食室の曲を聴く','Play the lunch room theme','きゅうしょくしつの きょくを きく']:['パン工房の曲を聴く','Play the bakehouse theme','パンこうぼうの きょくを きく'];
 return <button type="button" data-dining-theme={kind} disabled={!enabled} aria-pressed={playing} onClick={toggle}><Music2 size={16}/>{labels[lang]}</button>;
}
