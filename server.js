const json=(x,status=200)=>Response.json(x,{status,headers:{'cache-control':'no-store'}})
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname
 if(p==='/api'){
  if(req.method==='GET'){
   const row=await env.DB.prepare('SELECT version,body FROM roster WHERE id=1').first()
   return json(row?{version:row.version,data:JSON.parse(row.body)}:{version:0})
  }
  return json({error:'Read only'},405)
 }
 const asset=assets[p==='/'?'/index.html':p]
 if(!asset)return new Response('Not found',{status:404})
 const [type,encoded]=asset,headers={'content-type':type,'x-content-type-options':'nosniff','cache-control':type.startsWith('image')?'public,max-age=86400':'no-cache','content-security-policy':"default-src 'self'; img-src 'self' https://media.formula1.com https://res.cloudinary.com; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}
 const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 if(type==='image/png')return new Response(raw,{headers})
 if(req.headers.get('accept-encoding')?.includes('gzip'))return new Response(raw,{headers:{...headers,'content-encoding':'gzip'},encodeBody:'manual'})
 return new Response(new Response(raw).body.pipeThrough(new DecompressionStream('gzip')),{headers})
}}
