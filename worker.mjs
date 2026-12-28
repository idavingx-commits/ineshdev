import topics from './topics.json'
import {loginPage,inboxPage} from './admin.mjs'

const privateHeaders={
  'Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow',
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; style-src 'self'; font-src 'self'; script-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"
}
const reply=(value,status=200,headers={})=>Response.json(value,{status,headers:{...privateHeaders,...headers}})
const issue=(status,error)=>reply({error},status)
const redirect=location=>new Response(null,{status:303,headers:{...privateHeaders,Location:location}})
const page=html=>new Response(html,{headers:{...privateHeaders,'Content-Type':'text/html; charset=utf-8'}})
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
const digest=async text=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))))
const states=['new','active','resolved']

async function jsonBody(request){
  const max=12288
  if(Number(request.headers.get('content-length'))>max)throw issue(413,'Please shorten your message.')
  const reader=request.body?.getReader()
  if(!reader)throw issue(400,'Missing request.')
  const buffer=new Uint8Array(max)
  let used=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    if(used+value.length>max){
      await reader.cancel()
      throw issue(413,'Please shorten your message.')
    }
    buffer.set(value,used)
    used+=value.length
  }
  try{
    const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,used)))
    if(data && typeof data==='object' && !Array.isArray(data))return data
  }catch{}
  throw issue(400,'Invalid request.')
}
function field(value,max,required=true,multiline=false){
  if(value===undefined&&!required)return ''
  if(typeof value!=='string'||value.length>max||(required&&!value.trim())||
     /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(value)||
     (!multiline&&/[\n\r\t]/.test(value)))throw issue(400,'Please check your details and try again.')
  return value.trim()
}
async function throttle(db,ip,pepper,kind,limit,now){
  const window=Math.floor(now/600)
  const bucket=await digest(`${pepper}:${kind}:${window}:${ip}`)
  const hit=await db.prepare(`INSERT INTO limits(bucket,expires,hits) VALUES(?,?,1)
    ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits`)
    .bind(bucket,(window+1)*600,limit).first()
  if(!hit)throw issue(429,'Too many attempts. Please try again in ten minutes.')
  if(hit.hits===1)await db.prepare('DELETE FROM limits WHERE expires<=?').bind(now).run()
}
async function submit(db,data,now){
  const name=field(data.name,85),email=field(data.email,254)
  const phone=field(data.phone,35,false),details=field(data.details,2000,true,true)
  const topic=field(data.topic,50)
  if(data.website||!Object.hasOwn(topics,topic)||details.length<10||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||
    (phone&&(!/^[0-9+(). \-]{6,35}$/.test(phone)||phone.replace(/\D/g,'').length<6)))return issue(400,'Check your email, phone number, topic and message.')
  const id=crypto.randomUUID()
  await db.prepare('INSERT INTO enquiries(id,created,name,email,phone,topic,details) VALUES(?,?,?,?,?,?,?)')
    .bind(id,now,name,email,phone,topic,details).run()
  return reply({id},201)
}
async function admin(db,action,data){
  if(action==='search'){
    const q=field(data.q,100,false).toLowerCase()
    const filter=data.status||'all'
    const offset=data.offset??0
    if(![...states,'all','unread'].includes(filter)||!Number.isSafeInteger(offset)||offset<0)return issue(400,'Invalid filter.')
    const parts=[],args=[]
    if(filter==='unread')parts.push('is_read=0')
    else if(filter!=='all'){parts.push('status=?');args.push(filter)}
    if(q){
      parts.push("instr(lower(name||' '||email||' '||replace(topic,'-',' ')||' '||details),?)>0")
      args.push(q)
    }
    const where=parts.length?' WHERE '+parts.join(' AND '):''
    const {results}=await db.prepare('SELECT id,created,name,topic,status,is_read FROM enquiries'+where+' ORDER BY created DESC,id DESC LIMIT 26 OFFSET ?').bind(...args,offset).all()
    return reply({rows:results.slice(0,25).map(r=>({...r,topic:topics[r.topic]})),more:results.length>25})
  }
  if(!['detail','update','delete'].includes(action))return issue(404,'Unknown action.')
  const id=field(data.id,36)
  if(!/^[0-9a-f-]{36}$/.test(id))return issue(400,'Invalid selection.')
  if(action==='delete'){
    const row=await db.prepare('DELETE FROM enquiries WHERE id=? RETURNING id').bind(id).first()
    return row?reply({deleted:true}):issue(404,'Enquiry not found.')
  }
  let row
  if(action==='detail')row=await db.prepare('UPDATE enquiries SET is_read=1 WHERE id=? RETURNING *').bind(id).first()
  else if(states.includes(data.status))row=await db.prepare('UPDATE enquiries SET status=? WHERE id=? RETURNING *').bind(data.status,id).first()
  else if(data.unread===true)row=await db.prepare('UPDATE enquiries SET is_read=0 WHERE id=? RETURNING *').bind(id).first()
  else return issue(400,'Invalid update.')
  return row?reply({...row,topic:topics[row.topic]}):issue(404,'Enquiry not found.')
}

