export const announcementDate=(value:string|Date|null|undefined)=>{
 const date=value?new Date(value):null;
 return date&&!Number.isNaN(+date)?new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/Istanbul'}).format(date):'Yayın tarihi bilinmiyor';
};
export default function AnnouncementTime({value,label='Yayın'}:{value?:string|Date|null;label?:string}){const date=value?new Date(value):null;return <time className="announcement-time" dateTime={date&&!Number.isNaN(+date)?date.toISOString():undefined}>{label}: {announcementDate(value)}</time>;}
