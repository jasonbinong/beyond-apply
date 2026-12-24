/* Unsupervised TF-IDF on title terms and normalized skill IDs. */
function trainNeighbors(rows){
 const df=new Map()
 const features=x=>[...new Set([...(x.role.toLowerCase().match(/[a-z][a-z+#0-9]*/g)||[])
 .filter(t=>t.length>1&&!/^(the|to|of|and|for|in|at|an|or|on|all|our|with)$/.test(t))
 .map(t=>t.replace(/^intern(s|ships?)?$/,'intern')),...(x.ids||[]).map(id=>'@'+id)])]
 const docs=rows.map(x=>{
  const terms=features(x)
  for(const t of terms)df.set(t,(df.get(t)||0)+1)
  return terms
 })
 const weight=t=>Math.pow(Math.log((1+rows.length)/(1+df.get(t)))+1,2)
 const weights=new Map([...df.keys()].map(t=>[t,weight(t)]))
 const norms=docs.map(ts=>Math.sqrt(ts.reduce((n,t)=>n+weights.get(t),0)))
 return source=>{
  const i=rows.indexOf(source)
  if(i<0||!norms[i])return []
  const terms=new Set(docs[i]),matches=[]
  const internship=terms.has('intern')
  docs.forEach((doc,j)=>{
   if(internship&&!doc.includes("intern")||j===i||rows[j].link===source.link)return
   let sum=0
   for(const t of doc)if(terms.has(t))sum+=weights.get(t)
   if(sum)matches.push({job:rows[j],similarity:sum/(norms[i]*norms[j])})
  })
  const identity=job=>job.company.toLowerCase().replace(/[.\s]+/g,'')+'|'+job.role.trim().toLowerCase()
  const seen=new Set([identity(source)])
  return matches.sort((a,b)=>b.similarity-a.similarity).filter(({job})=>{
   const key=identity(job)
   if(seen.has(key))return false
   seen.add(key);return true
  }).slice(0,5)
 }
}
function summarizeMarket(rows){
 const employers=new Map(),skills=new Map(),modes=new Map()
 let scanned=0,pay=0,interns=0
 const add=(map,key)=>map.set(key,(map.get(key)||0)+1)
 for(const x of rows){
  add(employers,x.company)
  add(modes,x.work||'Unspecified')
  if(x.salary)pay++
  if(/\bintern(s|ships?)?\b/i.test(x.role))interns++
  if(Array.isArray(x.ids)){
   scanned++
   for(const id of new Set(x.ids))add(skills,id)
  }
 }
 const top=map=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,8)
 return {total:rows.length,companies:employers.size,scanned,pay,interns,orgs:top(employers),terms:top(skills),modes:top(modes)}
}
