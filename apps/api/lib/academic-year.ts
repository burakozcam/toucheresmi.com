/** One academic calendar for the API and Web. September starts the new year in Istanbul. */
export function currentAcademicYear(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Istanbul",year:"numeric",month:"numeric"}).formatToParts(now);
 const value=(name:string)=>Number(parts.find(p=>p.type===name)?.value);
 const start=value("year")-(value("month")<9?1:0);
 return `${start}-${start+1}`;
}
export function istanbulPeriod(period:string,now=new Date()){
 const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Istanbul"}).format(now);
 return {gte:new Date(Date.parse(day+"T00:00:00+03:00")-(period==="week"?6:0)*86400000),lte:now};
}
