import type Peer from 'peerjs';

/** A PeerServer interruption does not imply an established match channel is down. */
export function keepSportsPeerSignaling(peer:Peer,hasLiveData:()=>boolean,status:(message:string)=>void){
  let stopped=false,attempts=0,timer:ReturnType<typeof setTimeout>|null=null;
  const transient=new Set(['network','disconnected','server-error','socket-error','socket-closed']);
  const cancel=()=>{if(timer!==null)clearTimeout(timer);timer=null;};
  const ready=()=>{attempts=0;cancel();};
  const retry=()=>{
    if(stopped||peer.destroyed||!peer.disconnected||timer!==null||attempts>=6)return;
    const delay=Math.min(4000,350*2**attempts++);
    timer=setTimeout(()=>{timer=null;if(stopped||peer.destroyed||!peer.disconnected)return;
      try{peer.reconnect();}catch{/* Retry while the data connection remains untouched. */}
      if(peer.disconnected)retry();
    },delay);
  };
  const error=(e:{type:string})=>{if(stopped)return;if(transient.has(e.type)){retry();if(hasLiveData())return;}status(`Network: ${e.type}`);};
  const online=()=>{attempts=0;retry();};
  peer.on('open',ready);peer.on('disconnected',retry);peer.on('error',error);
  window.addEventListener('online',online);
  return ()=>{if(stopped)return;stopped=true;cancel();peer.off('open',ready);peer.off('disconnected',retry);peer.off('error',error);window.removeEventListener('online',online);};
}
