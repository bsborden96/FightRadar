"use client";
import {useEffect,useState} from 'react';
import {assetUrl,timeoutSignal} from '@/lib/client-urls';

export function useAppUpdate(){
 const [available,setAvailable]=useState(false);
 useEffect(()=>{
  let alive=true,last=0,busy=false;
  const current=document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]')?.src;
  const check=async(force=false)=>{
   if(document.visibilityState==='hidden'||busy||(!force&&Date.now()-last<15000))return;
   busy=true;last=Date.now();
   try{
    // Ask iOS to check the worker, even when iOS merely resumes a suspended window.
    if('serviceWorker' in navigator)navigator.serviceWorker.getRegistration().then(reg=>reg?.update()).catch(()=>{});
    if(current){
     const url=new URL(assetUrl('/'),location.origin);url.searchParams.set('fr_check',String(Date.now()));
     const response=await fetch(url,{cache:'no-store',signal:timeoutSignal(12000)});
     if(response.ok){
      const doc=new DOMParser().parseFromString(await response.text(),'text/html');
      const src=doc.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]')?.getAttribute('src');
      if(src&&new URL(src,url).href!==current&&alive)setAvailable(true);
     }
    }
   }catch{}finally{busy=false;}
  };
  const wake=()=>{void check()};const workerMessage=(event:MessageEvent)=>{if(event.data?.type==='FIGHTRADAR_UPDATE_CHECK')void check(true)};
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('focus',wake);window.addEventListener('pageshow',wake);window.addEventListener('online',wake);
  navigator.serviceWorker?.addEventListener('message',workerMessage);
  const timer=setInterval(wake,120000);void check(true);
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',wake);window.removeEventListener('focus',wake);window.removeEventListener('pageshow',wake);window.removeEventListener('online',wake);navigator.serviceWorker?.removeEventListener('message',workerMessage)};
 },[]);
 return {available,reload:()=>{const u=new URL(location.href);u.searchParams.set('fr_refresh',String(Date.now()));location.replace(u.href)}};
}
