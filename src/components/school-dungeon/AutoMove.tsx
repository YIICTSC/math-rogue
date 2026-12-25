import React, {useEffect, useRef, useState} from 'react';
import {nextStep,townGoal} from './autoRoute';
import type {SchoolAdventure} from './useSchoolAdventure';
import {TOWN_SERVICES} from './expansion';

type Options = Pick<Parameters<typeof nextStep>[0],'map'|'player'|'enemies'|'items'|'traps'|'known'|'trapSight'> & {
  adventure: SchoolAdventure; blocked:boolean; hp:number;
  move: (dx:-1|0|1,dy:-1|0|1)=>void;
  log:(message:string)=>void;
};
export function useAutoMove(options:Options) {
  const {adventure:a,blocked,hp}=options;
  const s=a.state, town=s.place==='HOME'||s.place==='RELAY';
  const [running,setRunning]=useState(false);
  const latest=useRef(options);
  latest.current=options;
  const disabled=blocked||!!a.panel||!!a.dojoRun||(!town&&a.blocksInput());
  const area=[s.runId,s.floor,s.place].join('/');
  useEffect(()=>{
    if(!running) return;
    const stop=()=>setRunning(false);
    if(disabled||document.hidden){stop();return;}
    const goal=town?townGoal(s.townX??2,a.townDirection.x,a.townBuildings):undefined;
    const trail=new Set<string>();
    let previous='', count=0;
    const startHp=hp;
    const timer=window.setInterval(()=>{
      const o=latest.current, adv=o.adventure, state=adv.state;
      const here=town?String(state.townX??2):o.player.x+','+o.player.y;
      if(document.hidden||o.blocked||adv.panel||o.hp<startHp||here===previous||++count>256) return stop();
      previous=here;
      if(town){
        const x=state.townX??2;
        if(goal===undefined||x===goal) return stop();
        adv.moveTown(Math.sign(goal-x));
        if(Math.abs(goal-x)===1) stop();
        return;
      }
      if(adv.blocksInput()) return stop();
      trail.add(here);
      const step=nextStep({...o,trail,terrain:state.terrain,events:state.events,facilities:state.town?TOWN_SERVICES:[]});
      if(!step){
        o.log(adv.text('オート移動を停止。周囲を確認しよう。','Auto stopped. Check your surroundings.'));
        return stop();
      }
      // Hidden traps do not influence routing. Once stepped on, return control
      // even for effects such as warp which do not reduce HP.
      if(step.stop || o.traps.some(t=>t.x===o.player.x+step.dx && t.y===o.player.y+step.dy)) stop();
      o.move(step.dx,step.dy);
    },town?110:185);
    const interrupt=(e:Event)=>{
      if(e.target instanceof Element && e.target.closest('.dungeon-auto'))return;
      stop();
    };
    window.addEventListener('pointerdown',interrupt,true);
    window.addEventListener('keydown',interrupt,true);
    window.addEventListener('blur',stop);
    document.addEventListener('visibilitychange',stop);
    return ()=>{
      clearInterval(timer);
      window.removeEventListener('pointerdown',interrupt,true);
      window.removeEventListener('keydown',interrupt,true);
      window.removeEventListener('blur',stop);
      document.removeEventListener('visibilitychange',stop);
    };
  },[running,disabled,area]);
  useEffect(()=>setRunning(false),[area]);
  return <button type="button" className="dungeon-auto" disabled={disabled&&!running} aria-pressed={running}
    aria-label={running?a.text('オート移動を停止','Stop auto move'):a.text('オート移動','Auto move')}
    onClick={()=>setRunning(v=>!v)}>{running?a.text('停止','Stop'):a.text('オート','Auto')}</button>;
}
