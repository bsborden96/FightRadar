import {db,digest} from '@/lib/social-server';
import {getSettings,ensureSettings,openSecret,readCache,writeCache} from '@/lib/discord-vault';
import {getOdds,oddsText,type BoutOdds} from '@/lib/discord-odds';
import {GET as fightFeed} from '@/app/api/fights/route';
import {fighterKey,named} from '@/lib/fan-tools';
import {fightRadarWebsite} from '@/lib/discord-commands';
import type {Event,Fight} from '@/lib/fights';
type Snapshot={date:string;time:string;winner:string;method:string;round:number;title:string;status:string};
type Notice={id:string;event:Event;fight:Fight;label:string;result:boolean};
const pair=(e:Event,f:Fight)=>e.sport+':'+[fighterKey(f.a),fighterKey(f.b)].sort().join(':');
const nowDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const payload=(n:Notice,odds:BoutOdds[])=>{
 const {event:e,fight:f}=n,stamp=e.time?Date.parse(e.time):NaN,c=e.colors?.[0];
 return {embeds:[{title:n.label+' · '+e.sport,description:'**'+f.a+' vs '+f.b+'**\n'+[f.championship||f.division,e.name,Number.isFinite(stamp)?'<t:'+Math.floor(stamp/1000)+':F>':e.date,e.network].filter(Boolean).join(' · ')+(n.result?'\nResult: '+f.winner+(f.method?' · '+f.method:'')+(f.round?' · Round '+f.round:''):'\n'+oddsText(e,f,odds)),color:c&&/^#[a-f0-9]{6}$/i.test(c)?parseInt(c.slice(1),16):0xef4444,url:fightRadarWebsite,footer:{text:'FightRadar · informational odds may change'}}],allowed_mentions:{parse:[]}}
};
async function discord(token:string,path:string,body:unknown){return fetch('https://discord.com/api/v10'+path,{method:'POST',headers:{Authorization:'Bot '+token,'Content-Type':'application/json','User-Agent':'DiscordBot (https://bsborden96.github.io/FightRadar/, 1.0)'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)})}
export async function runDiscordAlerts(){
 await ensureSettings();const now=Date.now(),claimed=await db().prepare('UPDATE fan_discord_settings SET lock_until=? WHERE id=1 AND lock_until<? RETURNING id').bind(now+9*60000,now).first();
 if(!claimed)return {status:'already running',sent:0};
 let sent=0,queued=0,summary='No alerts configured';
 try{
 const settings=await getSettings();if(!settings?.bot_cipher){summary='Waiting for administrator to enable delivery';return {status:summary,sent,queued}}
 const token=await openSecret(settings.bot_cipher,'bot');
 const subs=(await db().prepare('SELECT guild,channel,sport,created FROM fan_discord_subscriptions LIMIT 250').all<{guild:string;channel:string;sport:string;created:number}>()).results;
 const personal=(await db().prepare('SELECT p.member,p.created,l.discord_id,a.favorites FROM fan_discord_personal_alerts p JOIN fan_discord_links l ON l.member=p.member JOIN fan_accounts a ON a.member=p.member WHERE a.suspended=0 LIMIT 250').all<{member:string;created:number;discord_id:string;favorites:string}>()).results;
 const data=await(await fightFeed()).json() as {events:Event[];providers:{sport:string;status:string}[]};
 const odds=await getOdds();const notices:Notice[]=[];const updated:{sport:string;state:Record<string,Snapshot>}[]=[];
 for(const sport of ['UFC','BOXING'] as const){
 const provider=data.providers.find(p=>p.sport===sport);if(!provider||!['connected','schedule only'].includes(provider.status))continue;
 const previous=await readCache<Record<string,Snapshot>>('alerts:'+sport),state={...(previous?.value||{})};
 for(const e of data.events.filter(x=>x.sport===sport&&x.feed&&x.feed!=='Initial snapshot'))for(const f of e.fights.filter(named)){
 const k=pair(e,f),old=state[k],s:Snapshot={date:e.date,time:e.time||'',winner:f.winner||'',method:f.method||'',round:f.round||0,title:f.championship||'',status:e.status};
 const dateDiff=old?Math.abs(Date.parse(old.date)-Date.parse(e.date)):Infinity;
 const announce=(t:string,id:string,result=false)=>notices.push({id:sport+':'+k+':'+id,event:e,fight:f,label:t,result});
 if(previous&&e.status==='scheduled'&&e.date>=nowDay()){
 if(!old||dateDiff>30*86400000)announce('Fight announced','new:'+e.date);
 else if(old.date!==s.date||old.time!==s.time||old.title!==s.title)announce('Fight updated','change:'+s.date+':'+s.time+':'+s.title);
 }
 if(previous&&provider.status==='connected'&&old&&f.winner&&(old.winner!==s.winner||old.method!==s.method||old.round!==s.round))announce('Fight result','result:'+s.date+':'+s.winner+':'+s.method+':'+s.round,true);
 // Only the day of a scheduled event, and no historical backfill.
 if(e.status==='scheduled'&&e.date===nowDay())announce('Fight day','today:'+e.date);
 state[k]=s;
 }
 for(const [k,s] of Object.entries(state))if(Date.parse(s.date)<now-90*86400000)delete state[k];
 updated.push({sport,state});
 }
 const writes:D1PreparedStatement[]=[];
 for(const n of notices){
 const body=JSON.stringify(payload(n,odds));
 for(const s of subs){if(s.sport!=='ALL'&&s.sport!==n.event.sport)continue;const id=await digest('guild:'+s.guild+':'+n.id);writes.push(db().prepare('INSERT OR IGNORE INTO fan_discord_outbox(id,target,kind,payload,created) VALUES(?,?,?,?,?)').bind(id,s.guild,'guild',body,now))}
 for(const p of personal){let names:string[]=[];try{names=JSON.parse(p.favorites)}catch{}if(!Array.isArray(names)||!names.some(x=>typeof x==='string'&&[fighterKey(n.fight.a),fighterKey(n.fight.b)].includes(fighterKey(x))))continue;const id=await digest('dm:'+p.member+':'+n.id);writes.push(db().prepare('INSERT OR IGNORE INTO fan_discord_outbox(id,target,kind,payload,created) VALUES(?,?,?,?,?)').bind(id,p.member,'dm',body,now))}
 }
 for(let j=0;j<writes.length;j+=50){const rs=await db().batch(writes.slice(j,j+50));queued+=rs.reduce((a,r)=>a+(r.meta.changes||0),0)}
 for(const x of updated)await writeCache('alerts:'+x.sport,x.state);
 // Respect opt-outs, deleted channels, and suspended users before every send.
 const pending=(await db().prepare('SELECT id,target,kind,payload,attempts FROM fan_discord_outbox WHERE sent IS NULL AND retry_after<=? AND attempts<5 AND created>? ORDER BY created LIMIT 15').bind(now,now-2*86400000).all<{id:string;target:string;kind:string;payload:string;attempts:number}>()).results;
 for(const item of pending){
 try{
 let channel:string|undefined;
 if(item.kind==='guild')channel=(await db().prepare('SELECT channel FROM fan_discord_subscriptions WHERE guild=?').bind(item.target).first<{channel:string}>())?.channel;
 else {const user=await db().prepare('SELECT l.discord_id FROM fan_discord_personal_alerts a JOIN fan_discord_links l ON l.member=a.member JOIN fan_accounts f ON f.member=a.member WHERE a.member=? AND f.suspended=0').bind(item.target).first<{discord_id:string}>();if(user){const r=await discord(token,'/users/@me/channels',{recipient_id:user.discord_id});if(r.ok)channel=(await r.json() as {id:string}).id;else if(r.status===429){summary='Discord rate limited delivery; retry scheduled';break}else if(r.status!==403&&r.status!==404)throw Error('DM unavailable')}}
 if(!channel){await db().prepare('UPDATE fan_discord_outbox SET attempts=5 WHERE id=?').bind(item.id).run();continue}
 const response=await discord(token,'/channels/'+channel+'/messages',{...JSON.parse(item.payload),nonce:item.id.slice(0,25),enforce_nonce:true});
 if(response.ok){await db().prepare('UPDATE fan_discord_outbox SET sent=? WHERE id=?').bind(Date.now(),item.id).run();sent++}
 else if(response.status===429){const wait=Number(response.headers.get('Retry-After')||60);await db().prepare('UPDATE fan_discord_outbox SET retry_after=? WHERE id=?').bind(Date.now()+Math.max(60000,wait*1000),item.id).run();break}
 else if(response.status===403||response.status===404)await db().prepare('UPDATE fan_discord_outbox SET attempts=5 WHERE id=?').bind(item.id).run();
 else throw Error('Delivery failed');
 }catch{await db().prepare('UPDATE fan_discord_outbox SET attempts=attempts+1,retry_after=? WHERE id=?').bind(Date.now()+15*60000,item.id).run()}
 }
 await db().prepare('DELETE FROM fan_discord_outbox WHERE created<?').bind(now-90*86400000).run();
 summary='Checked '+updated.length+' feeds · '+queued+' queued · '+sent+' sent';return {status:summary,sent,queued};
 }catch{summary='Alert check failed; will retry';return {status:summary,sent,queued}}
 finally{await db().prepare('UPDATE fan_discord_settings SET lock_until=0,last_run=?,last_status=? WHERE id=1').bind(Date.now(),summary).run()}
}
