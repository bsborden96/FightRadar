import {guardedFetch} from '@/lib/security-store';
import {parseRoster,parseOfficialSearch,rosterSource,type RosterFighter} from './ufc-roster-parser';
import {rosterSnapshot} from './ufc-roster';
const ttl=12*3600000;
let cached:{at:number;fighters:RosterFighter[]}|undefined,pending:Promise<RosterFighter[]>|undefined;
const fetchText=async(url:string)=>{const r=await guardedFetch('roster',url,{headers:{Accept:'text/html','User-Agent':'FightRadar/1.0 (public sports roster and athlete reference)'},signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Roster unavailable');return r.text()};
export async function currentRoster(){
 if(cached&&Date.now()-cached.at<ttl)return cached.fighters;
 if(pending)return pending;
 pending=(async()=>{try{
  const cache=typeof caches!=='undefined'?(caches as any).default:undefined;
  const key=new Request('https://fightradar-hq.spbgxrmpnk.chatgpt.site/api/roster-cache-v1');
  const old=await cache?.match(key);
  if(old){const data=await old.json();if(Array.isArray(data)&&data.length>=600){cached={at:Date.now(),fighters:data};return cached.fighters}}
  const fighters=parseRoster(await fetchText(rosterSource));
  if(fighters.length<600)throw Error('Incomplete roster');
  cached={at:Date.now(),fighters};
  try{await cache?.put(key,Response.json(fighters,{headers:{'Cache-Control':'public, max-age=43200'}}))}catch{}
  return fighters;
 }catch{return cached?.fighters||rosterSnapshot}finally{pending=undefined}})();
 return pending;
}
export async function officialSearch(query:string){
 const q=query.trim().slice(0,80);if(q.length<3||!/[\p{L}]/u.test(q))return [];
 try{return parseOfficialSearch(await fetchText('https://www.ufc.com/athletes/all?search='+encodeURIComponent(q)))}catch{return []}
}
