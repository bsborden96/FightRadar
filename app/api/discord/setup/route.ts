import {auditStatement,guardedFetch} from '@/lib/security-store';
import {ensureSettings,getSettings,seal} from '@/lib/discord-vault';
import {runDiscordAlerts} from '@/lib/discord-alerts';
import {accountAuth,db,cors,reply} from '@/lib/social-server';
import {getDiscordApp} from '@/lib/discord-server';
import {discordCommands,discordEndpoint,discordInvite} from '@/lib/discord-commands';
export const dynamic='force-dynamic';
export async function OPTIONS(){return new Response(null,{status:204,headers:cors})}
const dto=async(app:Awaited<ReturnType<typeof getDiscordApp>>)=>{const settings=await getSettings();return {alertsEnabled:!!settings?.bot_cipher,oddsEnabled:!!settings?.odds_cipher,lastRun:settings?.last_run||null,lastStatus:settings?.last_status||null,configured:!!app?.ready,name:app?.name||null,applicationId:app?.application_id||null,inviteUrl:app?.ready?discordInvite(app.application_id):null,endpoint:discordEndpoint,commands:discordCommands.map(c=>c.name)}};
export async function GET(){try{const a=await getDiscordApp();return reply({configured:!!a?.ready,inviteUrl:a?.ready?discordInvite(a.application_id):null})}catch{return reply({configured:false,inviteUrl:null},503)}}
export async function POST(req:Request){
 try{
  const raw=await req.text();if(raw.length>10000)return reply({error:'Request too large'},413);
  const x=JSON.parse(raw),me=await accountAuth(x);
  if(!me||me.role!=='admin')return reply({error:'Administrator only'},403);
  const current=await getDiscordApp();
  if(x.action==='status')return reply(await dto(current));
  if(x.action==='runAlerts'){const result=await runDiscordAlerts();await auditStatement(me.member,'send_alerts','discord').run();return reply(result)}
  if(x.action==='disableAlerts'){await ensureSettings();await db().batch([db().prepare('UPDATE fan_discord_settings SET bot_cipher=NULL,last_status=? WHERE id=1').bind('Alert delivery disabled by administrator'),auditStatement(me.member,'disable_alerts','discord')]);return reply(await dto(current))}
  if(x.action==='saveOdds'){
   if(typeof x.oddsKey!=='string'||!/^[a-zA-Z0-9_-]{15,150}$/.test(x.oddsKey))return reply({error:'Enter a valid Odds API key.'},400);
   const u=new URL('https://api.the-odds-api.com/v4/sports');u.searchParams.set('apiKey',x.oddsKey);
   const r=await guardedFetch('odds',u,{signal:AbortSignal.timeout(10000)});if(!r.ok)return reply({error:'The Odds API rejected this key. Check it and try again.'},400);
   await ensureSettings();await db().prepare('UPDATE fan_discord_settings SET odds_cipher=? WHERE id=1').bind(await seal(x.oddsKey,'odds')).run();
   await db().batch([db().prepare("DELETE FROM fan_discord_cache WHERE key LIKE 'odds:%' OR key LIKE 'odds-attempt:%'"),auditStatement(me.member,'save_odds','discord')]);
   return reply(await dto(current));
  }
  if(x.action!=='connect'||typeof x.token!=='string'||!/^[A-Za-z0-9_.-]{30,250}$/.test(x.token))return reply({error:'Enter the bot token from the Discord Developer Portal.'},400);
  // The token is retained only when the administrator expressly enables alert delivery, encrypted using a runtime-only key.
  const request=async(path:string,method='GET',body?:unknown)=>{
   const send=()=>fetch('https://discord.com/api/v10'+path,{method,headers:{Authorization:'Bot '+x.token,'Content-Type':'application/json','User-Agent':'DiscordBot (https://bsborden96.github.io/FightRadar/, 1.0)'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
   let response=await send();
   // Respect Discord's rate limit rather than retrying immediately.
   if(response.status===429){const seconds=Number(response.headers.get('Retry-After')||(await response.clone().json().catch(()=>({})) as {retry_after?:number}).retry_after||0);
    if(seconds>0&&seconds<=6){await new Promise(r=>setTimeout(r,Math.ceil(seconds*1000)+150));response=await send()}
   }
   return response;
  };
  const diagnostic=async(response:Response)=>{
   const d=await response.json().catch(()=>({})) as {code?:number;errors?:Record<string,unknown>;retry_after?:number};
   // Never include raw Discord responses or credentials in the UI or log.
   const code=Number.isInteger(d.code)?', code '+d.code:'';
   const fields=Object.keys(d.errors||{}).filter(s=>/^[a-z0-9_]+$/i.test(s)).slice(0,8).join(', ');
   return 'HTTP '+response.status+code+(fields?' · fields: '+fields:'')+(response.status===429&&Number.isFinite(d.retry_after)?' · retry in '+Math.ceil(d.retry_after!)+' seconds':'');
  };
  const check=await request('/applications/@me');
  if(!check.ok)return reply({error:'Discord did not accept the bot token. Check the Bot tab or reset the token.'},400);
  const app=await check.json() as {id:string;verify_key:string;name:string;interactions_endpoint_url?:string};
  if(!/^\d{17,20}$/.test(app.id)||! /^[a-f0-9]{64}$/i.test(app.verify_key)||!/^fight\s*radar$/i.test(app.name))return reply({error:'Please use a Discord application named FightRadar.'},400);
  if(current&&current.application_id!==app.id)return reply({error:'A different FightRadar application is already connected. Contact the site owner before replacing it.'},409);
  if(app.interactions_endpoint_url&&app.interactions_endpoint_url!==discordEndpoint)return reply({error:'This app already uses a different interactions endpoint. Remove it in the Developer Portal before connecting FightRadar.'},409);
  await db().prepare('INSERT INTO fan_discord_app(id,application_id,public_key,name,ready,updated) VALUES(1,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET public_key=excluded.public_key,name=excluded.name,updated=excluded.updated').bind(app.id,app.verify_key.toLowerCase(),app.name,0,Date.now()).run();
  if(app.interactions_endpoint_url!==discordEndpoint){
   const endpoint=await request('/applications/@me','PATCH',{interactions_endpoint_url:discordEndpoint});
   if(!endpoint.ok)return reply({error:'Discord could not verify the endpoint ('+await diagnostic(endpoint)+'). Your app details were saved; try connecting again.'},502);
  }
  const path='/applications/'+app.id+'/commands';
  const existing=await request(path);
  if(!existing.ok)return reply({error:'Discord could not read existing commands ('+await diagnostic(existing)+').'},502);
  const registered=await existing.json() as {id:string;name:string;type:number}[];
  if(!Array.isArray(registered))return reply({error:'Discord returned an unexpected command list. Try again.'},502);
  // New FightRadar apps contain only our commands. Batch registration avoids burst rate limits.
  // Never bulk overwrite an app containing unrelated commands.
  const unrelated=registered.some(c=>c.type!==1||!discordCommands.some(ours=>ours.name===c.name));
  if(!unrelated){
   const response=await request(path,'PUT',discordCommands);
   if(!response.ok)return reply({error:'Discord could not register slash commands ('+await diagnostic(response)+').'},502);
   const installed=await response.json() as {name:string;type:number}[];
   if(!Array.isArray(installed)||!discordCommands.every(c=>installed.some(i=>i.name===c.name&&i.type===1)))return reply({error:'Discord did not confirm all FightRadar commands. Try again.'},502);
  }else{
   for(const command of discordCommands){
    const response=await request(path,'POST',command);
    if(!response.ok)return reply({error:'Discord could not register /'+command.name+' ('+await diagnostic(response)+').'},502);
    if(response.headers.get('X-RateLimit-Remaining')==='0'){const seconds=Number(response.headers.get('X-RateLimit-Reset-After')||0);if(seconds>0&&seconds<=6)await new Promise(r=>setTimeout(r,Math.ceil(seconds*1000)+150))}
   }
  }
  await db().prepare('UPDATE fan_discord_app SET ready=1,updated=? WHERE id=1').bind(Date.now()).run();
  if(x.enableAlerts===true){await ensureSettings();await db().prepare('UPDATE fan_discord_settings SET bot_cipher=? WHERE id=1').bind(await seal(x.token,'bot')).run()}
  await auditStatement(me.member,'connect_discord','discord').run();return reply(await dto(await getDiscordApp()));
 }catch{return reply({error:'Could not connect to Discord. Try again in a moment.'},503)}
}
