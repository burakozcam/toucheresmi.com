import type {Post} from './blog-posts';

const covers:Record<string,string>={
 'bos-birakmak-mi-isaretlemek-mi':'strategy',
 'neden-dort-yanlis-bir-dogruyu-goturur':'correction',
 'madde-analizi-nasil-yapilir':'analysis',
 'optik-form-ve-optik-okuyucu':'optical',
 'lgs-uc-yanlis-bir-dogru':'net',
 'deneme-sonuclari-nasil-okunur':'results',
 'optik-kodlamayi-ne-zaman-yapmali':'coding',
 'tyt-zaman-yonetimi':'time',
 'celdirici-analizi':'options',
 'ham-puan-net-standart-puan':'scores',
 'sonucuna-gore-calisma-plani':'study',
};

/** Presentation only: stored content, article URLs and SEO stay unchanged. */
export function blogCover(post:Pick<Post,'id'|'title'|'category'|'image'>){
 const known=covers[post.id];
 if(known)return `/illustrations/v178/blog-${known}.svg`;
 if(post.image)return post.image;
 const subject=`${post.title} ${post.category??''}`.toLocaleLowerCase('tr-TR');
 const topic=/optik|kodlama/.test(subject)?'optical':/net|puan|hesap/.test(subject)?'net':/analiz|madde|çeldirici/.test(subject)?'analysis':/zaman|süre/.test(subject)?'time':/sonuç|karne/.test(subject)?'results':/strateji|seçenek/.test(subject)?'strategy':'study';
 return `/illustrations/v178/blog-${topic}.svg`;
}
