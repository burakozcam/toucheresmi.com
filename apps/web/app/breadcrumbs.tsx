import Link from 'next/link';
import {breadcrumbData} from '../lib/seo-policy';
import {structuredJson} from '../lib/site-identity';
export default function Breadcrumbs({items}:{items:{name:string;path:string}[]}){
 return <><nav aria-label="İçerik yolu">{items.map((item,i)=><span key={item.path}>{i>0?' / ':''}{i===items.length-1?<span aria-current="page">{item.name}</span>:<Link href={item.path}>{item.name}</Link>}</span>)}</nav><script type="application/ld+json" dangerouslySetInnerHTML={{__html:structuredJson(breadcrumbData(items))}}/></>;
}
