import {useState} from 'react';

export function useStudyProgressTheme(){
  const key='gakuro-study-progress-theme';
  const [theme,setTheme]=useState<'dark'|'light'>(()=>{
    try{const saved=localStorage.getItem(key);if(saved==='dark'||saved==='light')return saved;}catch{/* private storage denied */}
    return 'dark';
  });
  return [theme,()=>{
    const next=theme==='dark'?'light':'dark';
    setTheme(next);
    try{localStorage.setItem(key,next);}catch{/* current view still changes */}
  }] as const;
}
