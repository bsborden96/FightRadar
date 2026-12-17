import {db,uid} from './social-server';
import {providerLimits,type Provider} from './security-policy';
const day=()=>new Date().toISOString().slice(0,10);
const since=(n:number)=>new Date(Date.now()-n*86400000).toISOString().slice(0,10);
let lastCleanup='';
export async function guardedFetch(provider:Provider,input:RequestInfo|URL,init?:RequestInit){
 const today=day(),cap=providerLimits[provider];
 // Atomic shared cap across Worker isolates: counts attempts, including failed requests.
 const row=await db().prepare('INSERT INTO fr_provider_budget(day,provider,used) VALUES(?,?,1) ON CONFLICT(day,provider) DO UPDATE SET used=used+1 WHERE used<? RETURNING used').bind(today,provider,cap).first();
 if(!row)throw Error('Daily data request budget reached');
 if(lastCleanup!==today){lastCleanup=today;await db().batch([db().prepare('DELETE FROM fr_provider_budget WHERE day<?').bind(since(30)),db().prepare('DELETE FROM fr_security_metrics WHERE day<?').bind(since(30))]).catch(()=>{})}
 return fetch(input,init);
}
export const auditStatement=(actor:string,operation:string,target:string)=>db().prepare('INSERT INTO fr_security_audit(id,actor,operation,target,created) VALUES(?,?,?,?,?)').bind(uid(),actor,operation,target,Date.now());
export async function securitySummary(){
 const today=day();
 const [metrics,budgets,audit,counts,odds]=await Promise.all([
 db().prepare('SELECT route,kind,SUM(count) count FROM fr_security_metrics WHERE day=? GROUP BY route,kind').bind(today).all(),
 db().prepare('SELECT provider,used FROM fr_provider_budget WHERE day=?').bind(today).all<{provider:Provider;used:number}>(),
 db().prepare('SELECT l.operation,l.target,l.created,a.handle actor FROM fr_security_audit l LEFT JOIN fan_accounts a ON a.member=l.actor ORDER BY l.created DESC LIMIT 100').all(),
 db().prepare("SELECT (SELECT COUNT(*) FROM fan_reports WHERE status='open') reports,(SELECT COUNT(*) FROM fan_accounts WHERE suspended=1) suspended").first(),
 db().prepare("SELECT value FROM fan_discord_cache WHERE key='odds:quota'").first<{value:string}>()
 ]);
 const usage=Object.entries(providerLimits).map(([provider,limit])=>({provider,limit,used:budgets.results.find(b=>b.provider===provider)?.used||0}));
 let oddsQuota=null;try{if(odds)oddsQuota=JSON.parse(odds.value)}catch{};return {day:today,metrics:metrics.results,usage,audit:audit.results,counts,oddsQuota};
}
