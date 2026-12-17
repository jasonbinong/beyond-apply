(()=>{
 const $=id=>document.getElementById(id)
 const root=document.createElement('section')
 root.className='studio'
 root.id='practice'
 root.innerHTML=`<div class="pitch"><small>Interview studio</small><h2>Practice your answer</h2>
 <div class="practiceSetup">
 <label>Practice for<select id="practiceRole"></select></label>
 <label>Round<select id="practiceType"><option>Behavioral</option><option>Technical</option><option>Case</option><option>Portfolio review</option></select></label>
 </div></div>
 <div class="duo"><section class="paper">
 <small id="questionPosition"></small><h3 id="practicePrompt" aria-live="polite"></h3>
 <label for="practiceAnswer">Your answer</label>
 <textarea id="practiceAnswer" rows="7" maxlength="6000" placeholder="Write it the way you would say it out loud."></textarea>
 <p id="practiceLength"></p>
 <button id="reviewAnswer">Review answer</button><button id="nextQuestion">Next question →</button>
 <p>Drafts stay in this tab until you refresh or clear them.</p>
 <button id="clearPractice">Clear all drafts</button>
 </section><aside class="lilac"><small>Answer coach</small>
 <div aria-live="polite" id="practiceCoach"></div>
 <p>Local checks look for wording cues. They can’t verify facts or judge answer quality.</p>
 </aside></div>`
 $('interviewsView').prepend(root)
 const role=$('practiceRole'),type=$('practiceType'),answer=$('practiceAnswer')
 const drafts=new Map(),positions=new Map()
 let targets=[],key='',session='',index=0
 function updateTargets(){
   targets=[{id:'general',role:state.profile.targetRole||'your next role',company:''}]
   for(const group of ['interviews','applications']){
     for(const x of state[group])targets.push({...x,id:group+':'+x.id,scheduled:group==='interviews'})
   }
   const old=role.value
   role.replaceChildren(...targets.map(x=>new Option(x.id==='general'?(state.profile.targetRole||'General practice'):
    (x.scheduled?'Interview · ':'')+x.role+' · '+x.company+(x.scheduled?' · '+formatDate(x.date):''),x.id)))
   if(targets.some(x=>x.id===old))role.value=old
 }
 function questions(x){
   const title=x.role+(x.company?' at '+x.company:'')
   const skills=careerPaths.find(p=>p.title.toLowerCase()===x.role.toLowerCase())?.skills||
     roleRequirements[Object.keys(roleRequirements).find(k=>k!=='default'&&x.role.toLowerCase().includes(k))]
   const skill=skills?.[0]||'a tool you know well'
   const project=state.projects[0]?.name||'a project you worked on'
   return {
    Behavioral:[
     'What experience best prepared you for '+title+'? Describe a moment when your contribution changed the outcome.',
     'Tell me about a time a teammate challenged your approach. What did you change and why?',
     'You have two urgent requests in the same week. When have you faced that before, and how did you decide what to do first?'],
    Technical:[
     'For '+title+', walk me through how you would use '+skill+' to investigate an unexpected result. How would you verify your explanation?',
     'Your solution works on a small example but fails at scale. What would you measure first, and why?',
     'Describe an alternative to your approach with '+skill+'. When would you choose it instead?'],
    Case:[
     'A team hiring for '+title+' reports a 20% drop in weekly users. What would you check before recommending a fix?',
     'A proposed tool cuts processing time but increases errors. How would you decide whether to launch?',
     'Two teams disagree about their results. How would you identify the source of the difference and present a recommendation?'],
    'Portfolio review':[
     'Walk me through '+project+'. Who needed it, and what did you personally build?',
     'Which decision in '+project+' would you revisit with another week? Explain the tradeoff.',
     'How would you demonstrate that '+project+' helped its intended audience? What evidence would convince you?']
   }[type.value]
 }
 const cues={
  context:[/\b(when|during|while|problem|needed|task|challenge|team|goal|project)\b/i,'Describe the situation and what was at stake.'],
  action:[/\bI(?:['’]d|['’]ve| would| personally)?\s+\w+/i,'Describe what you personally did or would do.'],
  impact:[/\b(result|reduced|increased|improved|saved|led to|learned|outcome|helped|prevented|enabled)\b|\d+%/i,'Explain what changed. Use a real result or lesson.'],
  reasoning:[/\b(because|since|instead|trade.?off|rather|so that|alternative|versus|compared)\b/i,'Explain why you chose this approach over another.'],
  validation:[/\b(test\w*|check\w*|verif\w*|validat\w*|compar\w*|measur\w*|metric\w*|baseline|monitor\w*)\b/i,'Describe a check that could prove your assumption wrong.']
 }
 function coach(review=false){
   const text=answer.value.trim()
   const panel=$('practiceCoach')
   const words=text?text.split(/\s+/).length:0
   $('practiceLength').textContent=words+' words · '+Math.ceil(words*60/135)+' seconds at 135 words per minute'
   const rubric={Behavioral:['context','action','impact'],Technical:['action','reasoning','validation'],Case:['context','reasoning','validation'],'Portfolio review':['context','action','impact','reasoning']}[type.value]
   const missing=rubric.filter(k=>!cues[k][0].test(text))
   const list=review?missing:rubric
   panel.innerHTML='<h3>'+(review?'Review your draft':'What to cover')+'</h3>'+
    (review&&!words?'<p>Write an answer to get feedback.</p>':
    list.map(k=>'<p>'+cues[k][1]+'</p>').join('')||'<p>All wording cues detected. Check that each claim is specific and accurate.</p>')+
    (review&&words?'<h4>Follow-up question</h4><p>'+({context:'Why did this matter to the team?',action:'What was your part in that decision?',impact:'What happened as a result?',reasoning:'What other option did you rule out?',validation:'How would you know if the solution failed?'}[missing[0]]||'What would you do differently next time?')+'</p>':'')
 }
 function draw(){
   const x=targets[role.selectedIndex]
   const prompts=questions(x)
   session=JSON.stringify([x.id,type.value])
   index=positions.get(session)||0
   key=JSON.stringify([session,prompts[index]])
   $('questionPosition').textContent='Question '+(index+1)+' of '+prompts.length
   $('practicePrompt').textContent=prompts[index]
   $('nextQuestion').textContent=index===2?'First question ↺':'Next question →'
   answer.value=drafts.get(key)||''
   coach()
 }
 role.onchange=()=>{const x=targets[role.selectedIndex];if(x.scheduled&&Array.from(type.options).some(o=>o.value===x.type))type.value=x.type;draw()}
 type.onchange=draw
 answer.oninput=()=>{drafts.set(key,answer.value);coach()}
 $('reviewAnswer').onclick=()=>{coach(true);if(innerWidth<801)$('practiceCoach').scrollIntoView({block:'center'})}
 $('nextQuestion').onclick=()=>{positions.set(session,(index+1)%3);draw();$('practicePrompt').scrollIntoView({block:'center'})}
 window.resetPractice=()=>{drafts.clear();positions.clear();role.replaceChildren();type.selectedIndex=0;updateTargets();draw()}
 $('clearPractice').onclick=()=>{if(confirm('Clear all interview drafts in this tab?'))resetPractice()}
 window.renderPractice=()=>{updateTargets();draw()}
 window.startPractice=(group,i)=>{
   const item=state[group][i]
   switchView('interviews')
   role.value=group+':'+item.id
   role.onchange()
 }
 $('interviewsList').addEventListener('click',ev=>{
   const b=ev.target.closest('[data-practice]')
   if(b)startPractice('interviews',b.dataset.practice)
 })
})()
