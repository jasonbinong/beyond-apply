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
    if(busy){msg.textContent='Sync in progress. Please try again shortly.';return}
    busy=true;el.disabled=true
    try{await fn()}catch(err){msg.textContent=err.message}finally{busy=false;el.disabled=false}
   }
   actions.append(el)
 }
 let upload, pollTimer, lastSaved, receiving=false
 function pause(reason){
   stop()
   msg.textContent=reason+' Autosave paused. Local copy kept.'
 }
 // Never overwrite an in-progress form or echo a remote update.
 const drafts=new Set()
 document.addEventListener('input',event=>{
   if(!root.contains(event.target)&&event.target.matches('form input:not([type=search]),textarea,[contenteditable=true]'))drafts.add(event.target)
 })
 document.addEventListener('submit',event=>{
   for(const input of drafts)if(event.target.contains(input))drafts.delete(input)
 },true)
 function pendingDraft(){
   for(const input of drafts){
     if(!input.isConnected||input.value===''||input.value===input.defaultValue)drafts.delete(input)
     else if(input.getClientRects().length)return true
   }
   return false
 }
 const editing=()=>pendingDraft()||document.activeElement?.matches('input,textarea,select,[contenteditable=true]') || document.querySelector('dialog[open]')
 function install(row){
   if(!Number.isInteger(row.revision)||row.revision<1||!row.payload?.profile||!Array.isArray(row.payload.activity))throw Error('Invalid cloud workspace.')
   const next=normalizeState(row.payload)
   const previous=state
   receiving=true
   try{
     state=next
     render()
     saveState()
     revision=row.revision
     lastSaved=JSON.stringify(state)
   }catch(error){
     state=previous
     render()
     throw error
   }finally{receiving=false}
 }
 window.addEventListener('storage',event=>{
   if(automatic&&(event.key===STORAGE_KEY||event.key===null))pause('This workspace changed in another tab.')
 })
 window.addEventListener('beforeunload',event=>{
   if(automatic&&(dirty||JSON.stringify(state)!==lastSaved)){event.preventDefault();event.returnValue=''}
 })
 function queue(){
  if(!automatic||receiving)return
  dirty=true;clearTimeout(timer);timer=setTimeout(flush,1500)
 }
 async function flush(){
  if(!automatic||!dirty)return
  if(busy){queue();return}
  busy=true;dirty=false
  try{await upload(true)}catch(err){stop();msg.textContent=err.message+' Autosave paused. Local copy kept.'}finally{busy=false}
 }
 let timer,automatic=false,dirty=false,autoButton
 function stop(){
   clearInterval(pollTimer)
   automatic=dirty=false
   clearTimeout(timer)
   if(autoButton)autoButton.textContent='Enable autosave'
 }
 function login(){
   stop()
   window.removeEventListener('workspace-saved',queue)
   session=null;revision=null
   msg.textContent='Sign in to save or load across devices. Your browser keeps a separate local copy after sign-out.'
   actions.innerHTML='<label>Email<input type="email" required autocomplete="email"></label><label>Password<input type="password" required minlength="1" placeholder="Password" autocomplete="current-password"></label>'
   const [email,password]=actions.querySelectorAll('input')
   button('Show password',async()=>{
    password.type=password.type==='password'?'text':'password'
    actions.querySelector('button').textContent=password.type==='password'?'Show password':'Hide password'
   })
   function auth(create){return async()=>{
    if(!email.reportValidity()||!password.reportValidity())return
    if(create&&password.value.length<10)throw Error('New passwords need at least 10 characters.')
    const result=await request(create?'/auth/v1/signup':'/auth/v1/token?grant_type=password','POST',{email:email.value.trim(),password:password.value})
    password.value=''
    if(!result.access_token){msg.textContent='Check your inbox to confirm your email, then sign in.';return}
    session={access_token:result.access_token,user:result.user};actions.replaceChildren()
    const path='/rest/v1/career_workspaces', where='?owner_id=eq.'+session.user.id
    async function pull(){
     if(!automatic||dirty||busy||document.hidden||editing())return
     if(backendOnline){pause('Local API connected.');return}
     busy=true
     try{
      const [row]=await request(path+where+'&revision=gt.'+revision)
      if(!automatic||!row||dirty||editing()||document.hidden||backendOnline)return
      if(JSON.stringify(state)!==lastSaved){pause('Unsaved changes detected.');return}
      if(row.revision>revision){
       install(row)
       msg.textContent='Updated from another device at '+new Date().toLocaleTimeString()
      }
     }catch(error){pause(error.message)}finally{busy=false}
    }
    const check=async()=>{
     const [row]=await request(path+where+'&select=revision,updated_at')
     msg.textContent='Signed in as '+session.user.email+'. '+(row?'Cloud copy saved '+new Date(row.updated_at).toLocaleString()+'. Load it to continue.':'No cloud copy yet. Save when ready.')
     if(!row)revision=0
    }
    button('Load cloud copy',async()=>{
     stop()
     if(backendOnline)throw Error('Disconnect the local API first.')
     const [row]=await request(path+where)
     if(!row){revision=0;msg.textContent='No cloud copy yet.';return}
     if(!confirm('Replace this browser’s workspace with the cloud copy? Export local changes first.'))return
     install(row);msg.textContent='Cloud copy loaded.'
    })
    upload=async(auto=false)=>{
     if(backendOnline)throw Error('Disconnect the local API first.')
     if(revision===null)throw Error('Export any local changes and load the existing cloud copy first.')
     if(!auto&&!confirm('Save your full workspace, including résumé, notes and applications, to '+session.user.email+'?'))return
     const next={owner_id:session.user.id,payload:state,revision:revision+1,updated_at:new Date().toISOString()}
     const snapshot=JSON.stringify(state)
     const [row]=await request(path+(revision?where+'&revision=eq.'+revision:''),revision?'PATCH':'POST',next)
     if(!row)throw Error('Another device saved changes. Export local changes and reload the cloud copy.')
     if(auto&&snapshot!==JSON.stringify(state)){dirty=true;if(automatic)queue()}
     lastSaved=snapshot;revision=row.revision;msg.textContent='Saved to '+session.user.email+' at '+new Date().toLocaleTimeString()
    }
    button('Save to cloud',()=>upload(false))
    button('Enable autosave',async()=>{
      if(automatic){stop();msg.textContent='Autosave off.';return}
      if(revision===null||backendOnline)throw Error('Disconnect the local API and load your cloud copy first.')
      if(!confirm('Automatically upload this entire workspace, including résumé, applications and notes, to '+session.user.email+' now and after edits for this tab session? Newer cloud versions will also load automatically when this tab is idle. Export unsaved work first.'))return
      await upload(true)
      automatic=true
      pollTimer=setInterval(pull,30000)
      autoButton.textContent='Disable autosave'
      msg.textContent='Sync on. Checking for changes every 30 seconds while this tab is visible and idle.'
      window.addEventListener('workspace-saved',queue)
      if(dirty)queue()
    })
    autoButton=actions.lastElementChild
    button('Sign out',async()=>{stop();try{await request('/auth/v1/logout?scope=local','POST')}finally{login()}})
    await check()
   }}
   button('Sign in',auth(false));button('Create account',auth(true))
 }
 login()
})()
