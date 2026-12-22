import {notFound} from 'next/navigation';
import {glossaryDetails} from '../../../lib/glossary-details';
import {publicPageMetadata} from '../../../lib/seo';
import EducationArticle from '../../education-article';
export const dynamicParams=false;
export function generateStaticParams(){return glossaryDetails.map(a=>({slug:a.slug}));}
async function get(params:Promise<{slug:string}>){const {slug}=await params;const a=glossaryDetails.find(a=>a.slug===slug);if(!a)notFound();return a;}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const a=await get(params);return publicPageMetadata({path:'/sinav-sozlugu/'+a.slug,title:a.title,description:a.description});}
export default async function Page({params}:{params:Promise<{slug:string}>}){const a=await get(params);return <EducationArticle article={a} path={'/sinav-sozlugu/'+a.slug} parent={{name:'Sınav Sözlüğü',path:'/sinav-sozlugu'}}/>;}
