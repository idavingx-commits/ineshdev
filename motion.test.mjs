import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const cached=process.env.USERPROFILE+'/AppData/Local/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-win64/chrome-headless-shell.exe'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync(cached)?cached:undefined)})
const base='http://127.0.0.1:'+(process.env.PORT||4174)
const capture=process.env.CAPTURE
if(capture)mkdirSync(capture,{recursive:true})
const failures=[]
function check(value,message){if(!value)failures.push(message)}
// Compare the painted marker centre with the actual projected junction on every frame.
// This catches stray transforms even if their final position would pass a screenshot test.
function instrument(){
 const frames=window.framesSeen=[]
 let firstFrame
 let shift=0
 new PerformanceObserver(list=>{
   for(const entry of list.getEntries())if(!entry.hadRecentInput)shift+=entry.value
   window.cls=shift
 }).observe({type:'layout-shift',buffered:true})
 function sample(t){
   const map=document.querySelector('.map')
   const marker=map?.querySelector('.origin i')
   if(marker){
     const dot=marker.getBoundingClientRect()
     const pin=marker.parentElement
     const paths=map.querySelector('path')
     const point=paths.getPointAtLength(0).matrixTransform(paths.getScreenCTM())
     const splash=document.querySelector('.boot-splash')
     const cover=splash && getComputedStyle(splash).display!=='none'? +getComputedStyle(splash).opacity : 0
     const h=document.querySelector('.hero h1')
     const title=h && getComputedStyle(h)
     const opacity=+getComputedStyle(pin).opacity * +getComputedStyle(marker).opacity * +getComputedStyle(map).opacity * (1-cover)
     const distance=Math.hypot(dot.x+dot.width/2-point.x,dot.y+dot.height/2-point.y)
     firstFrame??=t
     frames.push({t:t-firstFrame,scrollY,distance,opacity,cover,blur:parseFloat(title?.filter.slice(5))||0,headline:Number(title?.opacity)})
   }
   if(t<12000)requestAnimationFrame(sample)
 }
 requestAnimationFrame(sample)
}
async function inspect(p,label,entry=true){
 await p.waitForFunction(()=>window.framesSeen?.at(-1)?.t>1700)
 const {frames,cls}=await p.evaluate(()=>({frames:window.framesSeen,cls:window.cls||0}))
 const visible=frames.filter(f=>f.opacity>.02)
 const peak=Math.max(...visible.map(f=>f.distance))
 const focus=frames.some(f=>f.blur>1&&f.headline>.1&&f.cover<.85)
 console.log(label,{visible:visible.length,peakPx:+peak.toFixed(2),focus,cls:+cls.toFixed(4)})
 check(visible.length>0&&peak<.5,label+' marker offset '+peak)
 check(cls<.01,label+' layout shift '+cls)
 if(entry){
   check(focus,label+' missing visible blur release')
   check(frames.some(f=>f.cover>.9),label+' missing opening logo')
   check(!frames.some(f=>f.cover>.01&&f.t>850),label+' splash lingered')
   check(frames.every(f=>f.scrollY===0),label+' scrolled during entry')
 }
 else check(!frames.some(f=>f.cover>.01||f.blur>.01),label+' unexpectedly replayed splash')
 check(frames.at(-1).cover===0&&frames.at(-1).blur===0,label+' did not settle')
}
async function run(width){
 const ctx=await browser.newContext({viewport:{width,height:width<500?844:940},isMobile:width<500,hasTouch:width<500})
 await ctx.addInitScript(instrument)
 const p=await ctx.newPage()
 p.on('pageerror',e=>failures.push(String(e)))
 const client=await ctx.newCDPSession(p)
 await client.send('Network.enable')
 await client.send('Network.setCacheDisabled',{cacheDisabled:true})
 await client.send('Network.clearBrowserCache')
 await p.goto(base+'/')
 await inspect(p,width+' cold')
 const hard=async()=> {
   await Promise.all([p.waitForEvent('domcontentloaded'),client.send('Page.reload',{ignoreCache:true})])
 }
 await hard()
 if(capture){
  for(const ms of [620,820,1030,1330,1680]){
    await p.waitForFunction(t=>performance.now()>=t,ms)
    await p.screenshot({path:capture+'/'+width+'-'+ms+'.png'})
  }
 }
 await inspect(p,width+' hard')
 if(capture){
   await p.locator('.strip').evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
   await p.waitForTimeout(800)
   await p.locator('.strip').screenshot({path:capture+'/'+width+'-ventures.png'})
   await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
 }
 await hard()
 await inspect(p,width+' repeat')
 for(const w of [320,390,700,701,900,901,1267,1920,width]){
   await p.setViewportSize({width:w,height:900})
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 }
 await inspect(p,width+' resized')
 if(width>900){
   await p.locator('.hero .button').hover()
   await p.waitForFunction(()=>document.getAnimations().some(a=>a.animationName==='sweep'),null,{timeout:2000})
   await p.mouse.move(0,0)
 }
 if(capture){
   if(width>900){
     await p.locator('[aria-controls=panel-products]').hover()
     await p.waitForSelector('#panel-products:not([inert])')
     await p.waitForTimeout(600)
     await p.screenshot({path:capture+'/'+width+'-products.png'})
   }
   await p.goto(base+'/products/#frame')
   await p.waitForTimeout(1100)
   await p.screenshot({path:capture+'/'+width+'-catalogue.png'})
 }
 // Early keyboard or touch input must dismiss the decorative opening.
 await hard()
 if(width<500){
   await p.locator('.burger').tap()
   await p.waitForSelector('dialog[open]')
 }else{
   await p.keyboard.press('Tab')
   assert.equal(await p.evaluate(()=>document.activeElement.className),'skip')
 }
 assert.equal(await p.locator('.boot-splash').isVisible(),false)
 await p.goto(base+'/about/')
 await p.locator('header .brand').click()
 await inspect(p,width+' return',false)
 await p.emulateMedia({reducedMotion:'reduce'})
 await hard()
 await inspect(p,width+' reduced',false)
 assert.equal(await p.evaluate(()=>document.getAnimations().length),0)
 await p.emulateMedia({reducedMotion:'no-preference'})
 await p.goto(base+'/services/')
 await p.locator('.connect').evaluate(el=>el.scrollIntoView({behavior:'instant'}))
 await inspect(p,width+' services',false)
 await p.goto(base+'/')
 await p.route(/\.(woff2|webp|js)$/,async route=>{await new Promise(r=>setTimeout(r,1100));await route.continue()})
 await hard()
 await inspect(p,width+' late assets')
 await p.unrouteAll({behavior:'wait'})
 await p.route(/\.(woff2|webp|js)$/,route=>route.abort())
 await hard()
 await inspect(p,width+' unavailable assets')
 check(await p.locator('.hero .button').isVisible(),'missing action when offline')
 await ctx.close()
}
try{
 await Promise.all([run(1440),run(390)])
 assert.deepEqual(failures,[])
}finally{await browser.close()}
