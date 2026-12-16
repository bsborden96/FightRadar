import {db} from '@/lib/social-server';
import {boutId,fighterKey,named,pickOpen} from '@/lib/fan-tools';
import {GET as getUfcStats} from '@/app/api/ufc-stats/route';
import type {Event} from '@/lib/fights';
export async function linkedMember(discordId:unknown){if(typeof discordId!=='string'||!/^\d{17,20}$/.test(discordId))return null;return db().prepare('SELECT a.member,a.favorites FROM fan_discord_links l JOIN fan_accounts a ON a.member=l.member WHERE l.discord_id=? AND a.suspended=0').bind(discordId).first<{member:string;favorites:string}>()}
export async function discordScore(events:Event[],discordId:string,search:string,round?:number,winner?:string,points?:number){
 const user=await linkedMember(discordId);if(!user)return 'Link your FightRadar profile first with /link.';
 const q=fighterKey(search);if(!q)return 'Enter a fighter or matchup.';
 const hits=events.flatMap(e=>e.fights.filter(named).map(f=>({e,f}))).filter(({f})=>fighterKey(f.a).includes(q)||fighterKey(f.b).includes(q)||fighterKey(f.a+' vs '+f.b).includes(q)||fighterKey(f.b+' vs '+f.a).includes(q));
 if(hits.length!==1)return hits.length?'Multiple matches; enter both fighter names: '+hits.slice(0,6).map(({e,f})=>f.a+' vs '+f.b+' ('+e.date+')').join('; '):'No matching fight in the current feed.';
 const {e,f}=hits[0],id=boutId(e,f),[a,b]=[f.a,f.b].sort((x,y)=>fighterKey(x)<fighterKey(y)?-1:1),max=f.roundsScheduled||(e.sport==='UFC'?5:12);
 if(round!==undefined){
 if(pickOpen(e,f,Date.now()))return 'Scorecards open at fight time.';
 if(!Number.isInteger(round)||round<1||round>max||(e.status==='finished'&&f.round&&round>f.round))return 'That round is outside this fight.';
 const w=fighterKey(winner||''),isA=w===fighterKey(a),isB=w===fighterKey(b),draw=w==='draw';
 if(!isA&&!isB&&!draw)return 'Enter the exact round winner: '+a+', '+b+', or draw.';
 if(!Number.isInteger(points)||points!<5||points!>10||(!draw&&points===10)||(draw&&points!==10))return 'Enter a losing score of 5–9 (or 10 for draw).';
 const pair=draw?[10,10]:isA?[10,points]:[points,10];
 await db().prepare("INSERT INTO fan_cards(member,bout,season,rounds,judge_matches,judge_compared,updated) VALUES(?,?,?,json_object(?,json(?)),0,0,?) ON CONFLICT(member,bout) DO UPDATE SET rounds=json_set(fan_cards.rounds,?,json(?)),updated=excluded.updated,judge_matches=0,judge_compared=0").bind(user.member,id,Number(e.date.slice(0,4)),String(round),JSON.stringify(pair),Date.now(),'$."'+round+'"',JSON.stringify(pair)).run();
 }
 const card=await db().prepare('SELECT rounds FROM fan_cards WHERE member=? AND bout=?').bind(user.member,id).first<{rounds:string}>();
 const rows=Object.entries(JSON.parse(card?.rounds||'{}') as Record<string,[number,number]>).sort((x,y)=>Number(x[0])-Number(y[0]));
 const total=rows.reduce((t,[,v])=>[t[0]+v[0],t[1]+v[1]],[0,0]);
 let comparison='';if(e.status==='finished'&&e.sport==='UFC'&&rows.length){try{const params=new URLSearchParams({event:e.name,date:e.date,a,b});const stats=await(await getUfcStats(new Request('https://local.invalid/?'+params))).json() as {judges?:{name:string;a:number;b:number;rounds:{number:number;a:number;b:number}[]}[]};if(stats.judges?.length){comparison='\nOfficial judges: '+stats.judges.map(j=>j.name+' '+j.a+'–'+j.b).join(' · ');let matches=0,compared=0;for(const [n,[x,y]] of rows){const votes=stats.judges.flatMap(j=>j.rounds.filter(z=>z.number===Number(n)).map(z=>Math.sign(z.a-z.b)));if(votes.length===3){const majority=votes.find(v=>votes.filter(z=>z===v).length>=2);if(majority!==undefined){compared++;if(Math.sign(x-y)===majority)matches++}}}await db().prepare('UPDATE fan_cards SET judge_matches=?,judge_compared=? WHERE member=? AND bout=?').bind(matches,compared,user.member,id).run();if(compared)comparison+='\nRound agreement: '+matches+'/'+compared;}}catch{}}
 if(e.status==='finished'&&e.sport==='BOXING'&&f.score)comparison='\nReported judges: '+f.score;
 return '**'+a+' vs '+b+'**\n'+(rows.length?rows.map(([n,[x,y]])=>'Round '+n+': '+x+'–'+y).join('\n')+'\nTotal: **'+total[0]+'–'+total[1]+'**':'No rounds scored. Use /score to add a round.')+comparison+(round!==undefined?'\nSaved to your public FightRadar community scorecard.':'');
}
