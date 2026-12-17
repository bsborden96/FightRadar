import {guardedFetch} from '@/lib/security-store';
import {pagesCors} from '@/lib/pages-cors';
import {findFight,parseBout,type BoutStats} from '@/lib/ufc-round-stats';
export const dynamic='force-dynamic';
const base='https://d29dxerjsp82wz.cloudfront.net/api/v3';
const cache=new Map<string,{at:number;value:any}>();
const inflight=new Map<string,Promise<any>>();
async function get(url:string,ttl:number,json:boolean){
 const old=cache.get(url);if(old&&Date.now()-old.at<ttl)return old.value;
 if(!inflight.has(url))inflight.set(url,(async()=>{const res=await guardedFetch('stats',url,{signal:AbortSignal.timeout(10000),headers:{Accept:json?'application/json':'text/html'}});if(!res.ok)throw Error('Source unavailable');const value=json?await res.json():await res.text();if(cache.size>300)cache.clear();cache.set(url,{at:Date.now(),value});return value})().finally(()=>inflight.delete(url)));
 return inflight.get(url)!;
}
export async function GET(req:Request){
 const p=new URL(req.url).searchParams,a=p.get('a')||'',b=p.get('b')||'',date=p.get('date')||'',name=p.get('event')||'';
 const empty:BoutStats={state:'unavailable',rounds:[]};
 const response=(data:BoutStats)=>pagesCors(Response.json(data,{headers:{'Cache-Control':'no-store'}}));
 if(!a||!b||a.length>100||b.length>100||name.length>180||!/^\d{4}-\d{2}-\d{2}$/.test(date))return response(empty);
 try{
  const n=name.match(/\bUFC\s+(\d{2,4})\b/i),d=new Date(date+'T12:00:00Z');
  if(!Number.isFinite(d.getTime()))return response(empty);
  const slug=n?'ufc-'+n[1]:'ufc-fight-night-'+d.toLocaleString('en-US',{month:'long',timeZone:'UTC'}).toLowerCase()+'-'+d.getUTCDate()+'-'+d.getUTCFullYear();
  const source='https://www.ufc.com/event/'+slug;
  const html=await get(source,86400000,false);
  const id=html.match(/"event_fmid"\s*:\s*"?(\d+)"?/)?.[1];if(!id)return response(empty);
  const event=(await get(base+'/event/live/'+id+'.json',20000,true)).LiveEventDetail;
  const f=findFight(event?.FightCard,a,b);if(!f||!Number.isInteger(f.FightId))return response(empty);
  const detail=await get(base+'/fight/live/'+f.FightId+'.json',15000,true);
  return response({...parseBout(detail,a,b),source});
 }catch{return response(empty)}
}
