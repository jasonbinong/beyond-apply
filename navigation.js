(()=>{
 const rail=document.querySelector('.sidebar'), nav=document.querySelector('#mainNav')
 const paths={
  journey:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
  explore:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5Z',
  applications:'M3 7h18v14H3zM8 7V4h8v3M3 12q9 4 18 0M12 12v3',
  intelligence:'M3 3v18h18M7 16v-5m5 5V5m5 11V8',
  goals:'M3 19h18M4 14l6-6 4 4 6-8M14 4h6v6',
  profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a8 5 0 0 1 16 0v2Z',
  quickMatch:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  newApp:'M12 4v16M4 12h16'
 }
 const svg=d=>'<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>'
 rail.querySelectorAll('#mainNav button,#quickMatch,#newApp').forEach(b=>{
  b.title=b.id==='newApp'?'Add application':b.textContent
  b.setAttribute('aria-label',b.title)
  b.innerHTML=svg(paths[b.dataset.view||b.id])+'<span>'+b.title+'</span>'
 })
 rail.querySelector('.brand-mark').innerHTML=svg('M4 19V5l16 14V5M4 19l5-5m6-4 5-5')
 const toggle=document.createElement('button')
 toggle.id='railToggle'
 toggle.innerHTML=svg('M3 4h18v16H3zM9 4v16M16 9l-3 3 3 3')
 toggle.setAttribute('aria-controls','mainNav')
 nav.before(toggle)
 const wide=matchMedia('(min-width:1100px)')
 let compact=false
 try{compact=localStorage.getItem('nxCompact')==='1'}catch{}
 function sync(){
  const collapsed=wide.matches&&compact
  rail.parentElement.classList.toggle('compact',collapsed)
  toggle.title=collapsed?'Expand sidebar':'Collapse sidebar'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.setAttribute('aria-expanded',String(!collapsed))
 }
 toggle.onclick=()=>{compact=!compact;sync();try{localStorage.setItem('nxCompact',compact?'1':'0')}catch{}}
 wide.addEventListener('change',sync)
 sync()
})()
