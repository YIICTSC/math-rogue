import {useEffect,useRef,useState,type ReactNode} from 'react';
import {BookOpen} from 'lucide-react';
import {RegionalExchangeDesk,RegionalExchangeJournal} from './RegionalExchangePanel';
import {BIOME_IDS,GOODS,type Biome,type Text} from './content';
import {dayAt,townAt,type Address} from './world';
import {OUTPOSTS} from './roadsideOutposts';
import {REGIONAL_STORIES,regionalStory,regionalStoryAvailable,storyLocal,storyReader,canChooseRegionalStory,STORY_REPUTATION,STORY_SUPPLIES,type RegionalStory,type StoryChoice} from './regionalStories';
import type {CityVenue} from './cityVenueModel';
import type {Adventure} from './state';
import type {Local,Send} from './ui';

const heading:Text=['地域の記憶','Local memories','ちいきの きおく'];
const closeText:Text=['閉じる','Close','とじる'];
const choiceCopy:Record<StoryChoice,Text>={archive:['記録を残す','Preserve the record','きろくを のこす'],practice:['知恵を継ぐ','Continue the practice','ちえを つぐ']};
const dayText=(n:number,t:Local)=>t(['第'+n+'日','Day '+n,n+'にちめ']);
const reward=(biome:Biome,choice:StoryChoice,t:Local)=>choice==='archive'?t(['地域の評判','Regional standing','ちいきの ひょうばん'])+' +'+STORY_REPUTATION:t(GOODS[OUTPOSTS[biome].output].name)+' ×'+STORY_SUPPLIES;
const stage=(r:RegionalStory,t:Local)=>r.finishedAt!==undefined?t(['3/3 後日談を記録','3/3 Afterword recorded','3/3 あとの はなし']):r.choice!==undefined?t(['2/3 選択済み','2/3 Choice recorded','2/3 えらんだ']):t(['1/3 聞き取り済み','1/3 Story heard','1/3 はなしを きいた']);

function StoryDialog({t,close,children}:{t:Local;close:()=>void;children:ReactNode}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=dialog.current;if(d&&!d.open)d.showModal();return ()=>{if(d?.open)d.close()}},[]);
 return <dialog ref={dialog} className="sa-panel" data-regional-story-dialog aria-label={t(heading)} onCancel={e=>{e.preventDefault();close()}} style={{position:'fixed',inset:0,margin:'auto',width:'min(92vw,560px)',maxHeight:'min(82dvh,640px)',overflowY:'auto',overscrollBehavior:'contain',color:'#e9f3e1',background:'#203a36',border:'1px solid #d8bf75',borderRadius:9,padding:12,boxSizing:'border-box'}}>
  <div style={{display:'flex',gap:6,alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,background:'#203a36',zIndex:1}}>
   <strong><BookOpen size={16}/> {t(heading)}</strong><button type="button" data-story-close onClick={close} style={{minHeight:36}}>{t(closeText)}</button>
  </div>
  <div style={{display:'grid',gap:7,marginTop:8,overflowWrap:'anywhere'}}>{children}</div>
 </dialog>;
}
function StoryRecord({r,t}:{r:RegionalStory;t:Local}){
 const b=townAt(r.place).biome,story=REGIONAL_STORIES[b],reader=storyReader(r.place);
 return <article data-story-stage={r.finishedAt!==undefined?'complete':r.choice?'choice':'heard'} style={{display:'grid',gap:4}}>
  <strong>{t(story.title)} · {stage(r,t)}</strong><small>{t(townAt(r.place).name)} · {t(reader.name)} · {t(reader.site)}</small>
  <p>{t(story.opening)}</p>
  {r.choice?<><b>{t(story.evidenceTitle)}</b><p>{t(story.evidence)}</p><small>{t(choiceCopy[r.choice])} · {t(story[r.choice])}</small>
    {r.finishedAt!==undefined?<><p className="sa-gold" data-story-afterword>{t(r.choice==='archive'?story.archiveEnding:story.practiceEnding)}</p><small>{dayText(dayAt(r.finishedAt),t)} · {reward(b,r.choice,t)}</small></>:<p>{t(['翌日以降、学び手に再会する','Return to the reader on or after','つぎの ひから まなびてに あう'])} · {dayText(dayAt(r.chosenAt!)+1,t)} · {t(reader.site)} · {t(['16:00–01:00（19:00は食事）','16:00–01:00 (meal at 19:00)','16:00–01:00（19:00は ごはん）'])}</p>}</>:
   <p>{t(['街道の加工小屋へ歩いて物証を読む','Walk to the roadside workshop and read the evidence','かいどうの ごやへ あるいて しるしを よむ'])} · {t(OUTPOSTS[b].title)} · 8:00–18:00</p>}
 </article>;
}

