import releasePosts from './content/v166-blog.json';
export const releaseBlogPosts=releasePosts;
export const releaseBlogIds=releasePosts.map(p=>p.id);
export function blogWords(content:string){return(content.replace(/<[^>]*>/g,' ').replace(/&(?:[a-z]+|#\d+);/gi,' ').replace(/https?:\/\/\S+/g,' ').match(/[\p{L}\p{N}]+(?:[’'−.,][\p{L}\p{N}]+)*/gu)??[]).length}
export function blogSummary<T extends {content:string}>(post:T){const {content,...rest}=post;return{...rest,words:blogWords(content)}}
/** Bundled release content appears only if no managed row, including a draft, owns its id. */
export function missingReleasePosts(existingIds:string[]){const existing=new Set(existingIds);return releasePosts.filter(p=>!existing.has(p.id))}
