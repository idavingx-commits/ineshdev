import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
const cached=process.env.USERPROFILE+'/AppData/Local/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-win64/chrome-headless-shell.exe'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync(cached)?cached:undefined)})
const base='http://127.0.0.1:4174'
for(const width of [1267,1440,390,1024,320]){
 const p=await browser.newPage({viewport:{width,height:width===1267?800:width>950?970:844},reducedMotion:'reduce',hasTouch:width<900})
 p.on('pageerror',console.error)
 await p.goto(base)
 await p.evaluate(()=>document.fonts.ready)
 const shot=async(name)=>p.screenshot({path:'review-v2/'+name+'.png'})
 await shot('Home-'+width)
 if(width===1440){
  await p.locator('.trigger').first().hover()
  await p.waitForSelector('#panel-services:not([inert])')
  await shot('Services-menu')
  await p.locator('.trigger').last().hover()
  await p.waitForSelector('#panel-products:not([inert])')
  await shot('Products-menu')
  await p.mouse.click(80,800)
  await p.evaluate(()=>window.scrollTo(0,document.querySelector('#gurulens').offsetTop+16))
  await shot('GuruLens')
  await p.locator('#welcome .button').click()
  await p.locator('#subject').selectOption('Science')
  await shot('GuruLens-demo')
  await p.evaluate(()=>document.querySelector('.carousel').parentElement.scrollIntoView())
  await shot('Examples')
  await p.evaluate(()=>document.querySelector('.strip').scrollIntoView())
  await shot('Ventures')
  await p.goto(base+'/about/')
  await shot('About')
  await p.goto(base+'/contact/')
  await shot('Contact')
  await p.goto(base+'/services/')
  await p.evaluate(()=>document.querySelector('#services').scrollIntoView())
  await shot('Services')
 }else if(width===390){
  await p.locator('.burger').tap()
  await shot('Menu-mobile')
  await p.locator('[data-go="services"]').tap()
  await shot('Services-mobile')
  await p.locator('.close').tap()
  await p.evaluate(()=>document.querySelector('.demo').scrollIntoView())
  await shot('GuruLens-mobile')
 }
 if([1267,390,320].includes(width)){
  await p.goto(base+'/services/')
  await p.evaluate(()=>document.fonts.ready)
  await shot('Services-hero-'+width)
  await p.evaluate(()=>document.querySelector('.directory-list .eyebrow').scrollIntoView())
  await shot('Services-groups-'+width)
  await p.evaluate(()=>document.querySelector('.workflow .eyebrow').scrollIntoView())
  await shot('Process-'+width)
  await p.evaluate(()=>document.querySelector('.connect').scrollIntoView())
  await shot('Contact-transition-'+width)
 }
 await p.close()
}
await browser.close()

