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
assert(code.includes('localStorage.setItem'))
console.log('OK')
assert(!code.includes('ที่มา') && !code.includes('class="source"') && !code.includes('target="_blank"'))
for(const key of ['board-rank','board-team','board-score']) assert(code.includes(key))
