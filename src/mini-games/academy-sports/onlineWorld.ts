import {autoFielding} from './baseball';
import {OnlineStudy,studyBreakKey,type LessonFactory,type StudyView,type StudyCommand} from './onlineStudy';
import {defaultConfig,normalizeConfig,normalizeInput,neutral,len,type Config,type SportId,type Input,type Action} from './core';
import {createMatch,stepMatch,matchAction,type Match} from './engine';
export const SOCCER_START_DELAY_MS=2000;
export const ONLINE_CAPACITY:Record<SportId,number>={baseball:18,soccer:22,volleyball:12,festival:8};
export interface OnlineMember{id:string;name:string;team:number;seat:number;unit:number;loaded:boolean;ready:boolean;connected:boolean;studying:boolean;correct:number;}
export interface OnlineView{lessonTitle:string;quiz:StudyView|null;config:Config;sport:SportId;hostId:string;phase:'lobby'|'playing'|'result';players:OnlineMember[];match:Match|null;loading:boolean;paused:boolean;limit:number;revision:number;soccerStartSeconds?:number|null;}
export type OnlineCommand=StudyCommand|{type:'tactic';key:string;value:unknown}|{type:'input';input:Input}|{type:'action';action:Action;observedClock?:number}|{type:'loaded';loaded:boolean}|{type:'ready';ready:boolean}|{type:'team';team:number}|{type:'start'}|{type:'rematch'}|{type:'pause';paused:boolean}|{type:'configure';config:Partial<Config>;limit:number};
const ACTIONS:Action[]=['primary','release','pass','lob','defend','jump','switch','special','alternate','advance','retreat','steal','throw1','throw2','throw3','throw4','next'];
export class OnlineWorld{
 readonly view:OnlineView;config:Config;readonly study:OnlineStudy;private breakKey='';private inputs=new Map<string,{input:Input;at:number}>();private serial=new Map<string,number>();private turns=[0,0];private atBats=['',''];private soccerStartAt:number|null=null;private soccerStartFailed=false;
 constructor(sport:SportId,hostId:string,config:Partial<Config>={},factory?:LessonFactory,automaticSoccer=false){this.study=new OnlineStudy(factory);this.config={...normalizeConfig(config,sport),mode:'match',seed:Math.floor(Math.random()*0x7fffffff)};this.view={lessonTitle:this.study.title,quiz:null,config:this.config,sport,hostId,phase:'lobby',players:[],match:null,loading:false,paused:false,limit:ONLINE_CAPACITY[sport],revision:0,...(sport==='soccer'&&automaticSoccer?{soccerStartSeconds:null}:{})};}
 add(id:string,name:unknown){if(typeof id!=='string'||!id||id.length>100)return false;const v=this.view;if(v.phase==='lobby')v.players=v.players.filter(p=>p.connected);if(v.phase!=='lobby'||v.players.some(p=>p.id===id)||v.players.filter(p=>p.connected).length>=v.limit||typeof name!=='string'||!name.replace(/[\u0000-\u001f\u007f]/g,'').trim())return false;
  const teams=v.sport==='festival'?4:2,perTeam=ONLINE_CAPACITY[v.sport]/teams,team=Array.from({length:teams},(_,t)=>t).sort((a,b)=>this.team(a).length-this.team(b).length)[0];if(this.team(team).length>=perTeam)return false;
  const seat=Array.from({length:perTeam},(_,i)=>i).find(i=>!this.team(team).some(p=>p.seat===i))!;v.players.push({id,name:name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,16),team,seat,unit:-1,loaded:false,ready:false,connected:true,studying:false,correct:0});if(v.soccerStartSeconds!==undefined){this.serial.delete(id);this.resetSoccerCountdown();}v.revision++;return true;
 }
 team(t:number){return this.view.players.filter(p=>p.connected&&p.team===t).sort((a,b)=>a.seat-b.seat);}
 clearInput(id:string){this.inputs.delete(id);this.bind();}
 disconnect(id:string){const p=this.view.players.find(p=>p.id===id);if(p?.connected){p.connected=false;p.unit=-1;p.ready=false;this.inputs.delete(id);this.study.drop(id);p.studying=false;if(this.view.phase==='lobby')this.resetSoccerCountdown();this.view.revision++;this.bind();}}
 command(id:string,raw:unknown,sequence:number,now:number){const v=this.view,p=v.players.find(p=>p.id===id&&p.connected);if(!p||!Number.isInteger(sequence)||sequence<0||!Number.isSafeInteger(sequence)||sequence<=(this.serial.get(id)??-1)||!raw||typeof raw!=='object')return false;this.serial.set(id,sequence);const c=raw as OnlineCommand;
  if((c.type==='answer'||c.type==='continue')&&v.phase==='playing'){const result=this.study.command(id,c);if(!result.accepted)return false;p.studying=this.study.has(id);if(result.correct){p.correct++;if(v.match)v.match.morale[p.team]=Math.min(100,v.match.morale[p.team]+8);}v.revision++;return true;}
  if(c.type==='input'){if(!c.input||typeof c.input!=='object')return false;this.inputs.set(id,{input:normalizeInput(c.input),at:now});return true;}
  if(c.type==='loaded'&&v.phase==='playing'&&typeof c.loaded==='boolean'){p.loaded=c.loaded;v.revision++;return true;}
  if(c.type==='ready'&&v.soccerStartSeconds===undefined&&v.phase==='lobby'&&typeof c.ready==='boolean'){p.ready=c.ready;v.revision++;return true;}
  if(c.type==='team'&&v.soccerStartSeconds===undefined&&v.phase==='lobby'&&Number.isInteger(c.team)&&c.team>=0&&c.team<(v.sport==='festival'?4:2)&&c.team!==p.team){const per=ONLINE_CAPACITY[v.sport]/(v.sport==='festival'?4:2),team=this.team(c.team);if(team.length>=per)return false;p.team=c.team;p.seat=Array.from({length:per},(_,i)=>i).find(i=>!team.some(q=>q.seat===i))!;p.ready=false;v.revision++;return true;}
  if(c.type==='configure'&&id===v.hostId&&v.phase==='lobby'){const n=Number(c.limit);if(!Number.isInteger(n)||n<Math.max(2,v.players.filter(p=>p.connected).length)||n>ONLINE_CAPACITY[v.sport])return false;this.config={...normalizeConfig({...this.config,...c.config},v.sport),mode:'match',seed:this.config.seed};v.config=this.config;v.limit=n;v.players.forEach(p=>p.ready=false);this.resetSoccerCountdown();v.revision++;return true;}
  if(c.type==='start'&&v.soccerStartSeconds===undefined&&id===v.hostId&&v.phase==='lobby'){const people=v.players.filter(p=>p.connected);return people.length>=2&&people.every(p=>p.ready)&&new Set(people.map(p=>p.team)).size>=2&&this.startMatch(people,false);}
  if(c.type==='rematch'&&id===v.hostId&&(v.phase==='result'||v.phase==='playing')){v.phase='lobby';v.paused=false;v.loading=false;v.match=null;this.study.reset();v.players=v.players.filter(p=>p.connected);v.players.forEach(p=>{p.ready=false;p.unit=-1;p.studying=false;});this.inputs.clear();this.resetSoccerCountdown();v.revision++;return true;}
  if(c.type==='pause'&&id===v.hostId&&v.phase==='playing'&&typeof c.paused==='boolean'){v.paused=c.paused;this.inputs.clear();v.revision++;return true;}
  if(c.type==='tactic'&&v.phase==='playing'&&!v.loading&&!v.paused&&!this.study.pending&&v.match){this.bind();if(p.unit<0)return false;const s=v.match;const allowed:Record<string,readonly unknown[]>=s.sport==='baseball'?(p.team===s.half?{batMode:['contact','power','bunt'],hitMode:['ground','line','fly']}:{pitch:[0,1,2,3,4,5,6,7,8]}):s.sport==='volleyball'?{serveType:[0,1,2,3],setType:[0,1,2,3,4],attackType:[0,1,2,3,4,5],target:[0,1,2,3,5]}:{};if(!Object.hasOwn(allowed,c.key)||!allowed[c.key].includes(c.value))return false;if(s.sport==='volleyball'&&(c.key==='serveType'?(s.server!==p.team||s.stage==='rally'):(s.stage!=='rally'||s.contactTeam!==p.team)))return false;(s as unknown as Record<string,unknown>)[c.key]=c.value;return true;}
  if(c.type!=='action'||!ACTIONS.includes(c.action)||v.phase!=='playing'||v.loading||v.paused||this.study.pending||!v.match)return false;this.bind();if(p.unit<0||c.action==='next'&&id!==v.hostId)return false;const s=v.match,input=this.inputs.get(id)?.input||neutral(),before=s.selected,team=s.config.team;
  if(s.sport==='baseball'){if(c.action.startsWith('throw')&&p.team===s.half)return false;if(['advance','retreat','steal'].includes(c.action)&&p.team!==s.half)return false;}
  if(s.sport==='volleyball'){if(s.stage!=='rally'&&['primary','alternate'].includes(c.action)&&p.unit!==s.server*100+s.serveSlot[s.server])return false;if(['pass','lob','alternate','special'].includes(c.action)&&p.team!==(s.stage==='rally'?s.contactTeam:s.server))return false;}
  if(c.action==='switch'&&s.sport!=='baseball'){const occupied=new Set(v.players.filter(q=>q.connected&&q.id!==id).map(q=>q.unit));const candidates=s.players.filter(q=>q.team===p.team&&!occupied.has(q.id)).sort((a,b)=>len(a.p,s.ball)-len(b.p,s.ball));const at=candidates.findIndex(q=>q.id===p.unit);if(candidates.length)p.unit=candidates[(at+1)%candidates.length].id;this.bind();return true;}
  s.selected=p.unit;s.config.team=p.team;if(s.sport==='soccer')s.lastInput={...input};matchAction(s,c.action,input);if(s.sport==='baseball'&&c.action==='primary'&&p.team===s.half&&s.stage==='pitch'&&typeof c.observedClock==='number'&&Number.isFinite(c.observedClock)&&c.observedClock>=s.clock-.4&&c.observedClock<=s.clock+.02)s.swingAt=Math.min(s.clock,c.observedClock);s.config.team=team;s.selected=before;this.bind();return true;
 }
 private setSoccerSeconds(seconds:number|null){if(this.view.soccerStartSeconds!==undefined&&this.view.soccerStartSeconds!==seconds){this.view.soccerStartSeconds=seconds;this.view.revision++;}}
 private resetSoccerCountdown(){this.soccerStartAt=null;this.soccerStartFailed=false;this.setSoccerSeconds(null);}
 private startMatch(people:OnlineMember[],balanceSoccer:boolean){
  const v=this.view;
  if(v.phase!=='lobby'||people.length<2)return false;
  this.study.reset();
  if(!this.study.begin(people.map(p=>p.id)))return false;
  const match=createMatch(this.config);match.online=true;match.controls={};
  if(match.sport==='festival')match.active=match.players.map(p=>p.id);
  if(balanceSoccer)people.forEach((p,i)=>{p.team=i%2;p.seat=Math.floor(i/2);p.unit=-1;p.ready=true;});
  v.match=match;v.phase='playing';v.loading=true;
  v.players.forEach(p=>{p.loaded=false;p.studying=this.study.has(p.id);p.correct=0;});
  this.breakKey=studyBreakKey(match);v.paused=false;this.turns=[0,0];this.atBats=['',''];
  if(balanceSoccer)this.inputs.clear();this.resetSoccerCountdown();this.bind();v.revision++;return true;
 }
 private autoStartSoccer(now:number,visible:boolean){
  const v=this.view;
  if(v.soccerStartSeconds===undefined||this.soccerStartFailed)return;
  const people=v.players.filter(p=>p.connected);
  if(!visible||people.length<2||!people.some(p=>p.id===v.hostId)){this.resetSoccerCountdown();return;}
  this.soccerStartAt??=now+SOCCER_START_DELAY_MS;
  if(now<this.soccerStartAt){this.setSoccerSeconds(Math.ceil((this.soccerStartAt-now)/1000));return;}
  // Commit only after the shared lesson can be prepared. If it fails, wait for a
  // host settings change or roster update, rather than retrying at 60 Hz.
  this.setSoccerSeconds(null);
  this.soccerStartFailed=true;
  this.startMatch(people,true);
 }
 bind(){const v=this.view,s=v.match;if(!s)return;
  if(s.sport==='baseball'){const key=`${s.inning}:${s.half}:${s.bat}`;if(key!==this.atBats[s.half]){if(this.atBats[s.half])this.turns[s.half]++;this.atBats[s.half]=key;}for(const p of v.players)p.unit=-1;for(let team=0;team<2;team++){const people=this.team(team),active=people[this.turns[s.half]%Math.max(1,people.length)];if(active)active.unit=team===s.half?s.bat:!autoFielding(s)&&['live','throw'].includes(s.stage)?s.fielder:s.pitcher;}}
  else if(s.sport==='festival'){for(const p of v.players)p.unit=p.connected?p.team*100+p.seat:-1;}
  else for(let team=0;team<2;team++){const people=this.team(team),order=s.sport==='soccer'?[9,8,10,7,6,5,4,3,2,1,0]:[3,4,0,1,2,5],occupied=new Set(people.filter(p=>p.unit>=0).map(p=>p.unit));for(const p of people)if(p.unit<0||Math.floor(p.unit/100)!==team){p.unit=order.map(slot=>team*100+slot).find(id=>!occupied.has(id))??-1;occupied.add(p.unit);}
   let desired=-1;if(s.sport==='soccer'&&s.ball.owner>=0&&Math.floor(s.ball.owner/100)===team)desired=s.ball.owner;
   if(s.sport==='volleyball'){if(s.stage==='serve'||s.stage==='toss'){if(s.server===team)desired=s.server*100+s.serveSlot[s.server];}else if((s.ball.z>=0?0:1)===team)desired=s.contactTeam===team&&s.contacts>0&&s.receiver>=0&&Math.floor(s.receiver/100)===team?s.receiver:s.players.filter(p=>p.team===team&&p.id!==s.lastContact).sort((a,b)=>len(a.p,s.landing)-len(b.p,s.landing))[0].id;}
   if(people[0]&&desired>=0&&!people.some(p=>p.unit===desired))people[0].unit=desired;
  }
  s.controls={};for(const p of v.players)if(p.connected&&p.unit>=0)s.controls[p.unit]=this.inputs.get(p.id)?.input||neutral();
 }
 setLesson(factory:LessonFactory){if(this.view.phase!=='lobby')return false;this.study.setFactory(factory);this.view.lessonTitle=this.study.title;this.view.players.forEach(p=>p.ready=false);this.resetSoccerCountdown();this.view.revision++;return true;}
 tick(dt:number,now:number,hostVisible=true){const v=this.view;if(v.phase==='lobby'){this.autoStartSoccer(now,hostVisible);return;}if(v.phase!=='playing'||!v.match||v.paused)return;if(v.loading){if(v.players.filter(p=>p.connected).some(p=>!p.loaded))return;v.loading=false;v.revision++;}if(this.study.pending)return;for(const[id,value]of this.inputs)if(now-value.at>500)this.inputs.delete(id);this.bind();stepMatch(v.match,neutral(),dt);this.bind();if(v.match.phase==='finished'){v.phase='result';v.revision++;}else if(studyBreakKey(v.match)!==this.breakKey){if(!this.study.begin(v.players.filter(p=>p.connected).map(p=>p.id)))throw Error('Missing lesson');this.breakKey=studyBreakKey(v.match);v.players.forEach(p=>p.studying=this.study.has(p.id));this.inputs.clear();v.revision++;}}
}
/** Stable initial profiles plus compact current state, never private question answers. */
export function onlineSnapshot(world:OnlineWorld,viewerId?:string):OnlineView{const v=world.view,s=v.match;const snapshot={...v,quiz:viewerId?world.study.view(viewerId):null,players:v.players.map(p=>({...p})),match:s?{...s,controls:undefined,history:[],replay:s.phase==='replay'?s.replay.filter((_,i)=>i%3===0):[]}:null};return JSON.parse(JSON.stringify(snapshot,(_k,value)=>typeof value==='number'&&Number.isFinite(value)?Math.round(value*1000)/1000:value));}
export function validOnlineView(raw:unknown,sport:SportId):raw is OnlineView{if(!raw||typeof raw!=='object')return false;const v=raw as OnlineView;if(typeof v.lessonTitle!=='string'||v.lessonTitle.length>160||typeof v.loading!=='boolean'||!v.config||v.config.sport!==sport||v.sport!==sport||!['lobby','playing','result'].includes(v.phase)||typeof v.hostId!=='string'||!Array.isArray(v.players)||v.players.length>ONLINE_CAPACITY[sport]||!Number.isInteger(v.revision)||typeof v.paused!=='boolean')return false;
 if(v.soccerStartSeconds!==undefined&&(sport!=='soccer'||v.soccerStartSeconds!==null&&(v.phase!=='lobby'||v.soccerStartSeconds!==1&&v.soccerStartSeconds!==2)))return false;
 if(v.players.some(p=>!p||typeof p.id!=='string'||p.id.length>100||typeof p.name!=='string'||p.name.length>16||typeof p.connected!=='boolean'||typeof p.ready!=='boolean'||typeof p.loaded!=='boolean'||typeof p.studying!=='boolean'||!Number.isSafeInteger(p.correct)||p.correct<0||!Number.isInteger(p.team)||p.team<0||p.team>=(sport==='festival'?4:2)||!Number.isInteger(p.unit)))return false;
 if(v.quiz){const q=v.quiz;if(v.phase!=='playing'||!Number.isSafeInteger(q.id)||!Number.isInteger(q.index)||q.index<0||q.index>2||!q.question||Object.hasOwn(q.question,'correct')||typeof q.question.id!=='string'||typeof q.question.mode!=='string'||typeof q.question.question!=='string'||q.question.question.length>12000||!Array.isArray(q.question.options)||q.question.options.length!==4||q.question.options.some(o=>typeof o!=='string'||o.length>3000)||[q.selected,q.answer].some(n=>n!==null&&(!Number.isInteger(n)||n<0||n>3)))return false;}
 if(v.match){const s=v.match,expected=sport==='soccer'?22:sport==='baseball'?18:sport==='volleyball'?12:8;if(s.sport!==sport||!s.config||s.config.sport!==sport||!Array.isArray(s.players)||s.players.length!==expected||!Array.isArray(s.score)||s.score.some(n=>!Number.isFinite(n))||!s.ball||![s.ball.x,s.ball.y,s.ball.z,s.clock].every(Number.isFinite)||s.players.some(p=>!p.skills||typeof p.hero!=='string'||![p.p?.x,p.p?.y,p.p?.z,p.face,p.action,p.spirit,p.hp,...Object.values(p.skills)].every(n=>Number.isFinite(n)&&Math.abs(n)<100000)))return false;}
 return v.phase==='lobby'||!!v.match;
}
