import worker from './worker.js'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('schema.sql','utf8'))
const env={DB:{prepare(sql){const s=db.prepare(sql);return {first:()=>s.get(),bind:(...a)=>({run:()=>({meta:s.run(...a)})})}}}}
const origin='https://test.local'
const api=method=>worker.fetch(new Request(origin+'/api',{method}),env)
assert.equal((await api('POST')).status,405)
assert.equal((await api('GET')).status,200)
const code=await (await worker.fetch(new Request(origin+'/client.js'),env)).text()
assert(!code.includes('type="password"'))
assert(!code.includes('localStorage.setItem'))
console.log('OK')
assert(!code.includes('ที่มา') && !code.includes('class="source"') && !code.includes('target="_blank"'))
for(const key of ['board-rank','board-team','board-score']) assert(code.includes(key))
for(const path of ['/admin','/admin/session','/admin/save']){
 assert.equal((await worker.fetch(new Request(origin+path),env)).status,403)
}
const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify'])
const jwk=await crypto.subtle.exportKey('jwk',pair.publicKey)
globalThis.fetch=async()=>Response.json({keys:[{...jwk,kid:'test'}]})
const {createHash}=await import('node:crypto')
Object.assign(env,{ACCESS_DOMAIN:'demo.invalid',ACCESS_AUD:'test',OWNER_HASH:createHash('sha256').update('owner@example.org').digest('hex')})
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url')
const token=async email=>{
 const payload=encode({kid:'test',alg:'RS256'})+'.'+encode({aud:['test'],email,iss:'https://demo.invalid',exp:Date.now()/1000+300})
 return payload+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,Buffer.from(payload))).toString('base64url')
}
const jwt=await token('owner@example.org')
const all=JSON.parse(fs.readFileSync(fs.existsSync('seed.json')?'seed.json':'demo/seed.example.json'))
const {drivers,teams,career_entries,season_results}=all
const data={drivers,teams,career_entries,season_results}
function write(version,auth=jwt){
 return worker.fetch(new Request(origin+'/admin/save',{method:'POST',headers:{origin,'Content-Type':'application/json','Cf-Access-Jwt-Assertion':auth},body:JSON.stringify({version,data})}),env)
}
assert.equal((await write(0,await token('other@example.org'))).status,403)
assert.equal((await write(0)).status,200)
assert.equal((await write(0)).status,409)
season_results[0]={id:1,position:1,points:512.5,career_entry_id:career_entries[0].id}
assert.equal((await write(1)).status,200)
assert.equal((await (await api('GET')).json()).data.season_results[0].points,512.5)
console.log('Owner, visitor, conflict and score update checks passed')
