import {db,bindings} from '@/lib/social-server';
const key=async()=>{const secret=bindings.FR_DISCORD_SECRET_KEY;if(!secret||!/^[a-f0-9]{64}$/.test(secret))throw Error('Discord secret storage is not configured');return crypto.subtle.importKey('raw',Uint8Array.from(secret.match(/../g)!,n=>parseInt(n,16)),'AES-GCM',false,['encrypt','decrypt'])};
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=(x:Uint8Array)=>btoa(String.fromCharCode(...x));
const unb64=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function seal(value:string,purpose:'bot'|'odds'){const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(purpose)},await key(),enc.encode(value))))}
export async function openSecret(cipher:string,purpose:'bot'|'odds'){const [iv,data]=cipher.split('.');return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv),additionalData:enc.encode(purpose)},await key(),unb64(data)))}
export const getSettings=()=>db().prepare('SELECT bot_cipher,odds_cipher,last_run,last_status,lock_until FROM fan_discord_settings WHERE id=1').first<{bot_cipher:string|null;odds_cipher:string|null;last_run:number|null;last_status:string|null;lock_until:number}>();
export const ensureSettings=()=>db().prepare('INSERT OR IGNORE INTO fan_discord_settings(id) VALUES(1)').run();
export async function readCache<T>(name:string){const row=await db().prepare('SELECT value,updated FROM fan_discord_cache WHERE key=?').bind(name).first<{value:string;updated:number}>();return row?{value:JSON.parse(row.value) as T,updated:row.updated}:null}
export async function writeCache(name:string,value:unknown){await db().prepare('INSERT INTO fan_discord_cache(key,value,updated) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated=excluded.updated').bind(name,JSON.stringify(value),Date.now()).run()}
