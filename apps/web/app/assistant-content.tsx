import React,{Fragment,type ReactNode} from 'react';

/** Small restricted Markdown vocabulary; React escapes all text and raw HTML stays inert. */
export function assistantInline(text:string):ReactNode{
 return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^\s)]+\))/g).map((part,i)=>{
  if(part.startsWith('**')&&part.endsWith('**'))return <strong key={i}>{part.slice(2,-2)}</strong>;
  if(part.startsWith('`')&&part.endsWith('`'))return <code key={i}>{part.slice(1,-1)}</code>;
  const link=part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
  if(link&&/^(https:\/\/|\/(?!\/))/.test(link[2]))return <a key={i} href={link[2]} rel="noreferrer">{link[1]}</a>;
  return <Fragment key={i}>{part}</Fragment>;
 });
}
const cells=(line:string)=>line.trim().replace(/^\||\|$/g,'').split('|').map(v=>v.trim());
export default function AssistantContent({text}:{text:string}){
 const lines=text.replace(/\r\n?/g,'\n').split('\n'),blocks:ReactNode[]=[];
 for(let i=0;i<lines.length;){
  const line=lines[i];if(!line.trim()){i++;continue;}
  if(line.startsWith('```')){const code:string[]=[];i++;while(i<lines.length&&!lines[i].startsWith('```'))code.push(lines[i++]);if(i<lines.length)i++;blocks.push(<pre key={i}><code>{code.join('\n')}</code></pre>);continue;}
  const heading=line.match(/^#{1,4}\s+(.+)$/);if(heading){blocks.push(<h4 key={i}>{assistantInline(heading[1])}</h4>);i++;continue;}
  if(i+1<lines.length&&line.includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])){const headers=cells(line),rows:string[][]=[];i+=2;while(i<lines.length&&lines[i].includes('|'))rows.push(cells(lines[i++]));blocks.push(<div key={i} className="table-scroll"><table><thead><tr>{headers.map((v,j)=><th key={j}>{assistantInline(v)}</th>)}</tr></thead><tbody>{rows.map((row,r)=><tr key={r}>{headers.map((_,j)=><td key={j}>{assistantInline(row[j]??'')}</td>)}</tr>)}</tbody></table></div>);continue;}
  const list=line.match(/^\s*(?:([-*])|\d+\.)\s+/);if(list){const ordered=!list[1],items:ReactNode[]=[];while(i<lines.length&&(ordered?/^\s*\d+\.\s+/:/^\s*[-*]\s+/).test(lines[i]))items.push(<li key={i}>{assistantInline(lines[i++].replace(/^\s*(?:[-*]|\d+\.)\s+/,''))}</li>);blocks.push(ordered?<ol key={i}>{items}</ol>:<ul key={i}>{items}</ul>);continue;}
  const paragraph:string[]=[line];i++;while(i<lines.length&&lines[i].trim()&&!/^\s*(?:#{1,4}\s|[-*]\s|\d+\.\s|```)/.test(lines[i])&&!(i+1<lines.length&&lines[i].includes('|')&&/^\s*\|?\s*:?-{3,}/.test(lines[i+1])))paragraph.push(lines[i++]);blocks.push(<p key={i}>{assistantInline(paragraph.join('\n'))}</p>);
 }
 return <div className="assistant-markdown">{blocks}</div>;
}
