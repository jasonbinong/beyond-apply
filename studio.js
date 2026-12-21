(()=>{
const $=id=>document.getElementById(id), e=escapeHtml
const mount=(view,id)=>{
 const el=document.createElement('div')
 el.className='studio';el.id=id;$(view+'View').prepend(el);return el
}
const board=mount('applications','pipeline'),gps=mount('goals','gps'),live=mount('explore','liveSearch')
const btn=(label,action)=>'<button type="button" data-do="'+action+'">'+e(label)+'</button>'
const bar=n=>'<div class="track"><div style="width:'+n+'%"></div></div>'
const hero=(label,title,body)=>'<section class="pitch"><small>'+e(label)+'</small><h2>'+e(title)+'</h2>'+body+'</section>'
$('quickMatch').onclick=()=>switchView('focus')
const brand=document.querySelector('.sidebar .brand')
brand.tabIndex=0;brand.setAttribute('role','button');brand.setAttribute('aria-label','Nexus AI home')
brand.onclick=()=>switchView('journey')
brand.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();brand.click()}}
const strip=$('profileForm').closest('.profile-strip')
document.querySelector('#profileView .profile-hero').after(strip)
strip.classList.add('studio')
strip.insertAdjacentHTML('afterbegin','<h3>Edit your profile</h3>')
const mast=mount('profile','identity')
const demo=document.createElement('div')
demo.className='demoNote'
demo.innerHTML=demoMode?'Demo · Sample data · Changes reset on reload <a href="./">Exit demo</a>':'<a href="?capture=1&view=journey" target="_blank" rel="noopener">Try a demo ↗</a>'
if(demoMode)document.querySelector('.workspace').prepend(demo)
else $('journeyView').after(demo)
function identity(){
 const p=state.profile
 mast.innerHTML='<div class="duo">'+hero('Career profile',p.displayName||'Your profile','<p>'+e([p.major,p.targetRole].filter(Boolean).join(' · ')||'Set a target role to start your growth plan.')+'</p>'+btn('Career GPS →','go:goals'))+
 '<section class="lilac"><small>Featured work</small><h3>'+e(state.projects.find(x=>x.stage==='Published')?.name||state.projects[0]?.name||'Show what you’ve built')+'</h3>'+btn('Projects','go:projects')+btn('Resume','go:resume')+'</section></div>'
}
window.simulateCoverage=(report,hits,gaps)=>{
 const sim=document.createElement('section')
 sim.className='studio scenario'
 const total=hits.length+gaps.length
 sim.innerHTML='<small>Nexus What If</small><h2>What if you added evidence?</h2><div aria-live="polite"></div><p>Try adding missing terms to see projected keyword coverage. Your resume stays unchanged. This does not predict hiring outcomes.</p>'+
 gaps.map(x=>'<label><input type="checkbox"> '+e(x.name)+'</label>').join('')+
 (gaps.length?btn('Reset scenario','reset'):'All recognized terms appear in your resume.')
 function draw(){
 const projected=hits.length+sim.querySelectorAll(':checked').length
 const pct=n=>Math.round(n*100/total)
 sim.querySelector('div').innerHTML='<strong>'+pct(hits.length)+'% → '+pct(projected)+'%</strong> · '+projected+' of '+total+' terms'+bar(pct(projected))
 }
 sim.onchange=draw
 sim.onclick=ev=>{if(ev.target.dataset.do==='reset'){sim.querySelectorAll('input').forEach(x=>x.checked=false);draw()}}
 draw();report.append(sim)
}
let chosen=''
function roadmap(){
 const role=state.profile.targetRole.trim(),match=window.roleSummary
 const path=careerPaths.find(x=>x.title.toLowerCase()===role.toLowerCase())
 const key=Object.keys(roleRequirements).find(k=>k!=='default'&&role.toLowerCase().includes(k))
 const skills=path?.skills||roleRequirements[key]||[]
 const known=new Set(state.skills.map(x=>normalizeSkill(x.name)))
 const gaps=skills.filter(s=>!known.has(normalizeSkill(s)))
 const ideas=[...new Set([match?.skill,...gaps].filter(Boolean))]
 if(!ideas.includes(chosen))chosen=ideas[0]
 const active=state.goals.filter(g=>+g.progress<100)
 const done=state.goals.length-active.length
 gps.innerHTML='<div class="duo">'+hero('Career GPS',role||'Choose a destination',
 (skills.length?'<p>'+ (skills.length-gaps.length)+' of '+skills.length+' typical skills in your skills list</p>'+bar(100*(skills.length-gaps.length)/skills.length):'<p>Set a target role or compare a posting to find a skill to practice.</p>')+
 btn('Set target role','go:profile')+btn('Compare a role','go:focus'))+
 '<section class="lilac"><small>Goal progress</small><h2>'+done+' of '+state.goals.length+' complete</h2>'+bar(state.goals.length?100*done/state.goals.length:0)+'<p>'+e(active[0]?.nextStep||'Choose a next step below.')+'</p></section></div>'+
 '<section class="paper"><h3>01 &nbsp; Choose a skill</h3>'+
 (ideas.length?'<select aria-label="Practice skill">'+ideas.map(s=>'<option '+(s===chosen?'selected':'')+'>'+e(s)+'</option>').join('')+'</select><p>'+e(chosen===match?.skill?'From your latest role comparison':'Missing from your tracked skills for this role')+'</p>':'<p>Track skills you already use or compare a specific job description.</p>')+
 btn('Manage skills','go:skills')+'<h3>02 &nbsp; Build evidence</h3><p>'+e(chosen?getSkillGapAction(chosen):'Pick one task from a job posting and document how you solved it.')+'</p>'+
 (chosen?btn('Draft a weekly goal','draft'):'')+'<h3>03 &nbsp; Show your result</h3>'+btn('Add project','go:projects')+btn('Review resume','go:resume')+'</section>'
}
gps.onchange=ev=>{chosen=ev.target.value;roadmap();gps.querySelector('select').focus()}
function draft(){
 const f=$('goalForm').elements
 if((f.goal.value||f.nextStep.value)&&!confirm('Replace the current goal draft?'))return
 const d=new Date();d.setDate(d.getDate()+7);d.setMinutes(d.getMinutes()-d.getTimezoneOffset())
 f.goal.value='Build evidence for '+chosen;f.category.value='Skill development'
 f.progress.value=0;f.due.value=d.toISOString().slice(0,10);f.nextStep.value=getSkillGapAction(chosen)
 f.goal.focus();f.goal.scrollIntoView({block:'center'})
}
const statuses=schemas.applications.find(x=>x[0]==='status')[3]
let dragging=null
function pipeline(){
 const apps=state.applications
 const counts=statuses.map(s=>apps.filter(x=>x.status===s).length)
 const submitted=counts[1]+counts[2]+counts[3]+counts[4]
 const metric=(label,n)=>'<div><small>'+label+'</small><h2>'+n+'</h2>'+bar(apps.length?n/apps.length*100:0)+'</div>'
 board.innerHTML='<h2>Your applications</h2><section class="numbers">'+metric('Tracked',apps.length)+metric('Submitted¹',submitted)+metric('Interviewing',counts[2])+metric('Offers',counts[3])+'</section><p>¹ Applied, interviewing, offer and rejected. Bars show shares of all tracked roles by current status.</p>'+
 '<p>Drag cards or use the status menu. '+btn('Add application','add')+btn('Search roles','go:explore')+'</p><div class="lanes">'+
 statuses.map((s,i)=>i>2&&!counts[i]?'':'<section data-lane="'+i+'"><h3>'+s+' · '+counts[i]+'</h3>'+
 (apps.map((a,j)=>a.status!==s?'':'<article draggable="true" data-index="'+j+'"><small>'+e(a.company)+'</small><h4>'+e(a.role)+'</h4><p>'+e(formatDate(a.deadline))+'</p><select aria-label="Status for '+e(a.company+' '+a.role)+'">'+statuses.map((v,k)=>'<option value="'+k+'" '+(i===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+btn('Practice','practice:'+j)+btn('Edit','edit:'+j)+'</article>').join('')||'<p>No roles yet</p>')+'</section>').join('')+'</div>'
}
async function move(app,status){
 if(!app||!status||status===app.status)return
 try{
 if(backendOnline){
 await apiRequest('/applications/'+encodeURIComponent(app.id),{method:'PUT',body:JSON.stringify(toBackendPayload('applications',{...app,status}))})
 await refreshFromBackend()
 }else{
 app.status=status;addActivity(app.company+' · '+status);saveState()
 }
 render()
 }catch(err){pipeline();showError(err)}
}
board.onchange=ev=>move(state.applications[ev.target.closest('article').dataset.index],statuses[ev.target.value])
board.ondragstart=ev=>{dragging=state.applications[ev.target.closest('article').dataset.index];ev.dataTransfer.setData('text/plain','Move role')}
board.ondragend=()=>dragging=null
board.ondragover=ev=>{if(dragging&&ev.target.closest('[data-lane]'))ev.preventDefault()}
board.ondrop=ev=>{
 const lane=ev.target.closest('[data-lane]')
 if(!lane||!dragging)return
 ev.preventDefault();move(dragging,statuses[lane.dataset.lane]);dragging=null
}

let employers=nexusEmployers
let companies=[...new Map(Object.values(employers).map(v=>[v.toLowerCase(),v])).values()]
// Keep the original catalog IDs stable across older snapshots.
const reactId=marketTerms.indexOf('React|react.js')
const reactAlias=marketTerms.indexOf('React.js|ReactJS')
const canonicalSkill=id=>id===reactAlias?reactId:id
const marketNames=marketTerms.map(group=>group.split('|')[0])
const periodDays={'Past 24 hours':1,'Past 7 days':7,'Past 30 days':30}
function resumeSkills(resume){
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
 return new Set(marketTerms.flatMap((group,i)=>{
  const pattern=group.split('|').map(escape).join('|')
  return new RegExp('(?:^|[^a-z0-9_+#])(?:'+pattern+')(?![a-z0-9_+#])','i').test(resume)?[canonicalSkill(i)]:[]
 }))
}
function evidence(job){
 if(!job.ids?.length)return ''
 const resume=state.resume?.trim()
 const found=resume?resumeSkills(resume):new Set()
 const hits=job.ids.filter(id=>found.has(id))
 const summary=resume?Math.round(100*hits.length/job.ids.length)+'% keyword coverage · '+hits.length+' of '+job.ids.length:'Skills mentioned'
 return '<div class="evidence"><strong>'+summary+'</strong><div>'+job.ids.map(id=>'<span class="'+(found.has(id)?'found':'')+'">'+(found.has(id)?'✓ ':'')+e(marketNames[id])+'</span>').join('')+'</div><p>'+(resume?'Checks mark terms in your saved resume. Mentions can include optional skills.':'Save a resume to check keyword coverage.')+'</p></div>'
}
function showTrends(){
 const host=$('trends')
 const counts=marketNames.map(()=>0)
 let scanned=0,dated=0,known=0
 for(const job of listings){
  if(job.posted)dated++
  if(job.work)known++
  if(!Array.isArray(job.ids))continue
  scanned++
  for(const id of job.ids)counts[id]++
 }
 const fmt=n=>n.toLocaleString()
 const top=counts.map((n,i)=>({n,i})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,8)
 host.hidden=!listings.length
 host.querySelector('summary').textContent='Hiring insights · '+(top.length?top.slice(0,3).map(x=>marketNames[x.i]).join('  /  '):'Data coverage')
 $('trendBody').innerHTML='<h3>Skills in these results</h3><p>'+fmt(scanned)+' descriptions checked. Each posting counts once per skill. Select a skill to filter jobs.</p><div class="skillGrid">'+top.map(({n,i})=>{
 const pct=n*100/scanned
 return '<button data-do="skill:'+i+'"><b>'+e(marketNames[i])+'</b><span>'+fmt(n)+' · '+(pct<0.1?'&lt;0.1':pct.toFixed(1))+'%</span><i><i style="width:'+pct+'%"></i></i></button>'
 }).join('')+'</div><p>Of '+fmt(listings.length)+' roles, '+fmt(dated)+' include a publish date and '+fmt(known)+' identify a work arrangement. Mentions don’t establish requirements.</p>'
}
const filters=`<div class="filterRow">
<label>Experience<select id="level"><option value="">Any title</option><option>Internship</option><option>Entry level</option><option>Senior</option></select></label>
<label>Graduation year mentioned<select id="grad"><option value="">Any year</option>${Array.from({length:6},(_,i)=>'<option>'+(new Date().getFullYear()+i)+'</option>').join('')}</select></label>
<label>Sponsorship wording<select id="visa"><option value="">Any</option><option>Sponsorship offered</option><option>No sponsorship</option><option>Unknown</option></select></label>
<label>Pay information<select id="pay"><option value="">Any</option><option>Range mentioned</option></select></label>
<label>Work arrangement<select id="work"><option value="">All arrangements</option><option>Remote</option><option>Hybrid</option><option>On-site</option><option>Unspecified</option></select></label>
<label>Published<select id="recent"><option value="">Any date</option><option>Past 24 hours</option><option>Past 7 days</option><option>Past 30 days</option></select></label>
<label>Skill mentioned<select id="skillFilter"><option value="">All skills</option>${marketNames.filter((_,i)=>i!==reactAlias).sort().map(s=>'<option>'+e(s)+'</option>').join('')}</select></label>
</div>`
let cached,expires=0,loadingCatalog,directorySnapshot
live.innerHTML=`
 <div class="exTitle"><div><h2>Explore jobs</h2><p>Search ${companies.length.toLocaleString()} employers across Greenhouse and Lever.</p></div>
 <button id="showSaved" aria-expanded="false">Saved searches</button></div>
 <div class="jobModes" role="group" aria-label="Job feed"><button id="allJobs" aria-pressed="true">All jobs</button><button id="forYou" aria-pressed="false">For You</button></div>
 <div id="savedList" hidden></div>
 <section class="finder">
 <form id="searchBoards">
 <select aria-label="Employer"><option value="">All employers</option>${companies.map(v=>'<option>'+e(v)+'</option>').join('')}</select>
 <input type="search" placeholder="Job title or company" aria-label="Keyword">
 <input type="search" placeholder="City, state or remote" aria-label="Location">
 <button>Search jobs →</button></form>
 <div class="tools"><button id="filtersToggle" aria-expanded="false">Filters</button>
 <button id="interns">Internships</button><button id="fitJobs">Use my target role</button>
 <button id="freshJobs" hidden>Check live</button><button id="resetJobs">Reset</button>
 <button id="saveSearch">＋ Save search</button></div>
 <div id="options" hidden>${filters}<p>Work arrangement uses employer labels or title and location text. Date filters omit roles without a publish date. Check pay and eligibility with the employer.</p></div>
 <div id="searchMsg" role="status"></div></section>
 <p id="feedNotice" role="status"></p><details id="trends" hidden><summary>Hiring insights</summary><div id="trendBody"></div></details><div id="feed"></div>
 <p class="sourceNote">Employer discovery via <a href="https://github.com/SimplifyJobs/Summer2027-Internships">Simplify and Pitt CSC</a> and <a href="https://github.com/veresk06/open-ats-feed">Open ATS Feed</a>.</p>`
const paths=document.createElement('details')
paths.id='paths'
paths.innerHTML='<summary>Browse career paths and skill guides</summary>'
while(live.nextElementSibling)paths.append(live.nextElementSibling)
live.after(paths)
let started=false,page=0
let listings=[],selection=0
const form=$('searchBoards'),feed=$('feed'),notice=$('feedNotice')
const controls=[...form.elements].slice(0,3).concat([...$('options').querySelectorAll('select')])
const values=()=>controls.map(c=>c.value.trim())
function updateTools(){
 const count=values().slice(3).filter(Boolean).length
 $('filtersToggle').textContent=count?'Filters · '+count:'Filters'
 $('freshJobs').hidden=!controls[0].value
 $('interns').setAttribute('aria-pressed',$('level').value==='Internship')
 $('searchMsg').textContent=''
}
function toggle(button,area,open=$(area).hidden){
 $(area).hidden=!open
 $(button).setAttribute('aria-expanded',String(open))
}
$('showSaved').onclick=()=>toggle('showSaved','savedList')
$('filtersToggle').onclick=()=>toggle('filtersToggle','options')
function savedSearches(){
 $('showSaved').textContent='Saved searches · '+state.searches.length
 $('savedList').innerHTML=state.searches.map((entry,i)=>'<div>'+btn(entry.filter(Boolean).join(' · '),'restore:'+i)+btn('Remove','forget:'+i)+'</div>').join('')||'<p>Save a search to run it again with the latest catalog.</p>'
}
function restore(entry=[]){
 mode(false)
 controls.forEach((c,i)=>{c.value=entry[i]||''})
 updateTools()
 toggle('filtersToggle','options',entry.slice(3).some(Boolean))
 toggle('showSaved','savedList',false)
 search(false)
}
$('resetJobs').onclick=()=>restore()
$('interns').onclick=()=>{$('level').value=$('level').value==='Internship'?'':'Internship';updateTools();search(false)}
$('saveSearch').onclick=()=>{
 const v=values(),msg=$('searchMsg')
 if(!v.some(Boolean)){msg.textContent='Enter a keyword, location, employer or filter first.';return}
 if(state.searches.some(row=>JSON.stringify(row)===JSON.stringify(v))){msg.textContent='Already saved.';return}
 state.searches.push(v);saveState();savedSearches()
 msg.textContent=demoMode?'Saved for this demo.':'Search saved on this browser.'
 toggle('showSaved','savedList',true)
}
live.addEventListener('input',updateTools)
live.addEventListener('change',ev=>{if(ev.target.tagName==='SELECT'){updateTools();search(false)}})
let seq=0,personal=false,signature=''
const profileKey=()=>JSON.stringify([state.profile.targetRole,state.skills.map(s=>s.name),state.applications.map(a=>a.link)])
function mode(value){
 personal=value
 $('allJobs').setAttribute('aria-pressed',String(!value))
 $('forYou').setAttribute('aria-pressed',String(value))
}
$('allJobs').onclick=()=>{mode(false);search(false)}
$('forYou').onclick=()=>{mode(true);search(false)}
async function fetchBoard(key){
 if(key.startsWith('lever:')){
 const res=await fetch('https://api.lever.co/v0/postings/'+encodeURIComponent(key.slice(6))+'?mode=json',{credentials:'omit',signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error()
 return (await res.json()).filter(j=>j.hostedUrl?.startsWith('https://')).map(j=>({key,id:j.id,role:j.text,link:j.hostedUrl,location:j.categories?.location||'',company:employers[key]}))
 }
 if(key.includes(':'))throw Error()

 const res=await fetch('https://boards-api.greenhouse.io/v1/boards/'+key+'/jobs',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error('Unavailable')
 const data=await res.json()
 return data.jobs.filter(j=>j.title&&/^https:\/\//i.test(j.absolute_url)).map(j=>({role:j.title,company:employers[key],location:j.location?.name||'',link:j.absolute_url,id:j.id,key}))
}
$('fitJobs').onclick=()=>{
 if(!state.profile.targetRole){switchView('profile');$('profileForm').elements.targetRole.focus();return}
 form.elements[1].value=state.profile.targetRole
 form.requestSubmit()
}
$('freshJobs').onclick=()=>search(true)
form.onsubmit=ev=>{ev.preventDefault();search(false)}
async function search(force){
 started=true;updateTools();signature=profileKey();const ticket=++seq
 const [company,query,place,submit]=form.elements
 const selectedCompany=company.value
 if(force&&!company.value){notice.textContent='Choose one employer to check its board live.';company.focus();return}
 const level=$('level').value,year=$('grad').value,visa=$('visa').value,pay=$('pay').value
 const work=$('work').value,days=periodDays[$('recent').value],skillIndex=marketNames.indexOf($('skillFilter').value),now=Date.now()/1000
 const patterns={'Internship':/\bintern(s|ships?)?\b/i,'Entry level':/\b(entry[ -]level|junior|new grad(uate)?|early career|campus hire)\b/i,'Senior':/\b(senior|staff|principal|sr|lead)\b/i}
 const terms=query.value.trim().toLowerCase().split(/\s+/),area=place.value.trim().toLowerCase()
 submit.disabled=$('freshJobs').disabled=$('fitJobs').disabled=true
 $('trends').hidden=true;notice.textContent='Searching employer boards…';feed.replaceChildren()
 let catalog={}
 try{
 if(!cached||Date.now()>expires){
 loadingCatalog??=fetch('jobs.json',{cache:'no-cache',signal:AbortSignal.timeout(40000)})
 .then(result=>{if(!result.ok)throw Error();return result.json()})
 .finally(()=>{loadingCatalog=null})
 cached=await loadingCatalog;expires=Date.now()+900000
 }
 catalog=cached||{}
 }catch{catalog=cached||{}}
 if(ticket!==seq)return
 if(catalog!==directorySnapshot&&Object.values(catalog)[0]?.company){
 directorySnapshot=catalog
 employers=Object.fromEntries(Object.entries(catalog).map(([k,v])=>[k,v.company]))
 companies=[...new Map(Object.values(employers).map(v=>[v.toLowerCase(),v])).values()].sort((a,b)=>a.localeCompare(b))
 company.replaceChildren(new Option('All employers',''),...companies.map(n=>new Option(n,n)))
 company.value=selectedCompany
 live.querySelector('.exTitle p').textContent='Search '+companies.length.toLocaleString()+' employers across Greenhouse and Lever.'
 }
 const keys=Object.keys(employers).filter(k=>!selectedCompany||employers[k].toLowerCase()===selectedCompany.toLowerCase())
 const dates=[]
 async function loadBoard(key){
 const bucket=catalog?.[key],stamp=Date.parse(bucket?.checked)
 const rows=(bucket?.jobs||[]).filter(r=>/^https:\/\//i.test(r[3])).map(([id,role,location,link,salary,sponsor,years,posted,work,ids])=>({id,role,location,link,salary,sponsor,years,posted,work,ids:ids?.includes(reactAlias)?[...new Set(ids.map(canonicalSkill))]:ids,key,company:employers[key]}))
 if(!force&&bucket&&Number.isFinite(stamp)){
 dates.push(stamp)
 return rows
 }
 if(!company.value)throw Error()
 const fresh=await fetchBoard(key)
 const old=new Map(rows.map(r=>[String(r.id),r]))
 dates.push(Date.now())
 return fresh.map(r=>({...old.get(String(r.id)),...r}))
 }
 // Limit live requests to the selected employer.
 const results=[]
 let cursor=0
 async function worker(){
   while(cursor<keys.length){
     const i=cursor++
     try{results[i]={value:await loadBoard(keys[i])}}
     catch{results[i]={status:'rejected'}}
     if(force&&i%10===0)notice.textContent='Checking live boards · '+(i+1)+' of '+keys.length
   }
 }
 await Promise.all(Array.from({length:Math.min(5,keys.length)},worker))
 if(ticket!==seq)return
 submit.disabled=$('freshJobs').disabled=$('fitJobs').disabled=false
 const failed=keys.filter((_,i)=>results[i].status==='rejected')
 const tokens=[...new Set([state.profile.targetRole,...state.skills.map(s=>s.name)].join(' ').toLowerCase().split(/[^a-z0-9+#]+/).filter(t=>t.length>=2&&!['and','the','for','in','of','to','at'].includes(t)))]
 const seen=new Set()
 const tracked=new Set(state.applications.map(a=>a.link))
 const generic=new Set(['intern','internship','junior','senior','entry','level','new','grad','graduate','associate','assistant','and','the','for','with'])
 const specific=tokens.filter(t=>!generic.has(t))
 const target=String(state.profile.targetRole||"").toLowerCase().split(/[^a-z0-9+#]+/).filter(t=>specific.includes(t))
 const priority=reasons=>reasons.length+3*reasons.filter(t=>target.includes(t)).length
 const internTarget=/\bintern(ship)?\b/i.test(state.profile.targetRole)
 const relevant=x=>!personal||(!tracked.has(x.link)&&x.reasons.some(t=>specific.includes(t))&&(!internTarget||patterns.Internship.test(x.role)))
 listings=results.flatMap(r=>r.value||[]).filter(x=>terms.every(t=>t==='intern'?/\bintern(s|ships?)?\b/i.test(x.role):(x.role+' '+x.company).toLowerCase().includes(t))&&x.location.toLowerCase().includes(area))
 .filter(x=>(!level||patterns[level].test(x.role))&&(!year||x.years?.includes(year))&&(!visa||(x.sponsor||'Unknown')===visa)&&(!pay||x.salary))
 .filter(x=>(!work||(x.work||'Unspecified')===work)&&(!days||(x.posted&&x.posted<=now&&now-x.posted<=days*86400))&&(skillIndex<0||x.ids?.includes(skillIndex)))
 .filter(x=>{if(seen.has(x.link))return false;seen.add(x.link);return true})
 .map(x=>{
 const words=new Set(x.role.toLowerCase().split(/[^a-z0-9+#]+/))
 const reasons=tokens.filter(t=>words.has(t))
 return {...x,reasons,score:personal?priority(reasons):0}
 })
 .filter(relevant)
 if(personal)listings.sort((a,b)=>b.score-a.score)
 else if(days)listings.sort((a,b)=>b.posted-a.posted)
 showTrends();page=0;selection=0
 if(personal)$('searchMsg').textContent=specific.length?'Based on your target role and skills. Tracked postings are excluded.':'Add a specific role or skill to get recommendations.'
 notice.textContent=(failed.length===keys.length?'Could not reach the job boards. Try again later.':fmt(listings.length)+' matching role'+(listings.length===1?'':'s')+' · '+dates.length+(dates.length===1?' board':' boards')+' · Oldest check '+new Date(Math.min(...dates)).toLocaleString()+(personal&&tokens.length?' · Ranked by shared title terms':''))+(failed.length?' · Unavailable: '+failed.slice(0,4).map(k=>employers[k]).join(', ')+(failed.length>4?' and '+(failed.length-4)+' more':''):'')
 if(dates.length&&Date.now()-Math.min(...dates)>86400000)notice.textContent+=' · Snapshot older than 24 hours. Verify with employer.'
 if(force)notice.textContent+=' · Details from catalog snapshot.'
 drawFeed()
}
function drawFeed(){
 const x=listings[selection]
 if(personal&&!x&&cached){feed.innerHTML='<section class="paper"><h3>No matching recommendations yet</h3><p>Set a target role, add skills or broaden your search.</p>'+btn('Edit profile','go:profile')+btn('Add skills','go:skills')+btn('Browse all','resetJobs')+'</section>';return}
 if(!x){feed.innerHTML='<section class="paper"><h3>No roles to display</h3><p>Try fewer filters or search a broader location.</p>'+btn('Clear filters','resetJobs')+'</section>';return}
 const saved=state.applications.some(a=>a.link===x.link)
 const total=Math.ceil(listings.length/10)
 const logo=name=>typeof brandMarks!=='undefined'&&Object.hasOwn(brandMarks,name)?
 '<span class="brandIcon" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28"><path fill="#'+e(brandMarks[name][0])+'" d="'+e(brandMarks[name][1])+'"/></svg></span>':'<span class="monogram" aria-hidden="true">'+e(name.slice(0,2).toUpperCase())+'</span>'
 const org=Object.keys(employers).filter(k=>employers[k].toLowerCase()===x.company.toLowerCase()).flatMap(k=>cached?.[k]?.jobs||[])
 const locations=new Map()
 for(const row of org)if(row[2])locations.set(row[2],(locations.get(row[2])||0)+1)
 const hubs=[...locations.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3)
 const internships=org.filter(r=>/\bintern(s|ships?)?\b/i.test(r[1])).length
 const count=org.filter(r=>r[4]).length
 const tags=[x.work,x.posted?'Published '+new Date(x.posted*1000).toLocaleDateString():'',x.salary?'Pay mention · '+x.salary:'',x.sponsor,x.years?.length?'Graduation mention · '+x.years.join(', '):''].filter(Boolean)
 feed.innerHTML=`<div class="results"><section class="jobList">
 ${listings.slice(page*10,page*10+10).map((job,i)=>`<button class="jobPick" aria-pressed="${page*10+i===selection}" data-do="pick:${page*10+i}">${logo(job.company)}<span><small>${e(job.company)}</small><b>${e(job.role)}</b><span>${e(job.location||'Location unspecified')}</span></span></button>`).join('')}
 <div class="pager"><button data-do="prev" ${!page?'disabled':''}>← Back</button> ${page+1} / ${total} <button data-do="next" ${page+1>=total?'disabled':''}>Next →</button></div></section>
 <div class="jobSide"><section class="paper"><button class="backResults" data-do="back">← Results</button>
 <div class="byline">${logo(x.company)}<b>${e(x.company)}</b><small>${x.key.startsWith('lever:')?'Lever':'Greenhouse'}</small></div>
 <h2>${e(x.role)}</h2><p>${e(x.location||'See employer for location')}</p>
 ${tags.map(t=>'<p class="fact">'+e(t)+'</p>').join('')}
 ${x.reasons?.length?'<p>Title matches your profile · '+e(x.reasons.join(', '))+'</p>':''}
 ${evidence(x)}<div class="actions"><a href="${e(x.link)}" target="_blank" rel="noopener noreferrer">View posting ↗</a>
 ${btn(saved?'View tracker':'Save role',saved?'go:applications':'save')}${btn('Compare resume','compare')}</div>
 <button id="readPosting" data-do="read" aria-expanded="false">Read job description ↓</button>
 <div id="jobBody" tabindex="0" aria-label="Job description" role="region" hidden></div><p id="jobInfo" role="status"></p></section>
 <section class="lilac"><small>Company profile · Catalog snapshot</small><h3>${e(x.company)}</h3>
 <div class="facts"><span><b>${org.length}</b> roles</span><span><b>${internships}</b> internships</span><span><b>${count}</b> with pay info</span></div>
 ${hubs.map(([location,n])=>'<div class="hub"><span>'+e(location)+'</span><b>'+n+'</b></div>').join('')}
 ${btn('All company roles →','company')}</section></div></div>`
}
async function saveRole(){
 const x=listings[selection]
 if(state.applications.some(a=>a.link===x.link))return
 const item={company:x.company,role:x.role,link:x.link,status:'Saved',deadline:'',notes:x.location}
 if(backendOnline){
 await apiRequest('/applications',{method:'POST',body:JSON.stringify(item)})
 await refreshFromBackend()
 }else{
 state.applications.push({...item,id:createId()});addActivity('Saved '+x.role+' at '+x.company);saveState()
 }
 render()
}
const descriptions=new Map()
async function compareRole(read=false){
 const x=listings[selection],info=$('jobInfo')
 const body=$('jobBody'),button=$('readPosting')
 if(read&&!body.hidden){body.hidden=true;button.textContent='Read job description ↓';button.setAttribute('aria-expanded','false');return}
 info.textContent='Loading description…'
 let text=descriptions.get(x.link)
 try{
 if(!text){
 const url=x.key.startsWith('lever:')?'https://api.lever.co/v0/postings/'+encodeURIComponent(x.key.slice(6))+'/'+encodeURIComponent(x.id)+'?mode=json':'https://boards-api.greenhouse.io/v1/boards/'+x.key+'/jobs/'+encodeURIComponent(x.id)
 const res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error()
 const data=await res.json()
 const decode=value=>{
 const box=document.createElement('textarea')
 box.innerHTML=String(value||'').replaceAll('<','&lt;')
 return box.value
 }
 const clean=value=>decode(decode(value).replace(/<li\b[^>]*>/gi,'\n• ').replace(/<\/?(?:h[1-6]|div|br|p|ul|ol|tr)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,' ')).replace(/[ \t]+/g,' ').replace(/\n\s*\n/g,'\n\n').trim()
 text=[clean(data.content||data.description||data.descriptionPlain),...(data.lists||[]).map(group=>[group.text,clean(group.content)].join('\n')),clean(data.additional||data.additionalPlain)].filter(Boolean).join('\n\n')
 if(!text)throw Error()
 if(descriptions.size>=20)descriptions.delete(descriptions.keys().next().value)
 descriptions.set(x.link,text)
 }
 if(!info.isConnected||currentView!=='explore')return
 info.textContent=''
 if(read){
 body.textContent=text;body.hidden=false;body.scrollTop=0
 button.textContent='Hide job description ↑';button.setAttribute('aria-expanded','true')
 return
 }
 const field=$('posting')
 if(field.value&&!confirm('Replace the job description draft?')){info.textContent='Draft kept.';return}
 field.value=(x.role+'\n'+text).slice(0,60000);field.dispatchEvent(new Event('input'))
 switchView('focus')
 }catch{info.textContent='Description unavailable. Open the employer posting and paste it into Role match.'}
}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('.studio button[data-do]')
 if(!b)return
 const [act,arg]=b.dataset.do.split(':')
 try{
 if(act==='go')switchView(arg)
 if(act==='add')$('newApp').click()
 if(act==='practice')startPractice('applications',arg)
 if(act==='edit')openEdit('applications',state.applications[arg].id)
 if(act==='draft')draft()
 if(act==='skill'){$('skillFilter').value=marketNames[arg];toggle('filtersToggle','options',true);$('trends').open=false;search(false)}
 if(act==='restore')restore(state.searches[arg])
 if(act==='forget'){state.searches.splice(+arg,1);saveState();savedSearches()}
 if(act==='resetJobs')restore()
 if(act==='company'){restore([companies.find(v=>v.toLowerCase()===listings[selection].company.toLowerCase())]);live.scrollIntoView()}
 if(act==='back')feed.querySelector('[aria-pressed=true]').focus()
 if(act==='pick'){selection=+arg;drawFeed();if(innerWidth<=800)feed.querySelector('.jobSide').scrollIntoView();else feed.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 if(act==='prev'||act==='next'){page+=act==='prev'?-1:1;selection=page*10;drawFeed();notice.scrollIntoView()}
 if(act==='read'){b.disabled=true;await compareRole(true)}
 if(act==='save'||act==='compare'){b.disabled=true;await (act==='save'?saveRole():compareRole())}
 }catch(error){showError(error)}finally{b.disabled=false}
})
window.renderStudio=()=>{
 if(currentView==='interviews')window.renderPractice?.()
 if(currentView==='applications')pipeline()
 if(currentView==='goals')roadmap()
 if(currentView==='profile')identity()
 if(currentView==='explore'){savedSearches();if(!started||signature!==profileKey())search(false);else drawFeed()}
}
})()
