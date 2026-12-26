/** Worker-only, fixed-size, versioned assets. Never stores microphone input or text. */
export async function verifiedAsset(file,cacheName,progress=()=>{}){
 const url=new URL(file.path,location.origin).href,cache=await caches.open(cacheName);
 let response=await cache.match(url),cached=!!response;
 if(!response)response=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error'});
 if(!response.ok||Number(response.headers.get('Content-Length')||file.bytes)>file.bytes)throw Error('asset-unavailable');
 const reader=response.body?.getReader();if(!reader)throw Error('stream-unavailable');
 const bytes=new Uint8Array(file.bytes);let offset=0,last=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;if(offset+value.length>file.bytes)throw Error('asset-limit');bytes.set(value,offset);offset+=value.length;if(!cached&&performance.now()-last>150){last=performance.now();progress({phase:'download',loaded:offset,cached})}}}catch(error){await reader.cancel();if(cached)await cache.delete(url);throw error}
 progress({phase:'verify',loaded:offset,cached});
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
 if(offset!==file.bytes||hash!==file.sha256){if(cached)await cache.delete(url);throw Error('asset-integrity')}
 if(!cached)await cache.put(url,new Response(bytes));
 return bytes.buffer;
}
