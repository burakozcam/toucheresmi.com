import {Illustration} from '../../../experience';
import Link from "next/link";
import type {Metadata} from "next";
import {cache} from "react";
import {Products,storeData} from "../../catalog";
import {conciseDescription,publicPageMetadata} from "../../../../lib/seo";

const getProduct=cache((id:string)=>storeData(`/products/${encodeURIComponent(id)}`));
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{const {id}=await params,{product}=await getProduct(id),title=`${product.name} | ${product.brand.name}`,description=conciseDescription([product.description,product.category?.name,product.grade?`${product.grade}. sınıf`:"",product.lesson].filter(Boolean).join(" · ")||`${product.name} ürün bilgileri, fiyatı ve stok durumu.`);return publicPageMetadata({path:`/magaza/urun/${encodeURIComponent(product.id)}`,title,description,image:product.images?.[0]});}
export default async function Product({params}:{params:Promise<{id:string}>}){const {id}=await params,{product:p,related}=await getProduct(id);return <><article className="store-detail"><div>{p.images.map((src:string)=><img key={src} src={src} alt={p.name} width={300} height={400} referrerPolicy="no-referrer"/>)}</div><div><div className="ks-route-intro"><div><h1>{p.name}</h1></div><Illustration name="report"/></div><Link href={`/magaza/marka/${encodeURIComponent(p.brand.slug)}`}>{p.brand.name}</Link><p>{p.category.name}</p><p>{p.discount>0&&<del>{Number(p.price).toFixed(2)} TL </del>}<strong>{(Number(p.price)*(100-p.discount)/100).toFixed(2)} TL</strong></p><p>{p.stock>0?`Stok: ${p.stock}`:"Stokta yok"}</p><p style={{whiteSpace:"pre-wrap"}}>{p.description}</p>{p.grade&&<p>{p.grade}. sınıf · {p.lesson}</p>}</div></article><h2>İlgili ürünler</h2><Products items={related}/></>;}
