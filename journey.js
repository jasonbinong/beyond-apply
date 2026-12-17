(()=>{
const by=id=>document.getElementById(id),home=by('journeyView'),e=escapeHtml
let filter='All',pick=0,expanded=false
const go=(page,id)=>{
 switchView(page)
 if(id)by(id)?.scrollIntoView({block:'center'})
}
by('newApp').onclick=()=>{go('applications','applicationForm');by('applicationForm').elements.company.focus()}
by('initials').onclick=()=>go('profile')
function events(){
 const list=[]
 function add(date,name,label,page){
 const when=new Date(date+'T12:00:00'),now=new Date()
 now.setHours(12,0,0,0)
 const days=Math.round((when-now)/86400000)
 if(days>=0)list.push({when,name,label,page,days})
 }
 for(const x of state.applications)if(x.status==='Saved')add(x.deadline,x.company,'Application due','applications')
 for(const x of state.interviews)add(x.date,x.company,x.type+' interview','interviews')
 for(const x of state.networking)add(x.next,x.name,'Follow-up','networking')
 for(const x of state.goals)if(+x.progress<100)add(x.due,x.goal,'Goal due','goals')
 return list.sort((a,b)=>a.days-b.days)
}
function missions(){
 const tasks=state.goals.filter(g=>+g.progress<100).sort((a,b)=>String(a.due).localeCompare(String(b.due))).map(g=>[g.goal,g.nextStep||'Review your progress and choose a next step.','Update progress','goals',Number(g.progress)||0,g])
 const last=window.roleSummary
 if(last)tasks.push([(last.found?'Strengthen your ':'Show your ')+last.skill+' evidence.', 'Use the highlighted requirement to plan one concrete example for your resume.','Review next step','focus',null])
 tasks.push(['Find your next skill to practice.','Compare your resume with a role you want. Pick one skill and turn it into a goal for this week.','Compare a role','focus',null],
 ['Prepare an interview story.','Choose a project and explain the problem, your contribution and the result.','Practice now','interviews',null],
 ['Find a role worth saving.','Explore opportunities that fit your interests and add one to your tracker.','Explore roles','explore',null])
 return tasks
}
function tracker(){
 const apps=state.applications,statuses=['All','Saved','Applied','Interviewing','Offer','Rejected']
 const subset=k=>apps.filter(x=>k==='All'||x.status===k)
 by('stages').innerHTML=statuses.filter(k=>k==='All'||subset(k).length).map(k=>`<button aria-pressed="${filter===k}" data-stage="${k}">${k} &nbsp;${subset(k).length}</button>`).join('')
 by('records').innerHTML=subset(filter).slice(0,4).map(x=>`<button class="record" data-index="${apps.indexOf(x)}"><b>${e(x.company.slice(0,2).toUpperCase())}</b><strong>${e(x.company)}</strong><span>${e(x.role)}</span><i>${e(x.status)}</i>↗</button>`).join('')||'<p>Your saved roles will appear here.</p><button class="link" data-page="explore">Explore roles →</button>'
}
window.showJourney=()=>{
 const name=state.profile.displayName?.trim(),up=events(),match=window.roleSummary,tasks=missions()
 if(!state.applications.some(x=>x.status===filter))filter='All'
 if(pick>=tasks.length)pick=0
 const [title,detail,cta,page,progress,goal]=tasks[pick]
 const count=up.filter(x=>x.days<7).length
 by('initials').textContent=name?name.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase():'Me'
 home.innerHTML=`<div class="jhead"><div><h2>${name?'Welcome back, '+e(name.split(' ')[0])+'.':'Your career journey'}</h2><p>${count?count+' upcoming '+(count===1?'item':'items')+' in the next seven days.':'No deadlines this week. Choose a skill to work on.'}</p></div><button data-page="profile">${e(state.profile.targetRole||'Set target role')} ↗</button></div>
 <div class="jgrid"><article class="mission">
 <svg viewBox="0 0 350 300" aria-hidden="true">${Array.from({length:17},(_,i)=>`<path d="M0 ${335-i*9} Q90 ${130-i*11} 190 ${202-i*9} T370 ${32-i*7}" stroke="#348478" fill="none"/>`).join('')}
 <path d="M22 307 C32 200 173 295 170 176 S314 173 307 45" fill="none" stroke="#d7ffc2" stroke-dasharray="6 7" stroke-width="3"/>
 <path d="M307 48V5L346 17 307 31" stroke="#c5f477" fill="#c5f477" stroke-width="3"/>
 ${[[80,247],[170,176],[270,111]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="8" fill="${progress>i*33?'#c5f477':'#114743'}" stroke="#d7ffc2" stroke-width="4"/>`).join('')}</svg>
 <small>THIS WEEK’S MISSION</small><h3>${e(title)}</h3><p>${e(detail)}</p>
 <button id="startMission">${cta} →</button><button id="nextMission">Change focus</button>
 <span class="step">${goal?progress+'% complete':(pick+1)+' / '+tasks.length+' ideas'}</span></article>
 <article><div class="jline"><h3>Coming up</h3>${up.length>3?'<button id="expandEvents">'+(expanded?'Show less':'View all →')+'</button>':''}</div>
 ${up.slice(0,expanded?up.length:3).map(x=>`<button class="event" data-page="${x.page}"><b>${x.when.toLocaleString('en-US',{month:'short'}).toUpperCase()}<strong>${x.when.getDate()}</strong></b><span><strong>${e(x.name)}</strong>${e(x.label)}</span>${['Today','Tomorrow'][x.days]||x.days+' days'}</button>`).join('')||'<p>Application deadlines, interview dates and follow-ups will appear here.</p><button class="link" data-page="interviews">Schedule an interview →</button>'}</article>
 <article><div class="jline"><h3>Application tracker</h3><button data-page="applications">View all →</button></div><div id="stages"></div><div id="records"></div></article>
 <article class="jmatch"><div class="jline"><h3>Role match</h3>✦</div>
 ${match?`<p>Latest comparison in this tab</p><strong>${match.count} of ${match.total}</strong> terms found<progress max="${match.total}" value="${match.count}"></progress><p>${e(match.skill)} ${match.found?'appears in':'is missing from'} your resume.</p>`:'<p>Find out which skills a job asks for and see where your resume mentions them.</p>'}
 <button data-page="focus">${match?'View comparison':'Compare a job'} →</button></article></div>
 <div class="jlinks"><button data-page="interviews">Practice an interview →</button><button data-page="dashboard">Career overview →</button><button data-page="aiTools">AI coach →</button><button data-page="account">Workspace settings →</button></div>`
 tracker()
 by('startMission').onclick=()=>{go(page,match&&page==='focus'?'reportMatch':null);if(goal)openEdit('goals',goal.id)}
 by('nextMission').onclick=()=>{pick=(pick+1)%tasks.length;showJourney()}
 if(by('expandEvents'))by('expandEvents').onclick=()=>{expanded=!expanded;showJourney()}
}
home.addEventListener('click',ev=>{
 const b=ev.target.closest('button')
 if(!b)return
 const {stage,index,page}=b.dataset
 if(stage){filter=stage;tracker()}
 if(index!=null){selectApplicationDetail(state.applications[index].id);go('applications','applicationDetail')}
 if(page)go(page)
})
showJourney()
})()
