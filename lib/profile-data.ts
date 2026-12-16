import boxing from './boxing-profiles.json';
import ufc from './ufc-profiles.json';
import roster from './ufc-roster.json';
import historical from './ufc-historical.json';
import {rosterSource} from './ufc-roster-parser';
import boxingPhotos from './boxing-photos.json';
import ufcPhotos from './ufc-photos.json';
export type Profile={name:string;page?:string;sourceName?:string;photo?:string;photoPage?:string;credit?:string;license?:string;licenseUrl?:string;photoKind?:string;originalPhoto?:string;actionPhoto?:string;actionCaption?:string;actionPage?:string;birthDate?:string;age?:number;height?:string;weight?:string;reach?:string;country?:string;style?:string;record?:string;nickname?:string;kos?:number;submissions?:number;decisions?:number;firstRoundFinishes?:number;noContests?:number;recordSource?:string;recordPage?:string;strikeAccuracy?:number;strikeDefense?:number;takedownAccuracy?:number;takedownDefense?:number;strikesLandedPerMin?:number;strikesAbsorbedPerMin?:number;takedownsPer15?:number;submissionsPer15?:number;avgFightTime?:string;gym?:string;debut?:string;legReach?:string;checked?:string};
export const profileKey=(n:string)=>n.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
export const boxingProfileNames=[...Object.values(boxing),...Object.values(boxingPhotos)].map(p=>p.name);
export const ufcProfileNames=[...Object.values(ufc),...Object.values(ufcPhotos),...historical].map(p=>p.name);
const rosterProfiles:Record<string,Profile>=Object.fromEntries(roster.map(p=>[profileKey(p.name),{...p,recordSource:'UFC roster listing (Wikipedia)',recordPage:rosterSource,sourceName:'UFC roster listing',...('photo' in p&&p.photo?{credit:'UFC',photoPage:'page' in p?p.page:undefined,photoKind:'official',license:'Official athlete photo'}:{})}]));
const historicalProfiles:Record<string,Profile>=Object.fromEntries(historical.map(p=>[profileKey(p.name),{...p,sourceName:p.page.startsWith('https://www.ufc.com/')?'UFC athlete profile':'UFCStats historical athlete index'}]));
export const knownProfiles:Record<string,Profile>={...historicalProfiles,...Object.fromEntries(Object.entries(rosterProfiles).map(([k,p])=>[k,{...historicalProfiles[k],...p}])),...boxing,...Object.fromEntries(Object.entries(ufc).map(([k,p])=>[k,{...historicalProfiles[k],...rosterProfiles[k],...p}]))};
const photoCatalog:Record<string,Profile>={...boxingPhotos,...ufcPhotos};
export const catalogPhoto=(n:string)=>photoCatalog[profileKey(n)];
export function knownProfile(n:string):Profile|undefined {const k=profileKey(n),data=knownProfiles[k],photo=photoCatalog[k];if(!data&&!photo)return;return {...photo,...data,name:n,...(photo?.actionPhoto?{actionPhoto:photo.actionPhoto,actionCaption:photo.actionCaption,actionPage:photo.actionPage}:{})};}
