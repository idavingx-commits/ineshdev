const $=selector=>document.querySelector(selector)
const announce=message=>$('output').textContent=message
async function api(action,data={}){
 const response=await fetch('/api/admin/'+action,{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),cache:'no-store'
 })
 if(response.status===401&&action!=='login')location.replace('/admin/login/')
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Request failed. Please retry.')
 return result
}
function handle(fn){
 return async e=>{
   e.preventDefault()
   announce('')
   try{await fn(e)}catch(error){announce(error.message)}
 }
}
const form=$('form')
if(form){
 form.onsubmit=handle(async()=>{
   const key=form.elements.key
   const request=api('login',{key:key.value})
   key.value=''
   await request
   location.replace('/admin/')
 })
}else{
 const labels={new:'New',active:'In progress',resolved:'Resolved'}
 const detail=$('#detail')
 const list=$('#list')
 let offset=0,selected,version=0,selection=0,timer
 const date=new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short'})
 function el(tag,text){
   const node=document.createElement(tag)
   if(text!==undefined)node.textContent=text
   return node
 }
 function reset(){
   selection++
   selected=null
   detail.replaceChildren(el('p','Select an enquiry to read the message.'))
 }
 async function load(){
   const stamp=++version
   const data=await api('search',{q:$('input').value,status:$('#filter').value,offset})
   if(stamp!==version)return
   if(offset&&!data.rows.length){offset-=25;return load()}
   list.replaceChildren()
   if(!data.rows.length)list.append(el('p','No matching enquiries.'))
   for(const row of data.rows){
     const item=el('button')
     item.className=row.is_read?'':'unread'
     item.setAttribute('aria-pressed',String(row.id===selected))
     if(!row.is_read)item.append(el('small','Unread'))
     item.append(el('strong',row.name),el('span',row.topic),el('small',date.format(row.created*1000)+' · '+labels[row.status]))
     item.onclick=handle(async()=>{
       const stamp=++selection
       const data=await api('detail',{id:row.id})
       if(stamp!==selection)return
       selected=row.id
       show(data)
       detail.focus()
       await load()
     })
     list.append(item)
   }
   $('#previous').disabled=offset===0
   $('#next').disabled=!data.more
   $('#page').textContent='Page '+(offset/25+1)
 }
 function show(row){
   const id=row.id
   const status=el('select')
   status.id='status'
   for(const [value,name] of Object.entries(labels))status.add(new Option(name,value))
   status.value=row.status
   const label=el('label','Status')
   label.append(status)
   const unread=el('button','Mark unread')
   unread.id='unread'
   const remove=el('button','Delete')
   remove.className='danger'
   const controls=el('div')
   controls.className='controls'
   controls.append(label,unread,remove)
   const message=el('p',row.details)
   message.className='message'
   detail.replaceChildren(el('small',date.format(row.created*1000)),el('h2',row.name),el('div',row.email))
   if(row.phone)detail.append(el('div',row.phone))
   detail.append(el('h3',row.topic),message,controls)
   status.onchange=handle(async()=>{
     status.disabled=true
     try{
       row=await api('update',{id,status:status.value})
       await load()
       announce('Status saved.')
     }finally{status.value=row.status;status.disabled=false}
   })
   unread.onclick=handle(async()=>{
     await api('update',{id,unread:true})
     reset()
     await load()
     announce('Marked unread.')
   })
   remove.onclick=handle(async()=>{
     if(!confirm('Permanently delete this enquiry?'))return
     await api('delete',{id})
     reset()
     await load()
     announce('Enquiry deleted.')
   })
 }
 function refresh(){offset=0;reset();load().catch(e=>announce(e.message))}
 $('input').oninput=()=>{clearTimeout(timer);timer=setTimeout(refresh,250)}
 $('#filter').onchange=refresh
 $('#refresh').onclick=refresh
 $('#previous').onclick=handle(()=>{offset-=25;reset();return load()})
 $('#next').onclick=handle(()=>{offset+=25;reset();return load()})
 $('#logout').onclick=handle(async()=>{
   await api('logout')
   location.replace('/admin/login/')
 })
 addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 addEventListener('pagehide',()=>{list.replaceChildren();reset();$('input').value=''})
 refresh()
}
