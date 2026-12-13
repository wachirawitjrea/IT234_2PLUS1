const json=(x,status=200)=>Response.json(x,{status,headers:{'cache-control':'private, no-store'}})
const enc=new TextEncoder()
const decode=x=>Uint8Array.from(atob(x.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
const parse=x=>JSON.parse(new TextDecoder().decode(decode(x)))
let keys,validUntil=0
async function owner(req,env){
 try{
  const domain=env.ACCESS_DOMAIN||accessConfig.domain,aud=env.ACCESS_AUD||accessConfig.aud,hash=env.OWNER_HASH||accessConfig.hash
  if(!domain||!aud||!hash)return false
  const parts=(req.headers.get('Cf-Access-Jwt-Assertion')||'').split('.')
  if(parts.length!==3)return false
  const [h,b,s]=parts,head=parse(h),claims=parse(b),now=Date.now()/1000
  if(head.alg!=='RS256'||claims.iss!=='https://'+domain||!Array.isArray(claims.aud)||!claims.aud.includes(aud)||!Number.isFinite(claims.exp)||claims.exp<=now||claims.nbf>now||typeof claims.email!=='string')return false
  if(!keys||validUntil<now){
   const res=await fetch('https://'+domain+'/cdn-cgi/access/certs')
   if(!res.ok)return false
   keys=(await res.json()).keys;validUntil=now+600
  }
  const jwk=keys.find(k=>k.kid===head.kid&&k.kty==='RSA')
  if(!jwk)return false
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),enc.encode(h+'.'+b)))return false
  const emailHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(claims.email.toLowerCase()))),b=>b.toString(16).padStart(2,'0')).join('')
  return emailHash===hash
 }catch{return false}
}
function valid(d){
 const id=n=>Number.isSafeInteger(n)&&n>0
 const names=x=>typeof x.name==='string'&&x.name.trim().length>=2&&x.name.length<=80
 if(!d||!['drivers','teams','career_entries','season_results'].every(k=>Array.isArray(d[k])&&d[k].every(x=>x&&id(x.id))&&new Set(d[k].map(x=>x.id)).size===d[k].length))return false
 const drivers=new Set(d.drivers.map(x=>x.id)),teams=new Set(d.teams.map(x=>x.id)),entries=new Set(d.career_entries.map(x=>x.id))
 return drivers.size&&teams.size&&d.teams.every(names)&&d.drivers.every(x=>names(x)&&/^[A-Z]{3}$/.test(x.nationality))&&
 d.career_entries.every(x=>drivers.has(x.driver_id)&&teams.has(x.team_id)&&['F1','F2','F3'].includes(x.series)&&id(x.season)&&x.season>=1950&&x.season<=2100)&&
 d.season_results.every(x=>entries.has(x.career_entry_id)&&(x.position===null||id(x.position)&&x.position<=200)&&(x.points===null||Number.isFinite(x.points)&&x.points>=-1000&&x.points<=10000))
}
export default {async fetch(req,env){
 const u=new URL(req.url)
 let p=u.pathname
 if(p==='/admin'||p.startsWith('/admin/')){
  if(!await owner(req,env))return json({error:'Access required'},403)
  if(p==='/admin/session')return json({admin:true})
  if(p==='/admin/save'){
   if(req.method!=='POST'||req.headers.get('origin')!==u.origin||req.headers.get('content-type')!=='application/json')return json({},403)
   if(+req.headers.get('content-length')>950000)return json({},413)
   const {version,data}=await req.json().catch(()=>null)||{}
   const body=JSON.stringify(data)
   if(!Number.isSafeInteger(version)||version<0||!valid(data)||enc.encode(body).length>950000)return json({},400)
   const stmt=version===0?env.DB.prepare('INSERT OR IGNORE INTO roster (id,version,body) VALUES (1,1,?)').bind(body):env.DB.prepare('UPDATE roster SET body=?,version=version+1 WHERE id=1 AND version=?').bind(body,version)
   return (await stmt.run()).meta.changes?json({version:version+1}):json({},409)
  }
  if(p==='/admin'||p==='/admin/')p='/'
 }
 if(p==='/api'){
  if(req.method==='GET'){
   const row=await env.DB.prepare('SELECT version,body FROM roster WHERE id=1').first()
   return json(row?{version:row.version,data:JSON.parse(row.body)}:{version:0})
  }
  return json({error:'Read only'},405)
 }
 const asset=assets[p==='/'?'/index.html':p]
 if(!asset)return new Response('Not found',{status:404})
 const [type,encoded]=asset,headers={'content-type':type,'x-content-type-options':'nosniff','cache-control':type.startsWith('image')?'public,max-age=86400':'private, no-store','content-security-policy':"default-src 'self'; img-src 'self' https://media.formula1.com https://res.cloudinary.com https://upload.wikimedia.org https://cdn.haasf1team.com; style-src 'self' 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"}
 const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 if(type==='image/png'||type==='image/webp')return new Response(raw,{headers})
 if(req.headers.get('accept-encoding')?.includes('gzip'))return new Response(raw,{headers:{...headers,'content-encoding':'gzip'},encodeBody:'manual'})
 return new Response(new Response(raw).body.pipeThrough(new DecompressionStream('gzip')),{headers})
}}
