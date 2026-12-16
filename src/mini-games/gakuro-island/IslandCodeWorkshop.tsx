import {useState} from 'react';
import {MAX_PROGRAM_BLOCKS, PROGRAM_LESSONS, WORKSHOP_LESSONS, runIslandWorkshop,
 type ProgramBlock, type ProgramLesson, type ProgramResult, type WorkshopLedger, type WorkshopProgram} from './islandCodeWorkshopRules';
import './islandCodeWorkshop.css';

const names={
 water:['畑の水やり','Water the garden','はたけの みずやり'],
 light:['乾いた畑に目印を','Mark the dry plot','かわいた はたけに めじるし'],
 robot:['ロボットにまとめてお任せ','Let the robot repeat','ロボットに まとめて おまかせ'],
} as const;
const goals={
 water:['最初の区画に水をやってから、ゴールまで2マス進もう。','Water the first plot, then move two squares to the goal.','さいしょの マスに みずを やって、ゴールまで 2マス すすもう。'],
 light:['乾いた区画にだけランプをつけよう。「もし」は直後の1個を実行するか決めます。','Light only the dry plot. An “if” controls the next block.','かわいた マスにだけ ランプを つけよう。「もし」は つぎの 1こを うごかすか きめるよ。'],
 robot:['「2回くり返す」の後ろに動き2個を置き、2区画に水をやってゴールへ。','Place two actions after “Repeat twice” to water two plots and reach the goal.','「2かい くりかえす」の あとに うごきを 2こ おこう。2マスに みずを やって ゴールへ。'],
} as const;
const blocks={
 step:['1マス進む','Move one square','1マス すすむ'],
 water:['水をやる','Water','みずを やる'],
 light:['ランプをつける','Turn lamp on','ランプを つける'],
 ifDry:['もし土が乾いていたら → 次の1個','If dry → next block','もし つちが かわいていたら → つぎの 1こ'],
 repeat2:['2回くり返す → 次の2個','Repeat twice → next two','2かい くりかえす → つぎの 2こ'],
} as const;

