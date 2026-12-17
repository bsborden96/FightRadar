// Bounded, process-local abuse protection. Durable daily provider caps live in security-store.
const WINDOW=60_000,MAX_KEYS=12000;
type Bucket={minute:number;count:number};
export class RateLimiter {
 private buckets=new Map<string,Bucket>();
 allow(key:string,limit:number,now=Date.now()){
  const minute=Math.floor(now/WINDOW),old=this.buckets.get(key);
  if(old?.minute===minute){if(old.count>=limit)return false;old.count++;return true}
  if(this.buckets.size>=MAX_KEYS){for(const [k,v] of this.buckets){if(v.minute<minute)this.buckets.delete(k)}if(this.buckets.size>=MAX_KEYS)return false}
  this.buckets.set(key,{minute,count:1});return true;
 }
}
export const limiter=new RateLimiter();
export const providerLimits={fights:1000,live:6500,news:350,profiles:1500,photos:1500,rankings:600,roster:600,stats:3000,eventTimes:600,odds:12} as const;
export type Provider=keyof typeof providerLimits;
const publicRoutes:Record<string,{ttl:number;params:string[]}>={
 '/api/fights':{ttl:60,params:[]},'/api/live':{ttl:10,params:[]},'/api/news':{ttl:300,params:[]},
 '/api/photos':{ttl:300,params:['name','sport']},'/api/profiles':{ttl:300,params:['names','sport']},
 '/api/roster':{ttl:300,params:['search']},'/api/rankings':{ttl:300,params:[]},
 '/api/event-times':{ttl:90,params:['a','b','date','event']},'/api/ufc-stats':{ttl:10,params:['a','b','date','event']}
};
export function routeName(path:string){return /^\/api\/rankings\/[a-z0-9-]+$/.test(path)?'/api/rankings':Object.hasOwn(publicRoutes,path)?path:['/api/social','/api/community','/api/experience','/api/discord','/api/discord/setup','/api/discord/tick','/api/account/connect','/api/health'].includes(path)?path:'/api/other'}
export function cachePolicy(url:URL){
 const rule=publicRoutes[routeName(url.pathname)];if(!rule)return null;
 const key=new URL(url.origin+url.pathname);
 for(const p of rule.params){const v=url.searchParams.get(p);if(v!==null)key.searchParams.set(p,v)}
 return {ttl:rule.ttl,key:key.href};
}
export function isSpam(message:string,recentBodies:string[]){
 const normalized=(s:string)=>s.toLowerCase().replace(/\s+/g,' ').trim();
 const body=normalized(message);
 // Community is plain text, but restrict repeated or suspicious URLs without a paid reputation service.
 const links=body.match(/(?:https?:\/\/|www\.)[^\s]+/g)||[];
 if(links.length>2||/\b(?:javascript|data|vbscript):\s*[^\s]/i.test(body))return true;
 for(const link of links){try{const u=new URL(link.startsWith('www.')?'https://'+link:link);if(u.username||u.password||u.hostname==='localhost'||/^(?:127\.|0\.|169\.254\.|10\.|192\.168\.)/.test(u.hostname))return true}catch{return true}}
 return recentBodies.some(s=>normalized(s)===body);
}
