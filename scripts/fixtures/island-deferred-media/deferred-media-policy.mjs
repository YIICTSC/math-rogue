/** Development-only policy fixture. App shell and package/offline assets always stay on the app origin. */
const localHost = '127.0.0.1';
const mediaExt = /\.(?:webp|png|jpe?g|avif|glb)$/iu;
const optionalFolders = ['sprites/magic/events/', 'sprites/high-school/events/', 'event-illustrations/', 'models/gakuro-island/'];
const deniedQueryOrPath = /[:?#%\\\u0000-\u001f\u007f]/u;
const safeRelative = input => {
 if(typeof input!=='string'||!input||deniedQueryOrPath.test(input))return null;
 const p=input.normalize('NFC'),parts=p.split('/');
 if(parts.some(s=>!s||s==='.'||s==='..'||s.trim()!==s))return null;
 return {path:p,encoded:parts.map(s=>encodeURIComponent(s)).join('/')};
};
const eligible = path => optionalFolders.some(prefix=>path.startsWith(prefix))&&mediaExt.test(path);
function base(input,{loopback=false}={}){
 try {
  const u=new URL(input);
  if(u.username||u.password||u.search||u.hash||!u.pathname.endsWith('/'))return null;
  if(u.protocol!=='https:'&&!(loopback&&u.protocol==='http:'&&u.hostname===localHost))return null;
  return u;
 }catch{return null;}
}

export function createDeferredMediaPolicy({appBase,mediaBase,enabled=false,allowlist=[],requiredPaths=[],loopback=false}){
 const app=base(appBase,{loopback});
 if(!app)throw new TypeError('Expected an absolute app base ending in slash');
 const media=enabled===true?base(mediaBase,{loopback}):null;
 const paths=new Set(allowlist.map(safeRelative).filter(s=>s&&eligible(s.path)).map(s=>s.path));
 const required=new Set(requiredPaths.map(safeRelative).filter(Boolean).map(s=>s.path));
 return (requested,purpose)=>{
  const safe=safeRelative(requested);
  if(!safe)throw new TypeError('Expected a canonical relative asset path');
  const sameOrigin=new URL(safe.encoded,app).href;
  // Unknown purpose also stays local. Main HTML/JS, offline manifest, and essential school downloads may never be moved.
  if(!media||media.origin===app.origin||purpose!=='optional-media'||!paths.has(safe.path)||required.has(safe.path)){
   return Object.freeze({sameOrigin,alternate:null});
  }
  return Object.freeze({sameOrigin,alternate:new URL(safe.encoded,media).href});
 };
}

export async function fetchDeferredMedia(plan,{request=globalThis.fetch,signal}={}){
 if(plan.alternate){
  try{
   const response=await request(plan.alternate,{signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',mode:'cors'});
   if(response.ok)return response;
   await response.body?.cancel();
  }catch(error){
   if(signal?.aborted)throw error;
  }
 }
 return request(plan.sameOrigin,{signal,credentials:'same-origin',redirect:'error',mode:'same-origin'});
}
