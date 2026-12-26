const assert=require('node:assert/strict')
const {chromium}=require('playwright')
async function run(){
 const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined})
 try{
  const page=await browser.newPage({viewport:{width:375,height:820}})
  page.setDefaultTimeout(6000)
  const writes=[]
  let remote=false
  await page.addInitScript(()=>{
   const interval=window.setInterval.bind(window)
   window.setInterval=(fn,ms,...args)=>interval(fn,ms===30000?250:ms,...args)
  })
  await page.route('**/*',route=>{
   const r=route.request()
   if(r.url().startsWith('http://127.0.0.1:'))return route.continue()
   if(!r.url().includes('.supabase.co/'))return route.abort()
   if(r.url().includes('/auth/'))return route.fulfill({json:{access_token:'test',user:{id:'test',email:'test@example.org'}}})
   if(r.method()==='GET'){
    if(remote&&r.url().includes('revision=gt.1')){
     const payload=structuredClone(writes[0].payload)
     payload.profile.name='Other device'
     return route.fulfill({json:[{revision:2,payload}]})
    }
    return route.fulfill({json:[]})
   }
   writes.push(r.postDataJSON())
   return route.fulfill({json:writes.length===1?[{revision:1}]:[]})
  })
  await page.goto(process.argv[2]+'?view=account')
  const panel=page.locator('#accountView .baExtra').first()
  await panel.locator('input[type=email]').fill('test@example.org')
  await panel.locator('input[type=password]').fill('local-test-only')
  const click=name=>panel.getByRole('button',{name,exact:true}).click()
  await click('Sign in')
  await panel.getByText(/No cloud copy yet/).waitFor()
  assert.equal(writes.length,0)
  page.on('dialog',dialog=>dialog.accept())
  await click('Enable autosave')
  await panel.getByText('Disable autosave').waitFor()
  remote=true
  await panel.getByText(/Updated from another device/).waitFor()
  assert.equal(await page.evaluate(()=>state.profile.name),'Other device')
  assert.equal(writes.length,1)
  await page.evaluate(()=>{state.profile.name='Local edit';saveState();saveState()})
  await panel.getByText(/Autosave paused/).waitFor()
  assert.deepEqual(writes.map(w=>w.revision),[1,3])
  assert.equal(await page.evaluate(()=>state.profile.name),'Local edit')
  await click('Sign out')
  await panel.getByText('Sign in',{exact:true}).waitFor()
  console.log('Opt-in, debounce, stale revision and sign-out passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
