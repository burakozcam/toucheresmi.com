import {Illustration} from '../../../experience';
import type {Metadata} from "next";
import {cache} from "react";
import {Products,storeData,CatalogPages} from "../../catalog";
import {conciseDescription,publicPageMetadata} from "../../../../lib/seo";

const pageNumber=(value?:string)=>{const page=Number(value);return Number.isSafeInteger(page)&&page>0&&page<100000?page:1;};
const getBrand=cache((slug:string,page:number)=>storeData(`/brands/${encodeURIComponent(slug)}?page=${page}`));
export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{page?:string}>}):Promise<Metadata>{const {slug}=await params,{page:query}=await searchParams,page=pageNumber(query),data=await getBrand(slug,page),{brand,products}=data,path=`/magaza/marka/${encodeURIComponent(slug)}${page>1?`?page=${page}`:""}`,title=page>1?`${brand.name} · Sayfa ${page}`:brand.name,description=conciseDescription([brand.description,`Sınav ve eğitim ürünlerini ${brand.name} markası altında inceleyin.`].filter(Boolean).join(" "));return{...publicPageMetadata({path,title,description,image:brand.logo||undefined}),...(!products.length?{robots:{index:false,follow:true}}:{})};}
export default async function Brand({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{page?:string}>}){const {slug}=await params,{page:query}=await searchParams,page=pageNumber(query),data=await getBrand(slug,page),{brand,products}=data;return <>{brand.logo&&<img src={brand.logo} alt={brand.name} width={160} height={80} referrerPolicy="no-referrer"/>}<div className="ks-route-intro"><div><h1>{brand.name}</h1></div><Illustration name="report"/></div><p>{brand.description}</p><Products items={products}/><CatalogPages page={data.page} pages={data.pages} path={`/magaza/marka/${encodeURIComponent(slug)}`}/></>;}
