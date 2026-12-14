import type {Event,Fight} from './fights';
export const fighterKey=(n:string)=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export const boutId=(e:Event,f:Fight)=>[e.sport,e.date,...[fighterKey(f.a),fighterKey(f.b)].sort()].join(':');
export const named=(f:Fight)=>f.a!=='TBA'&&f.b!=='TBA';
export function pickOpen(e:Event,f:Fight,now:number){
 if(e.status!=='scheduled'||f.winner||!named(f))return false;
 return now<(e.time?Date.parse(e.time):Date.parse(e.date+'T00:00:00'));
}
export type Pick={name:string;event:string;date:string;a:string;b:string;id:string};
export type RoundScore={a:number;b:number};
export type Scorecard={id:string;a:string;b:string;rounds:Record<string,RoundScore>};
export const totals=(card:Scorecard|undefined)=>Object.values(card?.rounds||{}).reduce<{a:number;b:number;count:number}>((a,r)=>({a:a.a+r.a,b:a.b+r.b,count:a.count+1}),{a:0,b:0,count:0});
