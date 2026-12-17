import {db,bindings} from './social-server';
import {readCache,writeCache} from './discord-vault';
// Private, bounded community-data snapshot. Authentication sessions, login codes,
// provider secrets and bot credentials are intentionally never exported.
const tables=['fan_members','fan_accounts','fan_cards','fan_picks','fan_relations','fan_posts','fan_leagues','fan_league_members','fan_reports','fan_discord_links','fan_discord_subscriptions','fan_discord_personal_alerts','fan_bug_reports','fan_notification_reads','fan_daily_activity'];
export async function runCommunityBackup(){
 const day=new Date().toISOString().slice(0,10),key='private-backups/community-'+day+'.json',now=Date.now();
 if((await readCache<{day:string;ok:boolean}>('backup:status'))?.value?.day===day&&(await readCache<{ok:boolean}>('backup:status'))?.value?.ok)return;
 const lock=await db().prepare("INSERT INTO fan_discord_cache(key,value,updated) VALUES('backup:lock','0',?) ON CONFLICT(key) DO UPDATE SET updated=excluded.updated WHERE fan_discord_cache.updated<? RETURNING key").bind(now,now-3600000).first();if(!lock)return;
 try{
  const results=await db().batch(tables.map(t=>db().prepare('SELECT * FROM '+t+' LIMIT 5001')));
  if(results.some(r=>r.results.length>5000))throw Error('Backup exceeds current row limit');
  const data=Object.fromEntries(tables.map((name,i)=>[name,results[i].results]));
  const backup=JSON.stringify({version:1,created:new Date().toISOString(),tables:data});
  if(new TextEncoder().encode(backup).length>8*1024*1024)throw Error('Backup exceeds current size limit');
  await bindings.BUCKET.put(key,backup,{httpMetadata:{contentType:'application/json'}});
  const files=await bindings.BUCKET.list({prefix:'private-backups/community-',limit:100});
  for(const file of files.objects)if(file.uploaded.getTime()<now-7*86400000)await bindings.BUCKET.delete(file.key);
  await writeCache('backup:status',{day,ok:true,created:now,rows:results.reduce((n,r)=>n+r.results.length,0)});
 }catch{await writeCache('backup:status',{day,ok:false,created:now,reason:'Backup failed or exceeded limits; check storage.'})}
}
