import {Trophy} from 'lucide-react';
import type {Event,Fight} from '@/lib/fights';
import {championship,titleCount,titleTag} from '@/lib/championship';
export function ChampionshipBadge({event,fight,detail=false}:{event:Event;fight?:Fight;detail?:boolean}){
 const main=fight||event.fights[0],title=championship(main,event),count=titleCount(event);
 if(!title)return !fight&&count>0?<span className="fr-title-tag"><Trophy size={14}/>{count} {count===1?'title fight':'title fights'}</span>:null;
 return <span className={'fr-title-tag'+(detail?' fr-title-detail':'')} title={title}><Trophy size={14}/>{detail?title:!fight&&count>1?count+' title fights':titleTag(title)}</span>;
}
