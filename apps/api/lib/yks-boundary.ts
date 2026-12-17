import {isYks129Layout} from './yks-format';
import {palmeFmt} from './yks-formats';
export function isYksOnlyLayout(value:unknown){const v=value as any;return isYks129Layout(value)||!!v&&[216,217].includes(v.lineLength)&&Array.isArray(v.lessons)&&v.lessons.length===4&&v.lessons.every((b:any,i:number)=>b&&b.start===[50,90,136,176][i]-(217-v.lineLength)&&b.length===[40,46,40,40][i]);}
export function isPalmeFmt(value:string){return value.replace(/\r\n/g,'\n').trim()===palmeFmt.replace(/\r\n/g,'\n').trim();}
