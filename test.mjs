import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
const cached=process.env.USERPROFILE+'/AppData/Local/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-win64/chrome-headless-shell.exe'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync(cached)?cached:undefined)})
const base='http://127.0.0.1:'+(process.env.PORT||4174)
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AxeBuilder} from '@axe-core/playwright'
const context=await browser.newContext({viewport:{width:1366,height:830},reducedMotion:'reduce'})
const errors=[]
let violations=[]
const pages=[...readFileSync('site/sitemap.xml','utf8').matchAll(/<loc>https:\/\/ineshdev.us(.*?)<\/loc>/g)].map(m=>m[1])
const page=await context.newPage()
page.setDefaultTimeout(4500)
const watch=p=>{
  p.on('pageerror',e=>{console.error('Page exception',p.url(),e.message);errors.push(String(e))})
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('missing-test/'))errors.push(r.url()+' '+r.status())})
}
watch(page)
const audit=async(p,name)=>{
 const result=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
 for(const v of result.violations)violations.push([name,v.id,v.nodes.slice(0,4).map(n=>n.target)])
}
const noOverflow=async(p,name)=>{
 const width=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 assert.ok(width<=1,name+' overflows by '+width+'px')
}
const loc=s=>page.locator(s)
const click=s=>loc(s).click()
const key=k=>page.keyboard.press(k)
const offerings={
 'website-development':['Inesh Dev',/website|site/i],
 'business-systems':['Inesh Dev',/orders|reports/i],
 'education-systems':['Inesh Dev',/teachers|classes/i],
 'whatsapp-automations':['Inesh Dev',/replies|questions|reminders/i],
 'social-media-marketing':['Inesh Dev',/calendar|schedule/i],
 'photography-coverage':['Davin Studios',/edited|editing/i],
 'videography-coverage':['Davin Studios',/highlights|footage/i],
 'film-video-editing':['Davin Studios',/sound|captions/i]
}
async function checkCards(p,selector){
 assert.equal(await p.locator(selector).count(),Object.keys(offerings).length)
 for(const [id,[provider,example]] of Object.entries(offerings)){
   const card=p.locator(selector+'[href="/services/'+id+'/"]')
   assert.equal(await card.locator('.provider').innerText(),'By '+provider,id)
   const copy=await card.locator('p').innerText()
   assert.match(copy,example,id)
   assert.ok(copy.length>50 && copy.length<150,id+' needs a concise explanation')
 }
}
async function checkDetail(p,id){
 const [provider,example]=offerings[id]
 const intro=p.locator('main .intro')
 const copy=await intro.locator('p').innerText()
 assert.ok(copy.includes(provider),id+' provider')
 assert.match(copy,example,id)
 assert.equal(await p.locator('meta[name=description]').getAttribute('content'),copy)
 assert.ok(await intro.getByRole('img',{name:provider,exact:true}).evaluate(el=>el.naturalWidth>0))
 assert.equal(await p.locator('main a[href="/contact/?topic='+id+'"]').count(),2)
}
const seen=new Set(),targets=new Map(),links=new Set()
try{
 for(const path of pages){
   const response=await page.goto(base+path)
   assert.equal(response.status(),200)
   assert.equal(await loc('link[rel=canonical]').getAttribute('href'),'https://ineshdev.us'+path)
   assert.equal(await loc('h1').count(),1)
   assert.ok((await loc('meta[name=description]').getAttribute('content')).length>40)
   assert.ok(!seen.has(await page.title()));seen.add(await page.title())
   JSON.parse(await loc('script[type="application/ld+json"]').textContent())
   for(const url of await loc('a').evaluateAll(a=>a.map(el=>el.href)))links.add(url)
   targets.set(path,await loc('[id]').evaluateAll(list=>list.map(el=>el.id)))
   await noOverflow(page,path)
   if(path==='/')await checkCards(page,'.service')
   if(path==='/services/')await checkCards(page,'.tile')
   if(path.startsWith('/services/')&&path!=='/services/')await checkDetail(page,path.split('/')[2])
   await audit(page,path)
 }
 for(const url of links){
  if(['https://gurulens.us/','mailto:info@ineshdev.us','tel:+94742366672','https://wa.me/94764001179'].includes(url))continue
  assert.ok(url.startsWith(base+'/'),url)
  const {pathname,hash}=new URL(url)
  assert.ok(targets.has(pathname),url)
  if(hash)assert.ok(targets.get(pathname).includes(hash.slice(1)),url)
 }
 assert.equal((await page.goto(base+'/missing-test/')).status(),404)
 await page.goto(base+'/services')
 assert.equal(page.url(),base+'/services/')
 console.log(pages.length+' routes, '+links.size+' unique link targets, redirect, metadata and 404 checked')
 await page.goto(base+'/products/')
 assert.equal(await loc('#gurulens .guru-link').getAttribute('href'),'https://gurulens.us/')
 assert.equal(await loc('#panel-products .promo').first().getAttribute('href'),'https://gurulens.us/')
 for(const [id,status] of [['gurulens','Beta Version'],['frame','Coming Soon'],['devdesk','Coming Soon']]){
   assert.ok((await loc('main #'+id).innerText()).includes(status),id+' missing '+status)
   assert.ok((await loc('#panel-products .promo .release.'+id).textContent()).includes(status))
 }
 await page.goto(base)
 assert.ok(await loc('.strip img').evaluateAll(list=>list.every(el=>
   getComputedStyle(el).filter==='none' && getComputedStyle(el.parentElement).filter==='none' && el.naturalWidth>0
 )), 'Venture marks should show their original colours')
 assert.equal(await page.evaluate(()=>document.getAnimations().length),0)
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.reload()
 await page.waitForFunction(()=>document.getAnimations().some(a=>a.animationName==='route'))
 assert.equal(await loc('.map button').count(),0)
 assert.equal(await loc('.map circle').count(),7)
 assert.equal(await loc('.strip img').count(),6)
 assert.equal(await loc('.strip a').count(),6)
 assert.equal((await loc('.strip > div').innerText()).trim(),'')
 assert.equal(await loc('.dark .label img').getAttribute('src'),'/assets/gurulens.webp')
 await page.waitForFunction(()=>document.querySelector('.map').getAnimations({subtree:true}).filter(a=>a.animationName==='route').length===7)
 await page.waitForFunction(()=>document.querySelector('.map').getAnimations({subtree:true}).filter(a=>a.animationName==='route').every(a=>a.effect.getComputedTiming().endTime===Infinity))
 assert.ok(await loc('.map').evaluate(el=>el.getAnimations({subtree:true}).some(a=>a.animationName==='route'&&a.playState==='running')))
 await loc('#motion-setting').evaluate(el=>el.click())
 assert.ok(await page.evaluate(()=>document.documentElement.classList.contains('motion-off')))
 await loc('#motion-setting').evaluate(el=>el.click())
 console.log('Continuous decorative routes and accessible motion preference checked')
 await loc('#services').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForSelector('.service.arrived')
 await page.waitForSelector('.scrolled')
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
 await loc('[aria-controls="panel-services"]').hover()
 await page.waitForSelector('.trigger[aria-expanded=true]+#panel-services')
 await loc('[aria-controls="panel-products"]').hover()
 await page.waitForSelector('.trigger[aria-expanded=true]+#panel-products')
 await page.mouse.move(100,730)
 await page.waitForSelector('header:not(.open)')
 await click('[aria-controls="panel-services"]')
 await page.mouse.click(120,740)
 await page.waitForSelector('header:not(.open)')
 await loc('[aria-controls="panel-services"]').focus()
 await key('ArrowDown')
 assert.ok(await loc('#panel-services a').first().evaluate(e=>document.activeElement===e))
 await key('Escape')
 assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-controls')),'panel-services')
 await key('Enter')
 await key('Tab')
 await key('Enter')
 await page.waitForURL('**/services/website-development/')
 await page.waitForFunction(()=>!document.activeViewTransition)
 await click('.intro .button')
 await page.waitForURL('**/contact/?topic=website-development')
 assert.equal(await loc('[name="topic"]').inputValue(),'website-development')
 await page.fill('[name=name]','Test')
 await page.fill('textarea','Local preview')
 await page.evaluate(()=>{
   window.openedDraft=''
   Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.openedDraft=s}})
 })
 await click('#copybrief')
 assert.ok((await page.evaluate(()=>window.openedDraft)).includes('Local preview'))
 console.log('Map, scroll, menus, keyboard, Escape, outside click, preselection and copy checked')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto(base)
 await click('.hero .textlink')
 await click('#welcome .button')
 await page.selectOption('#subject','Science')
 await page.selectOption('#district','Kandy')
 await click('.sample button')
 assert.ok((await loc('.sample').innerText()).includes('Science class'))
 assert.ok((await loc('.sample').innerText()).includes('Kandy'))
 await click('#search [data-view=welcome]')
 await click('[aria-label="Next example"]')
 await page.waitForFunction(()=>document.querySelector('.carousel').scrollLeft>100)
 await click('[aria-label="Previous example"]')
 await page.waitForFunction(()=>document.querySelector('.carousel').scrollLeft<2)
 await page.setViewportSize({width:1267,height:800})
 await page.goto(base+'/services/')
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.evaluate(()=>document.getAnimations().length),0)
 const height=(await loc('.service-hero').boundingBox()).height
 assert.ok(height>=420&&height<=485)
 const cards=await loc('.tile').evaluateAll(els=>els.map(e=>e.pathname))
 assert.deepEqual(cards.sort(),pages.filter(path=>path.startsWith('/services/')&&path!=='/services/').sort())
 assert.equal(await loc('.perks h2').count(),4)
 assert.equal(await loc('.timeline li').count(),5)
 for(const url of cards){
   await page.goto(base+'/services/')
   const tile=loc('a.tile[href="'+url+'"]')
   await tile.focus()
   await key('Enter')
   await page.waitForURL(base+url)
   await page.waitForSelector('main .intro h1')
   await click('main .intro .button')
   await page.waitForURL(base+'/contact/?topic='+url.split('/')[2])
   assert.equal(await loc('[name=topic]').inputValue(),url.split('/')[2])
 }
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.goto(base+'/services/')
 await page.waitForFunction(()=>document.getAnimations().some(a=>a.animationName==='drift'))
 await loc('.service-group').first().evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForSelector('.tile.arrived')
 await loc('.tile').first().hover()
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.tile .read')).color==='rgb(213, 18, 25)')
 await loc('.workflow').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForFunction(()=>document.getAnimations().some(a=>a.animationName==='trace'))
 await loc('.connect').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await page.waitForSelector('.connect .map.travel')
 await click('.connect .button')
 await page.waitForURL(base+'/contact/')
 await page.waitForFunction(()=>!document.activeViewTransition)
 await page.emulateMedia({reducedMotion:'reduce'})
 console.log('Services hero height',height,'All service links, topic drafts, wash, hover, timeline and contact transition checked')
 for(const w of [320,390,700,768,901,1024,1141,1267,1440,1920]){
   await page.setViewportSize({width:w,height:820})
   for(const path of w===320?pages:pages.slice(0,6)){
     await page.goto(base+path)
     await page.evaluate(()=>document.fonts.ready)
     await noOverflow(page,path+' '+w)
   }
 }
 console.log('Demo, carousel and responsive widths checked')
 const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 const m=await mobile.newPage()
 watch(m)
 m.setDefaultTimeout(4500)
 await m.goto(base)
 const tap=s=>m.locator(s).tap()
 await tap('.burger')
 await tap('#mobile a[href="/careers/"]')
 await m.waitForURL('**/careers/')
 await tap('a[href="#openings"]')
 await tap('#openings .button')
 await m.waitForURL('**/contact/?topic=careers')
 assert.equal(await m.locator('[name=topic]').inputValue(),'careers')
 await tap('.burger')
 await tap('[data-go=services]')
 const box=await m.locator('.mobfoot').boundingBox()
 assert.ok(box.y+box.height<=845)
 await audit(m,'mobile menu')
 await tap('.back')
 await tap('[data-go=products]')
 await tap('a.mobitem[href="/products/#frame"]')
 await m.waitForURL('**/products/#frame')
 await tap('.burger')
 await tap('[data-go=services]')
 await m.keyboard.press('Escape')
 await m.keyboard.press('Escape')
 assert.ok(await m.locator('.burger').evaluate(el=>document.activeElement===el))
 await tap('.burger')
 await tap('[data-go=services]')
 await tap('#mob-services a[href="/services/film-video-editing/"]')
 await m.waitForURL('**/services/film-video-editing/')
 await m.locator('summary').first().tap()
 assert.ok(await m.locator('details').first().evaluate(el=>el.open))
 await m.goto(base)
 await checkCards(m,'.service')
 for(const [id,[provider]] of Object.entries(offerings)){
   const path='/services/'+id+'/'
   await m.goto(base+'/services/')
   if(id==='website-development'){
     await checkCards(m,'.tile')
     await audit(m,'mobile services')
   }
   await tap('.tile[href="'+path+'"]')
   await m.waitForURL(base+path)
   await checkDetail(m,id)
   if(provider==='Davin Studios')await audit(m,'mobile '+id)
   await tap('.intro .button')
   await m.waitForURL(base+'/contact/?topic='+id)
   assert.equal(await m.locator('[name=topic]').inputValue(),id)
 }
 console.log('All eight service credits, descriptions, original marks and touch enquiry links checked')
 await m.goto(base)
 await tap('#welcome .button')
 await tap('.sample button')
 await noOverflow(m,'demo')
 await tap('.demofoot [data-view=welcome]')
 await tap('[aria-label="Next example"]')
 await m.waitForFunction(()=>document.querySelector('.carousel').scrollLeft>100)
 const device=await mobile.newCDPSession(m)
 await m.locator('.carousel').evaluate(el=>el.scrollIntoView({block:'center'}))
 const before=await m.locator('.carousel').evaluate(el=>el.scrollLeft)
 for(let x=310;x>36;x-=18){
   await device.send('Input.dispatchTouchEvent',{type:x===310?'touchStart':'touchMove',touchPoints:[{x,y:418}]})
 }
 await device.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await m.waitForFunction(old=>document.querySelector('.carousel').scrollLeft>old+80,before)
 console.log('Mobile touch, close, return focus, footer, demo and carousel checked')
 console.log('WCAG A/AA scan findings',JSON.stringify(violations))
 assert.deepEqual(errors,[])
 assert.deepEqual(violations,[])
}finally{await browser.close()}


