import snapshot from './ufc-roster.json';
import {profileKey,boxingProfileNames,ufcProfileNames} from './profile-data';
import {rankingsSnapshot} from './rankings';
import type {Event} from './fights';
import type {RosterFighter} from './ufc-roster-parser';
export const rosterSnapshot:RosterFighter[]=snapshot;
export function fighterDirectory(events:Event[],roster:RosterFighter[]=rosterSnapshot){
 const m=new Map<string,{name:string;sports:Set<string>}>();
 const add=(name:string,sport:string)=>{const k=profileKey(name);if(!k||k==='tba'||k==='tbd')return;const item=m.get(k)||{name,sports:new Set<string>()};item.sports.add(sport);m.set(k,item)};
 for(const e of events)for(const f of e.fights){add(f.a,e.sport);add(f.b,e.sport)}
 for(const g of rankingsSnapshot.groups)for(const r of g.rows)add(r.name,g.sport);
 for(const p of ufcProfileNames)add(p,'UFC');
 for(const p of boxingProfileNames)add(p,'BOXING');
 for(const f of roster)add(f.name,'UFC');
 return [...m.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
