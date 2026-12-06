import {Fragment} from 'react';
import {headingId} from '../lib/reading';
/** Restricted Markdown, rendered as React text; no raw HTML or injected scripts. */
export function articleHeadings(content:string){return content.split('\n').filter(l=>/^## /.test(l)).map((l,i)=>({title:l.slice(3),id:headingId(i)}))}
function inline(text:string){return text.split(/(\[[^\]]+\]\([^\s)]+\))/g).map((part,i)=>{const match=part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);return match&&/^(https:\/\/|\/(?!\/))/.test(match[2])?<a key={i} href={match[2]} rel={match[2].startsWith('https:')?'noreferrer':undefined}>{match[1]}</a>:<Fragment key={i}>{part}</Fragment>})}
export default function ArticleContent({content}:{content:string}){let heading=0;return <>{content.split(/\n\s*\n/).map((block,i)=>block.startsWith('## ')?<h2 id={headingId(heading++)} key={i}>{block.slice(3)}</h2>:block.startsWith('### ')?<h3 key={i}>{block.slice(4)}</h3>:block.startsWith('- ')?<ul key={i}>{block.split('\n').map((v,j)=><li key={j}>{inline(v.replace(/^- /,''))}</li>)}</ul>:<p key={i}>{inline(block)}</p>)}</>}
