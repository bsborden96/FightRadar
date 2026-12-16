import {Client,GatewayIntentBits,REST,Routes,SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder} from 'discord.js';
import fs from 'node:fs/promises';
const {DISCORD_TOKEN,DISCORD_APPLICATION_ID,DISCORD_GUILD_ID,FIGHTRADAR_URL,FIGHTRADAR_SERVICE_TOKEN,FR_BOT_LINK_KEY}=process.env;
if(!DISCORD_TOKEN||!DISCORD_APPLICATION_ID)throw new Error('Set DISCORD_TOKEN and DISCORD_APPLICATION_ID in .env');
const snapshot=JSON.parse(await fs.readFile(new URL('./snapshot.json',import.meta.url),'utf8'));
const stateFile=new URL('./subscriptions.json',import.meta.url);
let state={channels:{},sent:{},archive:{}};
try{state=JSON.parse(await fs.readFile(stateFile,'utf8'))}catch{}
state.archive??={};state.channels??={};state.sent??={};
const save=()=>fs.writeFile(stateFile,JSON.stringify(state,null,2));
let events=snapshot,source='dated snapshot',lastFetch=0;
async function refresh(){
 if(Date.now()-lastFetch<300000)return;lastFetch=Date.now();
 if(!FIGHTRADAR_URL)return;
 try{const r=await fetch(new URL('/api/fights',FIGHTRADAR_URL),{headers:FIGHTRADAR_SERVICE_TOKEN?{'OAI-Sites-Authorization':'Bearer '+FIGHTRADAR_SERVICE_TOKEN}:{}});if(!r.ok)throw Error(String(r.status));const d=await r.json();if(Array.isArray(d.events)){events=d.events;source=d.mode}}catch(e){console.error('Feed unavailable; retaining previous data:',e.message);source='last available snapshot'}
}
const commands=['upcoming','ufc','boxing','tonight','weekend','results'].map(n=>new SlashCommandBuilder().setName(n).setDescription('FightRadar: '+n));
commands.push(new SlashCommandBuilder().setName('fightcard').setDescription('Search for an event or fighter').addStringOption(o=>o.setName('search').setDescription('Event or fighter name').setRequired(true)),new SlashCommandBuilder().setName('subscribe').setDescription('Enable or disable fight reminders in this channel').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild).addBooleanOption(o=>o.setName('enabled').setDescription('Enable reminders').setRequired(true)));
commands.push(new SlashCommandBuilder().setName('link').setDescription('Link a FightRadar profile using a one-time pairing code').addStringOption(o=>o.setName('code').setDescription('Pairing code from FightRadar account settings').setRequired(true)));
const rest=new REST({version:'10'}).setToken(DISCORD_TOKEN);
await rest.put(DISCORD_GUILD_ID?Routes.applicationGuildCommands(DISCORD_APPLICATION_ID,DISCORD_GUILD_ID):Routes.applicationCommands(DISCORD_APPLICATION_ID),{body:commands.map(c=>c.toJSON())});
const client=new Client({intents:[GatewayIntentBits.Guilds]});
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const keyOf=f=>[f.a,f.b].sort().join('|');
const currentArchive=()=>Object.fromEntries(events.map(e=>[e.id,{status:e.status,date:e.date,time:e.time,card:e.fights.map(keyOf).sort().join(';'),results:Object.fromEntries(e.fights.filter(f=>f.winner).map(f=>[keyOf(f),[f.winner,f.method,f.round].join('|')]))}]));
const display=e=>`${e.sport} • ${e.name}\n${e.fights[0].a} vs ${e.fights[0].b}\n${e.date} · ${e.time?'<t:'+Math.floor(new Date(e.time).getTime()/1000)+':t>':'Time TBA'} · ${e.network}`;
client.on('interactionCreate',async i=>{
 if(!i.isChatInputCommand())return;
 try{
  await i.deferReply({ephemeral:['subscribe','link'].includes(i.commandName)});
  await refresh();
  const cmd=i.commandName;
  if(cmd==='link'){if(!FIGHTRADAR_URL||!FR_BOT_LINK_KEY){await i.editReply('Account linking is not configured yet.');return}const r=await fetch(new URL('/api/social',FIGHTRADAR_URL),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+FR_BOT_LINK_KEY},body:JSON.stringify({action:'discordRedeem',code:i.options.getString('code').trim().toLowerCase(),discordId:i.user.id})});const d=await r.json();await i.editReply(r.ok?'Linked to FightRadar @'+d.handle+'.':'Unable to link: '+(d.error||'Try another code.'));return}
  if(cmd==='subscribe'){if(!i.guildId||!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)){await i.editReply('Manage Server permission required.');return}if(i.options.getBoolean('enabled')){state.channels[i.guildId]=i.channelId;state.archive[i.guildId]=currentArchive()}else{delete state.channels[i.guildId];delete state.archive[i.guildId]};await save();await i.editReply('Fight reminders '+(state.channels[i.guildId]?'enabled here.':'disabled.'));return}
  const upcoming=events.filter(e=>e.status==='scheduled'&&e.date>=day()).sort((a,b)=>a.date.localeCompare(b.date));
  let matches=upcoming;
  if(cmd==='ufc')matches=upcoming.filter(e=>e.sport==='UFC');
  if(cmd==='boxing')matches=upcoming.filter(e=>e.sport==='BOXING');
  if(cmd==='tonight')matches=upcoming.filter(e=>e.date===day());
  if(cmd==='weekend'){const d=new Date(day()+'T12:00:00Z');const offset=(6-d.getUTCDay()+7)%7;d.setUTCDate(d.getUTCDate()+(d.getUTCDay()===0?-1:offset));const sat=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()+1);matches=upcoming.filter(e=>e.date>=sat&&e.date<=d.toISOString().slice(0,10))}
  if(cmd==='results')matches=events.filter(e=>e.status==='finished').sort((a,b)=>b.date.localeCompare(a.date));
  if(cmd==='fightcard'){const q=i.options.getString('search').toLowerCase();matches=events.filter(e=>[e.name,...e.fights.flatMap(f=>[f.a,f.b])].join(' ').toLowerCase().includes(q)).slice(0,3)}
  if(!matches.length){await i.editReply('No matching fights in the available feed.');return}
  const embed=new EmbedBuilder().setTitle('FightRadar • '+cmd).setColor(0xb9f45d).setFooter({text:'Data: '+source+' • Check the source for changes'});
  for(const e of matches.slice(0,6)){const value=cmd==='fightcard'?e.fights.map(f=>f.a+' vs '+f.b+(f.winner?' — '+f.winner+' ('+f.method+')':'')).join('\n'):cmd==='results'?e.fights.map(f=>(f.winner||'Result unavailable')+' · '+(f.method||'')+(f.round?' · Round '+f.round:'')).join('\n'):display(e);embed.addFields({name:cmd==='fightcard'||cmd==='results'?e.name+' · '+e.date:e.sport+' · '+e.date,value:(value+'\n[Source]('+e.source+')').slice(0,1024)})}
  await i.editReply({embeds:[embed]});
 }catch(e){console.error(e);if(i.deferred)await i.editReply('Could not complete this command.').catch(()=>{});}
});
let notifying=false;
async function notifications(){
 if(notifying)return;notifying=true;
 try{
 await refresh();
 if(!['automatic feeds','partial automatic feed'].includes(source))return;
 const archive=currentArchive();
 for(const [guild,channelId] of Object.entries(state.channels)){
  try{
   const channel=await client.channels.fetch(channelId);if(!channel?.isTextBased()||!('send'in channel))continue;
   const prior=state.archive[guild];if(!prior){state.archive[guild]=archive;await save();continue}
   async function send(id,message){const k=guild+':'+id;if(state.sent[k])return;await channel.send({content:message.slice(0,1900),allowedMentions:{parse:[]}});state.sent[k]=Date.now();await save()}
   for(const e of events){
    const old=prior[e.id],now=archive[e.id];
    if(!old&&e.status==='scheduled'&&e.date>=day())await send('new:'+e.id,'🥊 **New fight announced**\n'+display(e)+'\n'+e.source);
    if(old&&e.status==='scheduled'&&(old.date!==now.date||old.time!==now.time||old.card!==now.card))await send('change:'+e.id+':'+now.date+':'+now.time+':'+now.card,'🗓️ **Fight card updated**\n'+display(e)+'\n'+e.source);
    if(old){for(const f of e.fights.filter(f=>f.winner&&old.results[keyOf(f)]!==now.results[keyOf(f)]))await send('result:'+e.id+':'+keyOf(f)+':'+now.results[keyOf(f)],'🏆 **Fight result**\n'+f.a+' vs '+f.b+'\n'+f.winner+' · '+(f.method||'Result')+(f.round?' · R'+f.round:'')+'\n'+e.source)}
    if(e.status==='scheduled'&&e.date>=day()){
     const due=e.time?new Date(e.time).getTime()-Date.now():Infinity;
     const reminder=e.date===day()?'day':due>0&&due<7*86400000?'week':null;
     if(reminder)await send('reminder:'+e.id+':'+reminder,'🥊 **FightRadar reminder**\n'+display(e)+'\n'+e.source)
    }
   }
   state.archive[guild]=archive;await save();
  }catch(e){console.error('Notification failed',e.message)}
 }
 }finally{notifying=false}
}
client.once('ready',()=>{console.log('FightRadar online as '+client.user.tag);notifications();setInterval(notifications,300000)});
await client.login(DISCORD_TOKEN);
