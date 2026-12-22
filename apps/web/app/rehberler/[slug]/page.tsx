import {notFound} from 'next/navigation';
import {learningGuides} from '../../../lib/learning-guides';
import {publicPageMetadata} from '../../../lib/seo';
import EducationArticle from '../../education-article';
export const dynamicParams=false;
export function generateStaticParams(){return learningGuides.map(a=>({slug:a.slug}));}
async function get(params:Promise<{slug:string}>){const {slug}=await params,a=learningGuides.find(a=>a.slug===slug);if(!a)notFound();return a;}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const a=await get(params);return publicPageMetadata({path:'/rehberler/'+a.slug,title:a.title,description:a.description});}
export default async function Page({params}:{params:Promise<{slug:string}>}){const a=await get(params);return <EducationArticle article={a} path={'/rehberler/'+a.slug} parent={{name:'Eğitim bilgi merkezi',path:'/rehberler'}}/>;}
