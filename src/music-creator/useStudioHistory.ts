import {useReducer} from 'react';
import type {MusicProject} from './project';

export const HISTORY_LIMIT = 40;
const GROUP_IDLE_MS = 650;
type Group = {key:string; at:number};
type History = {
  project: MusicProject;
  past: MusicProject[];
  future: MusicProject[];
  lastEdit: Group | null;
  gesture: string | null;
};
type Action =
  | {type:'edit'; update:(project:MusicProject)=>MusicProject; group?:string; at:number}
  | {type:'reset'; project:MusicProject}
  | {type:'beginGroup'; key:string}
  | {type:'undo' | 'redo' | 'endGroup'};

export function createStudioHistory(project:MusicProject): History {
  return {project,past:[],future:[],lastEdit:null,gesture:null};
}

// Project edits are immutable. Keep exact references: undoing recordings does
// not clone audio Blobs, note lists or unaffected track data.
export function studioHistoryReducer(state:History, action:Action):History {
  switch (action.type) {
    case 'edit': {
      const next=action.update(state.project);
      if (next===state.project) return state;
      const group=action.group;
      const merge=Boolean(group && state.lastEdit?.key===group &&
        (state.gesture===group || action.at-state.lastEdit.at<=GROUP_IDLE_MS));
      return {project:next,past:merge?state.past:[...state.past,state.project].slice(-HISTORY_LIMIT),
        future:[],lastEdit:group?{key:group,at:action.at}:null,
        gesture:group===state.gesture?state.gesture:null};
    }
    case 'reset':
      return createStudioHistory(action.project);
    case 'beginGroup':
      return {...state,gesture:action.key,lastEdit:null};
    case 'endGroup':
      return state.lastEdit || state.gesture ? {...state,gesture:null,lastEdit:null} : state;
    case 'undo': {
      if (!state.past.length) return state;
      const previous=state.past[state.past.length-1];
      return {project:previous,past:state.past.slice(0,-1),future:[state.project,...state.future],
        lastEdit:null,gesture:null};
    }
    case 'redo': {
      const [following,...future]=state.future;
      if (!following) return state;
      return {project:following,past:[...state.past,state.project],future,lastEdit:null,gesture:null};
    }
  }
}

export function useStudioHistory(initial:MusicProject | (()=>MusicProject)) {
  const [state,dispatch]=useReducer(studioHistoryReducer,initial,
    value=>createStudioHistory(typeof value==='function'?value():value));
  return {
    project:state.project,
    canUndo:state.past.length>0,
    canRedo:state.future.length>0,
    edit:(update:(project:MusicProject)=>MusicProject,group?:string)=>dispatch({type:'edit',update,group,at:Date.now()}),
    reset:(project:MusicProject)=>dispatch({type:'reset',project}),
    beginGroup:(key:string)=>dispatch({type:'beginGroup',key}),
    endGroup:()=>dispatch({type:'endGroup'}),
    undo:()=>dispatch({type:'undo'}),
    redo:()=>dispatch({type:'redo'}),
  };
}

type ShortcutEvent = Pick<KeyboardEvent,'key'|'ctrlKey'|'metaKey'|'altKey'|'shiftKey'|'repeat'|'isComposing'|'defaultPrevented'|'target'>;
export function studioHistoryShortcut(event:ShortcutEvent):'undo'|'redo'|null {
  if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || !(event.ctrlKey || event.metaKey)) return null;
  const target=event.target as Element | null;
  if (target?.closest?.('textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="button"])')) return null;
  switch(event.key.toLowerCase()) {
    case 'z': return event.shiftKey?'redo':'undo';
    case 'y': return event.ctrlKey && !event.shiftKey?'redo':null;
    default: return null;
  }
}
