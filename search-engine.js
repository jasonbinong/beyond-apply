function makeJobSearch(groups){
 const clean=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9+#.]+/g,' ').trim()
 const skills=new Map()
 groups.forEach((group,i)=>group.split('|').forEach(v=>{if(!skills.has(clean(v)))skills.set(clean(v),i)}))
 const aliases={__proto__:null,
  bi:['bi','business intelligence'],ds:['ds','data science','data scientist'],
  da:['da','data analyst','data analytics'],ba:['ba','business analyst','business analysis'],
  nlp:['nlp','natural language processing'],llm:['llm','llms','large language model','large language models'],
  ai:['ai','artificial intelligence','machine learning','ml','generative ai','llms'],
  ml:['ml','machine learning'],swe:['swe','software engineering','software engineer','software developer'],
  intern:['intern','internship','internships','interns'],junior:['junior','jr','entry level','new grad','early career'],
  senior:['senior','sr','lead','principal','staff'],nyc:['nyc','new york'],dc:['dc','washington dc','washington d.c.'],
  md:['md','maryland'],va:['va','virginia'],sf:['sf','san francisco']
 }
 aliases.internship=aliases.internships=aliases.intern
 for(const key of ['bi','ds','da','ba','nlp','llm']){
  for(const phrase of aliases[key])aliases[phrase]=aliases[key]
 }
 const phrase=(text,t)=>text.includes(' '+t+' ')
 const index=x=>({...x,titleKey:' '+clean(x.role)+' ',companyKey:' '+clean(x.company)+' ',areaKey:' '+clean(x.location)+' '+clean(x.work)+' '})
 function compile(query,location,employer){
  function term(raw,area=false){
   const quoted=raw.startsWith('"'),word=clean(raw)
   const choices=quoted?[word]:Object.hasOwn(aliases,word)?aliases[word]:[word]
   const ids=choices.map(v=>skills.get(v)).filter(Number.isInteger)
   return x=>{
    if(!word)return 0
    if(area)return choices.some(v=>phrase(x.areaKey,v)||(!quoted&&v.length>2&&x.areaKey.includes(v)))?1:0
    if(!quoted&&['remote','hybrid','on site'].includes(word))return phrase(x.areaKey,word)?1:0
    if(phrase(x.titleKey,word))return 7
    if(choices.some(v=>phrase(x.titleKey,v)))return 6
    if(choices.some(v=>phrase(x.companyKey,v)))return 4
    if(!quoted&&word.length>2&&!aliases[word]&&(x.titleKey.includes(word)||x.companyKey.includes(word)))return 3
    if(x.ids&&ids.some(i=>x.ids.includes(i)))return 1
    return 0
   }
  }
  query=query.replace(/(^|\s)(business intelligence|data science|business analyst|data analyst|natural language processing|large language models?)(?=\s|$)/gi,
    (all,space,term)=>query.includes('"')?all:space+aliases[term.toLowerCase()][0])
  const blocks=[[]],exclude=[]
  for(const raw of query.match(/-?"[^"]+"|\S+/g)||[]){
   if(raw==='OR'||raw==='|'){blocks.push([]);continue}
   if(raw.startsWith('-')&&raw.length>1)exclude.push(term(raw.slice(1)))
   else if(raw!=='AND')blocks.at(-1).push(term(raw))
  }
  const required=blocks.filter(b=>b.length)
  const areas=location.split(/;|\s+OR\s+/).filter(v=>clean(v)).map(v=>term(v,true))
  const org=clean(employer)
  return x=>{
   if(org&&!x.companyKey.includes(org)||areas.length&&!areas.some(fn=>fn(x))||exclude.some(fn=>fn(x)))return -1
   if(!required.length)return 0
   let best=-1
   for(const block of required){
    let total=0
    for(const fn of block){const pts=fn(x);if(!pts){total=-1;break}total+=pts}
    best=Math.max(best,total)
   }
   return best
  }
 }
 return {index,compile}
}
function parseJobRequest(input){
 const tags=[]
 // Leave explicit Boolean and quoted expressions under the user's control.
 if(/["|]|\b(?:OR|AND)\b|(?:^|\s)-\w/.test(input))return {text:input,tags}
 let text=input.trim().replace(/^(?:please )?(?:find|show|get|search for)(?: me)?\s+/i,'')
 function extract(pattern,label,test){
  text=text.replace(pattern,(raw,...parts)=>{
   tags.push({label:label(...parts),test:test(...parts),remove:input.replace(raw.trim(),' ').replace(/\s+/g,' ').trim()})
   return ' '
  })
 }
 extract(/\b(?:for\s+)?(summer|winter|spring|fall)\s+(20\d\d)\b/i,
  (season,year)=>season+' '+year+' in title',
  (season,year)=>x=>x.titleKey.includes(' '+season.toLowerCase()+' ')&&x.titleKey.includes(' '+year+' '))
 extract(/\b(?:posted\s+)?(?:in the |within the )?(?:past|last) (day|week|month|\d{1,3} days?)\b/i,
  period=>'Past '+period,period=>{
   const days=Number.parseInt(period)||({day:1,week:7,month:30})[period.toLowerCase()]
   const now=Date.now()/1000
   return x=>x.posted&&x.posted<=now&&now-x.posted<=days*86400
  })
 extract(/\b(full[- ]time|part[- ]time|contract)\b/i,w=>w,w=>x=>x.titleKey.includes(' '+w.toLowerCase().replace('-',' ')+' '))
 extract(/\bpaid\b/i,()=> 'Pay mentioned',()=>x=>!!x.salary&&!/\bunpaid\b/i.test(x.role))
 extract(/\b(remote|hybrid|on[- ]site)\b/i,w=>w,w=>x=>(' '+x.areaKey+' '+x.titleKey+' ').includes(' '+w.toLowerCase().replace('-',' ')+' '))
 extract(/\b(?:in|near|around)\s+([\p{L}.]+(?:[ ,]+[\p{L}.]+){0,4})\s*$/iu,
  area=>'Location contains '+area,area=>{
   const key=area.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[, ]+/g,' ')
   const names=({__proto__:null,nyc:['nyc','new york'],md:['md','maryland'],dc:['dc','washington dc','washington d.c.'],va:['va','virginia'],sf:['sf','san francisco']})[key]||[key]
   return x=>names.some(n=>x.areaKey.includes(' '+n+' '))
  })
 text=text.replace(/\b(?:jobs?|roles?|positions?|openings?|opportunities|with|for|using|that require|and)\b/gi,' ')
  .replace(/\b(machine learning|data analysis|power bi|generative ai|data visualization)\b/gi,'"$1"')
  .replace(/\s+/g,' ').trim()
 return {text,tags}
}
