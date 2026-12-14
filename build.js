import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
const assets={}
if(fs.existsSync('ryo.webp'))assets['/ryo.webp']=['image/webp',fs.readFileSync('ryo.webp').toString('base64')]
for(const [file,type] of Object.entries({'index.html':'text/html; charset=utf-8','desk.css':'text/css','client.js':'text/javascript','mark.svg':'image/svg+xml','helmet.svg':'image/svg+xml','liveries.png':'image/png','circuits.json':'application/json','seed.json':'application/json'})){
 const bytes=fs.readFileSync(file==='seed.json' && !fs.existsSync(file)?'demo/seed.example.json':file)
 assets['/'+file]=[type,file.endsWith('png')?bytes.toString('base64'):gzipSync(bytes).toString('base64')]
}
fs.writeFileSync('worker.js',fs.readFileSync('server.js','utf8')+'\nconst assets='+JSON.stringify(assets)+'\nconst accessConfig='+JSON.stringify({domain:process.env.ACCESS_DOMAIN,aud:process.env.ACCESS_AUD,hash:process.env.OWNER_HASH}))
