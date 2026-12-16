import {db,digest} from '@/lib/social-server';
export type DiscordApp={application_id:string;public_key:string;name:string;ready:number;updated:number};
export const getDiscordApp=()=>db().prepare('SELECT application_id,public_key,name,ready,updated FROM fan_discord_app WHERE id=1').first<DiscordApp>();
export const discordReady=async()=>!!(await getDiscordApp())?.ready;
export async function redeemDiscordCode(code:unknown,discordId:unknown){
 if(typeof code!=='string'||!/^[a-f0-9]{16}$/.test(code)||typeof discordId!=='string'||!/^\d{17,20}$/.test(discordId))return {error:'Invalid pairing code.'};
 const grant=await db().prepare('DELETE FROM fan_discord_codes WHERE code_hash=? AND expires>? RETURNING member').bind(await digest(code),Date.now()).first<{member:string}>();
 if(!grant)return {error:'Code expired or already used. Generate a fresh one in FightRadar.'};
 const member=await db().prepare('SELECT handle,suspended FROM fan_accounts WHERE member=?').bind(grant.member).first<{handle:string;suspended:number}>();
 if(!member||member.suspended)return {error:'Account unavailable.'};
 const collision=await db().prepare('SELECT member FROM fan_discord_links WHERE discord_id=? AND member<>?').bind(discordId,grant.member).first();
 if(collision)return {error:'Discord account already linked to another FightRadar profile.'};
 await db().prepare('INSERT INTO fan_discord_links(member,discord_id,created) VALUES(?,?,?) ON CONFLICT(member) DO UPDATE SET discord_id=excluded.discord_id,created=excluded.created').bind(grant.member,discordId,Date.now()).run();
 return {handle:member.handle};
}
