export type KaiPreferences={orb:0|1|2;voice:'standard'|'seda'|'system';rate:number;captions:boolean;quality:'auto'|'light'|'balanced'};
export const defaultKaiPreferences:KaiPreferences={orb:0,voice:'standard',rate:1,captions:false,quality:'auto'};
export const kaiPreferenceKey='ks-kai-preferences-v214';
export function readKaiPreferences(value:string|null):KaiPreferences{
 try{const v=JSON.parse(value??'{}');return {orb:[0,1,2].includes(v?.orb)?v.orb:0,voice:['standard','seda','system'].includes(v?.voice)?v.voice:'standard',rate:[.85,.95,1,1.05,1.1].includes(v?.rate)?v.rate:1,captions:v?.captions===true,quality:['auto','light','balanced'].includes(v?.quality)?v.quality:'auto'}}catch{return {...defaultKaiPreferences}}
}
