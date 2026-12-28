const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const compact = matchMedia('(max-width: 900px)')
const header = one('header')
const darkRegions = all('.dark')
function updateHeader() {
  document.body.classList.toggle('scrolled', scrollY > 32)
  document.body.classList.toggle('invert', darkRegions.some(region => {
    const {top,bottom} = region.getBoundingClientRect()
    return top < 40 && bottom > 40
  }))
}
addEventListener('scroll',updateHeader,{passive:true})
addEventListener('resize',updateHeader)
addEventListener('pageshow',updateHeader)
updateHeader()

const triggers = all('.trigger')
let opened, pinned, timer
function displayMenu(next=null, lock=false) {
  clearTimeout(timer)
  opened=next
  pinned=lock
  header.classList.toggle('open',!!opened)
  for(const button of triggers){
    button.setAttribute('aria-expanded', String(button===opened))
    button.nextElementSibling.inert=button!==opened
  }
}
for(const button of triggers){
  const box=button.parentElement
  box.addEventListener('pointerenter', e=>{
    if(e.pointerType!=='mouse')return
    clearTimeout(timer)
    if(opened!==button)timer=setTimeout(()=>displayMenu(button),opened?45:115)
  })
  box.addEventListener('pointerleave',e=>{
    if(e.pointerType!=='mouse')return
    clearTimeout(timer)
    if(!pinned)timer=setTimeout(()=>displayMenu(),155)
  })
  button.addEventListener('click',()=>{
    if(opened===button && pinned)displayMenu()
    else displayMenu(button,true)
  })
  button.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){
      e.preventDefault()
      displayMenu(button,true)
      button.nextElementSibling.querySelector('a').focus()
    }
  })
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && opened){
    const source=opened
    displayMenu()
    source.focus()
  }
})
document.addEventListener('click',e=>{
  if(!e.target.closest('.trigger') && (!e.target.closest('.panel') || e.target.closest('a')))displayMenu()
})
document.addEventListener('focusin',e=>{
  if(opened && !opened.parentElement.contains(e.target))displayMenu()
  e.target.closest('.waiting')?.classList.remove('waiting')
})
const dialog=one('#mobile'), burger=one('.burger'), back=one('.back')
let sub
function mobileView(key){
  const previous=sub
  sub=key
  one('#rootmenu').hidden=!!key
  back.hidden=!key
  one('.mobhead .brand').hidden=!!key
  for(const name of ['products','services'])one('#mob-'+name).hidden=key!==name
  one('.mobbody').scrollTop=0
  if(key)back.focus()
  else if(previous)one('[data-go="'+previous+'"]').focus()
}
burger.onclick=()=>{
  mobileView(null)
  dialog.showModal()
  burger.setAttribute('aria-expanded','true')
  one('.close').focus()
}
for (const btn of all('[data-go]'))btn.onclick=()=>mobileView(btn.dataset.go)
back.onclick=()=>mobileView(null)
one('.close').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{if(e.target.closest('a'))dialog.close()})
dialog.addEventListener('cancel',e=>{if(sub){e.preventDefault();mobileView(null)}})
dialog.addEventListener('close',()=>{
  burger.setAttribute('aria-expanded','false')
  if(compact.matches)burger.focus({preventScroll:true})
  sub=null
})
function layout(){
  if(!compact.matches && dialog.open)dialog.close()
  displayMenu()
  for(const el of all('footer details')){
    el.open=!compact.matches
    el.querySelector('summary').tabIndex=compact.matches?0:-1
  }
}
layout()
compact.addEventListener('change',layout)
addEventListener('pagehide',()=>{displayMenu();if(dialog.open)dialog.close()})

if('IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.replace('waiting','arrived')
      reveal.unobserve(entry.target)
    }
  },{rootMargin:'0px 0px 40px 0px'})
  if(!reduce.matches)for(const el of all('[data-show]')){
    if(el.getBoundingClientRect().top>innerHeight){
      el.classList.add('waiting')
      reveal.observe(el)
    }
  }
  // Loop decorative routes while each map is visible; stop offscreen.
  const maps=new IntersectionObserver(entries=>{
    for(const entry of entries)entry.target.classList.toggle('travel',entry.isIntersecting)
  })
  for(const map of all('.map'))maps.observe(map)

}

