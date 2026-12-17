import {guardedFetch} from '@/lib/security-store';
import {type Event} from '@/lib/fights';
import {parseUfcCalendar,parseBoxing,mergeFeed,UFC_FEED,BOXING_FEED,BOXING_SCHEDULE} from '@/lib/feeds';
export const dynamic='force-dynamic';
type Entry={at:number;events:Event[]};
let ufc:Entry|undefined,boxing:Entry|undefined,checking:Promise<void>|undefined,lastAttempt=0;
let ufcOK=false,boxingOK=false,boxingResultsOK=false;
const SIX_HOURS=15*60_000;
const fightWindow=(entries?:Entry)=>entries?.events.some(e=>e.status==='live'||(e.status==='scheduled'&&e.time&&Date.now()>=Date.parse(e.time)-3600_000&&Date.now()< (e.endTime?Date.parse(e.endTime):Date.parse(e.time)+8*3600_000)+3600_000));
async function read(url:string){const r=await guardedFetch('fights',url,{signal:AbortSignal.timeout(12000),headers:{Accept:'application/json, text/calendar, text/plain'}} as RequestInit);if(!r.ok)throw Error('Feed HTTP '+r.status);return r}
async function sync(){
 const now=Date.now();
 const jobs:Promise<void>[]=[];
 if(!ufc||now-ufc.at>(fightWindow(ufc)?120000:SIX_HOURS))jobs.push((async()=>{try{const r=await read(UFC_FEED);ufc={at:Date.now(),events:parseUfcCalendar(await r.text())};ufcOK=true}catch(e){ufcOK=false;console.warn('UFCalendar unavailable',String(e))}})());
 if(!boxing||now-boxing.at>(fightWindow(boxing)?180000:SIX_HOURS))jobs.push((async()=>{try{const r=await read(BOXING_FEED);const events=parseBoxing(await r.json());boxing={at:Date.now(),events};boxingOK=true;boxingResultsOK=true}catch(e){
  // Smaller schedule-only endpoint can still refresh upcoming title bouts.
  try{const r=await read(BOXING_SCHEDULE);const events=parseBoxing(await r.json());boxing={at:Date.now(),events:[...events,...(boxing?.events||[]).filter(e=>e.status==='finished')]};boxingOK=true;boxingResultsOK=false}catch{boxingOK=false;boxingResultsOK=false;console.warn('Open Boxing unavailable',String(e))}
 }})());
 await Promise.all(jobs);
}
export async function GET(){
 if(!checking&&Date.now()-lastAttempt>120_000){lastAttempt=Date.now();checking=sync().finally(()=>{checking=undefined})}
 if(checking)await checking;
 const events=mergeFeed(ufc?.events,boxing?.events);
 const providers=[{name:'UFCalendar',sport:'UFC',status:ufcOK?'connected':ufc?'cached':'snapshot',updatedAt:ufc?new Date(ufc.at).toISOString():null},{name:'Open Boxing',sport:'BOXING',status:boxingOK?(boxingResultsOK?'connected':'schedule only'):boxing?'cached':'snapshot',updatedAt:boxing?new Date(boxing.at).toISOString():null}];
 const updatedAt=ufc||boxing?new Date(Math.max(ufc?.at||0,boxing?.at||0)).toISOString():null;
 return Response.json({events,providers,updatedAt,mode:ufcOK&&boxingOK&&boxingResultsOK?'automatic feeds':ufcOK||boxingOK?'partial automatic feed':ufc||boxing?'cached feed':'curated snapshot',liveRounds:{UFC:'ESPN UFC scoreboard',BOXING:null}},{headers:{'Access-Control-Allow-Origin':'https://bsborden96.github.io','Cache-Control':'private, max-age=60'}});
}
