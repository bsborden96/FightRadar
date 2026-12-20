import {guardedFetch} from './security-store';
import {db} from '@/lib/social-server';
import {fighterKey} from '@/lib/fan-tools';
import {getSettings,openSecret,readCache,writeCache} from '@/lib/discord-vault';
import type {Event,Fight} from '@/lib/fights';
export type BoutOdds={sport:Event['sport'];a:string;b:string;date:string;book:string;updated:string;priceA:number;priceB:number};
const sports={UFC:'mma_mixed_martial_arts',BOXING:'boxing_boxing'} as const;
const FOUR_HOURS=4*3600000,MAX_AGE=24*3600000;
export const oddsName=(name:string)=>fighterKey(name.replace(/\s+(?:jr\.?|sr\.?|iii|ii|iv)$/i,''));
const valid=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)>=100&&Math.abs(x)<=1000000;
export function parseOdds(data:unknown,sport:Event['sport']):BoutOdds[]{
 if(!Array.isArray(data))throw Error('Invalid odds feed');const rows:BoutOdds[]=[];
 for(const x of data){if(typeof x?.home_team!=='string'||typeof x.away_team!=='string'||!Number.isFinite(Date.parse(x.commence_time))||!Array.isArray(x.bookmakers))continue;const a=x.home_team,b=x.away_team;
 const books=x.bookmakers.filter((v:any)=>typeof v.title==='string'&&Array.isArray(v.markets)).sort((a:any,b:any)=>Date.parse(b.last_update)-Date.parse(a.last_update));
 for(const book of books){const m=book.markets.find((m:any)=>m.key==='h2h'&&Array.isArray(m.outcomes)),pa=m?.outcomes.find((o:any)=>oddsName(String(o.name||''))===oddsName(a))?.price,pb=m?.outcomes.find((o:any)=>oddsName(String(o.name||''))===oddsName(b))?.price,updated=m?.last_update||book.last_update;if(!valid(pa)||!valid(pb)||!Number.isFinite(Date.parse(updated)))continue;rows.push({sport,a,b,date:x.commence_time,book:book.title.slice(0,60),updated,priceA:pa,priceB:pb});break}
 }
 return rows.slice(0,500);
}
export async function getOdds(refresh=true):Promise<BoutOdds[]>{
 const settings=await getSettings();if(!settings?.odds_cipher)return [];
 const result:BoutOdds[]=[];
 for(const [sport,provider] of Object.entries(sports) as [Event['sport'],string][]){
 const cache=await readCache<BoutOdds[]>('odds:'+sport),attempt=await readCache<number>('odds-attempt:'+sport);
 let rows=cache?.value||[];
 if(refresh&&(!cache||Date.now()-cache.updated>=FOUR_HOURS)&&(!attempt||Date.now()-attempt.updated>=FOUR_HOURS)){
 const claimed=await db().prepare('INSERT INTO fan_discord_cache(key,value,updated) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated=excluded.updated WHERE fan_discord_cache.updated<=? RETURNING key').bind('odds-attempt:'+sport,'0',Date.now(),Date.now()-FOUR_HOURS).first();
 if(claimed)try{const key=await openSecret(settings.odds_cipher,'odds'),url=new URL('https://api.the-odds-api.com/v4/sports/'+provider+'/odds');url.search=new URLSearchParams({apiKey:key,regions:'us',markets:'h2h',oddsFormat:'american'}).toString();const r=await guardedFetch('odds',url,{signal:AbortSignal.timeout(10000)});const remaining=r.headers.get('x-requests-remaining'),used=r.headers.get('x-requests-used'),last=r.headers.get('x-requests-last');if(remaining!==null&&used!==null)await writeCache('odds:quota',{remaining:Number(remaining),used:Number(used),last:last===null?null:Number(last),checked:Date.now()});if(!r.ok)throw Error('Odds unavailable');rows=parseOdds(await r.json(),sport);await writeCache('odds:'+sport,rows)}catch{/* stale, explicitly timestamped data only */}
 }
 result.push(...rows.filter(x=>Date.now()-Date.parse(x.updated)<=MAX_AGE&&Date.parse(x.updated)<=Date.now()+300000));
 }
 return result;
}
export function matchOdds(e:Event,f:Fight,odds:BoutOdds[]){
 const a=oddsName(f.a),b=oddsName(f.b),base=e.time&&Number.isFinite(Date.parse(e.time))?Date.parse(e.time):Date.parse(e.date+'T12:00:00Z');if(!a||!b||a===b||a==='tba'||b==='tba'||e.status==='finished'||f.winner)return null;
 const found=odds.filter(o=>o.sport===e.sport&&Math.abs(Date.parse(o.date)-base)<=36*3600000&&((oddsName(o.a)===a&&oddsName(o.b)===b)||(oddsName(o.a)===b&&oddsName(o.b)===a))).sort((x,y)=>Date.parse(y.updated)-Date.parse(x.updated))[0];if(!found)return null;
 return {...found,priceA:oddsName(found.a)===a?found.priceA:found.priceB,priceB:oddsName(found.a)===a?found.priceB:found.priceA};
}
export const signed=(x:number)=>x>0?'+'+x:String(x);
export function oddsText(e:Event,f:Fight,odds:BoutOdds[]){const o=matchOdds(e,f,odds);return o?'**'+f.a+'** `'+signed(o.priceA)+'`  ·  **'+f.b+'** `'+signed(o.priceB)+'`\n'+o.book+' · <t:'+Math.floor(Date.parse(o.updated)/1000)+':R>':e.status==='finished'||f.winner?'Moneyline: event completed':oddsName(f.a)==='tba'||oddsName(f.b)==='tba'?'Moneyline: matchup not confirmed':'Moneyline: unavailable from feed';}

// One field per bout, never truncate the full card description mid-fight.
export function fightCardOdds(e:Event,odds:BoutOdds[]){
 const rows=e.fights.map(f=>({name:(f.a+' vs '+f.b).slice(0,250),value:f.winner?('**'+f.winner+'** · '+(f.method||'Result')+(f.round?' · R'+f.round:'')).slice(0,300):oddsText(e,f,odds)}));
 const posted=e.fights.filter(f=>!!matchOdds(e,f,odds)).length;
 const eligible=e.fights.filter(f=>!f.winner&&e.status!=='finished'&&oddsName(f.a)!=='tba'&&oddsName(f.b)!=='tba').length;
 return {rows,posted,eligible};
}
