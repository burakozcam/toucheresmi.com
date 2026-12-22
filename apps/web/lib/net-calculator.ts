export type NetInput = {total:string;correct:string;wrong:string};
export type NetResult = {total:number;correct:number;wrong:number;blank:number;net:number;correctPercent:number};
export const netPresets = [
 {id:'LGS',label:'LGS',total:90,penalty:3},
 {id:'TYT',label:'TYT',total:120,penalty:4},
 {id:'AYT',label:'AYT · tek test',total:40,penalty:4},
 {id:'YDT',label:'YDT',total:80,penalty:4},
 {id:'CUSTOM',label:'Özel deneme',total:40,penalty:0},
] as const;
export function calculateNet(input:NetInput,penalty:number):{value:NetResult;error?:never}|{error:string;value?:never}{
 if(![0,3,4].includes(penalty))return {error:'Yanlış götürme kuralı geçersiz.'};
 const values=[input.total,input.correct,input.wrong];
 if(values.some(v=>!/^\d{1,4}$/.test(v)))return {error:'Soru, doğru ve yanlış sayılarını boş bırakmadan tam sayı olarak yazın.'};
 const [total,correct,wrong]=values.map(Number);
 if(total<1||total>500||correct>500||wrong>500)return {error:'Soru sayısı 1–500, doğru ve yanlış sayıları 0–500 arasında olmalıdır.'};
 if(correct+wrong>total)return {error:'Doğru ve yanlış toplamı geçerli soru sayısını aşamaz.'};
 return {value:{total,correct,wrong,blank:total-correct-wrong,net:correct-(penalty?wrong/penalty:0),correctPercent:correct/total*100}};
}
export function compareNets(first:NetResult,second:NetResult){
 return first.total===second.total?{netDifference:second.net-first.net,correctDifference:second.correct-first.correct,wrongDifference:second.wrong-first.wrong,blankDifference:second.blank-first.blank}:null;
}
