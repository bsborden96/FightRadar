const pagesOrigin='https://bsborden96.github.io';
const pagesPrefix='/FightRadar';
const hostedApi='https://fightradar-hq.spbgxrmpnk.chatgpt.site';
const onPages=()=>typeof window!=='undefined'&&window.location.origin===pagesOrigin;
export const apiUrl=(path:string)=>onPages()?hostedApi+path:path;
export const assetUrl=(path:string)=>onPages()&&path.startsWith('/')&&!path.startsWith('//')?pagesPrefix+path:path;

// Older iOS Safari does not implement AbortSignal.timeout.
export function timeoutSignal(ms:number):AbortSignal{if(typeof AbortSignal.timeout==='function')return AbortSignal.timeout(ms);const controller=new AbortController();setTimeout(()=>controller.abort(),ms);return controller.signal}