async function handle(request,env){
  const {origin,pathname}=new URL(request.url)
  const local=/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)
  const form=pathname==='/api/enquiries'
  if(!local&&origin!=='https://ineshdev.us'&&!(form&&origin==='https://www.ineshdev.us'))return issue(403,'Use ineshdev.us.')
  const db=env.DB
  const now=Math.floor(Date.now()/1000)
  const cookie=local?'inbox':'__Host-inbox'
  const attributes='; Path=/; HttpOnly; SameSite=Strict'+(local?'':'; Secure')
  async function session(){
    const token=(request.headers.get('Cookie')||'').split(/;\s*/).find(v=>v.startsWith(cookie+'='))?.slice(cookie.length+1)
    if(!token||!/^[0-9a-f]{64}$/.test(token))return null
    const hash=await digest(token)
    return await db.prepare('SELECT digest FROM sessions WHERE digest=? AND expires>?').bind(hash,now).first()?hash:null
  }
  if(!pathname.startsWith('/api/')){
    if(!['GET','HEAD'].includes(request.method))return issue(405,'Method not allowed.')
    const signed=await session()
    if(pathname==='/admin/login/')return signed?redirect('/admin/'):page(loginPage)
    if(!signed)return redirect('/admin/login/')
    return pathname==='/admin/'?page(inboxPage):redirect('/admin/')
  }
  if(request.method!=='POST')return issue(405,'Method not allowed.')
  if(request.headers.get('Origin')!==origin)return issue(403,'Invalid request origin.')
  if(request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return issue(415,'JSON required.')
  const login=pathname==='/api/admin/login'
  if(form||login){
    const data=await jsonBody(request)
    const owner=await db.prepare('SELECT verifier FROM owner WHERE id=1').first()
    if(!owner)return issue(503,'The inbox is unavailable. Please contact us directly.')
    const ip=request.headers.get('CF-Connecting-IP')||'local'
    if(form){
      await throttle(db,ip,owner.verifier,'submit',12,now)
      return submit(db,data,now)
    }
    await throttle(db,ip,owner.verifier,'login',8,now)
    // The only accepted key is a randomly generated 256-bit credential.
    const key=typeof data.key==='string'&&data.key.length===64?data.key:''
    const hash=await digest(key)
    const encoder=new TextEncoder()
    if(!crypto.subtle.timingSafeEqual(encoder.encode(hash),encoder.encode(owner.verifier)))return issue(401,'Invalid sign-in key.')
    const token=hex(crypto.getRandomValues(new Uint8Array(32)))
    const lifetime=8*60*60
    await db.batch([
      db.prepare('DELETE FROM sessions WHERE expires<=?').bind(now),
      db.prepare('INSERT INTO sessions(digest,expires) VALUES(?,?)').bind(await digest(token),now+lifetime)
    ])
    return reply({ok:true},200,{'Set-Cookie':cookie+'='+token+'; Max-Age='+lifetime+attributes})
  }
  const verified=await session()
  if(!verified)return issue(401,'Sign in to continue.')
  if(pathname==='/api/admin/logout'){
    await db.prepare('DELETE FROM sessions WHERE digest=?').bind(verified).run()
    return reply({ok:true},200,{'Set-Cookie':cookie+'=; Max-Age=0'+attributes})
  }
  if(!pathname.startsWith('/api/admin/'))return issue(404,'Not found.')
  return admin(db,pathname.slice('/api/admin/'.length),await jsonBody(request))
}
export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname
    if(!/^\/(admin(?:\/|$)|api\/)/.test(path))return env.ASSETS.fetch(request)
    try{return await handle(request,env)}
    catch(error){
      return error instanceof Response?error:issue(503,'The inbox is temporarily unavailable. Please try again later.')
    }
  }
}
