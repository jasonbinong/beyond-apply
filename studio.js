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

const employers=nexusEmployers
const companies=[...new Map(Object.values(employers).map(v=>[v.toLowerCase(),v])).values()]
const filters=`<div class="filterRow">
<label>Experience<select id="level"><option value="">Any title</option><option>Internship</option><option>Entry level</option><option>Senior</option></select></label>
<label>Graduation year mentioned<select id="grad"><option value="">Any year</option>${Array.from({length:6},(_,i)=>'<option>'+(new Date().getFullYear()+i)+'</option>').join('')}</select></label>
<label>Sponsorship wording<select id="visa"><option value="">Any</option><option>Sponsorship offered</option><option>No sponsorship</option><option>Unknown</option></select></label>
<label>Pay information<select id="pay"><option value="">Any</option><option>Range mentioned</option></select></label>
</div>`
let cached,expires=0
live.innerHTML=hero('Job catalog','Find your next role','<p>Search Greenhouse and Lever. Filters use title and posting text. Confirm eligibility and pay with the employer. Keywords and location stay in your browser.</p><form id="searchBoards"><select aria-label="Employer"><option value="">All '+companies.length+' employers</option>'+companies.map(v=>'<option value="'+e(v)+'">'+e(v)+'</option>').join('')+'</select><input type="search" placeholder="Role or company" aria-label="Keyword"><input type="search" placeholder="Location" aria-label="Location"><button>Search jobs →</button></form>'+filters+'<button id="freshJobs">Check selected employer live</button><button id="fitJobs">Use my target role</button>')+
 '<p id="feedNotice" role="status">Search by role or company. Try “intern” for internships.</p><div id="feed"></div><p>Listings from Greenhouse and Lever. Additional employers discovered through <a href="https://github.com/SimplifyJobs/Summer2027-Internships" target="_blank" rel="noopener noreferrer">Simplify and Pitt CSC</a>. Also browse <a href="https://github.com/jobright-ai/2026-Data-Analysis-Internship" target="_blank" rel="noopener noreferrer">Jobright’s data internships ↗</a>.</p>'
