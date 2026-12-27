// In-memory lexical retrieval. Never persist uploaded text or call a vector service.
function roleEvidence(role, posting, resume) {
  const stop = new Set('the and for our this from your you are with have will that work can their into who'.split(' '))
  const tokens = s => new Set((s.toLowerCase().match(/[a-z0-9][a-z0-9+#.]*/g)||[])
    .map(t=>t.replace(/\.+$/,'')).filter(t=>t.length>1&&!stop.has(t)))
  function chunks(text,prefix) {
    const lines=text.split(/\r?\n|[•●]|(?<=[.!?])\s+/).flatMap(s=>s.match(/.{1,400}(?:\s|$)|.{1,400}/gu)||[])
    return [...new Set(lines.map(s=>s.trim()).filter(Boolean))]
      .map((text,i)=>({id:prefix+(i+1),text,terms:tokens(text)}))
  }
  const jobs=chunks(posting,'J'), examples=chunks(resume,'R')
  const frequency=new Map()
  for(const row of [...jobs,...examples]) for(const term of row.terms)
    frequency.set(term,(frequency.get(term)||0)+1)
  function rank(rows,query,n,requirements=false) {
    return rows.map(row=>{
      let score=0
      for(const term of row.terms) if(query.has(term)) score+=1/Math.sqrt(frequency.get(term))
      if(requirements && /required|must|minimum|eligib|qualification|sponsor|degree/i.test(row.text)) score+=3
      return {id:row.id,text:row.text,score:score/Math.sqrt(1+row.terms.size)}
    }).filter(r=>requirements||r.score>0).sort((a,b)=>b.score-a.score).slice(0,n)
      .map(({id,text})=>({id,text}))
  }
  const requirements=rank(jobs,tokens(role+' '+resume),10,true)
  const evidence=rank(examples,tokens(role+' '+requirements.map(r=>r.text).join(' ')),7)
  return {role,requirements,evidence}
}
if(typeof module!=='undefined') module.exports=roleEvidence
