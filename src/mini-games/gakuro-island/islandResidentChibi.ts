import type {ResidentId} from './friendshipCatalog';
import {playConversationSamples,unlockConversationSpeech} from '../../rpg/conversationSpeech';
import {audioService} from '../../services/audioService';

/** Two existing Chibi models. Independent tempo and playback register produce
 * stable character colors without claiming that the fictional animals have a
 * sex or age that is not specified in the island's character catalog. */
export type IslandChibiProfile=Readonly<{
 kind:string; model:'mio'|'yamato'; tempo:number; rate:number;
 character:'bright'|'gentle'|'steady'|'thoughtful'|'playful';
}>;
const v=(kind:string,model:IslandChibiProfile['model'],tempo:number,rate:number,character:IslandChibiProfile['character']):IslandChibiProfile=>Object.freeze({kind,model,tempo,rate,character});
export const ISLAND_RESIDENT_CHIBI_PROFILES=Object.freeze({
 // Founders: flower-loving rabbit, slim scarfed fox, broad work-apron bear, crested coastal bird.
 komugi:v('rabbit','mio',1.04,1.19,'gentle'),
 yuzuha:v('fox','mio',.95,1.02,'thoughtful'),
 mameta:v('bear','yamato',.87,.84,'steady'),
 shion:v('bird','mio',1.13,1.25,'bright'),
 // Wave 1: water observer, nimble nut collector, quiet map owl, small flower hedgehog.
 shizuku:v('otter','mio',.94,1.07,'gentle'),
 natsume:v('squirrel','mio',1.15,1.23,'playful'),
 kokage:v('owl','yamato',.84,.91,'thoughtful'),
 azuki:v('hedgehog','mio',.99,1.15,'gentle'),
 // Wave 2: sturdy repair beaver, roundfrog, slender deer, little bat, slow turtle, soft alpaca, spirited duck, practical raccoon.
 takumi:v('beaver','yamato',.96,.92,'steady'),
 mizuame:v('frog','yamato',1.13,1.17,'playful'),
 komore:v('deer','mio',.88,1.04,'thoughtful'),
 chokora:v('bat','mio',1.07,1.26,'bright'),
 sango:v('turtle','yamato',.82,.86,'steady'),
 kinari:v('alpaca','mio',.97,1.12,'gentle'),
 suzuna:v('mallard','mio',1.16,1.24,'bright'),
 tsumugi:v('raccoon','yamato',1.01,1.01,'steady'),
 // Wave 3: lively artist, broad calm elephant, chirpy pier observer, grounded goat, energetic parrot, soil observer.
 akane:v('cat','mio',1.08,1.16,'bright'),
 rakka:v('elephant','yamato',.85,.83,'gentle'),
 kirari:v('penguin','mio',1.09,1.21,'playful'),
 kohaku:v('goat','yamato',.89,.93,'steady'),
 tsubame:v('parrot','mio',1.17,1.27,'bright'),
 sumire:v('mole','mio',.91,1.00,'thoughtful'),
 // Wave 4: red panda lamp keeper, massive walrus, rounded koala, warm capybara, graceful crane, busy armadillo.
 hotaru:v('red-panda','mio',1.02,1.13,'gentle'),
 ito:v('walrus','yamato',.83,.82,'steady'),
 kanata:v('koala','yamato',.92,.98,'gentle'),
 wakaba:v('capybara','mio',.96,.98,'gentle'),
 koyomi:v('crane','mio',.90,1.08,'thoughtful'),
 tsugumi:v('armadillo','yamato',1.12,1.14,'playful'),
 // Wave 5: curious chameleon, unhurried snail and sturdy bison/rhino, distinct expressive birds.
 iroha:v('chameleon','mio',1.03,1.03,'thoughtful'),
 uzune:v('snail','yamato',.81,.88,'gentle'),
 minamo:v('pelican','yamato',.94,1.05,'gentle'),
 ibuki:v('bison','yamato',.80,.81,'steady'),
 kasane:v('peacock','mio',1.11,1.22,'bright'),
 tsuzura:v('platypus','yamato',.86,.95,'thoughtful'),
 tsunogi:v('rhino','yamato',.82,.80,'steady'),
 mashiro:v('lemur','mio',1.06,1.14,'playful'),
 // Wave 6: brightly marked kingfisher, tall moose, small deliberate lizard, long-legged flamingo.
 ayame:v('kingfisher','mio',1.14,1.26,'bright'),
 kaede:v('moose','yamato',.84,.835,'steady'),
 oribe:v('armadillo-lizard','yamato',.87,.96,'thoughtful'),
 miharu:v('flamingo','mio',.98,1.18,'gentle'),
 nagiha:v('capuchin','yamato',1.16,1.18,'playful'),
 hirune:v('sloth','yamato',.80,.89,'gentle'),
 asabo:v('aardvark','yamato',.84,.97,'steady'),
 tomoru:v('glider','mio',1.18,1.20,'bright'),
 // Wave 7: brisk little seabird, broad yak, deliberate pangolin, upright long-legged bird, expressive little nocturnal species.
 chisato:v('puffin','mio',1.16,1.17,'bright'),
 fuuta:v('yak','yamato',.82,.825,'steady'),
 itsuha:v('pangolin','yamato',.86,.94,'thoughtful'),
 kureha:v('secretarybird','mio',.97,1.16,'thoughtful'),
 naoru:v('tarsier','mio',1.17,1.12,'playful'),
 makina:v('fennec','mio',.83,1.10,'gentle'),
 shigure:v('tapir','yamato',.83,.90,'gentle'),
 chidori:v('axolotl','mio',1.18,1.22,'gentle'),
 // Wave 8: coastal cormorant, tiny dic-dic, alert prairie dog, subdued lynx, rounded kakapo, springing jerboa.
 isana:v('cormorant','yamato',1.05,1.03,'thoughtful'),
 hiyori:v('dik-dik','mio',1.10,1.19,'gentle'),
 nobara:v('prairie-dog','mio',1.18,1.25,'playful'),
 susuki:v('lynx','yamato',.81,.92,'thoughtful'),
 tsukushi:v('kakapo','mio',1.04,1.09,'gentle'),
 hibiki:v('jerboa','mio',1.17,1.28,'playful'),
 aoba:v('wombat','yamato',.80,.85,'steady'),
 amane:v('toucan','mio',1.18,1.16,'bright'),
} satisfies Record<ResidentId,IslandChibiProfile>);