export function RegionalStoryDesk({s,t,send,id,cell,resident}:{s:Adventure;t:Local;send:Send;id:CityVenue;cell:number;resident:string}){
 const [open,setOpen]=useState(false),biome=townAt(s.location).biome,story=REGIONAL_STORIES[biome],r=regionalStory(s),local=storyLocal(s,r);
 const action=!r?'start':r.choice&&r.finishedAt===undefined&&local?'finish':undefined;
 const act=()=>{if(action)send({type:'regional-story',operation:action,revision:s.revision,resident,venue:id,cell})};
 return <>
  <button type="button" data-story-reader-open onClick={()=>setOpen(true)} style={{gridColumn:'1/-1'}}>{t(heading)}{r? ' · '+stage(r,t):''}</button>
  {open&&<StoryDialog t={t} close={()=>setOpen(false)}>
   {!r?<><h3>{t(story.title)}</h3><small>{t(townAt(s.location).name)} · {t(storyReader(s.location).site)}</small><p>{t(story.opening)}</p></>:<StoryRecord r={r} t={t}/>}
   {r&&!local&&<p>{t(['記録は元の町に残っています。手帳で確認しましょう。','This story is tied to its original town. Consult your journal.','きろくは もとの まちに ある。てちょうを みよう。'])}</p>}
   {action&&<button type="button" data-story-reader-action={action} disabled={!regionalStoryAvailable(s,action,resident,id,cell)} onClick={act} style={{minHeight:44}}>{action==='start'?t(['昔の話を聞く','Hear the local story','むかしの はなしを きく']):t(['後日談を聞く','Hear the afterword','あとの はなしを きく'])} · 1h</button>}
  </StoryDialog>}
  <RegionalExchangeDesk s={s} t={t} send={send} venue={id} cell={cell} resident={resident}/>
 </>;
}

export function RegionalStoryOutpost({s,t,send}:{s:Adventure;t:Local;send:Send}){
 const [open,setOpen]=useState(false),b=townAt(s.location).biome,r=regionalStory(s);
 if(!r||!storyLocal(s,r))return null;
 const tale=REGIONAL_STORIES[b],can=canChooseRegionalStory(s);
 return <>
  <button type="button" data-story-outpost-open onClick={()=>setOpen(true)} style={{flexBasis:'100%',gridColumn:'1/-1'}}>{t(tale.evidenceTitle)}</button>
  {open&&<StoryDialog t={t} close={()=>setOpen(false)}>
   <h3>{t(tale.evidenceTitle)}</h3>
   {!r.choice?<>{can&&<p data-story-evidence>{t(tale.evidence)}</p>}
    {!can&&<p>{t(['営業時間内に番人の隣へ移動する必要があります。','Stand beside the worker during opening hours.','あいている じかんに ばんにんの となりへ。'])}</p>}
    {can&&(['archive','practice'] as const).map(c=><button type="button" data-story-choice={c} key={c} disabled={!can} onClick={()=>send({type:'regional-story',operation:'choose',choice:c,revision:s.revision})} style={{whiteSpace:'normal',minHeight:44,textAlign:'left',display:'grid',gap:3}}><b>{t(tale[c])}</b><small>{t(['翌日の後日談','Afterword on a later day','つぎの ひから'])} · {reward(b,c,t)} · 1h</small></button>)}
   </>:<StoryRecord r={r} t={t}/>}
  </StoryDialog>}
 </>;
}

export function RegionalStoryJournal({s,t,guideMap}:{s:Adventure;t:Local;guideMap?:(p:Address)=>void}){
 return <section className="sa-panel" data-regional-story-journal>
  <h2><BookOpen size={18}/> {t(heading)}</h2>
  <p>{t(['各地方の町で学び手を訪ねると、街道の古い物証と後日談につながる話が聞けます。別の町に移動しても記録は残ります。','Visit the reader in each region for a story leading to evidence at a roadside workshop and a later afterword. Your record follows you to other towns.','ちほうの まちで まなびてに あうと、かいどうの しるしと あとの はなしに つながる。べつの まちでも きろくは のこるよ。'])}</p>
  {BIOME_IDS.map(b=>{const r=s.fieldwork.regionalStories?.[b];return r?<section key={b} className="sa-memory" data-story-journal-record={b}><StoryRecord r={r} t={t}/>{guideMap&&r.finishedAt===undefined&&<button type="button" data-story-guide={b} onClick={()=>guideMap(r.place)}>{t(['町への道順を確認','View route to the town','まちへの みちを みる'])}</button>}</section>:null})}
  <RegionalExchangeJournal s={s} t={t} guideMap={guideMap}/>
  {!Object.keys(s.fieldwork.regionalStories??{}).length&&<small>{t(['まだ記録はありません。学び手の施設で話を聞きましょう。','No stories recorded yet. Speak to the reader in their workplace.','まだ きろくは ないよ。まなびての いる ばしょで はなそう。'])}</small>}
 </section>;
}
