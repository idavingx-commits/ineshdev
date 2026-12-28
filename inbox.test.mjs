import {chromium} from 'playwright-core'
import {existsSync, mkdirSync, readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
// Only modify test state in this checkout's local emulator, never remote D1.
function localSQL(sql){
 execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--persist-to','.wrangler/preview','--command',sql],{stdio:'pipe'})
}
import {AxeBuilder} from '@axe-core/playwright'
const cached=process.env.USERPROFILE+'/AppData/Local/ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-win64/chrome-headless-shell.exe'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||(existsSync(cached)?cached:undefined)})
const base='http://127.0.0.1:'+(process.env.PORT||4174)
const capture=process.env.CAPTURE
if(capture)mkdirSync(capture,{recursive:true})
const needle='Synthetic '+randomUUID()
const payload={name:needle,topic:'careers',email:'synthetic@example.invalid',phone:'',website:'',details:'Synthetic test. <strong>Plain text</strong> only.'}
const headers={Origin:base,'Content-Type':'application/json'}
try{
 localSQL('DELETE FROM limits')
 const ctx=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(6000)
 const api=ctx.request
 const post=(path,data={},h=headers)=>api.post(base+'/api/'+path,{headers:h,data})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const audit=async name=>{
   const a=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
   assert.deepEqual(a.violations.map(v=>[v.id,v.nodes[0].target]),[],name)
   if(capture)await p.screenshot({path:capture+'/'+name+'.png'})
 }
 assert.equal((await api.get(base+'/admin/',{maxRedirects:0})).status(),303)
 for(const path of ['search','detail','update','delete','logout'])
   assert.equal((await post('admin/'+path)).status(),401)
 assert.equal((await post('admin/login',{key:'not-the-owner'})).status(),401)
 assert.equal((await post('enquiries',payload,{...headers,Origin:'https://example.invalid'})).status(),403)
 assert.equal((await post('enquiries',{...payload,details:'x'.repeat(15000)})).status(),413)
 for(const invalid of [{topic:'unknown'},{email:'invalid'},{name:'  '},{website:'bot'}])
   assert.equal((await post('enquiries',{...payload,...invalid})).status(),400)
 await p.goto(base+'/careers/')
 await p.locator('#openings .button').click()
 await p.waitForURL(base+'/contact/?topic=careers')
 assert.equal(await p.locator('[name=topic]').inputValue(),'careers')
 await audit('contact')
 for(const [name,value] of Object.entries(payload))if(value&&name!=='topic')await p.locator('[name='+name+']').fill(value)
 await p.route('**/api/enquiries',route=>route.fulfill({status:503,json:{error:'Unavailable'}}),{times:1})
 await p.locator('form [type=submit]').click()
 await p.waitForSelector('output[data-state=error]')
 assert.equal(await p.locator('textarea').inputValue(),payload.details)
 await p.locator('form [type=submit]').click()
 await p.waitForSelector('output[data-state=success]')
 assert.equal(await p.locator('textarea').inputValue(),'')
 await p.goto(base+'/admin/')
 await p.waitForURL('**/admin/login/')
 await audit('login')
 await p.fill('[name=key]',readFileSync('.wrangler/local.key','utf8'))
 await p.locator('form button').click()
 await p.waitForURL(base+'/admin/')
 const cookie=(await ctx.cookies()).find(c=>c.name.includes('inbox'))
 assert.ok(cookie?.httpOnly && cookie.sameSite==='Strict')
 assert.equal((await post('admin/search',{q:needle},{...headers,Origin:'https://example.invalid'})).status(),403)
 await p.fill('[type=search]',needle)
 await p.getByText(needle,{exact:true}).first().click()
 await p.getByText(payload.details,{exact:true}).waitFor()
 assert.equal(await p.locator('#detail strong').filter({hasText:'Plain text'}).count(),0)
 await p.locator('#status').selectOption('resolved')
 await p.waitForFunction(()=>document.querySelector('#list')?.textContent.includes('Resolved'))
 await p.reload()
 const result=await post('admin/search',{q:needle,status:'resolved'})
 assert.match(result.headers()['cache-control'],/no-store/)
 const rows=(await result.json()).rows
 assert.equal(rows.length,1)
 assert.equal(rows[0].name,needle)
 assert.equal(rows[0].is_read,1)
 await p.getByText(needle,{exact:true}).first().click()
 await p.getByText(payload.details,{exact:true}).waitFor()
 await audit('inbox')
 await p.setViewportSize({width:360,height:800})
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await audit('inbox-small')
 await p.locator('#unread').click()
 await p.waitForFunction(()=>document.querySelector('#list .unread'))
 assert.equal((await post('admin/delete',{id:rows[0].id})).status(),200)
 assert.equal((await post('admin/detail',{id:rows[0].id})).status(),404)
 await p.locator('#logout').click()
 await p.waitForURL('**/admin/login/')
 assert.equal((await post('admin/search',{}, {...headers,Cookie:cookie.name+'='+cookie.value})).status(),401)
 const signIn=await post('admin/login',{key:readFileSync('.wrangler/local.key','utf8')})
 assert.equal(signIn.status(),200)
 const newCookie=(await ctx.cookies()).find(c=>c.name.includes('inbox'))
 const digest=createHash('sha256').update(newCookie.value).digest('hex')
 localSQL("UPDATE sessions SET expires=0 WHERE digest='"+digest+"'")
 assert.equal((await post('admin/search')).status(),401)
 for(let i=0;i<7;i++)await post('enquiries',{...payload,website:'bot'})
 assert.equal((await post('enquiries',{...payload,website:'bot'})).status(),429)
 localSQL('DELETE FROM limits')
 console.log('Session expiry and rate limit checked')
 assert.deepEqual(errors,[])
 console.log('Synthetic enquiry saved, read, searched, updated, verified after reload and deleted. Access, errors, CSRF, revocation and accessibility checked.')
}finally{await browser.close()}
