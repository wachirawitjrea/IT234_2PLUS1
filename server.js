const json=(x,status=200)=>Response.json(x,{status,headers:{'cache-control':'no-store'}})
const hash=async x=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(x)))
async function auth(req,env){
 if(!env.DESK_PASSWORD || !req.headers.has('authorization'))return false
 const [a,b]=await Promise.all([hash(req.headers.get('authorization')),hash('Bearer '+env.DESK_PASSWORD)])
 return a.reduce((n,v,i)=>n|(v^b[i]),0)===0
}
export default {async fetch(req,env){
 const u=new URL(req.url),p=u.pathname
 if(p==='/api'){
  if(req.method==='GET'){
   const row=await env.DB.prepare('SELECT version,body FROM roster WHERE id=1').first()
   return json(row?{version:row.version,data:JSON.parse(row.body)}:{version:0})
  }
  if(req.method!=='POST'||req.headers.get('origin')!==u.origin||!await auth(req,env))return json({error:'ตรวจรหัสผู้ดูแล'},403)
  if(+req.headers.get('content-length')>1000000)return json({},413)
  const {version,data}=await req.json()
  if(!data)return json({ok:true})
  if(!Number.isInteger(version)||!['teams','drivers','career_entries'].every(k=>Array.isArray(data[k])))return json({},400)
  const body=JSON.stringify(data)
  const result=version===0?await env.DB.prepare('INSERT OR IGNORE INTO roster VALUES (1,1,?)').bind(body).run():await env.DB.prepare('UPDATE roster SET body=?, version=version+1 WHERE id=1 AND version=?').bind(body,version).run()
  return result.meta.changes?json({version:version+1}):json({error:'ข้อมูลเปลี่ยนแล้ว กรุณาโหลดหน้าใหม่'},409)
 }
 const asset=assets[p==='/'?'/index.html':p]
 if(!asset)return new Response('Not found',{status:404})
 const [type,encoded]=asset,headers={'content-type':type,'x-content-type-options':'nosniff','cache-control':type.startsWith('image')?'public,max-age=86400':'no-cache','content-security-policy':"default-src 'self'; img-src 'self' https://media.formula1.com https://res.cloudinary.com; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}
 const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 if(type==='image/png')return new Response(raw,{headers})
 if(req.headers.get('accept-encoding')?.includes('gzip'))return new Response(raw,{headers:{...headers,'content-encoding':'gzip'},encodeBody:'manual'})
 return new Response(new Response(raw).body.pipeThrough(new DecompressionStream('gzip')),{headers})
}}
