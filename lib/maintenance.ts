import {db,bindings} from './social-server';
import {readCache,writeCache} from './discord-vault';
import {runCommunityBackup,type BackupStatus} from './community-backup';
export type MaintenanceStatus={day:string;checkedAt:number;ok:boolean;expiredSessions:number;expiredCodes:number;pendingAvatars:number};
export async function maintenanceStatus(){
 const [backup,maintenance]=await Promise.all([readCache<BackupStatus>('backup:status'),readCache<MaintenanceStatus>('maintenance:status')]);
 return {backup:backup?.value||null,maintenance:maintenance?.value||null};
}
export async function runMaintenance(){
 const day=new Date().toISOString().slice(0,10),now=Date.now();
 const previous=await readCache<MaintenanceStatus>('maintenance:status');
 if(previous?.value.day===day&&previous.value.ok)return maintenanceStatus();
 const lock=await db().prepare("INSERT INTO fan_discord_cache(key,value,updated) VALUES('maintenance:lock','0',?) ON CONFLICT(key) DO UPDATE SET updated=excluded.updated WHERE fan_discord_cache.updated<? RETURNING key").bind(now,now-3600000).first();
 if(!lock)return maintenanceStatus();
 const status:MaintenanceStatus={day,checkedAt:now,ok:false,expiredSessions:0,expiredCodes:0,pendingAvatars:0};
 try{
  const results=await db().batch(['fan_sessions','fan_login_codes','fan_discord_codes'].map(t=>db().prepare('DELETE FROM '+t+' WHERE rowid IN (SELECT rowid FROM '+t+' WHERE expires<=? LIMIT 2000)').bind(now)));
  status.expiredSessions=results[0].meta.changes||0;status.expiredCodes=(results[1].meta.changes||0)+(results[2].meta.changes||0);
  const avatars=await db().prepare('SELECT provider_hash,avatar_key FROM fr_deleted_accounts WHERE avatar_key IS NOT NULL LIMIT 25').all<{provider_hash:string;avatar_key:string}>();
  for(const row of avatars.results)try{await bindings.BUCKET.delete(row.avatar_key);await db().prepare('UPDATE fr_deleted_accounts SET avatar_key=NULL WHERE provider_hash=?').bind(row.provider_hash).run()}catch{}
  status.pendingAvatars=(await db().prepare('SELECT COUNT(*) n FROM fr_deleted_accounts WHERE avatar_key IS NOT NULL').first<{n:number}>())?.n||0;
  const backup=await runCommunityBackup();status.ok=!!backup?.ok&&!!backup.verifiedAt&&backup.day===day&&status.pendingAvatars===0;
 }catch{/* status is reported to administrator; never allow maintenance failure to block alerts */}
 await writeCache('maintenance:status',status);return maintenanceStatus();
}
