"use client";
import {apiUrl,assetUrl} from "@/lib/client-urls";
import {useEffect,useMemo,useState} from 'react';
import {useFighterPhoto} from '@/hooks/use-fighter-photo';
import {Search,Trophy,RefreshCw} from 'lucide-react';
import {rankingsSnapshot,rankLabel,orgs,officialUrl,cleanName,rankMatches,type RankGroup,type RankRow} from '@/lib/rankings';
type Sport='UFC'|'BOXING';
function RankFace({name,sport}:{name:string;sport:Sport}){const {ref,photo,fail}=useFighterPhoto(name,sport);return <span ref={el=>{ref.current=el}} className="fr-ranking-face" title={photo?.credit||name}>{photo?.photo?<img src={assetUrl(photo.photo)} alt="" referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={fail}/>:<small>{name.split(' ').map(n=>n[0]).slice(0,2).join('')}</small>}</span>}

export function FighterRank({name,sport,division}:{name:string;sport:Sport;division?:string}){
 const [groups,setGroups]=useState(rankingsSnapshot.groups),[checked,setChecked]=useState(rankingsSnapshot.checkedAt);
 useEffect(()=>{
  setGroups(rankingsSnapshot.groups);setChecked(rankingsSnapshot.checkedAt);
  const c=new AbortController();
  const target=sport==='UFC'?rankingsSnapshot.groups.filter(g=>g.sport==='UFC').slice(0,1):rankingsSnapshot.groups.filter(g=>g.sport===sport&&(g.rows.some(r=>cleanName(r.name)===cleanName(name))||cleanName(division||'').includes(cleanName(g.division))&&!!division)).slice(0,4);
  if(!target.length)return;
  const refresh=()=>Promise.all(target.map(async g=>{try{const r=await fetch(apiUrl('/api/rankings/'+encodeURIComponent(g.id)),{signal:c.signal});if(!r.ok)return null;return await r.json() as {groups:RankGroup[];checkedAt:string;mode:string}}catch{return null}})).then(results=>{if(c.signal.aborted)return;const returned=results.filter(x=>x&&Array.isArray(x.groups)).flatMap(x=>x!.groups);setGroups(old=>old.map(g=>returned.find(r=>r.id===g.id)||g));const days=results.filter(x=>x?.mode==='connected').map(x=>x!.checkedAt);if(days.length)setChecked(days.sort()[0])});
  refresh();const t=setInterval(refresh,6*3600000);return()=>{c.abort();clearInterval(t)};
 },[name,sport,division]);
 const ranks=rankMatches(groups,sport,name);
 if(!ranks.length)return <div className="fr-rank-mini">Not listed in available rankings</div>;
 return <div className="fr-rank-mini">{ranks.map((r,i)=><span key={i}>{r.org} {rankLabel(r)} · {r.division}</span>)}<small>Rankings checked {new Date(checked.length===10?checked+'T12:00:00Z':checked).toLocaleDateString('en-US')}</small></div>;
}
export default function Rankings(){
 const [sport,setSport]=useState<Sport>('UFC'),[gender,setGender]=useState('Men'),[division,setDivision]=useState('ufc-0'),[org,setOrg]=useState('All'),[query,setQuery]=useState(''),[data,setData]=useState(rankingsSnapshot.groups),[status,setStatus]=useState('Checking rankings…'),[updated,setUpdated]=useState(rankingsSnapshot.checkedAt),[reload,setReload]=useState(0);
 const options=data.filter(g=>g.sport===sport&&g.gender===gender);
 const selected=options.find(g=>g.id===division)||options[0];
 useEffect(()=>{
  if(!selected)return;const c=new AbortController();setStatus('Checking rankings…');
  const refresh=async()=>{try{const r=await fetch(apiUrl('/api/rankings/'+encodeURIComponent(selected.id)),{signal:c.signal,cache:'no-store'});if(!r.ok)throw Error('Unavailable');const d=await r.json() as {groups:RankGroup[];checkedAt:string;mode:string};if(c.signal.aborted||!Array.isArray(d.groups))return;
   setData(old=>old.map(g=>d.groups.find(x=>x.id===g.id)||g));setUpdated(d.checkedAt);setStatus(d.mode==='connected'?'Updated':'Latest available');
  }catch{if(!c.signal.aborted)setStatus('Latest available')}};
  refresh();const t=setInterval(refresh,6*3600000);return()=>{c.abort();clearInterval(t)};
 },[selected?.id,reload]);
 const search=cleanName(query);
 const table=useMemo(()=>{
  const groups=search?data.filter(g=>g.sport===sport&&g.gender===gender):selected?[selected]:[];
  return groups.map(g=>({...g,rows:g.rows.filter(r=>(org==='All'||r.org===org)&&(search?cleanName(r.name).includes(search):true))})).filter(g=>g.rows.length);
 },[data,selected,sport,gender,org,search]);
 const choice=(s:Sport)=>{setSport(s);setGender('Men');setDivision('');setOrg('All');setQuery('')};
 const showRow=(r:RankRow,i:number)=> <div className={'fr-rank-row '+(r.rank===null?'fr-rank-champ':'')} key={r.org+r.name+i}><span className="fr-rank-position">{r.rank===null?<Trophy size={18}/>:r.rank}</span><div className="fr-rank-name"><RankFace name={r.name} sport={sport}/><div><strong>{r.name}</strong>{r.rank===null&&<small>{r.title||'Titleholder'}</small>}</div></div>{r.country&&<small className="fr-rank-country">{r.country}</small>}<a href={officialUrl(r)} target="_blank" rel="noreferrer" title={'Source '+(r.sourceDate||'')}>{r.org}{r.sourceDate&&<small>{r.sourceDate}</small>}</a></div>;
 return <section className="fr-rankings"><div className="fr-page-intro"><div><h1>Rankings</h1><p>Professional contenders and champions by weight class.</p></div><button className="outline" onClick={()=>setReload(x=>x+1)} aria-label="Refresh rankings"><RefreshCw size={17}/></button></div>
 <div className="fr-rank-controls"><div className="fr-segments" aria-label="Ranking sport">{(['UFC','BOXING'] as Sport[]).map(s=><button key={s} className={sport===s?'selected':''} onClick={()=>choice(s)} aria-pressed={sport===s}>{s==='UFC'?'UFC':'Boxing'}</button>)}</div><div className="fr-rank-selects"><label>Division<select value={selected?.id||''} onChange={e=>{setDivision(e.target.value);setQuery('')}}>{options.map(g=><option key={g.id} value={g.id}>{g.division}</option>)}</select></label><label>Category<select value={gender} onChange={e=>{setGender(e.target.value);setDivision('')}}><option>Men</option><option>Women</option></select></label>{sport==='BOXING'&&<label>Organization<select value={org} onChange={e=>setOrg(e.target.value)}>{['All',...orgs].map(o=><option key={o}>{o}</option>)}</select></label>}</div><label className="fr-search"><Search size={18}/><input type="search" placeholder="Find a ranked fighter" aria-label="Find a ranked fighter" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
 <div className="fr-rank-note"><span>{search?'Search across listed divisions':status+' · '+new Date(updated.length===10?updated+'T12:00:00Z':updated).toLocaleDateString('en-US')}</span><a href={sport==='UFC'?'https://www.ufc.com/rankings':'https://www.boxwelt.com/rankings/'} target="_blank" rel="noreferrer">{sport==='UFC'?'Official UFC':'Rankings compiled by BOXWELT'}</a></div>
 {table.length?table.map(g=><section className="fr-rank-group" key={g.id}><h2>{g.division}</h2>{(sport==='BOXING'?(org==='All'?orgs:[org]):['UFC']).map(o=>{const rows=g.rows.filter(r=>r.org===o).sort((a,b)=>(a.rank??0)-(b.rank??0));return rows.length>0&&<div className="fr-rank-list" key={o}>{sport==='BOXING'&&<h3>{o}</h3>}{rows.map(showRow)}</div>})}</section>):<div className="fr-empty"><h3>No ranked fighters found</h3><p>Try another name or organization. Not every professional fighter is ranked.</p></div>}
 </section>
}
