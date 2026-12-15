const main=document.querySelector('main')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const get=async url=>{let r=await fetch(url);if(!r.ok)throw Error();return r.json()}
let base,state
try{[base,state]=await Promise.all([get('/seed.json'),get('/api')])}catch{main.textContent='โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรช';throw Error('load')}
const admin=location.pathname==='/admin'||location.pathname==='/admin/'
if(admin){
 await get('/admin/session')
 document.querySelector('#tools').innerHTML='<div class="mode"><a class="on" href="#settings">⚙ ตั้งค่า</a></div>'
}
const fresh=()=>({drivers:base.drivers,teams:base.teams,career_entries:base.career_entries,season_results:base.season_results})
let data=state.data||fresh()
data.season_results??=base.season_results
for(const team of data.teams)team.name=team.name.replace(/\s+---(?:\s*\|\s*---)+$/,'')
let year=Math.max(2026,...data.career_entries.map(e=>e.season)),series='all',query='',team='',edit=0
const find=(a,id)=>a.find(x=>x.id===+id),driver=id=>find(data.drivers,id),club=id=>find(data.teams,id)
const next=a=>Math.max(0,...a.map(x=>x.id))+1
const badge=s=>'<span class="badge '+s+'">'+s+'</span>'
const option=(v,t,s)=>'<option value="'+esc(v)+'" '+(v==s?'selected':'')+'>'+esc(t)+'</option>'
const select=(k,a,v)=>'<select name="'+k+'" required>'+a.map(x=>option(x.id??x,x.name??x,v)).join('')+'</select>'
const levels=['F1','F2','F3']
const teamColor=name=>({'Kick Sauber':'#53ec51','Audi':'#ff7955','Aston Martin':'#00a283','Mercedes':'#63f5d3'}[name]||base.colors[name]||'#c0fa49')
const color=r=>teamColor(club(r.team_id).name)
const cdn='https://media.formula1.com/image/upload/'
function f1car(r){
 const y=r.season,slug=club(r.team_id).name.toLowerCase().replace(/[^a-z0-9]/g,'')
 return cdn+'c_lfill,h_416/q_auto/'+(y===2026?'d_common:f1:2026:fallback:car:2026fallbackcarright.webp/':'')+'v1740000001/common/f1/'+y+'/'+slug+'/'+y+slug+'carright.webp'
}
function backdrop(i){
 const place='Australia China Japan Miami Canada Monaco Spain Austria Great_Britain Belgium Hungary Netherlands Italy Madrid Azerbaijan Malaysia Singapore USA Mexico Brazil Las_Vegas Qatar Abu_Dhabi'.split(' ')[i]
 return cdn+'c_lfill,w_600/q_auto/v1740000001/'+(i===13?'fom-website/2023/Spain/IFEMA_MADRID_PRENSA_005':(i===15?'':'content/dam/')+'fom-website/2018-redesign-assets/Racehub%20header%20images%2016x9/'+place.replace('_','%20'))+'.webp'
}
const portraits=new Map()
for(const [key,url] of Object.entries(base.photos||{})){
 const parts=key.split('-')
 if(parts.length===3)portraits.set(+parts[2],url)
}
function photo(r,car=false){
 const key=r.series.toLowerCase()+'-'+r.team_id
 if(car&&r.series==='F1'&&[2025,2026].includes(r.season))return f1car(r)
 if(car)return base.cars?.[r.season+'-'+key]||base.cars?.['2026-'+key]||base.photos[key]
 return base.photos[key+'-'+r.driver_id]||portraits.get(r.driver_id)||base.faces?.[r.driver_id]
}
function face(r,url){
 const kind=base.crops?.[r.driver_id]||'suit'
 return '<img class="face '+kind+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="'+esc(url)+'">'
}
function thumb(r){
 const url=photo(r)
 return '<span class="headshot" aria-hidden="true"><em>'+esc(driver(r.driver_id).name.split(/ +/).map(t=>t[0]).slice(0,2).join(''))+'</em>'+(url?face(r,url):'')+'</span>'
}
function portrait(r){
 let url=photo(r)
 return '<div class="portrait" style="view-transition-name:racer-'+r.id+'"><div class="spread">'+badge(r.series)+'<span>'+r.season+'</span></div><em>'+esc(driver(r.driver_id).name.split(/ +/).map(t=>t[0]).slice(0,2).join(''))+'</em>'+(url?face(r,url):'')+'</div>'
}
function card(r){
 let d=driver(r.driver_id)
 return '<a class="panel driver" style="--team:'+color(r)+'" href="#driver/'+r.id+'">'+portrait(r)+'<div class="pad"><small>'+esc(d.nationality)+'</small><h2>'+esc(d.name)+'</h2><div class="spread"><span class="teamcol">'+esc(club(r.team_id).name)+'</span> ↗</div></div></a>'
}
const savedKey='gridbook.favorites.v1'
let stars=new Set(),onlyStars=false
try{stars=new Set(JSON.parse(localStorage.getItem(savedKey)||'[]'))}catch{}
function star(id){
 return '<button data-star="'+id+'" aria-pressed="'+stars.has(id)+'">'+(stars.has(id)?'★ คนโปรด':'☆ เพิ่มคนโปรด')+'</button>'
}
function compare(r){
 const others=data.career_entries.filter(x=>x.series===r.series&&x.season===r.season&&x.driver_id!==r.driver_id)
 others.sort((a,b)=>(b.team_id===r.team_id)-(a.team_id===r.team_id))
 if(!others.length)return ''
 return '<section class="panel pad"><h2>เปรียบเทียบ · '+r.series+' '+r.season+'</h2><select aria-label="เลือกคู่เปรียบเทียบ" id="rival">'+others.map(x=>option(x.id,(x.team_id===r.team_id?'เพื่อนร่วมทีม · ':'')+driver(x.driver_id).name+' / '+club(x.team_id).name,others[0].id)).join('')+'</select><div id="versus">'+duel(r,others[0])+'</div></section>'
}
function duel(a,b){
 const max=Math.max(1,...[a,b].map(x=>result(x)?.points||0))
 return '<p>'+(a.team_id===b.team_id?'Teammate Battle':'Driver Comparison')+'</p>'+[a,b].map(x=>'<div class="versusRow" style="--team:'+color(x)+'">'+thumb(x)+'<div>'+esc(driver(x.driver_id).name)+' · P'+(result(x)?.position??'—')+' · '+(result(x)?.points??'—')+' คะแนน<div style="height:4px;background:var(--team);width:'+Math.max(0,(result(x)?.points||0)*100/max)+'%"></div></div></div>').join('')
}
function replay(events,route){
 const box=main.querySelector('#replay')
 let i=0,timer
 const frame=()=>{
  if(!box.isConnected){clearInterval(timer);return}
  const e=events[i]
  box.innerHTML='<div class="spread"><a href="'+route+(i+1)+'">R'+(i+1)+' · '+esc(e.name)+' ↗</a><button id="play">'+(timer?'หยุด':'▶ Season Replay')+'</button></div><input type="range" aria-label="รอบแข่งขัน" min="1" max="'+events.length+'" value="'+(i+1)+'"><div class="pod">'+[1,0,2].map(p=>'<div style="--rank:'+p+';--team:'+teamColor(e.race[p][3])+'">P'+(p+1)+'<br>'+esc(e.race[p][2])+'</div>').join('')+'</div>'
  box.querySelector('input').oninput=ev=>{i=+ev.target.value-1;clearInterval(timer);timer=null;frame();box.querySelector('input').focus()}
  box.querySelector('button').onclick=()=>{if(timer){clearInterval(timer);timer=null}else{if(i===events.length-1)i=0;timer=setInterval(()=>{i++;if(i===events.length-1){clearInterval(timer);timer=null}frame()},2800)}frame()}
 }
 frame()
}
main.addEventListener('click',ev=>{
 const b=ev.target
 if(b.dataset.star){
  const id=+b.dataset.star
  if(stars.has(id))stars.delete(id);else stars.add(id)
  try{const storage=window.localStorage;storage.setItem(savedKey,JSON.stringify([...stars]))}catch{}
  render()
 }
 if(b.id==='fav'){onlyStars=!onlyStars;render()}
 if(b.matches('.racecar')){
  const modal=document.createElement('dialog')
  modal.innerHTML='<button>ปิด ×</button><h2>'+esc(b.alt)+'</h2><img alt="" src="'+esc(b.src)+'">'
  document.body.append(modal);modal.onclose=()=>modal.remove();modal.onclick=()=>modal.close();modal.showModal()
 }
})

