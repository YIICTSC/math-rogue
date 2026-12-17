import {MARSH_QUEST_SITES,marshQuestCopy,marshQuestTarget,type MarshQuestSite,type MarshQuestState} from './fantasiaMarshQuest';
import {REED_FORD_BANKS} from './fantasiaReedFord';
import {transitStop} from './fantasiaTransit';
import { useId, useState } from 'react';
import { HEARTLAND_GATE, SALT_MARSH_GATE, SALT_MARSH_ROADS, MARSH_CAVERN_GATE, SALT_MARSH_SITES, type FantasiaRegion } from './fantasiaRegions';
import './fantasiaRegionHud.css';

type Props = {
  region: FantasiaRegion;
  japanese: boolean;
  nearby: boolean;
  discoveries: readonly string[];
  notice?: string;
  onTravel: () => void;
  caveNear: boolean;
  transitNear: boolean;
  onTransit: () => void;
  marshQuest?:MarshQuestState;
  questSite:MarshQuestSite|null;
  onQuest:()=>void;
  onCaveTravel: () => void;
  caveClaimed: boolean;
  position?: { x: number; z: number };
};

export function FantasiaRegionHud({region, japanese, nearby, discoveries, notice, onTravel, position, caveNear, onCaveTravel, caveClaimed, transitNear, onTransit, marshQuest, questSite, onQuest}: Props) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  if(region==='windward-home')return null;
  const t = (ja: string, en: string) => japanese ? ja : en;
  const cavern=region==='tide-cavern';
  const marsh = region === 'salt-marsh';
  const home = t('中央平原', 'Heartland');
  const wetland = t('潮鳴り湿原', 'Salt Marsh');
  const gate = marsh ? SALT_MARSH_GATE : HEARTLAND_GATE;
  const found = SALT_MARSH_SITES.filter(site => discoveries.includes(site.id)).length;
  const distance = position && Math.round(Math.hypot(gate.x - position.x, gate.z - position.z));
  const bearing = position && Math.atan2(gate.x - position.x, position.z - gate.z) * 180 / Math.PI;
  const label = t('地域図', 'Routes');
  const questTarget=marsh?marshQuestTarget(marshQuest):null;
  const questPoint=questTarget?MARSH_QUEST_SITES[questTarget]:null;
  const questTitle=marshQuestCopy.title[japanese?0:1];
  const questDestination=questTarget?marshQuestCopy.sites[questTarget][japanese?0:1]:'';
  const questDistance=questPoint&&position?Math.round(Math.hypot(position.x-questPoint.x,position.z-questPoint.z)):null;
  const stop=transitStop(region);
  const stopDistance=stop&&position?Math.round(Math.hypot(stop.x-position.x,stop.z-position.z)):null;
  const stopBearing=stop&&position?Math.atan2(stop.x-position.x,position.z-stop.z)*180/Math.PI:0;
  return <aside className="gf-route" aria-label={label} data-region={region}>
    {notice && <span className="gf-route-message" role="status">{notice}</span>}
    {!cavern && open && <section id={panel} className="gf-route-chart" data-region-map="">
      <header>{marsh ? wetland : home}
        <span>{nearby ? t('門の前','At gate') : distance !== undefined && <>
          {t('門','Gate')} <b style={{transform:'rotate(' + bearing + 'deg)'}}>↑</b> {distance}
        </>}</span>
      </header>
      <div className="gf-route-survey">
        <svg viewBox="-54 -65 108 100" role="img" aria-label={wetland + t('の道・北が上',' trails · north up')}>
          <path fill="none" stroke="#477478" strokeWidth="1.3" d="M-54 6Q-18 17 3 3T54 0M-54 13Q-18 24 3 10T54 7M-52 -46Q-47 -55 -35 -57M-46 -42Q-41 -51 -29 -53"/>
          {SALT_MARSH_ROADS.map((road, i) => <polyline key={i} fill="none" stroke="#ebca88" strokeWidth="1.6" strokeLinejoin="round" points={road.map(p => p.x + "," + p.z).join(" ")}/>)}
          <path d={'M'+REED_FORD_BANKS.map(({x,z})=>x+' '+z).join('L')} stroke="#5de4d8" strokeWidth="2" strokeDasharray="2.8 1.8" fill="none"/>
          <path fill="#efd69e" d="M0 18l5 6-5 6-5-6z"/>
          {SALT_MARSH_SITES.map((site, i) => <g key={site.id} transform={'translate('+site.x+' '+site.z+')'}>
            <circle r="8" fill={discoveries.includes(site.id) ? '#ffe2a7' : '#102633'} stroke="#dabe89"/>
            <text y="4" textAnchor="middle" fontSize="11" fontWeight="bold" fill={discoveries.includes(site.id) ? '#13212a' : '#fff'}>{i+1}</text>
          </g>)}
          {questPoint&&<circle cx={questPoint.x} cy={questPoint.z} r="10" fill="none" stroke="#79ffc9" strokeWidth="1.5" strokeDasharray="2.5 1.7"/>}
          <circle cx={MARSH_CAVERN_GATE.x} cy={MARSH_CAVERN_GATE.z} r="3.6" fill="#be8cfb" stroke="#13212a" strokeWidth="1"/>
          {marsh && position && Math.abs(position.x) <= 50 && position.z >= -61 && position.z <= 31 && <circle cx={position.x} cy={position.z} r="3.6" fill="#60fadc" stroke="#112832" strokeWidth="1.5"/>}
        </svg>
        <div><strong>{wetland} · {found}/{SALT_MARSH_SITES.length}</strong>
          {SALT_MARSH_SITES.map((site,i) => {
            const known = discoveries.includes(site.id);
            return <div key={site.id} data-region-site={site.id} data-fantasia-discovered={known ? site.id : undefined}>
              <b>{i+1}</b> {known ? t(site.nameJa,site.nameEn) : t('未発見','Unknown')}
            </div>;
          })}
          <div><b style={{color:'#5de4d8'}}>┋</b> {t('葦灯の浅瀬（近道）','Reedlight Ford · shortcut')}</div>
          {marsh&&(questTarget||marshQuest?.phase==='done')&&<div data-marsh-quest-objective=""><b>✦</b> {questTitle}<br/>
           {questTarget?questDestination+(questDistance!==null?' · '+questDistance:''):t('完了','Completed')}</div>}
          {stopDistance!==null&&<div><b style={{display:'inline-block',transform:'rotate('+stopBearing+'deg)'}}>↑</b> {t('定期便乗り場','Coach stop')} · {stopDistance}</div>}
          <div><b>◆</b> {t('潮光の洞窟','Tidelight Cavern')}{caveClaimed ? t(' · 真珠を発見',' · Pearl found') : ''}</div>
        </div>
      </div>
    </section>}
    <div className="gf-route-controls">
      {marsh&&questSite&&<button type="button" data-marsh-quest-open={questSite} onClick={()=>{setOpen(false);onQuest();}}>
       {marshQuest?.phase==='done'?t('依頼の記録','Quest record'):t('湿原の依頼','Marsh quest')}
      </button>}
      {transitNear && <button type="button" data-fantasia-transit-open="" onClick={()=>{setOpen(false);onTransit();}}>{t('定期便に乗る','Take the coach')}</button>}
      {nearby && <button type="button" data-fantasia-travel="" data-region-travel=""
        onClick={() => { setOpen(false); onTravel(); }}>
        {japanese ? (marsh ? home+'へ戻る' : wetland+'へ') : (marsh ? 'Return to '+home : 'To '+wetland)} ›
      </button>}
      {caveNear && <button type="button" data-cavern-travel={cavern ? "exit" : "enter"} onClick={()=>{setOpen(false);onCaveTravel();}}>
        {cavern ? t("湿原に戻る","Return to marsh") : t("潮光の洞窟に入る","Enter Tidelight Cavern")} ›
      </button>}
      {!cavern && <button type="button" data-fantasia-region-map="" data-region-map-toggle="" aria-expanded={open}
        aria-controls={open ? panel : undefined} onClick={() => setOpen(v => !v)}>
        <span aria-hidden="true">{open ? '×' : '✧'}</span> {label}
      </button>}
    </div>
  </aside>;
}
export default FantasiaRegionHud;
