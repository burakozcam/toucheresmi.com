import {exactStudentNumber,studentNameKey} from './student-identity';

/** Academic counts use source rows; identity and access counts are independent. */
export function operationCounts(input:{kind:'YKS'|'LGS';snapshot:any;rows:any[];newProfiles:number|null;missingCodes:number}){
 const ready=input.rows.filter(row=>!row.held&&!row.issues?.length),identities=new Map<string,number>();
 for(const row of input.rows){const number=exactStudentNumber(row.studentNo??(input.kind==='LGS'?row.id:'')),name=studentNameKey(row.name??'');if(number&&name){const key=JSON.stringify([number,name]);identities.set(key,(identities.get(key)??0)+1);}}
 const linked=ready.filter(row=>row.linkAuthority?.status==='LINKED').length,rejected=Number(input.snapshot.uploadReview?.rejectedRecords??0);
 return {read:input.kind==='YKS'?input.snapshot.sourceRows??input.rows.length:Number(input.snapshot.uploadReview?.acceptedRecords??input.rows.length)+rejected,evaluated:ready.length,academicErrors:input.rows.filter(row=>!row.held&&row.issues?.length).length+rejected,held:input.rows.filter(row=>row.held).length,linked,newProfiles:input.newProfiles,matchedExisting:input.newProfiles===null?null:Math.max(0,linked-input.newProfiles),pendingIdentity:ready.length-linked,duplicateSuspects:[...identities.values()].reduce((sum,count)=>sum+Math.max(0,count-1),0),missingNumber:input.rows.filter(row=>!/^\d+$/.test(exactStudentNumber(row.studentNo??(input.kind==='LGS'?row.id:'')))).length,missingCodes:input.missingCodes,readyCards:ready.length};
}
