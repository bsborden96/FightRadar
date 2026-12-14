import snapshot from './rankings-snapshot.json';
export type RankRow={name:string;rank:number|null;org:string;title?:string|null;country?:string|null;sourceDate?:string|null;source?:string|null};
export type RankGroup={id:string;sport:'UFC'|'BOXING';gender:string;division:string;rows:RankRow[];providerGender?:string;providerDivision?:string};
export const rankingsSnapshot=snapshot as {checkedAt:string;groups:RankGroup[]};
export const cleanName=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
export const rankMatches=(groups:RankGroup[],sport:string,name:string)=>groups.filter(g=>g.sport===sport).flatMap(g=>g.rows.filter(r=>cleanName(r.name)===cleanName(name)).map(r=>({...r,division:g.division})));
export const rankLabel=(r:RankRow)=>r.rank===null?r.title||'Titleholder':'#'+r.rank;
export const orgs=['WBC','WBA','IBF','WBO'];
export const officialUrl=(row:RankRow)=>row.source&&/^https?:\/\//.test(row.source)?row.source:row.org==='UFC'?'https://www.ufc.com/rankings':'https://www.boxwelt.com/rankings/';
