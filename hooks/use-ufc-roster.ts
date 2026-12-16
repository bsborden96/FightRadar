"use client";
import {useEffect,useState} from 'react';
import {apiUrl} from '@/lib/client-urls';
import {rosterSnapshot} from '@/lib/ufc-roster';
import type {RosterFighter} from '@/lib/ufc-roster-parser';
import {profileKey} from '@/lib/profile-data';
let saved:RosterFighter[]=rosterSnapshot;
let refreshed=0,pending:Promise<RosterFighter[]>|undefined;
export function useUfcRoster(query=''){
 const [roster,setRoster]=useState(saved),[extra,setExtra]=useState<RosterFighter[]>([]);
 useEffect(()=>{let active=true;
  if(Date.now()-refreshed>3600000&&!pending)pending=fetch(apiUrl('/api/roster')).then(r=>r.json()).then((d:any)=>{if(Array.isArray(d.fighters)&&d.fighters.length>=600){saved=d.fighters;refreshed=Date.now()}return saved}).catch(()=>saved).finally(()=>{pending=undefined});
  pending?.then(r=>{if(active)setRoster(r)});return()=>{active=false};
 },[]);
 useEffect(()=>{const q=query.trim();if(q.length<3||roster.some(f=>profileKey(f.name).includes(profileKey(q))))return;const c=new AbortController();const t=setTimeout(()=>fetch(apiUrl('/api/roster?search='+encodeURIComponent(q)),{signal:c.signal}).then(r=>r.json()).then((d:any)=>{if(Array.isArray(d.fighters))setExtra(prev=>[...new Map([...prev,...d.fighters].map((f:RosterFighter)=>[profileKey(f.name),f])).values()])}).catch(()=>{}),450);return()=>{clearTimeout(t);c.abort()}},[query,roster]);
 return [...roster,...extra];
}
