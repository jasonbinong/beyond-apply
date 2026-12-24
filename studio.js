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
brand.tabIndex=0;brand.setAttribute('role','button');brand.setAttribute('aria-label','Beyond Apply home')
brand.onclick=()=>switchView('journey')
brand.onkeydown=ev=>{if(['Enter',' '].includes(ev.key)){ev.preventDefault();brand.click()}}
const strip=$('profileForm').closest('.profile-strip')
document.querySelector('#profileView .profile-hero').after(strip)
strip.classList.add('studio')
strip.hidden=true
const listPane=document.querySelector('#applicationsView .app-detail-grid')
let listMode=false
function editor(id,title,action){
 const form=$(id), modal=document.createElement('dialog')
 modal.className='nxEditor'
 modal.setAttribute('aria-label',title)
 modal.innerHTML='<header><h2>'+title+'</h2><button aria-label="Close" type="button">&times;</button></header>'
 modal.querySelector('button').onclick=()=>modal.close()
 form.before(modal);modal.append(form)
 if(id==='profileForm'){
  strip.before(modal)
  modal.append($('roleOptions'))
 }else{
  for(const field of [...form.querySelectorAll('input,select')]){
   const label=document.createElement('label')
   label.textContent=field.placeholder||field.getAttribute('aria-label')||(field.name==='due'?'Due date':'Status')
   field.before(label);label.append(field)
  }
 }
 form.querySelector('button').textContent=action
 return ()=>{if(!modal.open)modal.showModal();form.querySelector('input').focus()}
}
const openProfile=editor('profileForm','Career profile','Save changes')
const openGoal=editor('goalForm','New goal','Create goal')
const openApp=editor('applicationForm','New application','Add application')
listPane.before($('applicationForm').closest('dialog'))
$('newApp').onclick=()=>{switchView('applications');openApp()}
const goalPanel=$('goalsList').closest('article')
goalPanel.querySelector('.panel-heading span').outerHTML='<button class="primary-button" id="createGoal">+ New goal</button>'
$('createGoal').onclick=openGoal
listPane.querySelector('h3').textContent='All applications'
$('profileSnapshot').closest('article').querySelector('h3').textContent='At a glance'
const banner=(label,title,copy,actions)=>'<section class="nxBanner"><div><small>'+label+'</small><h2>'+e(title)+'</h2><p>'+e(copy)+'</p>'+actions+'</div></section>'
const mast=mount('profile','identity')
function identity(){
 const p=state.profile
 mast.innerHTML=banner('Career profile',p.displayName||'Make Beyond Apply yours',[p.major,p.targetRole].filter(Boolean).join(' / ')||'Choose a target role to personalize your search and skill plan.',btn('Edit profile','profileEdit')+btn('Resume','go:resume')+btn('Projects','go:projects'))
 const steps=[
  ['Target role',p.targetRole?.trim(),'profileEdit'],
  ['Skills',state.skills.length,'go:skills'],
  ['Resume',state.resume?.trim(),'go:resume'],
  ['Project',state.projects.length,'go:projects']
 ]
 const count=steps.filter(x=>x[1]).length
 mast.insertAdjacentHTML('beforeend','<section class="nxSetup"><div class="nxDial" style="--pct:'+count*25+'%"><strong>'+count+'/4</strong></div><div><h3>'+(count===4?'Profile essentials complete':'Build your profile')+'</h3><div class="nxSteps">'+steps.map(([label,ready,action])=>btn((ready?'\u2713 ':'+ ')+label,action)).join('')+'</div></div></section>')
 $('profileSnapshot').querySelectorAll('.analytics-item').forEach((row,i)=>{row.hidden=i<3&&![p.targetRole,p.major,p.graduation][i]})
}
window.simulateCoverage=(report,hits,gaps)=>{
 const sim=document.createElement('section')
 sim.className='studio scenario'
 const total=hits.length+gaps.length
 sim.innerHTML='<small>Beyond Apply What If</small><h2>What if you added evidence?</h2><div aria-live="polite"></div><p>Try adding missing terms to see projected keyword coverage. Your resume stays unchanged. This does not predict hiring outcomes.</p>'+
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
const starters=[
 ['Practice a skill','Skill development','Pick a skill from a job posting and finish one hands-on exercise.'],
 ['Polish my resume','Applications','Rewrite one project bullet with a specific outcome.'],
 ['Publish a project','Portfolio','Add a screenshot and setup instructions to the README.']
]
function nextGoal(goals){
 return goals.filter(g=>Number(g.progress||0)<100).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999'))[0]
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
 const active=state.goals.filter(g=>Number(g.progress||0)<100)
 const next=nextGoal(active)
 const done=state.goals.length-active.length
 gps.innerHTML='<div class="duo">'+hero('Career GPS',role||'Find your next skill',
 (skills.length?'<p>'+ (skills.length-gaps.length)+' of '+skills.length+' typical skills in your skills list</p>'+bar(100*(skills.length-gaps.length)/skills.length):'<p>Set a target role or compare a posting to find a skill to practice.</p>')+
 btn('+ New goal','goalEdit')+btn('Set target role','go:profile')+btn('Compare a role','go:focus'))+
 '<section class="lilac nxFocus"><small>'+(next?'Next up'+(next.due?' / Due '+e(formatDate(next.due)):''):'Weekly focus')+'</small><h3>'+e(next?.goal||(done?'All goals complete':'Plan your first week'))+'</h3><p>'+e(next?.nextStep||(next?'Choose a concrete next step.':done?'Set a new challenge when you are ready.':'Pick a starting point and customize the draft.'))+'</p>'+
 (next?bar(clamp(Number(next.progress||0),0,100))+btn('Update progress','updateNext')+'<p>'+done+' of '+state.goals.length+' goals complete</p>':starters.map(([label],i)=>btn(label,'starter:'+i)).join(''))+'</section></div>'+
 '<section class="paper nxPlan"><div><h3>01 &nbsp; Choose a skill</h3>'+
 (ideas.length?'<select aria-label="Practice skill">'+ideas.map(s=>'<option '+(s===chosen?'selected':'')+'>'+e(s)+'</option>').join('')+'</select><p>'+e(chosen===match?.skill?'From your latest role comparison':'Missing from your tracked skills for this role')+'</p>':'<p>Track skills you already use or compare a specific job description.</p>')+
 btn('Manage skills','go:skills')+'</div><div><h3>02 &nbsp; Build evidence</h3><p>'+e(chosen?getSkillGapAction(chosen):'Pick one task from a job posting and document how you solved it.')+'</p>'+
 (chosen?btn('Draft a weekly goal','draft'):'')+'</div><div><h3>03 &nbsp; Show your result</h3>'+btn('Add project','go:projects')+btn('Review resume','go:resume')+'</div></section>'
}
gps.onchange=ev=>{chosen=ev.target.value;roadmap();gps.querySelector('select').focus()}
function draft(template){
 const f=$('goalForm').elements
 if((f.goal.value||f.nextStep.value)&&!confirm('Replace the current goal draft?'))return
 const d=new Date();d.setDate(d.getDate()+7);d.setMinutes(d.getMinutes()-d.getTimezoneOffset())
 f.goal.value='Build evidence for '+chosen;f.category.value='Skill development'
 f.progress.value=0;f.due.value=d.toISOString().slice(0,10);f.nextStep.value=template?'':getSkillGapAction(chosen)
 if(template){[f.goal.value,f.category.value,f.nextStep.value]=template}
 openGoal();f.goal.focus();f.goal.scrollIntoView({block:'center'})
}
const statuses=schemas.applications.find(x=>x[0]==='status')[3]
let dragging=null
function pipeline(){
 const apps=state.applications
 const counts=statuses.map(s=>apps.filter(x=>x.status===s).length)
 listPane.hidden=!listMode
 const tabs=['Board','List'].map((v,i)=>'<button data-do="layout:'+v.toLowerCase()+'" aria-pressed="'+(!!i===listMode)+'">'+v+'</button>').join('')
 board.innerHTML=banner('Applications',apps.length?apps.length+' tracked role'+(apps.length===1?'':'s'):'Start your shortlist',apps.length?counts[1]+' applied   /   '+counts[2]+' interviewing   /   '+counts[3]+' offers':'Save a role from Explore or add one you found elsewhere.',btn(apps.length?'+ Add application':'Explore roles',apps.length?'add':'go:explore')+btn(apps.length?'Explore roles':'+ Add application',apps.length?'go:explore':'add'))+
 '<header class="nxTools"><h3>Pipeline</h3><div>'+tabs+'</div></header>'
 board.insertAdjacentHTML("beforeend",careerStats(apps,cached,marketNames,resumeSkills))
 if(listMode)return
 board.insertAdjacentHTML('beforeend','<div class="lanes">'+
 statuses.map((s,i)=>i>2&&!counts[i]?'':'<section data-lane="'+i+'"><h3>'+s+' · '+counts[i]+'</h3>'+
 (apps.map((a,j)=>a.status!==s?'':'<article draggable="true" data-index="'+j+'"><small>'+e(a.company)+'</small><h4>'+e(a.role)+'</h4><p>'+e(formatDate(a.deadline))+'</p><select aria-label="Status for '+e(a.company+' '+a.role)+'">'+statuses.map((v,k)=>'<option value="'+k+'" '+(i===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+btn('Practice','practice:'+j)+btn('Edit','edit:'+j)+'</article>').join('')||'<div class="nxEmpty">'+['Save a role to review later','Move a role here after applying','Track your interview rounds'][i]+'</div>')+'</section>').join('')+'</div>')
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
 <div class="exTitle"><div><h2>Explore jobs</h2><p>Search ${companies.length.toLocaleString()} employers with listed openings.</p></div>
 <button id="showSaved" aria-expanded="false">Saved searches</button></div>
 <div class="jobModes" role="group" aria-label="Job feed"><button id="allJobs" aria-pressed="true">All jobs</button><button id="forYou" aria-pressed="false">For You</button></div>
 <div id="savedList" hidden></div>
 <section class="finder">
 <form id="searchBoards">
 <label class="orgField">Employer<input type="search" list="orgNames" placeholder="Any company" aria-label="Employer"></label>
 <label class="queryField">Find a role<input type="search" placeholder="Try AI internships in Baltimore" aria-label="Keyword" list="jobHints"></label>
 <label>Location<input type="search" placeholder="City, state or remote" aria-label="Location" list="areaHints"></label>
 <button>Search</button></form>
 <datalist id="orgNames"></datalist><datalist id="jobHints"></datalist><datalist id="areaHints"></datalist>
 <div class="searchGuide" id="intentBar"></div>
 <details class="searchGuide"><summary>Search tips</summary>Try AI intern OR ML intern, "data analyst" or -senior. Locations match posting text without a distance radius. Paid looks for pay information. Seasons and years must appear in the title.</details>
 <div class="tools"><button id="filtersToggle" aria-expanded="false">Filters</button>
 <button id="interns">Internships</button><button id="onlyRemote">Remote</button><button id="thisWeek">Past week</button><button id="fitJobs">Use my target role</button>
 <button id="freshJobs" hidden>Check live</button><button id="resetJobs">Reset</button>
 <button id="saveSearch">＋ Save search</button></div>
 <div id="options" hidden>${filters}<div class="filterRow"><label>Annual USD range reaches<select id="floor"><option value="">Any pay</option><option value="50000">$50k+</option><option value="75000">$75k+</option><option value="100000">$100k+</option><option value="150000">$150k+</option></select></label><label>Application deadline<select id="closing"><option value="">Any deadline</option><option value="7">Next 7 days</option><option value="30">Next 30 days</option><option value="known">Known future date</option></select></label></div><p>Pay uses the upper end of stated annual USD ranges. Deadline filters omit unconfirmed dates and use calendar days.</p><p>Work arrangement uses employer labels or title and location text. Date filters omit roles without a publish date. Check pay and eligibility with the employer.</p></div>
 <div id="searchMsg" role="status"></div></section>
 <div class="sortLine"><p id="feedNotice" role="status"></p><select id="orderJobs" aria-label="Sort jobs"><option value="">Best match</option><option value="date">Newest first</option><option value="name">Company A-Z</option></select></div><details id="trends" hidden><summary>Hiring insights</summary><div id="trendBody"></div></details><div id="feed"></div>
 <p class="sourceNote">Employer discovery via <a href="https://github.com/SimplifyJobs/Summer2027-Internships">Simplify and Pitt CSC</a> and <a href="https://github.com/veresk06/open-ats-feed">Open ATS Feed</a>.</p>`
const paths=document.createElement('details')
paths.id='paths'
paths.innerHTML='<summary>Browse career paths and skill guides</summary>'
while(live.nextElementSibling)paths.append(live.nextElementSibling)
live.after(paths)
let started=false,page=0
let listings=[],selection=0
const form=$('searchBoards'),feed=$('feed'),notice=$('feedNotice')
const engine=makeJobSearch(marketTerms),rowCache=new WeakMap()
let timer
const hints=(id,items)=>$(id).replaceChildren(...items.map(n=>new Option(n,n)))
hints('orgNames',companies)
const exactOrg=v=>companies.find(n=>n.toLowerCase()===v.trim().toLowerCase())
form.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>search(false),260)}
for(const [id,key,value] of [['onlyRemote','work','Remote'],['thisWeek','recent','Past 7 days']]){
 $(id).onclick=()=>{$(key).value=$(key).value===value?'':value;search(false)}
}
const controls=[...form.elements].slice(0,3).concat([...$('options').querySelectorAll('select')])
const values=()=>controls.map(c=>c.value.trim())
function updateTools(){
 const count=values().slice(3).filter(Boolean).length
 $('filtersToggle').textContent=count?'Filters · '+count:'Filters'
 $('freshJobs').hidden=!exactOrg(controls[0].value)
 $('onlyRemote').setAttribute('aria-pressed',$('work').value==='Remote')
 $('thisWeek').setAttribute('aria-pressed',$('recent').value==='Past 7 days')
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
 $('orderJobs').value=''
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
 msg.textContent='Search saved on this browser.'
 toggle('showSaved','savedList',true)
}
live.addEventListener('input',updateTools)
live.addEventListener('change',ev=>{if(ev.target.tagName==='SELECT'){updateTools();search(false)}})
let seq=0,personal=false,signature=''
const profileKey=()=>JSON.stringify([state.resume,state.projects,state.profile.targetRole,state.skills.map(s=>s.name),state.applications.map(a=>a.link)])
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
 if(key.startsWith('ashby:')){
 const res=await fetch('https://api.ashbyhq.com/posting-api/job-board/'+encodeURIComponent(key.slice(6)),{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error()
 return (await res.json()).jobs.filter(j=>j.isListed!==false&&j.title&&j.jobUrl?.startsWith('https://')).map(j=>({key,id:j.id,role:j.title,link:j.jobUrl,location:j.location||'',company:employers[key]}))
 }
 if(key.includes(':'))throw Error()

 const res=await fetch('https://boards-api.greenhouse.io/v1/boards/'+key+'/jobs',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(12000)})
 if(!res.ok)throw Error('Unavailable')
 const data=await res.json()
 return data.jobs.filter(j=>j.title&&/^https:\/\//i.test(j.absolute_url)).map(j=>({role:j.title,company:employers[key],location:j.location?.name||'',link:j.absolute_url,id:j.id,key}))
}
$('fitJobs').onclick=()=>{
 if(!state.profile.targetRole){switchView('profile');openProfile();$('profileForm').elements.targetRole.focus();return}
 form.elements[1].value=state.profile.targetRole
 form.requestSubmit()
}
$('freshJobs').onclick=()=>search(true)
form.onsubmit=ev=>{ev.preventDefault();search(false)}
 const patterns={'Internship':/\bintern(s|ships?)?\b/i,'Entry level':/\b(entry[ -]level|junior|new grad(uate)?|early career|campus hire)\b/i,'Senior':/\b(senior|staff|principal|sr|lead)\b/i}
async function getCatalog(){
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
 return catalog
}
async function search(force){
 clearTimeout(timer);started=true;updateTools();signature=profileKey();const ticket=++seq
 const [company,query,place,submit]=form.elements
 const selectedCompany=exactOrg(company.value)
 if(force&&!selectedCompany){notice.textContent='Choose one employer to check its board live.';company.focus();return}
 const level=$('level').value,year=$('grad').value,visa=$('visa').value,pay=$('pay').value
 const work=$('work').value,days=periodDays[$('recent').value],skillIndex=marketNames.indexOf($('skillFilter').value),now=Date.now()/1000
 const request=parseJobRequest(query.value)
 const bar=$('intentBar')
 bar.replaceChildren()
 function suggestion(label,value){
  const button=document.createElement('button')
  button.type='button';button.textContent=label
  button.onclick=()=>{query.value=value;search(false);query.focus()}
  bar.append(button)
 }
 if(!query.value.trim()){
  for(const example of ['Remote AI internships','Python jobs in MD','SWE intern posted last week'])suggestion(example,example)
 }else{
  for(const tag of request.tags)suggestion(tag.label+' \u00d7',tag.remove)
 }
 const alternatives=request.tags.map(()=>0)
 const rank=engine.compile(request.text,place.value,selectedCompany?'':company.value)
 const order=$('orderJobs').value
 submit.disabled=$('freshJobs').disabled=$('fitJobs').disabled=true
 $('trends').hidden=true;notice.textContent=force?'Checking live jobs...':cached?'Updating matches...':'Loading job catalog...'
 const catalog=await getCatalog()
 if(ticket!==seq)return
 if(catalog!==directorySnapshot&&Object.values(catalog)[0]?.company){
 directorySnapshot=catalog
 employers=Object.fromEntries(Object.entries(catalog).map(([k,v])=>[k,v.company]))
 companies=[...new Map(Object.values(employers).map(v=>[v.toLowerCase(),v])).values()].sort((a,b)=>a.localeCompare(b))
 hints('orgNames',companies)
 const rows=Object.values(catalog).flatMap(b=>b.jobs||[])
 const common=i=>{
 const counts=new Map()
 for(const r of rows)if(r[i])counts.set(r[i],(counts.get(r[i])||0)+1)
 return [...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a)).slice(0,250)
 }
 hints('jobHints',[...marketNames,...common(1)])
 hints('areaHints',['Remote',...common(2)])
 updateTools()
 live.querySelector('.exTitle p').textContent='Search '+companies.length.toLocaleString()+' employers with listed openings.'
 }
 const keys=Object.keys(employers).filter(k=>!selectedCompany||employers[k].toLowerCase()===selectedCompany.toLowerCase())
 if(selectedCompany&&!keys.length){
  submit.disabled=$('freshJobs').disabled=$('fitJobs').disabled=false
  notice.textContent='This employer has no openings in the latest catalog.'
  listings=[];page=0;selection=0;drawFeed();return
 }
 const dates=[],fallback=[]
 async function loadBoard(key){
 const bucket=catalog?.[key],stamp=Date.parse(bucket?.checked)
 if(!force&&bucket&&rowCache.has(bucket)){dates.push(stamp);return rowCache.get(bucket)}
 const rows=(bucket?.jobs||[]).filter(r=>/^https:\/\//i.test(r[3])).map(([id,role,location,link,salary,sponsor,years,posted,work,ids,deadline])=>({deadline,id,role,location,link,salary,sponsor,years,posted,work,ids:ids?.includes(reactAlias)?[...new Set(ids.map(canonicalSkill))]:ids,key,company:employers[key]}))
 if(!force&&bucket&&Number.isFinite(stamp)){
 dates.push(stamp)
 const indexed=rows.map(engine.index);rowCache.set(bucket,indexed);return indexed
 }
 if(!selectedCompany)throw Error()
 let fresh
 try{fresh=await fetchBoard(key)}
 catch(err){
  if(!bucket||!Number.isFinite(stamp))throw err
  fallback.push(key)
  dates.push(stamp)
  return rows.map(engine.index)
 }
 const old=new Map(rows.map(r=>[String(r.id),r]))
 dates.push(Date.now())
 return fresh.map(r=>({...old.get(String(r.id)),...r})).map(engine.index)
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
 const matchesExtra=extraFilters($('floor').value,$('closing').value)
 const profileSkills=personal?matchSkills(resumeSkills,marketNames):null
 const tracked=new Set(state.applications.map(a=>a.link))
 const generic=new Set(['intern','internship','junior','senior','entry','level','new','grad','graduate','associate','assistant','and','the','for','with'])
 const specific=tokens.filter(t=>!generic.has(t))
 const target=String(state.profile.targetRole||"").toLowerCase().split(/[^a-z0-9+#]+/).filter(t=>specific.includes(t))
 const priority=reasons=>reasons.length+3*reasons.filter(t=>target.includes(t)).length
 const internTarget=/\bintern(ship)?\b/i.test(state.profile.targetRole)
 const relevant=x=>!personal||(!tracked.has(x.link)&&(x.skillScore>0||x.reasons.some(t=>specific.includes(t)))&&(!internTarget||patterns.Internship.test(x.role)))
 modelRows=null;neighbors=null
 listings=results.flatMap(r=>r.value||[])
 .filter(matchesExtra)
 .filter(x=>(!level||patterns[level].test(x.role))&&(!year||x.years?.includes(year))&&(!visa||(x.sponsor||'Unknown')===visa)&&(!pay||x.salary))
 .filter(x=>(!work||(x.work||'Unspecified')===work)&&(!days||(x.posted&&x.posted<=now&&now-x.posted<=days*86400))&&(skillIndex<0||x.ids?.includes(skillIndex)))
 .filter(x=>{x.matchRank=rank(x)
 if(x.matchRank<0)return false
 let missed=-1
 for(let i=0;i<request.tags.length;i++){
  if(request.tags[i].test(x))continue
  if(missed!==-1)return false
  missed=i
 }
 if(missed===-1)return true
 if(!personal)alternatives[missed]++
 return false})
 .filter(x=>{if(seen.has(x.link))return false;seen.add(x.link);return true})
 .map(x=>{
 if(!personal)return x
 const words=new Set(x.role.toLowerCase().split(/[^a-z0-9+#]+/))
 const reasons=tokens.filter(t=>words.has(t))
 const fit=profileSkills(x)
 return {...x,reasons,...fit,score:priority(reasons)+fit.skillScore}
 })
 .filter(relevant)
 if(order==='date')listings.sort((a,b)=>(b.posted||0)-(a.posted||0))
 else if(order==='name')listings.sort((a,b)=>a.company.localeCompare(b.company))
 else if(personal||query.value.trim()||days)listings.sort((a,b)=>(b.score||0)-(a.score||0)||b.matchRank-a.matchRank||(b.posted||0)-(a.posted||0))
 if(!listings.length&&!personal&&dates.length){
  alternatives.forEach((count,i)=>{
   if(count)suggestion('Remove '+request.tags[i].label+' ('+count.toLocaleString()+' matches)',request.tags[i].remove)
  })
 }
 showTrends();page=0;selection=0
 if(personal)$('searchMsg').textContent=(specific.length||profileSkills.size)?'Uses your target, projects, résumé and skills. Related skills are suggestions. Tracked roles are excluded.':'Add a specific role or skill to get recommendations.'
 notice.textContent=(failed.length===keys.length?'Could not reach the job boards. Try again later.':listings.length.toLocaleString()+' matching role'+(listings.length===1?'':'s')+' · '+dates.length+(dates.length===1?' board':' boards')+' · Oldest check '+new Date(Math.min(...dates)).toLocaleString()+(personal&&tokens.length?' · Ranked by title and skill evidence':''))+(failed.length?' · Unavailable: '+failed.slice(0,4).map(k=>employers[k]).join(', ')+(failed.length>4?' and '+(failed.length-4)+' more':''):'')
 if(dates.length&&Date.now()-Math.min(...dates)>86400000)notice.textContent+=' · Snapshot older than 24 hours. Verify with employer.'
 if(fallback.length)notice.textContent+=' · Live check failed for '+fallback.length+' board(s). Showing saved listings for those boards.'
 else if(force&&dates.length)notice.textContent+=' · Details from catalog snapshot.'
 drawFeed()
}
function drawFeed(){
 showComparison(feed,marketNames,drawFeed)
 const x=listings[selection]
 if(personal&&!x&&cached){feed.innerHTML='<section class="paper"><h3>No matching recommendations yet</h3><p>Set a target role, add skills or broaden your search.</p>'+btn('Edit profile','go:profile')+btn('Add skills','go:skills')+btn('Browse all','resetJobs')+'</section>';return}
 if(!x){feed.innerHTML='<section class="paper"><h3>No roles to display</h3><p>Remove a search tag above to broaden your results, or clear all filters.</p>'+btn('Clear filters','resetJobs')+'</section>';return}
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
 const tags=[x.deadline?"Apply by "+x.deadline:"",x.work,x.posted?'Published '+new Date(x.posted*1000).toLocaleDateString():'',x.salary?'Pay mention · '+x.salary:'',x.sponsor,x.years?.length?'Graduation mention · '+x.years.join(', '):''].filter(Boolean)
 feed.innerHTML=`<div class="results"><section class="jobList">
 ${listings.slice(page*10,page*10+10).map((job,i)=>`<button class="jobPick" aria-pressed="${page*10+i===selection}" data-do="pick:${page*10+i}">${logo(job.company)}<span><small>${e(job.company)}</small><b>${e(job.role)}</b><span>${e(job.location||'Location unspecified')}</span><span class="jobMeta">${[job.work,...(job.ids||[]).slice(0,3).map(i=>marketNames[i])].filter(Boolean).map(term=>'<i>'+e(term)+'</i>').join('')}</span></span></button>`).join('')}
 <div class="pager"><button data-do="prev" ${!page?'disabled':''}>← Back</button> ${page+1} / ${total} <button data-do="next" ${page+1>=total?'disabled':''}>Next →</button></div></section>
 <div class="jobSide"><section class="paper"><button class="backResults" data-do="back">← Results</button>
 <div class="byline">${logo(x.company)}<b>${e(x.company)}</b><small>${x.key.startsWith('lever:')?'Lever':'Greenhouse'}</small></div>
 <h2>${e(x.role)}</h2><p>${e(x.location||'See employer for location')}</p>
 ${tags.map(t=>'<p class="fact">'+e(t)+'</p>').join('')}
 ${x.reasons?.length?'<p>Title matches your profile · '+e(x.reasons.join(', '))+'</p>':''}
 ${jobTools(x,marketNames)}${evidence(x)}<div class="actions"><a href="${e(x.link)}" target="_blank" rel="noopener noreferrer">View posting ↗</a>
 ${btn(saved?'View tracker':'Save role',saved?'go:applications':'save')}${btn('Compare resume','compare')}</div>
 <div id="relatedRoles">${btn('Find similar roles','similar')}</div>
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
 const item={company:x.company,role:x.role,link:x.link,status:'Saved',deadline:x.deadline||'',notes:x.location}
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
const intel=$('intelligenceView')
let segment='All roles',dashTicket=0,modelRows,neighbors
const segments=['All roles','Internships','Entry level','Remote']
async function dashboard(){
 const ticket=++dashTicket
 intel.innerHTML='<p role="status">Reading the employer catalog...</p>'
 const catalog=await getCatalog()
 if(ticket!==dashTicket)return
 const boards=Object.values(catalog)
 if(!boards.length){intel.innerHTML='<p>Catalog unavailable.</p>'+btn('Retry','segment:0');return}
 const check=Math.min(...boards.map(b=>Date.parse(b.checked)))
 const data=[]
 for(const board of boards)for(const row of board.jobs){
  const role=row[1]
  if(segment==='Internships'&&!patterns.Internship.test(role))continue
  if(segment==='Entry level'&&!patterns['Entry level'].test(role))continue
  if(segment==='Remote'&&row[8]!=='Remote')continue
  data.push({company:board.company,role,work:row[8],salary:row[4],ids:row[9]?.map(canonicalSkill)})
 }
 const m=summarizeMarket(data),num=n=>n.toLocaleString()
 const chart=(name,items,type,base)=>'<section class="paper"><h3>'+name+'</h3><p>'+num(base)+(type==='terms'?' descriptions checked':' listings')+'</p>'+items.map(([k,n])=>{
  const label=type==='terms'?marketNames[k]:k
  return '<button class="marketRow" data-do="drill:'+type+'" data-key="'+e(String(label))+'"><span>'+e(label)+'</span><strong>'+num(n)+'</strong><small>'+(100*n/base).toFixed(1)+'%</small><i style="width:'+100*n/items[0][1]+'%"></i></button>'
 }).join('')+'</section>'
 intel.innerHTML='<div class="marketHead"><small>MARKET INTELLIGENCE</small><h2>Who’s hiring?</h2><p>Oldest board check '+new Date(check).toLocaleString()+(Date.now()-check>86400000?' · Snapshot older than 24 hours':'')+'</p><div>'+segments.map((s,i)=>'<button aria-pressed="'+(segment===s)+'" data-do="segment:'+i+'">'+s+'</button>').join('')+'</div><div class="marketStats">'+[['Listings',m.total],['Employers',m.companies],['Internships',m.interns],['Pay mentioned',m.pay]].map(([label,n])=>'<div><b>'+num(n)+'</b>'+label+'</div>').join('')+'</div></div>'+
 '<p>Select a row to open matching jobs in Explore. Bars compare counts with the leading result. Percentages use the total shown in each panel.</p><div class="marketGrid">'+chart('Skills mentioned',m.terms,'terms',m.scanned)+chart('Top employers',m.orgs,'orgs',m.total)+chart('Work arrangement',m.modes,'modes',m.total)+'</div><p>One snapshot of the Beyond Apply catalog. Skill mentions may be optional. Internship and entry-level labels come from titles.</p>'
}
function drill(type,key){
 const entry=Array(controls.length).fill('')
 const set=(id,value)=>entry[controls.indexOf($(id))]=value
 if(segment==='Internships')set('level','Internship')
 if(segment==='Entry level')set('level','Entry level')
 if(segment==='Remote')set('work','Remote')
 if(type==='terms')set('skillFilter',key)
 if(type==='orgs')entry[0]=key
 if(type==='modes')set('work',key)
 restore(entry)
 switchView('explore')
}
function similar(){
 const host=$('relatedRoles')
 if(modelRows!==listings){neighbors=trainNeighbors(listings);modelRows=listings}
 const matches=neighbors(listings[selection])
 host.innerHTML='<h3>Similar roles in your results</h3><p>TF-IDF cosine similarity compares titles and skill mentions. Internships are compared with other internships. It does not estimate hiring chances.</p>'+(
 matches.map(({job,similarity})=>btn(Math.round(similarity*100)+'% · '+job.role+' / '+job.company,'related:'+listings.indexOf(job))).join('')||'No shared terms. Broaden your search.')
}

document.addEventListener('click',async ev=>{
 const b=ev.target.closest('.studio button[data-do]')
 if(!b)return
 const [act,arg]=b.dataset.do.split(':')
 try{
 if(act==='go'){switchView(arg);if(arg==='profile')openProfile()}
 if(act==='segment'){segment=segments[+arg];dashboard()}
 if(act==='drill')drill(arg,b.dataset.key)
 if(act==='similar')similar()
 if(act==='versus')compareJobs(listings[selection],marketNames,drawFeed)
 if(act==='coachRole')roleCoach(listings[selection],marketNames,descriptions.get(listings[selection].link))
 if(act==='related'){selection=+arg;page=Math.floor(selection/10);drawFeed();feed.querySelector('.jobSide').scrollIntoView()}
 if(act==='profileEdit')openProfile()
 if(act==='layout'){listMode=arg==='list';pipeline();board.querySelector('[aria-pressed=true]').focus()}
 if(act==='add')$('newApp').click()
 if(act==='practice')startPractice('applications',arg)
 if(act==='edit')openEdit('applications',state.applications[arg].id)
 if(act==='starter')draft(starters[arg])
 if(act==='updateNext')openEdit('goals',nextGoal(state.goals).id)
 if(act==='draft')draft();if(act==='goalEdit')openGoal()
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
 if(currentView==='intelligence')dashboard()
 if(currentView==='interviews')window.renderPractice?.()
 if(currentView==='applications'){
  pipeline()
  if(!cached&&state.applications.some(a=>a.link))getCatalog().then(()=>{if(currentView==='applications')pipeline()}).catch(()=>{})
 }
 if(currentView==='goals')roadmap()
 if(currentView==='profile')identity()
 if(currentView==='explore'){savedSearches();if(!started||Date.now()>expires||signature!==profileKey())search(false);else drawFeed()}
}
if(currentView==='intelligence')dashboard()
})()
