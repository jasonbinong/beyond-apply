const fs=require('node:fs'),assert=require('node:assert/strict')
const {engine,parse}=Function(fs.readFileSync('skills.js','utf8')+'\n'+fs.readFileSync('search-engine.js','utf8')+'\nreturn {engine:makeJobSearch(marketTerms),parse:parseJobRequest}')()
const rows=Object.values(require('./jobs.json')).flatMap(b=>b.jobs.map(r=>engine.index({company:b.company,role:r[1],location:r[2],salary:r[4],posted:r[7],work:r[8],ids:r[9]})))
function matches(query){
 const req=parse(query),rank=engine.compile(req.text,'','')
 return x=>req.tags.every(t=>t.test(x))&&rank(x)>=0
}
const q='Find me paid AI internships near Baltimore for summer 2027'
const job=engine.index({role:'Summer 2027 Machine Learning Intern',location:'Baltimore, MD',salary:'$25/hour'})
assert(matches(q)(job))
assert(!matches(q)({...job,salary:''}))
assert(!matches(q)({...job,areaKey:' boston '}))
assert(!matches(q)({...job,titleKey:' summer 2026 machine learning intern '}))
assert(matches('AI intern OR Python intern')(job))
assert(!matches('AI intern -summer')(job))
assert(matches('Remote AI internships')({...job,areaKey:' remote '}))
assert.equal(parse(q).tags.length,3)
for(const tag of parse(q).tags)assert.equal(parse(tag.remove).tags.length,2)
for(const query of [q,'AI internships near Baltimore','AI internships for summer 2027','Python intern','Remote AI internships','Python jobs in MD','SWE intern posted last week'])console.log(query,rows.filter(matches(query)).length)

assert(matches('BI intern')(engine.index({role:'Business Intelligence Internship'})))
assert(matches('data science intern')(engine.index({role:'Data Scientist Intern'})))
assert(!matches('part-time BI')(engine.index({role:'Full time BI analyst'})))
assert(matches('part-time BI')(engine.index({role:'Part-time BI analyst'})))
