import {db,bindings,digest} from './social-server';
import {readCache,writeCache} from './discord-vault';
// Structured community records only. No session tokens, login codes, API keys or bot credentials.
export const backupTables=['fan_members','fan_accounts','fan_cards','fan_picks','fan_relations','fan_posts','fan_leagues','fan_league_members','fan_reports','fan_discord_links','fan_discord_subscriptions','fan_discord_personal_alerts','fan_bug_reports','fan_notification_reads','fan_daily_activity','fr_deleted_accounts','fr_security_audit'] as const;
export type BackupStatus={day:string;ok:boolean;created:number;verifiedAt?:number;rows?:number;bytes?:number;retainedBytes?:number;retainedCount?:number;rowCounts?:Record<string,number>;reason?:string};
const MAX_BYTES=8*1024*1024,MAX_ROWS=5000;
export function validateSnapshot(raw:string,expected:Record<string,number>){
 const backup=JSON.parse(raw);
 if(backup.version!==2||!backup.tables||Object.keys(backup.tables).length!==backupTables.length)throw Error('Unexpected snapshot schema');
 for(const t of backupTables)if(!Array.isArray(backup.tables[t])||backup.tables[t].length!==expected[t]||backup.tables[t].length>MAX_ROWS||backup.tables[t].some((row:any)=>!row||typeof row!=='object'||Array.isArray(row)))throw Error('Snapshot row verification failed');
 return backup;
}
export async function runCommunityBackup(){
 const day=new Date().toISOString().slice(0,10),key='private-backups/community-'+day+'.json',now=Date.now();
 const previous=await readCache<BackupStatus>('backup:status');
 if(previous?.value.day===day&&previous.value.ok&&previous.value.verifiedAt)return previous.value;
 const lock=await db().prepare("INSERT INTO fan_discord_cache(key,value,updated) VALUES('backup:lock','0',?) ON CONFLICT(key) DO UPDATE SET updated=excluded.updated WHERE fan_discord_cache.updated<? RETURNING key").bind(now,now-3600000).first();if(!lock)return previous?.value||null;
 try{
  const results=await db().batch(backupTables.map(t=>db().prepare('SELECT * FROM '+t+' LIMIT '+(MAX_ROWS+1))));
  if(results.some(r=>r.results.length>MAX_ROWS))throw Error('Backup exceeds current row limit');
  const data=Object.fromEntries(backupTables.map((name,i)=>[name,results[i].results]));
  const rowCounts=Object.fromEntries(backupTables.map(name=>[name,data[name].length]));
  const backup=JSON.stringify({version:2,created:new Date().toISOString(),tables:data}),bytes=new TextEncoder().encode(backup).length;
  if(bytes>MAX_BYTES)throw Error('Backup exceeds current size limit');
  const sha=await digest(backup);
  // Store, then read back and verify exact content and table counts before rotating safe copies.
  await bindings.BUCKET.put(key,backup,{httpMetadata:{contentType:'application/json'},customMetadata:{sha256:sha}});
  const object=await bindings.BUCKET.get(key);if(!object)throw Error('Stored backup missing');
  const stored=await object.text();if(await digest(stored)!==sha||object.customMetadata?.sha256!==sha)throw Error('Backup checksum mismatch');
  validateSnapshot(stored,rowCounts);
  const files=await bindings.BUCKET.list({prefix:'private-backups/community-',limit:100});
  const retained=files.objects.filter(file=>file.uploaded.getTime()>=now-7*86400000);
  for(const file of files.objects)if(file.uploaded.getTime()<now-7*86400000)await bindings.BUCKET.delete(file.key);
  const status:BackupStatus={day,ok:true,created:now,verifiedAt:Date.now(),rows:results.reduce((n,r)=>n+r.results.length,0),bytes,retainedBytes:retained.reduce((n,f)=>n+f.size,0),retainedCount:retained.length,rowCounts};
  await writeCache('backup:status',status);return status;
 }catch{const status:BackupStatus={day,ok:false,created:now,reason:'Backup or integrity check failed or exceeded limits; review storage.'};await writeCache('backup:status',status);return status}
}