export type IslandResidentUtterance=Readonly<{ja:string;kana:string;english:string;reading:string}>;
type Clip={audio:Float32Array;sampleRate:number;rate:number};

/** A game-local worker owner uses the already installed Chibi runtime. Only
 * the visible authored utterance is ever sent; cancellation during generation
 * terminates the pending worker, so old dialogue cannot play on a later screen. */
export class IslandResidentChibiSpeaker {
 private worker?:Worker;
 private serial=0;
 private cancel?:()=>void;

 dispose(){
  const cancel=this.cancel;this.cancel=undefined;
  cancel?.();this.worker?.terminate();this.worker=undefined;
 }
 render(profile:IslandChibiProfile,line:IslandResidentUtterance,signal:AbortSignal):Promise<Clip|null>{
  if(this.cancel)this.dispose();
  if(signal.aborted||typeof Worker==='undefined'||!line.reading.trim())return Promise.resolve(null);
  return new Promise(resolve=>{
   const id=++this.serial;
   let done=false;
   const finish=(clip:Clip|null,reset=false)=>{
    if(done)return;done=true;clearTimeout(timer);signal.removeEventListener('abort',cancel);this.cancel=undefined;
    if(reset){this.worker?.terminate();this.worker=undefined;}
    resolve(clip);
   };
   const cancel=()=>finish(null,true);
   const timer=setTimeout(cancel,20000);
   this.cancel=cancel;
   signal.addEventListener('abort',cancel,{once:true});
   try{
    const worker=this.worker??=new Worker(import.meta.env.BASE_URL+'kotoba-chibi/worker.js',{type:'module'});
    worker.onerror=worker.onmessageerror=cancel;
    worker.onmessage=({data})=>{
     if(done||signal.aborted||data.id!==id)return;
     if(!(data.audio instanceof Float32Array)||!data.audio.length||data.sampleRate!==24000){cancel();return;}
     finish({audio:data.audio,sampleRate:data.sampleRate,rate:profile.rate});
    };
    worker.postMessage({id,text:line.reading,voice:profile.model,speed:profile.tempo/profile.rate,context:line.ja,accentScope:'island-resident'});
   }catch{cancel();}
  });
 }
}
export const primeIslandResidentVoice=()=>unlockConversationSpeech('original');
export function playIslandResidentChibi(clip:Clip,signal:AbortSignal){
 return signal.aborted||!audioService.canPlayConversationVoice()?Promise.resolve(false):playConversationSamples(()=>clip,signal);
}
