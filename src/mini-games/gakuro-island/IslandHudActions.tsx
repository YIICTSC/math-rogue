import {Children,isValidElement,useEffect,useRef,type ReactNode} from 'react';
import {Ellipsis} from 'lucide-react';

type NearbyProps=Record<string,unknown>;

function actionPriority(node:ReactNode){
 if(!isValidElement<NearbyProps>(node))return 100;
 const p=node.props;
 if('data-resident-building-request' in p&&p['data-resident-building-request'])return 0;
 if('data-island-talk' in p||'data-island-lodge-visitor-talk' in p||'data-island-festival-talk' in p)return 1;
 if('data-island-facility-entry' in p||'data-island-enter-home' in p||'data-island-neighbor-entry' in p||'data-island-lodge-entrance' in p||'data-island-harbor-entry' in p)return 2;
 return 3;
}

/** Show the nearest useful action, without taking the others away. */
export default function IslandHudActions({children,moreLabel}:{children:ReactNode;moreLabel:string}){
 const actions=Children.toArray(children).sort((a,b)=>actionPriority(a)-actionPriority(b));
 const context=actions.map(node=>isValidElement<NearbyProps>(node)
  ? [node.key,node.props['data-island-talk'],node.props['data-island-facility-entry'],node.props['data-island-lodge-visitor-talk']].join(':'):String(node)).join('|');
 const disclosure=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
  if(disclosure.current)disclosure.current.open=false;
 },[context]);
 if(!actions.length)return null;
 return <div className="island-hud-context" data-island-context-actions>
  <div className="island-hud-quick">{actions[0]}</div>
  {actions.length>1&&<details className="island-hud-more" ref={disclosure}>
   <summary aria-label={moreLabel} title={moreLabel}><Ellipsis size={20} aria-hidden="true"/></summary>
   <div className="island-hud-more-list" aria-label={moreLabel}>{actions.slice(1)}</div>
  </details>}
 </div>;
}
