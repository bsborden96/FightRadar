import boxing from './boxing-profiles.json';
import ufc from './ufc-profiles.json';
export type Profile={name:string;page?:string;sourceName?:string;photo?:string;photoPage?:string;credit?:string;license?:string;licenseUrl?:string;photoKind?:string;birthDate?:string;age?:number;height?:string;weight?:string;reach?:string;country?:string;style?:string;record?:string;nickname?:string;kos?:number;submissions?:number;decisions?:number;firstRoundFinishes?:number;noContests?:number;recordSource?:string;recordPage?:string;strikeAccuracy?:number;strikeDefense?:number;takedownAccuracy?:number;takedownDefense?:number;strikesLandedPerMin?:number;strikesAbsorbedPerMin?:number;takedownsPer15?:number;submissionsPer15?:number;avgFightTime?:string;gym?:string;debut?:string;legReach?:string;checked?:string};
export const profileKey=(n:string)=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
export const knownProfiles:Record<string,Profile>={...boxing,...ufc};
export function knownProfile(n:string){return knownProfiles[profileKey(n)]}
