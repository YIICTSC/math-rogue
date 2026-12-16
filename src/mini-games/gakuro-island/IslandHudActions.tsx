import {Children,isValidElement,useEffect,useRef,type ReactNode} from 'react';
import {Ellipsis} from 'lucide-react';

type NearbyProps=Record<string,unknown>;

function actionPriority(node:ReactNode){
 if(!isValidElement<NearbyProps>(node))return 100;
 const p=node.props;
 if(typeof p['data-island-door-entry']==='string')return -1;
 if('data-resident-building-request' in p&&p['data-resident-building-request'])return 0;
 if(['data-island-facility-entry','data-island-enter-home','data-island-neighbor-entry','data-island-lodge-entrance','data-island-harbor-entry'].some(key=>key in p))return 1;
 if(['data-island-talk','data-island-lodge-visitor-talk','data-island-festival-talk','data-island-mailbox-entry','data-island-learning-board-open'].some(key=>key in p))return 2;
 return 3;
}

/** Show the nearest useful action, without taking the others away. */
export default function IslandHudActions({children,moreLabel}:{children:ReactNode;moreLabel:string}){
 const actions=Children.toArray(children).sort((a,b)=>actionPriority(a)-actionPriority(b));
 // Keep built entrances and nearby residents/fixtures one tap away when two compete.
 const quickCount=actions.length>1&&actionPriority(actions[1])<=2?2:1;
 const context=actions.map(node=>isValidElement<NearbyProps>(node)
  ? [node.key,node.props['data-island-talk'],node.props['data-island-facility-entry'],node.props['data-island-lodge-visitor-talk']].join(':'):String(node)).join('|');
 const disclosure=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  if(disclosure.current)disclosure.current.open=false;
 },[context]);
 if(!actions.length)return null;
 return <div className="island-hud-context" data-island-context-actions>
  <div className="island-hud-quick">{actions.slice(0,quickCount)}</div>
  {actions.length>quickCount&&<details className="island-hud-more" ref={disclosure}>
   <summary aria-label={moreLabel} title={moreLabel}><Ellipsis size={20} aria-hidden="true"/></summary>
   <div className="island-hud-more-list" aria-label={moreLabel}>{actions.slice(quickCount)}</div>
  </details>}
 </div>;
}
