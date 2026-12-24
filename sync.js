(() => {
 const project = 'esdnnwanyvzdlbffmlhl', key = 'sb_publishable_P2XlvfZAM1lq5hU7DGAwhA_YkqEDMCH'
 const root = document.createElement('section')
 root.className = 'baExtra'
 document.getElementById('accountView').prepend(root)
 root.innerHTML='<small>YOUR WORKSPACE</small><h2>Cloud backup</h2><p role="status"></p><div></div>'
 const msg=root.querySelector('p'), actions=root.querySelector('div')
 if(!project||!key){
   msg.textContent='Local only. Export a snapshot to move your workspace between browsers.'
   return
 }
 const host='https://'+project+'.supabase.co'
 let session=null, revision=null, busy=false
 async function request(path,method='GET',data){
   const headers={apikey:key,'Content-Type':'application/json'}
   if(session)headers.Authorization='Bearer '+session.access_token
   if(path.startsWith('/rest/'))headers.Prefer='return=representation'
   const r=await fetch(host+path,{method,headers,body:data?JSON.stringify(data):undefined,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)})
   if(!r.ok)throw Error(r.status===409?'Cloud copy changed. Reload it before saving.':r.status===401?'Session expired. Sign in again.':'Request failed. Check your email, password and connection.')
   return r.status===204?null:r.json()
 }
 function button(label,fn){
   const el=document.createElement('button')
   el.type='button';el.textContent=label
   el.onclick=async()=>{
    if(busy)return
    busy=true;el.disabled=true
    try{await fn()}catch(err){msg.textContent=err.message}finally{busy=false;el.disabled=false}
   }
   actions.append(el)
 }
 function login(){
   session=null;revision=null
   msg.textContent='Sign in to save or load across devices. Your browser keeps a separate local copy after sign-out.'
   actions.innerHTML='<label>Email<input type="email" required autocomplete="email"></label><label>Password<input type="password" required minlength="10" placeholder="10+ characters" autocomplete="current-password"></label>'
   const [email,password]=actions.querySelectorAll('input')
   function auth(create){return async()=>{
    if(!email.reportValidity()||!password.reportValidity())return
    const result=await request(create?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email:email.value.trim(),password:password.value})
    password.value=''
    if(!result.access_token){msg.textContent='Check your inbox to confirm your email, then sign in.';return}
    session={access_token:result.access_token,user:result.user};actions.replaceChildren()
    const path='/rest/v1/career_workspaces', where='?owner_id=eq.'+session.user.id
    const check=async()=>{
     const [row]=await request(path+where+'&select=revision,updated_at')
     msg.textContent='Signed in as '+session.user.email+'. '+(row?'Cloud copy saved '+new Date(row.updated_at).toLocaleString()+'. Load it to continue.':'No cloud copy yet. Save when ready.')
     if(!row)revision=0
    }
    button('Load cloud copy',async()=>{
     if(backendOnline)throw Error('Disconnect the local API first.')
     const [row]=await request(path+where)
     if(!row){revision=0;msg.textContent='No cloud copy yet.';return}
     if(!confirm('Replace this browser’s workspace with the cloud copy? Export local changes first.'))return
     state=normalizeState(row.payload);saveState();revision=row.revision;render();msg.textContent='Cloud copy loaded.'
    })
    button('Save to cloud',async()=>{
     if(backendOnline)throw Error('Disconnect the local API first.')
     if(revision===null)throw Error('Export any local changes and load the existing cloud copy first.')
     if(!confirm('Save your full workspace, including résumé, notes and applications, to '+session.user.email+'?'))return
     const next={owner_id:session.user.id,payload:state,revision:revision+1,updated_at:new Date().toISOString()}
     const [row]=await request(path+(revision?where+'&revision=eq.'+revision:''),revision?'PATCH':'POST',next)
     if(!row)throw Error('Another device saved changes. Export local changes and reload the cloud copy.')
     revision=row.revision;msg.textContent='Saved to '+session.user.email+' at '+new Date().toLocaleTimeString()
    })
    button('Sign out',async()=>{try{await request('/auth/v1/logout?scope=local','POST')}finally{login()}})
    await check()
   }}
   button('Sign in',auth(false));button('Create account',auth(true))
 }
 login()
})()