let listings=[],selection=0,limit=8
const form=$('searchBoards'),feed=$('feed'),notice=$('feedNotice')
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
 const [company,query,place,submit]=form.elements
 const keys=Object.keys(employers).filter(k=>!company.value||employers[k].toLowerCase()===company.value.toLowerCase())
 if(force&&!company.value){notice.textContent='Choose one employer to check its board live.';company.focus();return}
 const level=$('level').value,year=$('grad').value,visa=$('visa').value,pay=$('pay').value
 const patterns={'Internship':/\bintern(s|ships?)?\b/i,'Entry level':/\b(entry[ -]level|junior|new grad(uate)?|early career|campus hire)\b/i,'Senior':/\b(senior|staff|principal|sr|lead)\b/i}
 const terms=query.value.trim().toLowerCase().split(/\s+/),area=place.value.trim().toLowerCase()
 submit.disabled=$('freshJobs').disabled=$('fitJobs').disabled=true
 notice.textContent='Searching employer boards…';feed.replaceChildren()
 let catalog={}
 try{
 if(!cached||Date.now()>expires){
 const result=await fetch('jobs.json',{cache:'no-cache',signal:AbortSignal.timeout(40000)})
 if(result.ok){cached=await result.json();expires=Date.now()+900000}
 }
 catalog=cached||{}
 }catch{catalog=cached||{}}
 const dates=[]
 async function loadBoard(key){
 const bucket=catalog?.[key],stamp=Date.parse(bucket?.checked)
 const rows=(bucket?.jobs||[]).filter(r=>/^https:\/\//i.test(r[3])).map(([id,role,location,link,salary,sponsor,years])=>({id,role,location,link,salary,sponsor,years,key,company:employers[key]}))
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
 submit.disabled=$('freshJobs').disabled=$('fitJobs').disabled=false
 const failed=keys.filter((_,i)=>results[i].status==='rejected')
 const tokens=[...new Set([state.profile.targetRole,...state.skills.map(s=>s.name)].join(' ').toLowerCase().split(/[^a-z0-9+#]+/).filter(t=>t.length>=2&&!['and','the','for','in','of','to','at'].includes(t)))]
 const seen=new Set()
 listings=results.flatMap(r=>r.value||[]).filter(x=>terms.every(t=>t==='intern'?/\bintern(s|ships?)?\b/i.test(x.role):(x.role+' '+x.company).toLowerCase().includes(t))&&x.location.toLowerCase().includes(area))
 .filter(x=>(!level||patterns[level].test(x.role))&&(!year||x.years?.includes(year))&&(!visa||(x.sponsor||'Unknown')===visa)&&(!pay||x.salary))
 .filter(x=>{if(seen.has(x.link))return false;seen.add(x.link);return true})
 .map(x=>({...x,reasons:tokens.filter(t=>x.role.toLowerCase().split(/[^a-z0-9+#]+/).includes(t))}))
 .sort((a,b)=>b.reasons.length-a.reasons.length)
 limit=8;selection=0
 notice.textContent=(failed.length===keys.length?'Could not reach the job boards. Try again later.':listings.length+' matching roles · '+dates.length+(dates.length===1?' board':' boards')+' · Oldest check '+new Date(Math.min(...dates)).toLocaleString()+(tokens.length?' · Ranked by shared title terms':''))+(failed.length?' · Unavailable: '+failed.slice(0,4).map(k=>employers[k]).join(', ')+(failed.length>4?' and '+(failed.length-4)+' more':''):'')
 if(dates.length&&Date.now()-Math.min(...dates)>86400000)notice.textContent+=' · Snapshot older than 24 hours. Verify with employer.'
 if(force)notice.textContent+=' · Details from catalog snapshot.'
 drawFeed()
}
function drawFeed(){
 const x=listings[selection]
 if(!x){feed.replaceChildren();return}
 const saved=state.applications.some(a=>a.link===x.link)
 feed.innerHTML='<div class="duo"><section class="paper">'+listings.slice(0,limit).map((job,i)=>'<button class="jobPick" aria-pressed="'+(i===selection)+'" data-do="pick:'+i+'">'+e(job.role)+'<span>'+e(job.company+' · '+job.location)+'</span></button>').join('')+(limit<listings.length?btn('More roles','more'):'')+'</section><section class="lilac"><small>'+e(x.company)+'</small><h3>'+e(x.role)+'</h3><p>'+e(x.location)+'</p><p>'+e([x.salary?'Pay mention · '+x.salary:'',x.sponsor,x.years?.length?'Graduation mention · '+x.years.join(', '):''].filter(Boolean).join(' / '))+'</p>'+(x.reasons?.length?'<p>Title matches your profile · '+e(x.reasons.join(', '))+'</p>':'')+'<a href="'+e(x.link)+'" target="_blank" rel="noopener noreferrer">Employer posting ↗</a><p>Check eligibility and deadlines with the employer.</p>'+btn(saved?'View tracker':'Save role',saved?'go:applications':'save')+btn('Compare resume','compare')+'<p id="jobInfo" role="status"></p></section></div>'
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
 render();drawFeed()
}
async function compareRole(){
 const x=listings[selection],info=$('jobInfo')
 info.textContent='Loading description…'
 try{
 const url=x.key.startsWith('lever:')?'https://api.lever.co/v0/postings/'+encodeURIComponent(x.key.slice(6))+'/'+encodeURIComponent(x.id)+'?mode=json':'https://boards-api.greenhouse.io/v1/boards/'+x.key+'/jobs/'+encodeURIComponent(x.id)
 const res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error()
 const data=await res.json()
 const box=document.createElement('textarea')
 box.innerHTML=(data.content||'').replaceAll('<','&lt;')
 const text=data.descriptionPlain||box.value.replace(/<[^>]*>/g,' ').replace(/[ \t]+/g,' ').trim()
 if(!text)throw Error()
 if(!info.isConnected||currentView!=='explore')return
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
 if(act==='pick'){selection=+arg;drawFeed();if(innerWidth<800)feed.querySelector('.lilac').scrollIntoView()}
 if(act==='more'){limit+=8;drawFeed()}
 if(act==='save'||act==='compare'){b.disabled=true;await (act==='save'?saveRole():compareRole())}
 }catch(error){showError(error)}finally{b.disabled=false}
})
window.renderStudio=()=>{
 if(currentView==='interviews')window.renderPractice?.()
 if(currentView==='applications')pipeline()
 if(currentView==='goals')roadmap()
 if(currentView==='profile')identity()
 if(currentView==='explore')drawFeed()
}
})()
