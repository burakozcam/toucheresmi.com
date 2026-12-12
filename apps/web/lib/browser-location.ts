import {findProvince,locationKey,turkeyProvinces} from '../../api/lib/turkey-locations';
type Administrative={name?:string;adminLevel?:number};
export type ReverseLocality={countryCode?:string;lookupSource?:string;principalSubdivision?:string;principalSubdivisionCode?:string;localityInfo?:{administrative?:Administrative[]}};
const clean=(name?:string)=>locationKey(name).replace(/ (ILI|ILCESI|PROVINCE|DISTRICT)$/,'');
/** Match administrative boundaries only. A city/locality label alone cannot prove a district. */
export function matchBrowserLocation(data:ReverseLocality,accuracy:number){
 if(data.countryCode!=='TR'||data.lookupSource?.toLowerCase()!=='reversegeocoding'||!Number.isFinite(accuracy)||accuracy>50000)return null;
 const code=data.principalSubdivisionCode?.match(/^TR-(\d{2})$/)?.[1];
 const province=code?turkeyProvinces.find(p=>Number(p.id)===Number(code)):findProvince(data.principalSubdivision)||turkeyProvinces.find(p=>locationKey(p.name)===clean(data.principalSubdivision));
 if(!province)return null;
 const boundaries=data.localityInfo?.administrative?.filter(v=>v.adminLevel===6).map(v=>clean(v.name))??[];
 const districts=accuracy<=10000?province.districts.filter(d=>boundaries.includes(locationKey(d.name))):[];
 return {city:province.name,district:districts.length===1?districts[0].name:''};
}
