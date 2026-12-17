import {guardedFetch} from '@/lib/security-store';
import {parseScoreboard,type LiveFeed} from '@/lib/live-clock';
export const dynamic='force-dynamic';
const URL='https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard';
let last:{at:number;feed:LiveFeed}|undefined;
let pending:Promise<LiveFeed>|undefined;
const read=async():Promise<LiveFeed>=>{
 const base={configured:true,source:'ESPN UFC scoreboard',boxing:'unavailable' as const};
 try{
  const r=await guardedFetch('live',URL,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('Scoreboard unavailable');
  const bouts=parseScoreboard(await r.json());
  return {...base,state:'connected',bouts,updatedAt:new Date().toISOString(),message:bouts.length?'UFC provider reports an in-progress bout. Clock updates may be delayed.':'Scoreboard reachable. No in-progress UFC bout reported.'};
 }catch{
  return {...base,state:'unavailable',bouts:[],message:'UFC scoreboard is temporarily unreachable. No clock is estimated.'};
 }
};
export async function GET(){
 const now=Date.now();
 const ttl=last?.feed.bouts.length?15000:60000;
 if(last&&now-last.at<ttl)return Response.json(last.feed,{headers:{'Access-Control-Allow-Origin':'https://bsborden96.github.io','Cache-Control':'private, no-store'}});
 if(!pending)pending=read().then(feed=>{last={at:Date.now(),feed};return feed}).finally(()=>{pending=undefined});
 return Response.json(await pending,{headers:{'Access-Control-Allow-Origin':'https://bsborden96.github.io','Cache-Control':'private, no-store'}});
}
