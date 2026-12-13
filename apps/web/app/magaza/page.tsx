import {Illustration} from '../experience';
import type {Metadata} from "next";
import {cache} from "react";
import {Products,storeData,CatalogPages} from "./catalog";
import {publicPageMetadata} from "../../lib/seo";

const pageNumber=(value?:string)=>{const page=Number(value);return Number.isSafeInteger(page)&&page>0&&page<100000?page:1;};
const getProducts=cache((page:number)=>storeData(`/products?page=${page}`));
export async function generateMetadata({searchParams}:{searchParams:Promise<{page?:string}>}):Promise<Metadata>{const {page:query}=await searchParams,page=pageNumber(query),data=await getProducts(page),path=page>1?`/magaza?page=${page}`:"/magaza",title=page>1?`Eğitim ve Sınav Ürünleri · Sayfa ${page}`:"Eğitim ve Sınav Ürünleri Kataloğu";return{...publicPageMetadata({path,title,description:"Sınav hazırlık ve eğitim ürünlerini yayınevi, kategori, fiyat ve stok bilgileriyle inceleyin. Çevrimiçi sipariş ve ödeme sunulmamaktadır."}),...(!data.items.length?{robots:{index:false,follow:true}}:{})};}
export default async function Store({searchParams}:{searchParams:Promise<{page?:string}>}){const {page:query}=await searchParams,page=pageNumber(query),data=await getProducts(page);return <><div className="ks-route-intro"><div><h1>{page>1?`Ürünler · Sayfa ${page}`:"Eğitim ve sınav ürünleri"}</h1></div><Illustration name="report"/></div>{data.items.length?<Products items={data.items}/>:<p>Henüz yayımlanmış ürün yok.</p>}<CatalogPages page={data.page} pages={data.pages} path="/magaza"/></>;}
