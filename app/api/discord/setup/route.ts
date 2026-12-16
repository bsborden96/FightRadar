import {accountAuth,db,cors,reply} from '@/lib/social-server';
import {getDiscordApp} from '@/lib/discord-server';
import {discordCommands,discordEndpoint,discordInvite} from '@/lib/discord-commands';
export const dynamic='force-dynamic';
export async function OPTIONS(){return new Response(null,{status:204,headers:cors})}
const dto=(app:Awaited<ReturnType<typeof getDiscordApp>>)=>({configured:!!app?.ready,name:app?.name||null,applicationId:app?.application_id||null,inviteUrl:app?.ready?discordInvite(app.application_id):null,endpoint:discordEndpoint,commands:discordCommands.map(c=>c.name)});
export async function GET(){try{const a=await getDiscordApp();return reply({configured:!!a?.ready,inviteUrl:a?.ready?discordInvite(a.application_id):null})}catch{return reply({configured:false,inviteUrl:null},503)}}
export async function POST(req:Request){
 try{
  const raw=await req.text();if(raw.length>10000)return reply({error:'Request too large'},413);
  const x=JSON.parse(raw),me=await accountAuth(x);
  if(!me||me.role!=='admin')return reply({error:'Administrator only'},403);
  const current=await getDiscordApp();
  if(x.action==='status')return reply(dto(current));
  if(x.action!=='connect'||typeof x.token!=='string'||!/^[A-Za-z0-9_.-]{30,250}$/.test(x.token))return reply({error:'Enter the bot token from the Discord Developer Portal.'},400);
  // The bot token is used for this HTTPS request only. Never persist, echo, or log it.
  const request=(path:string,method='GET',body?:unknown)=>fetch('https://discord.com/api/v10'+path,{method,headers:{Authorization:'Bot '+x.token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
  const check=await request('/applications/@me');
  if(!check.ok)return reply({error:'Discord did not accept the bot token. Check the Bot tab or reset the token.'},400);
  const app=await check.json() as {id:string;verify_key:string;name:string;interactions_endpoint_url?:string};
  if(!/^\d{17,20}$/.test(app.id)||! /^[a-f0-9]{64}$/i.test(app.verify_key)||!/^fight\s*radar$/i.test(app.name))return reply({error:'Please use a Discord application named FightRadar.'},400);
  if(current&&current.application_id!==app.id)return reply({error:'A different FightRadar application is already connected. Contact the site owner before replacing it.'},409);
  if(app.interactions_endpoint_url&&app.interactions_endpoint_url!==discordEndpoint)return reply({error:'This app already uses a different interactions endpoint. Remove it in the Developer Portal before connecting FightRadar.'},409);
  await db().prepare('INSERT INTO fan_discord_app(id,application_id,public_key,name,ready,updated) VALUES(1,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET public_key=excluded.public_key,name=excluded.name,updated=excluded.updated').bind(app.id,app.verify_key.toLowerCase(),app.name,0,Date.now()).run();
  const endpoint=await request('/applications/@me','PATCH',{interactions_endpoint_url:discordEndpoint});
  if(!endpoint.ok)return reply({error:'Discord could not verify the endpoint. Your app details were saved; try connecting again, or paste the endpoint in General Information and save.'},502);
  // Upsert commands individually so unrelated existing commands are not removed.
  for(const command of discordCommands){
   const registration=await request('/applications/'+app.id+'/commands','POST',command);
   if(!registration.ok)return reply({error:'Discord accepted the endpoint but could not register every command. Try Connect again in a minute.'},502);
  }
  await db().prepare('UPDATE fan_discord_app SET ready=1,updated=? WHERE id=1').bind(Date.now()).run();
  return reply(dto(await getDiscordApp()));
 }catch{return reply({error:'Could not connect to Discord. Try again in a moment.'},503)}
}
