import {useLayoutEffect,useRef,useState} from 'react';
import {labChatValue,LAB_CHAT_MAX_LENGTH} from './chatCommand';

export function WorldLabChat({text,ready,airborne=false,onSend,onClose}:{
  text:{title:string;intro:string;command:string;notReady:string;send:string;cancel:string;invalid:string};
  airborne?:boolean;ready:boolean;onSend:(command:string)=>void;onClose:()=>void;
}){
  const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null);
  const [raw,setRaw]=useState(''),[error,setError]=useState(false);
  const sent=useRef(false),composing=useRef(false);
  useLayoutEffect(()=>{
    const node=dialog.current;
    if(!node)return;
    node.showModal();
    input.current?.focus();
    return()=>{if(node.open)node.close();};
  },[]);
  const submit=()=>{
    if(!ready||composing.current||sent.current)return;
    const value=labChatValue(raw);
    if(!/^[a-z][a-z0-9_-]{0,23}(?:\s|$)/i.test(value)||value.length>LAB_CHAT_MAX_LENGTH){
      setError(true);return;
    }
    sent.current=true;onSend(value);
  };
  return <dialog ref={dialog} className="rpg-world-lab-chat" aria-label={text.title}
    data-gamepad-modal data-lab-airborne={airborne?true:undefined} onCancel={e=>{e.preventDefault();onClose();}}>
    <form onSubmit={e=>{e.preventDefault();submit();}}>
      <h2>{text.title}</h2>
      <p>{text.intro}</p>
      {!ready&&<p role="status">{text.notReady}</p>}
      <label><span>/lab</span><input ref={input} aria-label={text.command} placeholder="build 4"
        maxLength={LAB_CHAT_MAX_LENGTH+5} autoComplete="off" spellCheck={false} value={raw}
        onCompositionStart={()=>{composing.current=true;}}
        onCompositionEnd={()=>{composing.current=false;}}
        onChange={e=>{setRaw(e.target.value);setError(false);}}
        onKeyDown={e=>{
          if(e.key==='Enter'&&!e.nativeEvent.isComposing&&e.nativeEvent.keyCode!==229){
            e.preventDefault();if(!e.repeat)submit();
          }
        }}/></label>
      {error&&<p role="alert">{text.invalid}</p>}
      <div className="rpg-world-lab-chat-actions">
        <button type="button" onClick={onClose}>{text.cancel}</button>
        <button type="submit" disabled={!ready||!raw.trim()}>{text.send}</button>
      </div>
    </form>
  </dialog>;
}
