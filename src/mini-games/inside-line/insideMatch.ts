import {cleanInsideProfile, type InsideProfile} from './insideProfile';
import {shouldPassInsideInput} from './insideChatFilter';
import {INSIDE_DEFAULT_TURN_TIMES,INSIDE_TURN_SECONDS,INSIDE_EXTRA_ROLE_IDS,isInsideExtraRole,type InsideAdvanceSettings,type InsideExtraRole,type InsideTurnKey,type InsideTurnTimes} from './insideAdvanced';
export const MAX_INSIDE_PLAYERS=40;
export const INSIDE_DEFAULT_MINUTES=5;
export const INSIDE_MAX_MINUTES=30;
export type Phase='lobby'|'topic'|'insider'|'question'|'answer'|'judge'|'suspect'|'result';
export type Vote='yes'|'no';
export type ChatLine={by:string;text:string;kind:'question'|'answer'|'guess'|'solved'|'notice'};
export type Player=InsideProfile & {id:string;seat:number};
type Command={type:'advance';enabled:boolean;roles:unknown[]}|{type:'roleAction';target?:unknown}|{type:'turnTime';kind:unknown;seconds:unknown;player?:unknown}|{type:'profile';profile:unknown}|{type:'roundTime';minutes:number}|{type:'start'|'replace'|'ready'|'skip'|'again'}|{type:'ask'|'guess';text:string}|{type:'answer';text:'はい'|'いいえ'|'わからない'}|{type:'vote';value:string};
import {EXTRA_INSIDE_TOPICS} from "./insideTopics";
const topics=[
 ['すいか','スイカ','西瓜'],['えんぴつ','鉛筆','エンピツ'],['ランドセル','らんどせる'],['くじら','クジラ','鯨'],
 ['とけい','時計','トケイ'],['ひこうき','飛行機','ヒコウキ'],['ひまわり','ヒマワリ','向日葵'],['サッカーボール','さっかーぼーる'],
 ['ゆきだるま','雪だるま','雪ダルマ','ユキダルマ'],['ピアノ','ぴあの'],['カレーライス','かれーらいす','カレー','カレーごはん','カレー御飯'],
 ['しゃぼんだま','シャボン玉','シャボンダマ','しゃぼん玉','石鹸玉','せっけんだま'],['じてんしゃ','自転車','ジテンシャ'],['ぺんぎん','ペンギン'],
 ['かさ','傘','カサ'],['りんご','リンゴ','林檎'],['バス','ばす'],['つき','月','ツキ'],['ぼうし','帽子','ボウシ'],
 ['としょかん','図書館','トショカン'],['アイスクリーム','あいすくりーむ','アイス'],['たこやき','タコ焼き','たこ焼き'],
 ['カメラ','かめら'],['おにぎり','オニギリ','おむすび','お握り','御握り','お結び','御結び'],['けしごむ','消しゴム','消しごむ','ケシゴム'],
 ['めがね','眼鏡','メガネ'],['うさぎ','ウサギ','兎'],['ぞう','ゾウ','象'],['ほし','星','ホシ'],['ロケット','ろけっと'],
 ...EXTRA_INSIDE_TOPICS,
] as const;
export const INSIDE_TOPIC_COUNT=topics.length;
const norm=(s:string)=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/gu,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\s。！？?!、,.]/gu,'');
export function isInsideAnswer(topic:string,answer:string){
 const word=norm(answer);
 return !!word&&topics.some(row=>row[0]===topic&&row.some(alias=>norm(alias)===word));
}
const validId=(id:string)=>/^[a-z0-9-]{1,64}$/i.test(id);
export type View={players:Player[];me:string;host:string;respondent?:string;phase:Phase;role:'回答者'|'インサイダー'|'参加者'|'観戦';topic?:string;turn?:string;guesser?:string;end:number;roundMinutes?:number;roundEnd?:number;turnEnd?:number;confirmedMemo?:boolean;turnTimes?:InsideTurnTimes;personalTimes?:{id:string;times:Partial<InsideTurnTimes>}[];ally?:string;advanced?:InsideAdvanceSettings;extra?:{id:InsideExtraRole;used:boolean;hintLength?:number;reading?:{target:string;isInsider:boolean}};timedOut?:boolean;cancelled?:boolean;chat:ChatLine[];voted:boolean;voteCount:number;eligible:number;judgment?:{yes:number;no:number};suspected?:string;insider?:string;found?:boolean;note?:string;round:number;};
export class InsideMatch{
  players:Player[]=[];
  phase:Phase='lobby';
  respondent=''; insider=''; guesser=''; turn='';suspected='';
  private topic=-1; private remainingTopics:number[]=[]; private log:ChatLine[]=[]; private votes=new Map<string,string>(); private confirmedMemos=new Set<string>();
  private readonly turnTimes:InsideTurnTimes={...INSIDE_DEFAULT_TURN_TIMES};
  private readonly personalTimes=new Map<string,Partial<InsideTurnTimes>>();
  private readonly readings=new Map<string,{target:string;isInsider:boolean}>();
  private nextName=1; private deadline=0; private roundDeadline=0;
  private judgment?:{yes:number;no:number}; private found?:boolean; private note?:string;
  private advanced:InsideAdvanceSettings={enabled:false,roles:['analyst','timekeeper','followup']};
  private extraRoles=new Map<string,InsideExtraRole>();
  private usedRoles=new Set<string>();
  private followup='';
  private round=0; private roundMinutes=INSIDE_DEFAULT_MINUTES; private timedOut=false; private cancelled=false;
  constructor(readonly host:string,private random=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;},readonly hostSpectates=false){if(!hostSpectates)this.join(host);}
  join(id:string,rawProfile?:unknown){
    if(!validId(id)||this.phase!=='lobby'||this.players.length>=MAX_INSIDE_PLAYERS||this.has(id))return false;
    const seat=this.nextName++;
    this.players.push({id,seat,...cleanInsideProfile(rawProfile),name:'調査員 '+String(seat).padStart(2,'0')});
    this.changeProfile(id,rawProfile);
    return true;
  }
  changeProfile(id:string,raw:unknown){
    if(this.phase!=='lobby')return false;
    const player=this.players.find(p=>p.id===id);if(!player)return false;
    const profile=cleanInsideProfile(raw);
    Object.assign(player,profile,{name:profile.name||'調査員 '+String(player.seat).padStart(2,'0'),photo:profile.photo});
    return true;
  }
  has(id:string){return this.players.some(p=>p.id===id);}
  drop(id:string,now:number){
    const index=this.players.findIndex(p=>p.id===id);if(index<0)return false;
    if((this.phase==='question'||this.phase==='answer')&&this.roundDeadline&&now>=this.roundDeadline)this.tick(now);
    this.players.splice(index,1);this.personalTimes.delete(id);this.votes.delete(id);this.confirmedMemos.delete(id);
    if(this.phase==='lobby'||this.phase==='result')return true;
    if(this.players.length<3||id===this.respondent||id===this.insider){
      this.finish(false,'参加者の退出により、このラウンドを終了しました。',true);return true;
    }
    if(this.phase==='insider'&&this.confirmedMemos.size===this.players.length)this.startQuestions(now);
    if((this.phase==='question'||this.phase==='answer')&&id===this.turn){
      this.advanceTurn(index-1,now);
    }
    if(this.phase==='judge'||this.phase==='suspect')this.tally(now);
    return true;
  }
  private set(phase:Phase,deadline=0){this.phase=phase;this.deadline=deadline;}
  private nextTurn(index:number){for(let n=1;n<=this.players.length;n++){const p=this.players[(index+n)%this.players.length];if(p.id!==this.respondent)return p.id;}return '';}
  private push(line:ChatLine){this.log=[...this.log.slice(-119),line];}
  private newTopic(){
    if(this.remainingTopics.length===0){
      const previous=this.topic;
      this.remainingTopics=topics.map((_,i)=>i);
      if(previous>=0){
        const pick=Math.floor(this.random()*(topics.length-1));
        this.topic=this.remainingTopics.splice(pick>=previous?pick+1:pick,1)[0];
        return;
      }
    }
    const pick=Math.floor(this.random()*this.remainingTopics.length);
    this.topic=this.remainingTopics.splice(pick,1)[0];
  }
  private reset(){this.respondent=this.insider=this.guesser=this.turn=this.suspected='';this.log=[];this.votes.clear();this.judgment=undefined;this.found=undefined;this.note=undefined;this.roundDeadline=0;this.timedOut=false;this.cancelled=false;this.confirmedMemos.clear();this.extraRoles.clear();this.usedRoles.clear();this.readings.clear();this.followup='';}
  private activeDeadline(){
    if(this.phase!=='question'&&this.phase!=='answer')return this.deadline;
    return this.deadline&&this.roundDeadline?Math.min(this.deadline,this.roundDeadline):this.deadline||this.roundDeadline;
  }
  private turnDeadline(kind:InsideTurnKey,id:string,now:number){
    const seconds=this.personalTimes.get(id)?.[kind]??this.turnTimes[kind];
    return seconds===0?0:now+seconds*1000;
  }
  private advanceTurn(from:number,now:number){
    this.followup='';this.turn=this.nextTurn(from);this.set('question',this.turnDeadline('question',this.turn,now));
  }
  private startQuestions(now:number){this.roundDeadline=this.roundMinutes===0?0:now+this.roundMinutes*60000;this.advanceTurn(-1,now);}
  private assignExtraRoles(){
    if(!this.advanced.enabled)return;
    const pool=this.players.filter(p=>p.id!==this.respondent&&p.id!==this.insider);
    const roles=[...this.advanced.roles];
    while(pool.length&&roles.length){
      const [member]=pool.splice(Math.floor(this.random()*pool.length),1);
      const [role]=roles.splice(Math.floor(this.random()*roles.length),1);
      this.extraRoles.set(member.id,role);
    }
  }
  private activateRole(id:string,target:unknown){
    const role=this.extraRoles.get(id);
    if(!role||role==='ally'||this.usedRoles.has(id))return false;
    if(role==='seer'){
      if(typeof target!=='string'||target===id||!this.eligible(target))return false;
      this.readings.set(id,{target,isInsider:target===this.insider});
    }
    if(role==='timekeeper'){
      if(!this.deadline||this.roundDeadline&&this.deadline>=this.roundDeadline)return false;
      this.deadline=this.roundDeadline?Math.min(this.roundDeadline,this.deadline+10000):this.deadline+10000;
    }
    if(role==='followup')this.followup=id;
    this.usedRoles.add(id);return true;
  }
  private finish(found:boolean,note?:string,cancelled=false){this.cancelled=cancelled;this.found=found;this.note=note;this.set('result');}
  private eligible(id:string){return this.has(id)&&id!==this.respondent;}
  private tally(now:number,force=false){
    if(!force&&this.votes.size<this.players.length)return;
    if(this.phase==='judge'){
      const yes=[...this.votes.values()].filter(v=>v==='yes').length,no=this.votes.size-yes;
      this.judgment={yes,no};
      if(yes>no){this.suspected=this.guesser;this.finish(this.insider===this.guesser);return;}
      this.votes.clear();this.set('suspect',now+45000);return;
    }
    const tally=new Map<string,number>();
    for(const v of this.votes.values())if(this.eligible(v))tally.set(v,(tally.get(v)??0)+1);
    const scores=[...tally].sort((a,b)=>b[1]-a[1]);
    this.suspected=scores[0]&&scores[0][1]!==scores[1]?.[1]?scores[0][0]:'';
    this.finish(this.suspected===this.insider,this.suspected?undefined:'最多票が並んだか、票が入らなかったため、特定できませんでした。');
  }
  tick(now:number){
    if((this.phase==='question'||this.phase==='answer')&&this.roundDeadline&&now>=this.roundDeadline){this.timedOut=true;this.finish(false);return true;}
    if(!this.deadline||now<this.deadline)return false;
    switch(this.phase){
      case 'topic': this.finish(false,'お題の確認時間が終了しました。',true);break;
      case 'insider':
        if(this.confirmedMemos.has(this.insider))this.startQuestions(now);
        else this.finish(false,'役割の確認時間が終了しました。',true);
        break;
      case 'question':case 'answer':
        this.push({by:'',text:'時間切れ。次の調査員に交代しました。',kind:'notice'});
        this.advanceTurn(this.players.findIndex(p=>p.id===this.turn),now);break;
      case 'judge':case 'suspect':this.tally(now,true);break;
      default:return false;
    }
    return true;
  }
  act(id:string,raw:unknown,now:number){
    if((!this.has(id)&&id!==this.host)||!raw||typeof raw!=='object')return false;
    const deadline=this.activeDeadline();
    if(deadline&&now>=deadline)return false;
    const c=raw as Command;
    if(c.type==='advance'){
      if(id!==this.host||this.phase!=='lobby'||typeof c.enabled!=='boolean'||!Array.isArray(c.roles)||c.roles.length>INSIDE_EXTRA_ROLE_IDS.length||!c.roles.every(isInsideExtraRole)||new Set(c.roles).size!==c.roles.length)return false;
      this.advanced={enabled:c.enabled,roles:[...c.roles]};return true;
    }
    if(c.type==='turnTime'){
      if(id!==this.host||this.phase!=='lobby'||(c.kind!=='question'&&c.kind!=='answer'))return false;
      const kind=c.kind, seconds=c.seconds;
      if(c.player===undefined){
        if(typeof seconds!=='number'||!INSIDE_TURN_SECONDS.includes(seconds))return false;
        this.turnTimes[kind]=seconds;return true;
      }
      if(typeof c.player!=='string'||!this.has(c.player))return false;
      const times={...this.personalTimes.get(c.player)};
      if(seconds===null)delete times[kind];
      else {
        if(typeof seconds!=='number'||!INSIDE_TURN_SECONDS.includes(seconds))return false;
        times[kind]=seconds;
      }
      if(Object.keys(times).length)this.personalTimes.set(c.player,times);else this.personalTimes.delete(c.player);
      return true;
    }
    if(c.type==='roundTime'){
      if(id!==this.host||this.phase!=='lobby'||!Number.isInteger(c.minutes)||c.minutes<0||c.minutes>INSIDE_MAX_MINUTES)return false;
      this.roundMinutes=c.minutes;return true;
    }
    if(c.type==='profile')return this.changeProfile(id,c.profile);
    if(c.type==='start'&&this.phase==='lobby'&&id===this.host&&this.players.length>=3){
      this.reset();this.round++;
      const a=Math.floor(this.random()*this.players.length);
      const b=(a+1+Math.floor(this.random()*(this.players.length-1)))%this.players.length;
      this.respondent=this.players[a].id;this.insider=this.players[b].id;
      this.newTopic();this.assignExtraRoles();this.set('topic',now+90000);return true;
    }
    if(c.type==='again'&&this.phase==='result'&&id===this.host){this.reset();this.set('lobby');return true;}
    if(!this.has(id))return false;
    if(this.phase==='topic'&&id===this.respondent){
      if(c.type==='replace'){this.newTopic();return true;}
      if(c.type==='ready'){this.set('insider',now+45000);return true;}
    }
    if(this.phase==='insider'&&c.type==='ready'){
      if(this.confirmedMemos.has(id))return false;
      this.confirmedMemos.add(id);
      if(this.confirmedMemos.size===this.players.length)this.startQuestions(now);
      return true;
    }
    if(this.phase==='question'&&id===this.turn){
      if(c.type==='roleAction')return this.activateRole(id,c.target);
      if(c.type==='skip'){this.advanceTurn(this.players.findIndex(p=>p.id===id),now);return true;}
      if((c.type==='ask'||c.type==='guess')&&typeof c.text==='string'&&c.text.length<=160){
        const word=c.text.trim().replace(/[\u0000-\u001f\u007f]/gu,' ');if(!word)return false;
        if(shouldPassInsideInput(word)){
          this.push({by:'',text:'入力できない言葉があったため、次の調査員に交代しました。',kind:'notice'});
          this.advanceTurn(this.players.findIndex(p=>p.id===id),now);return true;
        }
        const match=isInsideAnswer(topics[this.topic][0],word);
        if(match){
          this.guesser=id;this.push({by:id,text:word,kind:'solved'});this.set('judge',now+45000);return true;
        }
        this.push({by:id,text:word,kind:c.type==='guess'?'guess':'question'});
        // Guess results are decided by the host. Only questions need a reply.
        if(c.type==='guess')this.advanceTurn(this.players.findIndex(p=>p.id===id),now);
        else this.set('answer',this.turnDeadline('answer',this.respondent,now));
        return true;
      }
    }
    if(this.phase==='answer'&&id===this.respondent&&c.type==='answer'&&['はい','いいえ','わからない'].includes(c.text)){
      this.push({by:id,text:c.text,kind:'answer'});
      if(this.followup===this.turn){this.followup='';this.set('question',this.turnDeadline('question',this.turn,now));}
      else this.advanceTurn(this.players.findIndex(p=>p.id===this.turn),now);
      return true;
    }
    if((this.phase==='judge'||this.phase==='suspect')&&c.type==='vote'&&!this.votes.has(id)){
      const ok=this.phase==='judge'?c.value==='yes'||c.value==='no':typeof c.value==='string'&&this.eligible(c.value);
      if(ok){this.votes.set(id,c.value);this.tally(now);return true;}
    }
    return false;
  }
  view(me:string):View{
    const reveal=this.phase==='result';
    const extra=this.extraRoles.get(me),used=this.usedRoles.has(me),reading=this.readings.get(me);
    const secret=(me===this.respondent&&this.phase!=='lobby')||(me===this.insider&&this.phase!=='topic'&&this.phase!=='lobby');
    return {players:this.players.map(p=>({...p})),me,host:this.host,respondent:this.respondent,phase:this.phase,role:me===this.host&&this.hostSpectates?'観戦':me===this.respondent?'回答者':me===this.insider&&this.phase!=='topic'?'インサイダー':'参加者',
      ...(this.topic>=0&&(reveal||secret)?{topic:topics[this.topic][0]}:{}),turn:this.turn,guesser:this.guesser,
      end:this.activeDeadline(),
      advanced:{enabled:this.advanced.enabled,roles:[...this.advanced.roles]},turnTimes:{...this.turnTimes},
      ...(me===this.host&&this.phase==='lobby'?{personalTimes:[...this.personalTimes].map(([id,times])=>({id,times:{...times}}))}:{}),
      ...(extra?{extra:{id:extra,used,...(extra==='analyst'&&used?{hintLength:Array.from(topics[this.topic][0]).length}:{}),...(reading?{reading:{...reading}}:{})}}:{}),
      confirmedMemo:this.phase==='insider'?this.confirmedMemos.has(me):undefined,
      roundMinutes:this.roundMinutes,...((this.phase==='question'||this.phase==='answer')?{roundEnd:this.roundDeadline,turnEnd:this.deadline}:{}),
      chat:this.log.map(l=>({...l})),voted:this.votes.has(me),voteCount:this.votes.size,eligible:this.players.length,
      judgment:this.judgment,round:this.round,...(reveal?{insider:this.insider,ally:[...this.extraRoles].find(([id,role])=>role==='ally'&&this.has(id))?.[0],suspected:this.suspected,found:this.found,note:this.note,timedOut:this.timedOut,cancelled:this.cancelled}:{})};
  }
}

