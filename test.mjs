import worker from './worker.js'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('schema.sql','utf8'))
const env={DESK_PASSWORD:'test',DB:{prepare(sql){const s=db.prepare(sql);return {first:()=>s.get(),bind:(...a)=>({run:()=>({meta:s.run(...a)})})}}}}
const origin='https://test.local'
const call=(body,key='test')=>worker.fetch(new Request(origin+'/api',body?{method:'POST',body:JSON.stringify(body),headers:{origin,authorization:'Bearer '+key}}:{}),env)
assert.equal((await call({},'bad')).status,403)
assert.equal((await call({})).status,200)
const {drivers,teams,career_entries}=JSON.parse(fs.readFileSync(fs.existsSync('seed.json')?'seed.json':'demo/seed.example.json'))
let data={drivers,teams,career_entries}
let n=career_entries.length
data.career_entries.push({id:9999,season:2027,driver_id:1,team_id:1,series:'F1'})
assert.equal((await call({version:0,data})).status,200)
assert.equal((await call({version:0,data})).status,409)
assert.equal((await call({version:1,data})).status,200)
assert.deepEqual((await (await call()).json()).data.career_entries.slice(0,n),career_entries.slice(0,n))
console.log('OK')
