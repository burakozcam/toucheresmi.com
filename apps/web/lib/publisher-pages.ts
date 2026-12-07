export type PublisherPage={id:string;name:string;publicSlug:string;description?:string|null;updatedAt:string;logoUpdatedAt:string|null};
export function publisherPath(publisher:Pick<PublisherPage,'publicSlug'>){return `/yayinevleri/${encodeURIComponent(publisher.publicSlug)}`;}
export type PublisherTopic='evaluation'|'pricing'|'general';
export function publisherContactPath(publisher:Pick<PublisherPage,'name'>,topic:PublisherTopic){return `/contact?${new URLSearchParams({publisher:publisher.name,topic})}#contact-form`;}
export function publisherContactDraft(name:string,topic:PublisherTopic='general'){
 const publisher=name.trim().slice(0,180);
 const subject=topic==='evaluation'?'Türkiye Geneli Değerlendirme':topic==='pricing'?'Ürün ve Fiyat Bilgisi':'Genel Bilgi';
 const message=topic==='evaluation'?`${publisher} denemelerinin Türkiye geneli değerlendirmesi hakkında bilgi almak istiyorum.`:topic==='pricing'?`${publisher} kurumsal denemelerinin güncel fiyat ve temin bilgisi hakkında bilgi almak istiyorum.`:`${publisher} ile alakalı bilgi almak istiyorum.`;
 return {publisher,subject,message};
}
export function publisherContactContext(params:URLSearchParams){
 const publisher=params.get('publisher')?.trim(),topic=params.get('topic');
 if(!publisher||(topic!=='evaluation'&&topic!=='pricing'&&topic!=='general'))return null;
 return publisherContactDraft(publisher,topic);
}
export function sortedLogoPublishers(publishers:PublisherPage[]){return publishers.filter(p=>p.logoUpdatedAt).sort((a,b)=>a.name.localeCompare(b.name,'tr-TR')||a.id.localeCompare(b.id));}
