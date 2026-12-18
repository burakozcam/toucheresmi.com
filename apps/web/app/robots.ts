import type {MetadataRoute} from 'next';
import {SITE_URL} from '../config/site';
export default function robots():MetadataRoute.Robots{
 // Crawlers must be able to read noindex on public login/share shells. Private
 // records and downloads remain protected by the existing server authorization.
 return {rules:[{userAgent:'*',allow:'/'}],sitemap:`${SITE_URL}/sitemap.xml`};
}
