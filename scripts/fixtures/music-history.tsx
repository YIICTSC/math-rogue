import React from 'react';
import {createRoot} from 'react-dom/client';
import {makeProject} from '../../src/music-creator/project';
import StudioHistoryButtons from '../../src/music-creator/StudioHistoryButtons';
import {studioHistoryShortcut,useStudioHistory} from '../../src/music-creator/useStudioHistory';

function Harness() {
  const history=useStudioHistory(()=>makeProject('History test','Keys'));
  return <main onKeyDown={event=>{
    const action=studioHistoryShortcut(event.nativeEvent);
    if (action && (action==='undo'?history.canUndo:history.canRedo)) {
      event.preventDefault(); history[action]();
    }
  }}>
    <StudioHistoryButtons language={0} canUndo={history.canUndo} canRedo={history.canRedo}
      onUndo={history.undo} onRedo={history.redo}/>
    <output aria-label="Tempo value">{history.project.bpm}</output>
    <input type="range" aria-label="Tempo" min={60} max={180} value={history.project.bpm}
      onPointerDown={()=>history.beginGroup('tempo')} onPointerUp={history.endGroup}
      onPointerCancel={history.endGroup} onBlur={history.endGroup} onChange={event=>{
        const bpm=event.currentTarget.valueAsNumber;
        history.edit(project=>project.bpm===bpm?project:{...project,bpm},'tempo');
      }}/>
    <input aria-label="Text input" type="text"/>
    <button onClick={()=>history.reset(makeProject('Different song','Keys'))}>Change song</button>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Harness/>);