let calendar,archive
const flag=code=>String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0)))
async function circuits(id){
 main.innerHTML='<p role="status">กำลังโหลดผลการแข่งขัน…</p>'
 const target=main.firstChild
 const old=id==='2025'||(!id&&year===2025)
 const route=old?'#circuits/2025/':'#circuits/2026/'
 if(['2025','2026'].includes(id)){year=+id;id=location.hash.split('/')[2]}
 try{if(old)archive??=await get('/season25.json');else calendar??=await get('/circuits.json')}catch{
  if(target.isConnected)main.innerHTML='<button class="primary" id="retry">โหลดสนามอีกครั้ง</button>'
  return
 }
 if(!target.isConnected)return
 const events=old?archive:calendar
 const event=events[Number(id)-1]
 if(!event){
  main.innerHTML='<div class="heading"><h1>Circuits</h1><span class="sub">F1 · '+(old?2025:2026)+' · '+events.length+' สนาม</span><div class="segments"><a aria-current="'+old+'" href="#circuits/2025">2025</a><a aria-current="'+!old+'" href="#circuits/2026">2026</a></div></div><section class="panel pad" id="replay"></section><div class="cards">'+events.map((e,i)=>
   '<a class="panel driver round" style="--team:'+teamColor(e.race[0][3])+'" href="'+route+(i+1)+'"><div class="portrait"><img class="venue" referrerpolicy="no-referrer" alt="" src="'+((e.bg??i)<0?'/mark.svg':backdrop(e.bg??i))+'"><div class="spread"><span>ROUND '+String(i+1).padStart(2,'0')+'</span><span class="country">'+flag(e.flag)+'</span></div><svg viewBox="-15 -15 530 530" aria-hidden="true"><path d="'+esc(e.layout)+'" fill="none" stroke="white" stroke-width="15" stroke-linejoin="round"/></svg></div><div class="pad"><small>'+esc(e.date)+'</small><h2>'+esc(e.name)+'</h2><div class="trackname">'+esc(e.track)+'</div><div class="winner">P1 · '+esc(e.race[0][2])+' · '+esc(e.race[0][3])+'</div></div></a>'
  ).join('')+'</div><p class="note">Track layouts © 2026 julesr0y/f1-circuits-svg · CC BY 4.0 · simplified outlines · Photos &amp; artwork © Formula 1</p>'
  replay(events,route)
  return
 }
 const q=location.hash.endsWith('/qualifying')
 const columns=['อันดับ','เบอร์','นักแข่ง','ทีม',...(q?['Q1','Q2','Q3','รอบ']:['รอบ','เวลา / ห่างจากผู้นำ','คะแนน','รอบเร็วที่สุด'])]
 const rows=q?event.q:event.race
 const best=[4,5,6,7].map(j=>rows.map(row=>row[j]).filter(v=>/^\d+:\d{2}\.\d+$/.test(v)).sort()[0])
 const url=route+Number(id)
 main.innerHTML='<a href="'+route.slice(0,-1)+'" class="back">← Circuits</a><div class="heading"><div><h1>'+flag(event.flag)+' '+esc(event.name)+'</h1><p class="sub">'+esc(event.track)+' · '+esc(event.date)+'</p></div><div class="segments sessions"><a aria-current="'+!q+'" href="'+url+'">Race Result</a><a aria-current="'+q+'" href="'+url+'/qualifying">Qualifying</a></div></div><div class="panel timing" tabindex="0"><table><thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(row=>'<tr style="--team:'+teamColor(row[3])+'">'+row.map((v,j)=>{
  const fast=v&&(q?j>=4&&j<=6:j===7)&&v===best[j-4]
  return '<td'+(fast?' class="quick"':'')+'>'+esc(v||'—')+(fast?' <small>เร็วสุด</small>':'')+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div>'
}

