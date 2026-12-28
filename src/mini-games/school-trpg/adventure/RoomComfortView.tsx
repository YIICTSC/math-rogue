import type {Local} from './ui';
import type {RoomComfort} from './roomComfort';

export function RoomComfortView({comfort,t,study=false}:{comfort:RoomComfort;t:Local;study?:boolean}){
 const rows=[
  {id:'quiet',ready:comfort.quiet,copy:t(['扉を閉じている','Doors closed','とびらが しまっている'])},
  {id:'floor',ready:comfort.finished,copy:t(['家具と足元に床材','Finished floor underfoot and furniture','かぐと あしもとに ゆかざい'])},
  {id:'light',ready:comfort.light,copy:comfort.daylight?t(['外窓からの採光','Daylight from an outside window','そとの まどの あかり']):comfort.lamplight?t(['近くの照明','Nearby lamplight','ちかくの あかり']):t(['外窓の昼光または照明','Daylight or lamplight','ひるの まど または あかり'])}
 ];
 return <div data-room-comfort={comfort.score} style={{border:'1px solid #ad9c70',borderRadius:5,padding:6,margin:'5px 0',background:comfort.cozy?'rgba(215,183,92,.16)':undefined}}>
 <strong>{t(['快適度','Comfort','かいてきど'])} {comfort.score}/3 {comfort.cozy?' · '+t(['快適な部屋','Cozy room','ここちよい へや']):''}</strong>
 <div style={{display:'flex',gap:'3px 12px',flexWrap:'wrap',fontSize:'0.88em'}}>{rows.map(r=><span key={r.id} data-comfort-condition={r.id} data-ready={String(r.ready)}><span style={{color:r.ready?'#e5cc87':undefined}}>{r.ready?'✓':'○'}</span> {r.copy}</span>)}</div>
 <small>{study?t(['読書は扉を閉め、時間中明るいことが条件。床材があると2時間から1時間に短縮。','Read with closed doors and light throughout. Finished flooring shortens 2h to 1h.','とびらを しめて、よむ あいだは あかりが ひつよう。ゆかざいが あると 2じかんから 1じかんに なるよ。']):t(['3つで寝台5時間／食卓HP+12・集中+8・疲労−6。照明のプレビューは判定に影響しません。','All three: bed 5h / table HP+12, Focus+8, Fatigue−6. Lighting previews do not alter the assessment.','3つで ベッド5じかん／HP+12・しゅうちゅう+8・ひろう−6。あかりの みほんは はんていに えいきょうしないよ。'])}</small>
 </div>
}
