(()=>{
const $=id=>document.getElementById(id)
const groups=[
'journey:Home,focus:Role match,dashboard:Career overview,aiTools:AI coach',
'explore:Find roles,jobBoard:Job board,opportunities:Opportunities',
'applications:Tracker,interviews:Interviews,networking:Contacts',
'intelligence:Market intelligence',
'goals:Goals,skills:Skills,projects:Projects,certifications:Certifications,resume:Resume',
'profile:My profile,account:Account & data,onboarding:Setup,caseStudy:Case study'
].map(s=>s.split(',').map(t=>t.split(':')))
window.focusNav=view=>{
 const group=groups.find(g=>g.some(([k])=>k===view))||groups[0]
 document.querySelectorAll('#mainNav button').forEach(b=>b.classList.toggle('active',b.dataset.view===group[0][0]))
 $('sectionNav').replaceChildren(...group.filter(([key])=>key!=="jobBoard"||demoMode).map(([k,name])=>{
 const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',k===view)
 b.onclick=()=>switchView(k);return b
 }))
 $('viewTitle').hidden=['intelligence','focus','journey','profile','goals','applications','explore','interviews'].includes(view)
 $('sectionNav').hidden=view==='journey'||view==='intelligence'
}
window.focusNav(currentView)
const vocab='SQL|structured query language;Python;Java;JavaScript|js;TypeScript;C++;C#;HTML;CSS;Tableau;Power BI|powerbi;Excel;BigQuery;PostgreSQL|postgres;SQLite;MySQL;Snowflake;AWS|amazon web services;Azure;Google Cloud|gcp;Docker;Git;GitHub;GitHub Actions;REST API|restful api|rest apis;FastAPI;React|react.js;Node.js|nodejs;Pandas;NumPy;ETL;Data visualization|data visualisation;Data analysis|data analytics;Statistics|statistical analysis;Machine learning|ml;Data quality;Communication;Agile;Testing;PowerPoint;Linux;Spark|pyspark;dbt;Airflow;Figma;Kubernetes;Salesforce;Jira;Data pipelines;LLMs|llm|large language models;Generative AI|genai;TensorFlow;PyTorch;Data modeling;Regression;A/B testing;Pivot tables|pivottables;VLOOKUP;VBA;DAX'.split(';')
const lines=s=>s.split(/\n+|(?<=[.!?])\s+/).map(x=>x.trim()).filter(Boolean)
const cv=$('cv'),job=$('posting'),report=$('reportMatch'),msg=$('matchMessage')
let version=0
function clear(){window.roleSummary=null;version++;report.hidden=true;report.replaceChildren();msg.textContent=''}
$('matchForm').onreset=clear
cv.oninput=job.oninput=clear
$('loadCv').onclick=()=>{if(!state.resume.trim()){msg.textContent='No saved resume yet. Paste text or choose a PDF.';return}clear();cv.value=state.resume}
$('cvPdf').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 clear();const n=version
 msg.textContent='Reading PDF…'
 try{
 if(file.size>10000000)throw Error()
 const text=cleanExtractedResumeText(await extractPdfText(file))
 if(!text.trim())throw Error()
 if(n===version){cv.value=text;msg.textContent='PDF loaded. Check the extracted text before comparing.'}
 }catch{if(n===version)msg.textContent='Unable to read this PDF. Paste the resume text instead.'}
}
function part(parent,tag,text){
 const item=document.createElement(tag);item.textContent=text;parent.append(item);return item
}
function compare(){
 clear()
 const resume=lines(cv.value),posting=lines(job.value)
 if(!resume.length||!posting.length){msg.textContent='Enter both a resume and a job description.';return}
 const skills=[]
 for(const entry of vocab){
 const re=new RegExp('(?:^|[^a-z0-9_])(?:'+entry.replace(/[.+]/g,'\\$&')+')(?![a-z0-9_])','i')
 const matches=s=>re.test(s),need=posting.find(matches)
 if(!need)continue
 const evidence=resume.filter(matches)
 skills.push({name:entry.split('|')[0],need,proof:evidence.find(s=>/\b(built|analyzed|created|developed|automated|used|designed|deployed|implemented|managed)\b/i.test(s))||evidence[0]})
 }
 if(!skills.length){msg.textContent='No recognized skills. Include specific tools or methods from the posting.';return}
 const gaps=skills.filter(x=>!x.proof),hits=skills.filter(x=>x.proof)
 report.hidden=false
 window.simulateCoverage(report,hits,gaps)
 part(report,'h3',hits.length+' of '+skills.length+' skill terms found in your resume')
 part(report,'p','Keyword matches only. Check the evidence yourself, especially for optional requirements and experience levels.')
 const action=part(report,'article','')
 part(action,'strong','This week’s focus')
 const select=part(action,'select','');select.setAttribute('aria-label','Choose a focus skill')
 for(const s of [...gaps,...hits])select.add(new Option(s.name,s.name))
 const plan=part(action,'div','')
 select.onchange=()=>{
  const x=skills.find(x=>x.name===select.value)
  plan.replaceChildren()
  window.roleSummary={count:hits.length,total:skills.length,skill:x.name,found:!!x.proof}
  const goal=(x.proof?'Strengthen my evidence for ':'Build evidence for ')+x.name
  const next=x.proof?'Rewrite one bullet with the task, how you used '+x.name+', and a result you can verify.':({
   Excel:'Build a pivot table of applications by company and stage. Check the totals against the source rows.',
   Tableau:'Turn a public dataset into a filtered dashboard and explain one finding.',
   Python:'Write a script that cleans a small CSV and reports missing values.',
   ETL:'Extract a public CSV, validate its rows and load them into SQLite. Document any rejected rows.',
   'Power BI':'Create a report with a date filter and a measure. Reconcile it with the original data.'
  }[x.name]||('Practice '+x.name+' on a small project based on this task and document the result.'))
  part(plan,'blockquote',x.need)
  part(plan,'p',next)
  const add=part(plan,'button','Plan this week →')
  add.onclick=()=>{
   const f=$('goalForm').elements
   if(f.goal.value&&!confirm('Replace your unsaved goal draft?'))return
   const date=new Date();date.setDate(date.getDate()+7)
   date.setMinutes(date.getMinutes()-date.getTimezoneOffset())
   Object.entries({goal,category:'Skill development',progress:0,due:date.toISOString().slice(0,10),nextStep:next}).forEach(([k,v])=>f[k].value=v)
   switchView('goals');f.goal.focus();f.goal.scrollIntoView({block:'center'})
  }
 }
 select.onchange()
 for(const [title,list] of [['Not mentioned',gaps],['Resume evidence',hits]]){
 if(!list.length)continue
 part(report,'h4',title)
 for(const x of list){
 const row=part(report,'details','')
 part(row,'summary',x.name)
 part(row,'p','Posting · '+x.need)
 if(x.proof)part(row,'p','Resume · '+x.proof)
 }
 }
 report.scrollIntoView({block:'start'})
}
$('matchForm').onsubmit=e=>{e.preventDefault();compare()}
$('tryMatch').onclick=()=>{
 if((cv.value||job.value)&&!confirm('Replace these drafts with the example?'))return
 $('matchForm').reset()
 cv.value='Built a football dashboard in Tableau using SQL and BigQuery.\nAutomated match reports with Python and GitHub Actions.'
 job.value='Data analyst intern\nUse SQL and Python to analyze sales data.\nBuild Tableau reports for managers.\nUse Excel pivot tables to check weekly totals.\nExperience with ETL is preferred.'
 compare()
}
})()