const result=r=>data.season_results.find(x=>x.career_entry_id===r.id)
function row(r,admin=false){
 let s=result(r)
 if(!admin)return '<div class="history-item"><span>'+badge(r.series)+' '+r.season+'</span><b style="--team:'+color(r)+'">'+esc(club(r.team_id).name)+'</b>'+(s?'<div>อันดับ '+(s.position??'–')+' <strong>'+(s.points??'–')+' คะแนน</strong></div>':'')+'</div>'
 return '<div class="row manage"><a href="#driver/'+r.id+'">'+esc(driver(r.driver_id).name)+'</a>'+badge(r.series)+' '+r.season+' · '+esc(club(r.team_id).name)+(s?' · อันดับ '+(s.position??'–')+' · '+(s.points??'–')+' คะแนน ':'')+(admin?'<button data-edit="'+r.id+'">แก้ไข</button>'+(!s?'<button data-del="'+r.id+'">ลบ</button>':''):'')+'</div>'
}
// Final race lineups for F1 teams with midseason changes. Keep career entries intact.
const racePairs={
 2025:{
  'Red Bull Racing':['Max Verstappen','Yuki Tsunoda'],
  'Racing Bulls':['Isack Hadjar','Liam Lawson'],
  'Alpine':['Pierre Gasly','Franco Colapinto']
 },
 2026:{
  'Racing Bulls':['Liam Lawson','Arvid Lindblad'],
  'Haas F1 Team':['Oliver Bearman','Rafael Camara']
 }
}
function teamLineup(group){
 const r=group[0]
 if(r.series!=='F1')return group
 const pair=racePairs[r.season]?.[club(r.team_id).name]
 const active=pair?group.filter(e=>pair.includes(driver(e.driver_id).name)):group
 return [...new Map(active.map(e=>[e.driver_id,e])).values()].slice(0,2)
}
function teams(rows){
 const tiles=['','McLaren','Ferrari','Mercedes','Red Bull Racing','Williams','Racing Bulls','Aston Martin','Haas F1 Team','Audi','Alpine','Cadillac']
 return '<div class="grid">'+Object.values(rows.reduce((groups,r)=>{const key=r.series+'-'+club(r.team_id).name;(groups[key]??=[]).push(r);return groups},{})).map(group=>{
 let r=group[0],t=club(r.team_id).name,i=tiles.indexOf(t),car=photo(r,true)
 return '<section class="panel club" style="--team:'+color(r)+'"><div class="panelhead"><h2>'+esc(t)+'</h2>'+badge(r.series)+'</div>'+(car?'<img class="racecar" tabindex="0" role="button" referrerpolicy="no-referrer" loading="'+(r.series==='F1'?'eager':'lazy')+'" decoding="async" alt="'+esc(t)+' '+(base.cars?.[year+'-'+r.series.toLowerCase()+'-'+r.team_id]?year:2026)+'" src="'+esc(car)+'">'+(year===2025&&r.series!=='F1'?'<small>ภาพรถอ้างอิงปี 2026</small>':''):year===2026&&r.series==='F1'&&i>0?'<div class="livery" style="--x:'+(i%2?83.76:17.82)+'%;--y:'+((47+157.8*Math.floor(i/2))/880*100)+'%"></div>' :'')+teamLineup(group).map(e=>'<a class="row spread" href="#driver/'+e.id+'">'+esc(driver(e.driver_id).name)+' ↗</a>').join('')+'</section>'
 }).join('')+'</div>'
}
const field=(name,label,v='',attr='minlength="2" maxlength="80"')=>'<label>'+label+'<input required name="'+name+'" value="'+esc(v)+'" '+attr+'></label>'
function settings(rows){
 let r=find(data.career_entries,edit),d=r&&driver(r.driver_id)
 const save='<button class="primary">บันทึกและเผยแพร่</button></form>'
 const stat=r&&result(r)
 const entry='<label>ทีม'+select('team_id',data.teams,r?.team_id)+'</label><label>ระดับ'+select('series',levels,r?.series||series)+'</label>'+field('season','ฤดูกาล',r?.season||year,'type="number" min="1950" max="2100"')+field('position','อันดับ',stat?.position??'','type="number" min="1" max="200"').replace('required','')+field('points','คะแนน',stat?.points??'','type="number" min="-1000" max="10000" step="0.01"').replace('required','')
 return '<p class="note" role="status">เมื่อกดบันทึก ผู้ชมทุกคนจะเห็นข้อมูลใหม่ · เว้นอันดับและคะแนนว่างหากยังไม่มีผล</p><div class="spread"><button class="primary" id="future" >ฤดูกาลถัดไป →</button><a href="/cdn-cgi/access/logout">ออกจากระบบ</a></div><section class="panel pad gap newseason"><h2>'+(r?'แก้ไขนักแข่ง · ชื่อเปลี่ยนทุกปี':'เพิ่มนักแข่งใหม่')+'</h2><form id="person" class="editor">'+field('name','ชื่อ',d?.name)+field('nationality','ประเทศ',d?.nationality,'pattern="[A-Za-z]{3}" placeholder="THA"')+entry+save+(r?'<button id="cancel" class="primary">ยกเลิก</button>':'<details><summary>เพิ่มนักแข่งเดิมเข้าฤดูกาล</summary><form id="existing" class="editor">'+select('driver_id',data.drivers)+entry+save+'</details><details><summary>เพิ่มทีม</summary><form id="team" class="editor">'+field('name','ชื่อทีม')+save+'</details>')+'</section><section class="panel pad gap">'+rows.map(r=>row(r,true)).join('')+'</section>'
}
let loadingStats=false,statsError=false
const driverKey=name=>name.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/^andrea kimi /,'kimi ')
function dashboard(rows){
 const totals=new Map()
 // Grand Prix results only, excluding sprints. 2025 season, 24 races.
 if(year===2025){
  for(const [name,wins,podiums] of [
   ['Lando Norris',7,18],['Max Verstappen',8,15],['Oscar Piastri',7,16],
   ['George Russell',2,9],['Charles Leclerc',0,7],['Kimi Antonelli',0,3],
   ['Carlos Sainz',0,2],['Nico Hulkenberg',0,1],['Isack Hadjar',0,1],
   ...['Lewis Hamilton','Alexander Albon','Fernando Alonso','Oliver Bearman',
    'Liam Lawson','Esteban Ocon','Lance Stroll','Yuki Tsunoda','Pierre Gasly',
    'Gabriel Bortoleto','Franco Colapinto','Jack Doohan'].map(n=>[n,0,0])
  ])totals.set(driverKey(name),{wins,podiums})
 }
 if(year===2026&&rows.some(r=>r.series==='F1')){
  if(!calendar&&!loadingStats&&!statsError){
   loadingStats=true
   get('/circuits.json').then(events=>{calendar=events}).catch(()=>{statsError=true}).finally(()=>{
    loadingStats=false
    if(location.hash==='#dashboard')render()
   })
  }
  for(const event of calendar||[])for(const [place,,name] of event.race){
   const key=driverKey(name),stat=totals.get(key)||{wins:0,podiums:0}
   if(+place===1)stat.wins++
   if(+place>=1&&+place<=3)stat.podiums++
   totals.set(key,stat)
  }
 }

 const summary='<p class="board-count">'+new Set(rows.map(r=>r.driver_id)).size+' นักแข่ง <span>·</span> '+new Set(rows.map(r=>club(r.team_id).name)).size+' ทีม</p>'
 if(!rows.length)return '<p class="panel pad">ยังไม่มีรายชื่อในฤดูกาลนี้</p>'
 return summary+levels.map(level=>{
  const group=rows.filter(r=>r.series===level)
  if(!group.length)return ''
  return '<section class="panel standings"><div class="board-top">'+badge(level)+'<h2>อันดับนักแข่ง</h2><small>'+year+'</small></div><div class="board-labels" aria-hidden="true"><span>อันดับ</span><span>นักแข่ง</span><span>ทีม</span><span>คะแนน</span><span></span></div>'+group.map(r=>{
    const s=result(r),rank=s?.position??'–',points=s?.points??'–'
    const stat=(level==='F1'?totals.get(driverKey(driver(r.driver_id).name)):null)||s
    const tally=stat?.wins==null&&stat?.podiums==null?'':'<small style="display:block;margin-top:4px;font-variant-numeric:tabular-nums">ชนะ '+esc(stat?.wins??'–')+' · โพเดียม '+esc(stat?.podiums??'–')+'</small>'
    return '<a class="board-line" href="#driver/'+r.id+'" style="--team:'+color(r)+'"><span class="board-rank" data-place="'+rank+'"><small>อันดับ</small><b>'+rank+'</b></span><strong>'+esc(driver(r.driver_id).name)+tally+'</strong><span class="board-team"><small>ทีม</small><span>'+esc(club(r.team_id).name)+'</span></span><span class="board-score"><small>คะแนน</small><b>'+points+'</b></span>'+thumb(r)+'</a>'
  }).join('')+'</section>'
 }).join('')
}

