import React from 'react';
import {createRoot} from 'react-dom/client';
import {GameMode} from '../../src/types';
import '../../src/styles.css';
const query=new URLSearchParams(location.search);
const props={onBack:()=>{},problemMode:GameMode.KANJI_2,languageMode:'JAPANESE' as const};
const answerMode=query.get('answer')==='WRITING'?'WRITING':query.get('answer')==='INPUT'?'INPUT':'CHOICE';
const ui=createRoot(document.getElementById('root')!);
if(query.get('game')==='rush'){
  const {default:AfterSchoolRush}=await import('../../src/mini-games/after-school-rush/AfterSchoolRush');
  ui.render(<AfterSchoolRush {...props} answerMode={answerMode}/>);
}else{
  const {default:FlightSchool}=await import('../../src/mini-games/flight-school/FlightSchool');
  ui.render(<FlightSchool {...props}/>);
}
