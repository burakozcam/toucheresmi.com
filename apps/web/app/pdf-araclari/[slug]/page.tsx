import {notFound} from 'next/navigation';
import {pdfGuides} from '../../../lib/pdf-guides';
import {publicPageMetadata} from '../../../lib/seo';
import EducationArticle from '../../education-article';
export const dynamicParams=false;
export function generateStaticParams(){return pdfGuides.map(a=>({slug:a.slug}));}
async function get(params:Promise<{slug:string}>){const {slug}=await params,a=pdfGuides.find(a=>a.slug===slug);if(!a)notFound();return a;}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const a=await get(params);return publicPageMetadata({path:'/pdf-araclari/'+a.slug,title:a.title,description:a.description});}
export default async function Page({params}:{params:Promise<{slug:string}>}){const a=await get(params);return <><EducationArticle article={a} path={'/pdf-araclari/'+a.slug} parent={{name:'PDF araçları',path:'/pdf-duzenleyici'}}/></>;}
