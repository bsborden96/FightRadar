import type {Event,Fight} from './fights';
export function championship(f:Fight,event?:Event):string|undefined {
 if(f.championship)return f.championship;
 const detail=[f.division,f.section].filter(Boolean).join(' · ');
 if(/\b(?:title bout|title fight|interim title|world title|championship|BMF|unification)\b/i.test(detail)||/\btitle$/i.test(f.division||''))return detail.replace(/ · (Main event|Co-main event)$/i,'');
 if(event?.fights[0]===f&&/\b(?:title|titles|championship|unification)\b/i.test(event.headline)&&!/(contender|eliminator|challenger|former)/i.test(event.headline))return event.headline;
}
export function titleCount(e:Event){return e.fights.filter(f=>championship(f,e)).length}
export function titleTag(title:string){return /\bBMF\b/i.test(title)?'BMF title':/\binterim\b/i.test(title)?'Interim title':/\bvacant\b/i.test(title)?'Vacant title':/\bundisputed\b/i.test(title)?'Undisputed title':/\bunification\b/i.test(title)?'Title unification':/\bunified\b/i.test(title)?'Unified titles':'Title fight'}