export function IslandCodeWorkshop({lang,onOpenChange,ledger,onSave}:{lang:0|1|2;onOpenChange?:(open:boolean)=>void;ledger?:WorkshopLedger;onSave?:(id:ProgramLesson,program:WorkshopProgram)=>boolean}) {
 const L=(ja:string,en:string,hi:string)=>[ja,en,hi][lang];
 const [lesson,setLesson]=useState<ProgramLesson>('water');
 const [program,setProgram]=useState<ProgramBlock[]>([]);
 const [result,setResult]=useState<ProgramResult|null>(null);
 const [frame,setFrame]=useState(0);
 const [saveStatus,setSaveStatus]=useState<'saved'|'failed'>();
 const completed=ledger?.completed??[];
 const config=WORKSHOP_LESSONS[lesson], trace=result?.trace[frame-1];
 const plots=trace?.dry??config.plots, lit=trace?.lit, position=trace?.position??0;
 const update=(next:ProgramBlock[])=>{setProgram(next);setResult(null);setFrame(0);setSaveStatus(undefined);};
 const swap=(a:number,b:number)=>{const next=[...program];[next[a],next[b]]=[next[b],next[a]];update(next);};
 const final=result&&(result.status==='invalid'||frame===result.trace.length);
 return <details className="island-code-workshop" data-island-code-workshop onToggle={event=>onOpenChange?.(event.currentTarget.open)}>
  <summary>{L('島のプログラミング工房','Island coding workshop','しまの プログラミング こうぼう')}</summary>
  <p>{L('練習用の小さな島です。持ち物やふだんの畑は変わりません。','This is a practice island. Your inventory and regular garden stay unchanged.','れんしゅうの しまです。もちものや いつもの はたけは かわらないよ。')}</p>
  <div className="island-code-buttons" role="group" aria-label={L('教材','Lessons','きょうざい')}>
   {PROGRAM_LESSONS.map(id=><button type="button" key={id} aria-pressed={lesson===id} data-island-code-lesson={id}
    onClick={()=>{if(id!==lesson){setLesson(id);update([]);}}}>{names[id][lang]}{completed.includes(id)?' ✓':''}</button>)}
  </div>
  <p>{goals[lesson][lang]}</p>
  <div className="island-code-plots" aria-label={L('練習の畑','Practice plots','れんしゅうの はたけ')}>
   {plots.map((dry,i)=><div key={i} data-dry={dry} data-robot={position===i} data-lit={Boolean(lit?.[i])}>
    <span>{i+1}{config.goal===i?' 🏁':''}{position===i?' 🤖':''}</span>
    <small>{lit?.[i]?L('点灯','Lit','ひかる'):dry?L('乾燥','Dry','かわく'):L('湿り','Moist','しめる')}</small>
   </div>)}
  </div>
  <div className="island-code-buttons" role="group" aria-label={L('押してブロックを追加','Add a block','おして ブロックを たす')}>
   {config.blocks.map(block=><button type="button" key={block} data-island-code-add={block}
    disabled={program.length>=MAX_PROGRAM_BLOCKS} onClick={()=>update([...program,block])}>＋ {blocks[block][lang]}</button>)}
  </div>
  <ol className="island-code-list">
   {program.map((block,i)=><li key={i} data-active={trace?.block===i}><span>{i+1}. {blocks[block][lang]}</span>
    <button type="button" disabled={i===0} aria-label={L(`${i+1}番を上へ`,`Move block ${i+1} up`,`${i+1}ばんを うえへ`)} onClick={()=>swap(i,i-1)}>↑</button>
    <button type="button" disabled={i===program.length-1} aria-label={L(`${i+1}番を下へ`,`Move block ${i+1} down`,`${i+1}ばんを したへ`)} onClick={()=>swap(i,i+1)}>↓</button>
    <button type="button" aria-label={L(`${i+1}番を削除`,`Delete block ${i+1}`,`${i+1}ばんを けす`)} onClick={()=>update(program.filter((_,j)=>i!==j))}>×</button>
   </li>)}
  </ol>
  <div className="island-code-buttons">
   <button type="button" data-island-code-run disabled={!program.length} onClick={()=>{setResult(runIslandWorkshop(lesson,program));setFrame(0);}}>{L('試運転','Test run','しうんてん')}</button>
   {result&&result.trace.length>0&&<><button type="button" disabled={!frame} onClick={()=>setFrame(frame-1)}>{L('前の動き','Previous step','まえの うごき')}</button>
    <button type="button" data-island-code-next disabled={frame===result.trace.length} onClick={()=>setFrame(frame+1)}>{L('次の動き','Next step','つぎの うごき')}</button>
    <button type="button" data-island-code-finish disabled={frame===result.trace.length} onClick={()=>setFrame(result.trace.length)}>{L('最後まで見る','Jump to result','さいごまで みる')}</button></>}
  </div>
  <p role="status" data-island-code-result={final?result.status:undefined}>{final
   ? result.status==='complete'?L('クリア！ 目標どおりに動きました。','Complete! Your program reached the goal.','クリア！ めあてどおりに うごいたよ。')
   : result.status==='invalid'?L('条件やくり返しの後ろに必要な動きを並べよう。','Add the required action blocks after an if or repeat.','もし や くりかえしの あとに うごきを ならべよう。')
   : L('もう少し。動きの順番と畑の表示を見比べよう。','Not quite. Compare your block order with what happened on the plots.','もうすこし。うごきの じゅんばんと はたけを みくらべよう。')
   : trace?`${frame} / ${result?.trace.length} · ${blocks[trace.action][lang]}${trace.skipped?L('（実行しない）',' (skipped)','（うごかさない）'):''}` : ''}</p>
  {final&&result.status==='complete'&&onSave&&!completed.includes(lesson)&&<button type="button" data-island-code-save
   onClick={()=>setSaveStatus(onSave(lesson,program)?'saved':'failed')}>{L('教材クリアを記録','Save lesson clear','クリアを きろく')}</button>}
  {saveStatus&&<p role="status" data-island-code-save-status={saveStatus}>{saveStatus==='saved'?L('クリアを記録しました。','Lesson clear saved.','クリアを きろくしたよ。'):L('保存できませんでした。もう一度試せます。','Unable to save. You can try again.','ほぞん できなかったよ。もういちど ためしてね。')}</p>}
 </details>;
}
