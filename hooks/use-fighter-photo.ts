"use client";
import {useEffect,useMemo,useRef,useState} from 'react';
import {apiUrl,timeoutSignal} from '@/lib/client-urls';
import {knownProfile,catalogPhoto,profileKey,type Profile} from '@/lib/profile-data';
type Sport='UFC'|'BOXING';
const fetched=new Map<string,{value:Profile|null,at:number}>();
const inFlight=new Map<string,Promise<Profile|null>>();
const queue:(()=>void)[]=[];let active=0;
function pump(){while(active<4&&queue.length){active++;queue.shift()!()}}
function request(name:string,sport:Sport){const key=sport+':'+profileKey(name),old=fetched.get(key);if(old&&Date.now()-old.at< (old.value?3600000:300000))return Promise.resolve(old.value);if(inFlight.has(key))return inFlight.get(key)!;
 const p=new Promise<Profile|null>(resolve=>{queue.push(async()=>{let val:Profile|null=null;try{const r=await fetch(apiUrl('/api/photos?name='+encodeURIComponent(name)+'&sport='+sport),{signal:timeoutSignal(25000)});if(r.ok){const d:any=await r.json();if(d.photo?.photo)val=d.photo}}catch{}fetched.set(key,{value:val,at:Date.now()});resolve(val);active--;inFlight.delete(key);pump()});pump()});inFlight.set(key,p);return p}
export function useFighterPhoto(name:string,sport?:Sport,profile?:Profile){
 const ref=useRef<HTMLElement|null>(null),[visible,setVisible]=useState(false),[broken,setBroken]=useState<string[]>([]),[remote,setRemote]=useState<Profile|null>(null);
 const seed=knownProfile(name),catalog=catalogPhoto(name),resolvedSport:Sport=sport||(seed?.sourceName?.includes('UFC')||seed?.credit==='UFC'?'UFC':'BOXING');
 useEffect(()=>{setBroken([]);setRemote(null)},[name,resolvedSport]);
 useEffect(()=>{const el=ref.current;if(!el)return;if(!('IntersectionObserver'in window)){setVisible(true);return}const o=new IntersectionObserver(ent=>{if(ent.some(x=>x.isIntersecting)){setVisible(true);o.disconnect()}},{rootMargin:'200px'});o.observe(el);return()=>o.disconnect()},[name]);
 const choices=useMemo(()=>[profile,seed,catalog,...(seed?.originalPhoto?[{...seed,photo:seed.originalPhoto}]:[]),remote].filter((x):x is Profile=>!!x?.photo),[profile?.photo,seed?.photo,catalog?.photo,seed?.originalPhoto,remote?.photo]);
 const photo=choices.find(p=>!broken.includes(p.photo!));
 useEffect(()=>{if(!visible||photo||name==='TBA'||!name||remote)return;let alive=true;request(name,resolvedSport).then(v=>{if(alive)setRemote(v)});return()=>{alive=false}},[visible,photo?.photo,name,resolvedSport,remote]);
 return {ref,photo,fail:()=>{if(photo?.photo)setBroken(b=>b.includes(photo.photo!)?b:[...b,photo.photo!])},action:profile?.actionPhoto?profile:catalog?.actionPhoto?catalog:remote?.actionPhoto?remote:seed};
}