function render(){
 let [page,id]=(location.hash.slice(1)||(admin?'settings':'drivers')).split('/')
 if(page==='contracts'){location.replace('#circuits');return}
 if(page==='settings'&&!admin)page='drivers'
 const titles={drivers:'Drivers',teams:'Teams',dashboard:'Dashboard',circuits:'Circuits',settings:'ตั้งค่า'}
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+(page==='driver'?'drivers':page)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))
 if(page==='circuits'){circuits(id);return}
 let rows=data.career_entries.filter(r=>r.season===year&&(series==='all'||r.series===series)).sort((a,b)=>a.series.localeCompare(b.series)||(result(a)?.position??999)-(result(b)?.position??999)||driver(a.driver_id).name.localeCompare(driver(b.driver_id).name))
 const years=[...new Set([year,...data.career_entries.map(x=>x.season)])].sort((a,b)=>b-a)
 let h='<div class="heading"><div><h1>'+esc(titles[page]||'Drivers')+'</h1><span class="sub">'+('ฤดูกาล '+year)+'</span></div><div class="filters">'+('<label class="year">'+select('year',years,year)+'</label>')+'<div class="segments">'+['all',...levels].map(s=>'<button class="'+s+(series===s?' chosen':'')+'" data-level="'+s+'">'+(s==='all'?'ทั้งหมด':s)+'</button>').join('')+'</div></div></div>'
 let r=find(data.career_entries,id)
 if(page==='driver'&&r){
 let d=driver(r.driver_id)
 h='<a href="#drivers" class="back">← Drivers</a><div class="profile"><section class="panel person" style="--team:'+color(r)+'">'+portrait(r)+'<div class="pad"><h1>'+esc(d.name)+'</h1>'+esc(d.nationality)+' · '+esc(club(r.team_id).name)+(d.id===23&&base.crops?.[23]==='composite'?'<small>ภาพตัดต่อ</small>':'')+'</div></section><div class="details"><section class="panel pad">'+star(d.id)+'<h2>Driver Career · ประวัติทีมและผลการแข่งขัน</h2>'+data.career_entries.filter(e=>e.driver_id===d.id).sort((a,b)=>b.season-a.season).map(e=>'<a href="#driver/'+e.id+'">'+row(e)+'</a>').join('')+'</section>'+compare(r)+'</div></div>'
 }else if(page==='settings')h+=settings(rows)

 else if(page==='teams')h+=teams(rows)
 else if(page==='dashboard')h+=dashboard(rows)
 else{
 const options=[...new Set(rows.map(r=>club(r.team_id).name))].sort((a,b)=>a.localeCompare(b))
 if(!options.includes(team))team=''
 const shown=rows.filter(r=>(!onlyStars||stars.has(r.driver_id))&&(!team||club(r.team_id).name===team)&&driver(r.driver_id).name.toLowerCase().includes(query.toLowerCase()))
 h+='<button id="fav" aria-pressed="'+onlyStars+'">'+(onlyStars?'แสดงทุกคน':'★ คนโปรด')+'</button><form class="search" id="search"><input type="search" name="q" placeholder="ค้นหาชื่อนักแข่ง" value="'+esc(query)+'"><select name="team">'+option('','ทุกทีม',team)+options.map(t=>option(t,t,team)).join('')+'</select><button class="primary">ค้นหา</button><a href="#drivers" id="clear">ล้างตัวกรอง</a></form><p class="meta">'+shown.length+' รายการ</p><div class="cards">'+shown.map(card).join('')+'</div>'
 }
 main.innerHTML=h+'<p class="note">ข้อมูลตั้งต้นปี 2025–2026 ครอบคลุมบางสนาม</p>'
 main.querySelectorAll('.face').forEach(img=>{const done=()=>{if(img.naturalWidth)img.previousElementSibling.hidden=true;else img.remove()};img.onload=img.onerror=done;if(img.complete)done()})
}
function draw(){if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches)document.startViewTransition(render);else render()}
onhashchange=()=>{edit=0;scrollTo(0,0);draw()}
main.onkeydown=e=>{if(e.target.matches('.racecar')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}}
main.onchange=e=>{if(e.target.id==='rival'){document.querySelector('#versus').innerHTML=duel(find(data.career_entries,location.hash.split('/')[1]),find(data.career_entries,e.target.value));return}if(e.target.name==='team'&&e.target.form?.id==='search'){e.target.form.requestSubmit();return}if(e.target.name==='year'){year=+e.target.value;edit=0;team='';draw()}}
async function commit(copy,r){
 if(!admin)throw Error('ต้องเข้าสู่ระบบ')
 const res=await fetch('/admin/save',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:state.version,data:copy})})
 if(!res.ok)throw Error(res.status===409?'มีการบันทึกจากหน้าต่างอื่น กรุณาโหลดใหม่':'บันทึกไม่ได้ ตรวจข้อมูลหรือเข้าสู่ระบบอีกครั้ง')
 state.version=(await res.json()).version
 data=copy;edit=0
 if(r){year=r.season;series=r.series}
 query=team='';render();main.insertAdjacentHTML('afterbegin','<p class="message" role="status">เผยแพร่ข้อมูลแล้ว</p>')
}
main.onclick=async e=>{
 const b=e.target
 if(b.id==='retry'){render();return}
 if(b.dataset.level){series=b.dataset.level;team='';edit=0}
 else if(b.id==='clear'){e.preventDefault();team=query='';series='all'}
 else if(b.id==='future'){year=Math.min(2100,year+1);edit=0}
 else if(b.id==='cancel')edit=0
 else if(b.dataset.edit){edit=+b.dataset.edit;scrollTo(0,0)}
 else if(b.dataset.del&&confirm('ลบสังกัดปีนี้หรือไม่?')){
 let copy=structuredClone(data);copy.career_entries=copy.career_entries.filter(r=>r.id!==+b.dataset.del)
 try{await commit(copy)}catch(err){alert(err.message)}return
 }else return
 draw()
}
main.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,v=Object.fromEntries(new FormData(f))
 try{
 if(f.id==='search'){query=v.q.trim();team=v.team;draw();return}
 const copy=structuredClone(data),a=copy.career_entries
 if(v.name&&v.name.trim().length<2)throw Error('ตรวจสอบชื่อ')
 if(f.id==='team'){
 if(copy.teams.some(t=>t.name===v.name.trim()))throw Error('ชื่อทีมซ้ำ')
 copy.teams.push({id:next(copy.teams),name:v.name.trim()});return await commit(copy)
 }
 let r=find(a,edit),did=r?.driver_id||+v.driver_id||next(copy.drivers)
 if(f.id==='person'){
 if(copy.drivers.some(d=>d.id!==did&&d.name.toLowerCase()===v.name.trim().toLowerCase()))throw Error('มีชื่อนี้แล้ว เลือกเพิ่มนักแข่งเดิม')
 let d={id:did,name:v.name.trim(),nationality:v.nationality.toUpperCase()}
 if(r)Object.assign(find(copy.drivers,did),d);else copy.drivers.push(d)
 }
 if(r&&result(r)&&(r.season!==+v.season||r.series!==v.series))throw Error('มีผลแข่งแล้ว ให้เพิ่มสังกัดใหม่')
 if(a.some(x=>x.id!==edit&&x.driver_id===did&&x.season===+v.season&&x.series===v.series&&x.team_id===+v.team_id))throw Error('มีรายการนี้แล้ว')
 if(!r){r={id:next(a),driver_id:did};a.push(r)}
 Object.assign(r,{team_id:+v.team_id,series:v.series,season:+v.season,source:null})
 copy.season_results=copy.season_results.filter(x=>x.career_entry_id!==r.id)
 if(v.position||v.points)copy.season_results.push({id:next(copy.season_results),career_entry_id:r.id,position:v.position?+v.position:null,points:v.points?+v.points:null})
 await commit(copy,r)
 }catch(err){alert(err.message)}
}
render()
async function refresh(){
 if(admin||document.hidden||document.activeElement?.matches('input,select'))return
 try{
  const incoming=await get('/api')
  if(incoming.version>state.version&&incoming.data){
   const last=Math.max(...data.career_entries.map(r=>r.season))
   state=incoming;data=incoming.data
   if(year===last)year=Math.max(year,...data.career_entries.map(r=>r.season))
   render()
  }
 }catch{}
}
if(!admin){setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh)}
