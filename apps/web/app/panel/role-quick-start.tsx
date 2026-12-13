'use client';
import Link from 'next/link';
import {Illustration} from '../experience';
import {workspaceIllustration} from './workspace-heading';
export default function RoleQuickStart({items,navigate}:{items:{id:string;label:string}[];navigate:(id:string)=>void}){
 const preferred=['exam','results','school-add','fmt-upload','pdf-tools','publishers','account'];
 const entries=preferred.map(id=>items.find(i=>i.id===id)).filter((i):i is {id:string;label:string}=>!!i).slice(0,6);
 return <section className="ks-role-workspace"><header><p className="ks-overline">SİZE AÇIK ÇALIŞMA ALANLARI</p><h1>Hangi işle birlikte başlayalım?</h1><p>Hesabınıza tanımlı işlemlere doğrudan geçin. Sonuç ve kayıt kapsamınız korunur.</p></header><div className="ks-role-workspace-grid">{entries.map(item=><button data-help-id="panel-role-quick-start-1" key={item.id} className="ks-role-entry" type="button" onClick={()=>navigate(item.id)}><Illustration name={workspaceIllustration(item.id)}/><strong>{item.label}</strong><span>Çalışma alanını aç →</span></button>)}</div><nav className="ks-role-public-links" aria-label="Diğer bağlantılar"><Link data-help-id="panel-role-quick-start-2" href="/cevap-anahtarlari">Yayımlanan cevap anahtarları</Link><Link data-help-id="panel-role-quick-start-3" href="/sinav-takvimi">Sınav takvimi</Link><Link data-help-id="panel-role-quick-start-4" href="/contact">Görüş ve öneriler</Link></nav></section>
}
