import {guardedFetch} from '@/lib/security-store';
import {pagesCors} from '@/lib/pages-cors';
import {findFight} from '@/lib/ufc-round-stats';
export const dynamic='force-dynamic';
const cache=new Map<string,{at:number;segments:{name:string;time:string}[]}>();
export async function GET(req:Request){
 const p=new URL(req.url).searchParams,a=p.get('a')||'',b=p.get('b')||'',date=p.get('date')||'',name=p.get('event')||'';
 const reply=(segments:{name:string;time:string}[])=>pagesCors(Response.json({segments},{headers:{'Cache-Control':'no-store'}}));
 if(!a||!b||!/^\d{4}-\d{2}-\d{2}$/.test(date)||name.length>180)return reply([]);
 const d=new Date(date+'T12:00:00Z');if(!Number.isFinite(d.getTime()))return reply([]);
 const n=name.match(/\bUFC\s+(\d{2,4})\b/i),slug=n?'ufc-'+n[1]:'ufc-fight-night-'+d.toLocaleString('en-US',{month:'long',timeZone:'UTC'}).toLowerCase()+'-'+d.getUTCDate()+'-'+d.getUTCFullYear(),key=slug+a+b;
 const old=cache.get(key);if(old&&Date.now()-old.at<300000)return reply(old.segments);
 try{const html=await (await guardedFetch('eventTimes','https://www.ufc.com/event/'+slug,{signal:AbortSignal.timeout(10000)})).text();const id=html.match(/"event_fmid"\s*:\s*"?(\d+)"?/)?.[1];if(!id)return reply([]);const payload=await (await guardedFetch('eventTimes','https://d29dxerjsp82wz.cloudfront.net/api/v3/event/live/'+id+'.json',{signal:AbortSignal.timeout(10000)})).json() as any;const event=payload.LiveEventDetail;if(!findFight(event?.FightCard,a,b))return reply([]);const out=new Map<string,string>();
 for(const f of event.FightCard){const raw=f.CardSegmentStartTime;if(typeof raw!=='string'||!/(Z|[+-]\d\d:\d\d)$/i.test(raw))continue;const t=Date.parse(raw);if(!Number.isFinite(t)||Math.abs(t-d.getTime())>172800000)continue;const label=String(f.CardSegment?.Name||f.CardSegmentName||f.CardSegment||'');const segment=/early/i.test(label)?'Early prelims':/prelim/i.test(label)?'Preliminary card':/main/i.test(label)?'Main card':null;if(segment)out.set(segment,new Date(t).toISOString())}
 const segments=[...out].map(([name,time])=>({name,time})).sort((a,b)=>a.time.localeCompare(b.time));if(cache.size>200)cache.clear();cache.set(key,{at:Date.now(),segments});return reply(segments);
 }catch{return reply([])}
}
