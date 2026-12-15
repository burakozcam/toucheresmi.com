export default function GroupedIssues({issues}:{issues:string[]}){
 if(!issues.length)return null;const groups=new Map<string,string[]>();for(const issue of issues){const key=issue.split(/\s*[/:—]\s*/)[0].slice(0,60)||'Kontrol';groups.set(key,[...(groups.get(key)??[]),issue])}
 return <details className="grouped-issues"><summary data-help-id="panel-grouped-issues-1">{issues.length} kontrol / uyarı · {groups.size} başlık</summary>{[...groups].map(([label,items])=><details key={label}><summary data-help-id="panel-grouped-issues-2">{label} — {items.length} açıklama</summary><ul>{items.map((text,i)=><li key={i}>{text}</li>)}</ul></details>)}</details>;
}