// No controls overlay the maps. A discreet footer preference is available.
const motionSetting=one('#motion-setting')
function setMapMotion(off){
  document.documentElement.classList.toggle('motion-off',off)
  if(motionSetting){motionSetting.setAttribute('aria-pressed',String(off));motionSetting.textContent=off?'Enable map motion':'Reduce map motion'}
}
let storedMotion=false
try{storedMotion=localStorage.getItem('inesh-map-motion')==='off'}catch{}
setMapMotion(storedMotion)
if(motionSetting)motionSetting.addEventListener('click',()=>{
  const off=!document.documentElement.classList.contains('motion-off')
  setMapMotion(off)
  try{localStorage.setItem('inesh-map-motion',off?'off':'on')}catch{}
})
if(one('.demo')){
  let view='welcome'
  const subject=one('#subject'),district=one('#district')
  function sample(){
    const isClass=view==='classes'
    one('.sample strong').textContent=subject.value+(isClass?' class':' teacher')
    one('.sample p').textContent=district.value+' · '+(isClass?'Saturday mornings · In person':'In-person lessons · Grade 10')
    const button=one('.sample button')
    button.dataset.view=isClass?'teachers':'classes'
    button.firstChild.textContent=isClass?'Explore teachers ':'Browse classes '
  }
  subject.onchange=district.onchange=sample
  for(const btn of all('[data-view]'))btn.onclick=()=>{
    view=btn.dataset.view
    one('#welcome').hidden=view!=='welcome'
    one('#search').hidden=view==='welcome'
    one('#search h3').textContent=view==='teachers'?'Explore teachers':'Browse classes'
    for(const item of all('.demofoot button'))item.setAttribute('aria-pressed',String(item.dataset.view===view))
    sample()
    if(!btn.closest('.demofoot')){
      const dest=view==='welcome'?one('#welcome button'):one('#search h3')
      dest.focus({preventScroll:true})
      if(dest.getBoundingClientRect().top<76)one('.demo').scrollIntoView({block:'start'})
    }
  }
}
const track=one('.carousel')
if(track){
  const [prev,next]=all('.controls button')
  const update=()=>{
    prev.disabled=track.scrollLeft<2
    next.disabled=track.scrollLeft>=track.scrollWidth-track.clientWidth-2
  }
  function step(direction){
    const width=track.children[1].offsetLeft-track.children[0].offsetLeft
    track.scrollBy({left:direction*width,behavior:reduce.matches?'instant':'smooth'})
  }
  prev.onclick=()=>step(-1)
  next.onclick=()=>step(1)
  track.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault()
      const target=e.key==='ArrowRight'?e.target.nextElementSibling:e.target.previousElementSibling
      target?.focus()
    }
  }
  track.addEventListener('scroll',update,{passive:true})
  addEventListener('resize',update)
  update()
}
const clock=one('time')
function time(){
  clock.textContent=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Colombo',hour:'numeric',minute:'2-digit'}).format(new Date())
}
time()
setInterval(time,30000)

const form=one('form')
if(form){
  const topic=form.elements.topic
  const query=new URLSearchParams(location.search).get('topic')
  if([...topic.options].some(o=>o.value===query))topic.value=query
  const details=form.elements.details
  const submit=one('form [type=submit]')
  submit.disabled=false
  const output=one('output')
  function note(text,state=''){
    output.textContent=text
    output.dataset.state=state
  }
  function promptForTopic(){
    const careers=topic.value==='careers'
    one('#details-label').textContent=careers?'Your introduction':'Project details'
    details.placeholder=careers?'Tell us about your interests and one project. No CV or sensitive information.':'What do you need, who is it for and when?'
  }
  promptForTopic()
  topic.onchange=promptForTopic
  async function copy(text,label){
    try{
      await navigator.clipboard.writeText(text)
      note(label+' copied.','copied')
    }catch{window.prompt('Copy this text',text)}
  }
  one('.copy').onclick=()=>copy(one('.direct a').textContent.trim(),'Email address')
  one('#copybrief').onclick=()=>copy(topic.selectedOptions[0].textContent+' — '+form.elements.name.value.trim()+'\n\n'+details.value.trim(),'Brief')
  form.addEventListener('input',()=>note(''))
  form.onsubmit=async e=>{
    e.preventDefault()
    if(submit.disabled)return
    const data=Object.fromEntries(new FormData(form))
    if(!data.name.trim()||data.details.trim().length<10){
      note('Add your name and at least 10 characters of detail.','error')
      const invalid=!data.name.trim()?form.elements.name:details
      invalid.focus()
      return
    }
    const controls=[...form.elements].filter(el=>el.tagName!=='OUTPUT')
    controls.forEach(el=>el.disabled=true)
    note('Sending your enquiry…')
    try{
      const res=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
      const result=await res.json()
      if(res.status!==201||!result.id){
        note(result.error||'We couldn’t confirm delivery. Please try again or email us.','error')
        return
      }
      form.reset()
      promptForTopic()
      note('Thank you. Your enquiry has been received.','success')
    }catch{
      note('We couldn’t confirm delivery. Your details are still here. Please try again or contact us directly.','error')
    }finally{
      controls.forEach(el=>el.disabled=false)
      output.focus({preventScroll:true})
    }
  }
}
