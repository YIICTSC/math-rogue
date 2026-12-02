import assert from 'node:assert/strict';
import {build} from 'esbuild';

const source=await build({stdin:{contents:`
  export * from './src/music-creator/useStudioHistory';
  export * from './src/music-creator/project';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const {createStudioHistory,studioHistoryReducer:reduce,studioHistoryShortcut:shortcut,makeProject,HISTORY_LIMIT}
  =await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].text).toString('base64'));
const initial=makeProject('Song','Keys'), blob=new Blob([new Uint8Array([1,2,3])]);
initial.tracks[0].clips.push({id:'clip',start:0,trimStart:0,trimEnd:1,duration:1,audio:blob});
const edit=(state,bpm,group,at=0)=>reduce(state,{type:'edit',update:project=>({...project,bpm}),group,at});
let state=createStudioHistory(initial);
assert.equal(reduce(state,{type:'edit',update:p=>p,at:0}),state);
state=reduce(state,{type:'beginGroup',key:'tempo'});
state=edit(state,120,'tempo',0);
state=edit(state,130,'tempo',2200);
assert.equal(state.past.length,1,'Slow pointer movement stays in its gesture');
state=reduce(state,{type:'endGroup'});
state=reduce(state,{type:'beginGroup',key:'tempo'});
state=edit(state,140,'tempo',2300);
state=reduce(state,{type:'endGroup'});
state=edit(state,150,'tempo',2400);
state=edit(state,151,'tempo',2500);
assert.equal(state.past.length,3,'Different gestures separate; adjacent keyboard repeats group');
state=edit(state,152,'tempo',3600);
assert.equal(state.past.length,4,'Separate keyboard edits stay separate');
for(const expected of [151,140,130,initial.bpm]) {
  state=reduce(state,{type:'undo'});
  assert.equal(state.project.bpm,expected);
  assert.equal(state.project.tracks[0].clips[0].audio,blob,'Recording Blob not duplicated');
}
assert.equal(state.project,initial);
assert.equal(reduce(state,{type:'undo'}),state);
state=reduce(state,{type:'redo'});
assert.equal(state.project.bpm,130);
state=edit(state,101);
assert.equal(state.future.length,0,'New edit after undo discards redo');
for(let i=0;i<HISTORY_LIMIT+10;i++) state=edit(state,120+i);
assert.equal(state.past.length,HISTORY_LIMIT);
const opened=makeProject('Opened','Keys');
state=reduce(state,{type:'reset',project:opened});
assert.deepEqual(state,createStudioHistory(opened),'Loading another song drops edit history');
const base={key:'z',ctrlKey:true,metaKey:false,altKey:false,shiftKey:false,repeat:false,isComposing:false,defaultPrevented:false,target:null};
assert.equal(shortcut(base),'undo');
assert.equal(shortcut({...base,ctrlKey:false,metaKey:true}),'undo');
assert.equal(shortcut({...base,shiftKey:true,key:'Z'}),'redo');
assert.equal(shortcut({...base,ctrlKey:false,metaKey:true,shiftKey:true}),'redo');
assert.equal(shortcut({...base,key:'y'}),'redo');
for(const patch of [{altKey:true},{isComposing:true},{repeat:true},{defaultPrevented:true},{target:{closest:()=>({})}}])
  assert.equal(shortcut({...base,...patch}),null);
console.log('PASS grouped and bounded history, branch/reset, Blob identity, and keyboard conventions');
