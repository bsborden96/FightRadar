'use client';
import {useEffect,useState} from 'react';
import {boutId,fighterKey} from '@/lib/fan-tools';
import type {Event,Fight} from '@/lib/fights';
export function useStored<T>(key:string,initial:T){
 const [v,setV]=useState(initial);
 useEffect(()=>{const update=()=>{try{const x=localStorage.getItem(key);setV(x?JSON.parse(x):initial)}catch{}};update();window.addEventListener('fr-storage',update);window.addEventListener('storage',update);return()=>{window.removeEventListener('fr-storage',update);window.removeEventListener('storage',update)}},[key]);
 const save=(next:T)=>{setV(next);try{localStorage.setItem(key,JSON.stringify(next));window.dispatchEvent(new globalThis.Event('fr-storage'))}catch{}};
 return [v,save] as const;
}
export type FavoriteFighter={name:string;sport?:Event['sport']};
export type FavoriteBout={id:string;eventId:string;a:string;b:string;date:string;sport:Event['sport']};
export function useFavorites(){
 const [fighters,setFighters]=useStored<FavoriteFighter[]>('fr-favorite-fighters-v1',[]);
 const [bouts,setBouts]=useStored<FavoriteBout[]>('fr-favorite-bouts-v1',[]);
 const isFighter=(name:string)=>fighters.some(f=>fighterKey(f.name)===fighterKey(name));
 const isBout=(event:Event,fight:Fight)=>bouts.some(b=>b.id===boutId(event,fight));
 const toggleFighter=(name:string,sport?:Event['sport'])=>{if(name==='TBA')return;setFighters(isFighter(name)?fighters.filter(f=>fighterKey(f.name)!==fighterKey(name)):[...fighters,{name,sport}])};
 const toggleBout=(e:Event,f:Fight)=>{const id=boutId(e,f);setBouts(isBout(e,f)?bouts.filter(b=>b.id!==id):[...bouts,{id,eventId:e.id,a:f.a,b:f.b,date:e.date,sport:e.sport}])};
 return {fighters,bouts,isFighter,isBout,toggleFighter,toggleBout,removeBout:(id:string)=>setBouts(bouts.filter(b=>b.id!==id))};
}
