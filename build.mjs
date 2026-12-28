import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const services=[
 ['website-development','Website Development','panels-top-left','Responsive sites and web apps','Give visitors a clear path from the first page to a booking, purchase or enquiry.','Page structure and UI/UX design','Mobile and desktop development','Search metadata and launch checks','What should a visitor do first? Send an existing site, a few examples or even a rough list of pages.'],
 ['business-systems','Business Systems','blocks','Custom apps and internal tools','Bring orders, records and everyday tasks into an app built around how your business works.','Workflow and interface design','Software and app development','Data imports and reporting','Show us how one order moves through your business today. A blank form or sample spreadsheet is enough.'],
 ['education-systems','Education Systems','graduation-cap','Learning platforms and class tools','Help students find the right teacher and give educators a place to organise their classes.','Teacher and subject discovery','Class listings and timetables','Student and teacher interfaces','Tell us who will use the system, what they need to find and how you currently manage classes.'],
 ['whatsapp-automations','WhatsApp Automations','messages-square','Enquiries, replies and handoffs','Answer common questions on WhatsApp and pass conversations to a person when they need a closer look.','Conversation design','Replies and reminders','AI replies with human review','Share the questions you hear most often, with personal details removed. We can map which replies need a person.'],
 ['photography-coverage','Photography Coverage','camera','Event and brand photography','Plan a shoot with Davin Studios around the people, details and moments you want to remember.','Shot planning','Location photography','Photo selection and editing','Include the date, venue, key moments and where the photographs will appear.'],
 ['videography-coverage','Videography Coverage','video','Events and on-location filming','Capture a performance, an event or the people behind a brand with Davin Studios.','Coverage plan and shot list','On-location video and sound','Highlights and social cuts','Send a schedule, the location and any must-have shots. Mention where the finished film will be shown.'],
 ['film-video-editing','Film / Video Editing','clapperboard','Short films, reels and post-production','Turn raw footage into a finished film, from the first story cut to the final sound mix.','Story and pacing','Colour and sound editing','Captions and platform exports','Describe the footage, target running time and audience. A reference film helps us understand the pace.'],
 ['social-media-marketing','Social Media Marketing','megaphone','Campaigns and content planning','Plan what to share, produce the visuals and shape each post for the people you want to reach.','Audience and channel planning','Campaign visuals and short videos','Publishing calendar and review','Tell us which channels you use, who you want to reach and what you want them to do.']
].map(([id,name,icon,short,desc,...rest])=>({id,name,icon,short,desc,items:rest.slice(0,3),ask:rest[3],url:'/services/'+id+'/'}))
const ventures=[
 ['gurulens','GuruLens','Beta Version','A Sri Lankan education project for discovering teachers, browsing classes and connecting with school communities.'],
 ['frame','FrameAI Studio','Coming Soon','A desktop video editor that brings AI-assisted tools into the editing timeline.'],
 ['devdesk','DevDesk OS','Coming Soon','A Windows workspace for notes, clipboard history, focus sessions and quick commands.'],
 ['blackwire','Blackwire','Venture concept','An early-stage technology venture.'],
 ['helax','Helax AI','Creative AI','Inesh Dev supported coordination for PIXORA 1.0, an AI image competition involving Helax AI.'],
 ['unit-agro','Unith Agro','Venture concept','A project at the concept stage.']
].map(([id,name,kind,desc])=>({id,name,kind,desc,url:'/products/#'+id}))
const email='info@ineshdev.us'
const call='074 236 6672', callLink='tel:+94742366672', whatsapp='076 400 1179', whatsappLink='https://wa.me/94764001179'
const icon=name=>readFileSync('node_modules/lucide-static/icons/'+name+'.svg','utf8').replace(/<!--[\s\S]*?-->/,'').replace('<svg','<svg aria-hidden="true"').replace('stroke-width="2"','stroke-width="1.7"')
const arrow=icon('chevron-right')
const link=(url,label,style='textlink')=>`<a class="${style}" href="${url}">${label}${style==='textlink'?arrow:''}</a>`
const logo=`<a class="brand" href="/" aria-label="Inesh Dev home"><img src="/assets/inesh-dev.webp" width="660" height="120" alt="Inesh Dev"></a>`
// Small editorial symbols for sections. Product identities always come from their own files.
function symbol(key='tiles'){
 const paths={
   tiles:'<rect x="2" y="2" width="9" height="9" rx="3"/><rect x="13" y="13" width="9" height="9" rx="3"/><path fill="var(--ink)" d="M13 2h3a6 6 0 0 1 6 6v3h-3a6 6 0 0 1-6-6zM2 13h3a6 6 0 0 1 6 6v3H8a6 6 0 0 1-6-6z"/>',
   tools:'<path d="M11 2H8A6 6 0 0 0 2 8v8a6 6 0 0 0 6 6h3v-5H9a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2z"/><path fill="var(--ink)" d="M13 2h3a6 6 0 0 1 6 6v8a6 6 0 0 1-6 6h-3v-5h2a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2z"/><circle cx="12" cy="12" r="3"/>',
   steps:'<rect x="2" y="14" width="5.5" height="8" rx="2.5"/><rect x="9.25" y="8" width="5.5" height="14" rx="2.5"/><rect fill="var(--ink)" x="16.5" y="2" width="5.5" height="20" rx="2.5"/>',
   talk:'<path fill="var(--ink)" d="M8 14a8 8 0 1 1 12 6l-1 3-4-2a8 8 0 0 1-7-7Z"/><path d="M2 10a8.5 8.5 0 1 1 8 8l-6 3 1-5a8 8 0 0 1-3-6Z"/><circle cx="8" cy="10" r="1.4" fill="white"/><circle cx="13" cy="10" r="1.4" fill="white"/>'
 }
 return `<svg class="section-symbol" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">${paths[key]}</svg>`
}
const productIcon=v=>`<img class="product-icon" width="36" height="36" src="/assets/${v.id}${v.id==='unit-agro'?'.svg':'.webp'}" alt="">`
const release=v=>`<span class="release ${v.id}">${v.kind}</span>`
const sectionLabel=label=>`<div class="label">${label==='Featured product'?productIcon(ventures[0]):symbol(label==='What we do'?'tools':label==='How we work'?'steps':label==='Contact'?'talk':'tiles')}${label}${label==='Featured product'?release(ventures[0]):''}</div>`
function mark(v) {
 return `<span class="mark ${v.id}">${productIcon(v)}<span>${v.name}</span></span>`
}
const strip=`<section class="strip wrap logo-only" data-show><h2>${symbol()}Our Products &amp; Ventures</h2><div>${[5,3,1,2,4,0].map(i=>`<a href="${ventures[i].url}" aria-label="${ventures[i].name}">${productIcon(ventures[i])}</a>`).join('')}</div></section>`
const promo=v=>`<a class="promo" href="${v.url}"><div class="art ${v.id}">${v.id==='gurulens'?'<img src="/assets/learning-together.svg" alt="">':mark(v)}</div><strong><span class="caption ${v.id}">${productIcon(v)}${v.name}</span>${icon('arrow-up-right')}</strong>${release(v)}</a>`
const serviceGroups=()=>['Development','Media & marketing'].map((label,i)=>`<div class="group"><span>${label}</span>${services.slice(i*4,i*4+4).map(s=>`<a href="${s.url}">${icon(s.icon)}<span>${s.name}<small>${s.short}</small></span></a>`).join('')}</div>`).join('')
const panels={
 services:`<div class="columns">${serviceGroups()}<div class="group feature"><span>Featured product</span>${promo(ventures[0])}</div></div>`,
 products:`<div class="columns">${ventures.slice(0,3).map(promo).join('')}</div>`
}
function header(current){
 const active=key=>key===current?' aria-current="page"':''
 const menu=(key,label)=>`<div class="dropdown"><button class="trigger" aria-expanded="false" aria-controls="panel-${key}"${active(key)}>${label}${icon('chevron-down')}</button>
 <div class="panel" id="panel-${key}" inert><div class="wide">${panels[key]}<div class="links">${key==='services'?link('/services/','All services')+link('/about/#approach','How we work'):link('/products/','All products &amp; ventures')+link('/products/#gurulens','Try the GuruLens demo')}${link('/contact/','Contact us')}</div></div></div></div>`
 return `<a class="skip" href="#main">Skip to content</a><div class="shade"></div><header><div class="bar wide">${logo}
 <nav aria-label="Main"><a href="/"${active('home')}>Home</a><a href="/about/"${active('about')}>About</a>${menu('services','Services')}${menu('products','Products &amp; Ventures')}</nav>
 <a href="/contact/" class="button talk"${active('contact')}>Let’s talk ${icon('send')}</a>
 <button class="burger" aria-expanded="false" aria-label="Open menu" aria-controls="mobile"><i></i><i></i></button></div></header>
 <dialog id="mobile" aria-label="Site navigation"><div class="mobhead">${logo}<button class="back" hidden>${icon('chevron-left')} Menu</button><button aria-label="Close menu" class="close">${icon('x')}</button></div>
 <div class="mobbody"><div id="rootmenu"><nav aria-label="Mobile"><a href="/"${active('home')}>Home</a><a href="/about/"${active('about')}>About</a><button data-go="services"${active('services')}>Services ${arrow}</button><button data-go="products"${active('products')}>Products &amp; Ventures ${arrow}</button></nav>
 <div class="between">Featured work ${link('/products/','View all')}</div><div class="rail">${ventures.slice(0,3).map(promo).join('')}</div></div>
 <div id="mob-services" hidden><h2>Services</h2>${link('/services/','All services')}${serviceGroups()}</div>
 <div id="mob-products" hidden><h2>Products &amp; Ventures</h2>${link('/products/','View all')}${ventures.map(v=>`<a class="mobitem" href="${v.url}">${mark(v)}${arrow}</a>`).join('')}</div></div>
 <div class="mobfoot">${link('/contact/','Let’s talk','button')}<small>Sri Lanka · ${email}</small></div></dialog>`
}
const hub=[640,217]
const map=`<div class="map" style="--hub-x:${hub[0]/880*100}%;--hub-y:${hub[1]/390*100}%" aria-hidden="true"><img fetchpriority="high" width="880" height="390" src="/assets/land.webp" alt=""><svg viewBox="0 0 880 390" aria-hidden="true">
${[[136,139,372,-32],[255,132,426,31],[440,107,544,35],[577,172,607,143],[787,144,710,81],[697,232,673,199],[817,319,767,185]].map(([x,y,a,b],i)=>`<g style="--delay:${i*140}ms"><path d="M${hub.join(' ')} Q${a} ${b} ${x} ${y}" pathLength="100"/><path class="beam" d="M${hub.join(' ')} Q${a} ${b} ${x} ${y}" pathLength="100"/><circle cx="${x}" cy="${y}" r="3"/></g>`).join('')}
</svg><span class="origin"><i></i>Sri Lanka</span></div>`
const hero=`<section class="hero"><div class="place"><img class="lion" src="/assets/lion.svg" width="27" height="20" alt=""> Independent studio in Sri Lanka</div>
<h1>We build <em>websites and apps.</em> <span>We tell stories through film.</span></h1>
<p>Inesh Dev brings software development, photography and video production together for businesses, educators and creators.</p>
<div class="actions">${link('/contact/','Start a project','button')}${link('#work','Explore our work')}</div>${map}</section>`
const intro=(label,title,desc,extra='')=>`<section class="intro wrap">${sectionLabel(label)}<h1>${title}</h1><p>${desc}</p>${extra}</section>`
const split=(label,title,desc,extra='')=>`<div class="split" data-show><div>${sectionLabel(label)}<h2>${title}</h2></div><div><p>${desc}</p>${extra}</div></div>`
const grid=()=>`<section class="soft block" id="services"><div class="wrap">${split('What we do','Development and creative services.','Start with a website, a tool for your business or a shoot with Davin Studios. Choose a service to see what’s involved.',link('/services/','All services'))}
<div class="grid">${services.map(s=>`<a href="${s.url}" data-show class="service">${icon(s.icon)}<h3>${s.name}</h3><p>${s.desc}</p><ul>${s.items.map(x=>`<li>${x}</li>`).join('')}</ul><span class="textlink">View service ${arrow}</span></a>`).join('')}</div></div></section>`
const demo=`<section class="dark block" id="gurulens"><div class="wrap">
${split('Featured product','GuruLens connects students with teachers.','Finding a class in Sri Lanka starts with a few practical questions. What do you want to learn? Where can you study? GuruLens brings teacher discovery and class browsing together.',link('/services/education-systems/','About education systems'))}
<div class="demo" data-show><div class="demobar">${mark(ventures[0])}<small>Interactive demo · Sample data</small></div>
<div class="scene" id="welcome"><div><strong>Learning <em>together.</em></strong><p>Find a teacher or explore classes in your subject.</p><div class="choices"><button class="button" data-view="teachers">Explore teachers</button><button class="chip" data-view="classes">Browse classes</button></div></div><img loading="lazy" src="/assets/learning-together.svg" width="620" height="200" alt=""></div>
<div class="scene" id="search" hidden><div><button class="return" data-view="welcome">${icon('arrow-left')} Back</button><h3 tabindex="-1">Explore teachers</h3>
<label>Subject<select id="subject"><option>Mathematics</option><option>English</option><option>Science</option></select></label>
<label>District<select id="district"><option>Colombo</option><option>Kandy</option><option>Galle</option></select></label></div>
<div class="sample" aria-live="polite"><small>Example only</small><strong></strong><p></p><button class="return" data-view="classes">Browse classes ${arrow}</button></div></div>
<div class="demofoot">${['Home','Teachers','Classes'].map((label,i)=>`<button data-view="${['welcome','teachers','classes'][i]}" aria-pressed="${i===0}">${icon(['house','graduation-cap','book-open'][i])}${label}</button>`).join('')}</div></div>
<div class="features" data-show>${[['search','Discover teachers','Narrow the search by subject and district.'],['calendar-days','Explore classes','Compare the topic, location and class format.'],['users','School community','Follow updates from teachers and schools.']].map(([ic,title,text])=>`<div>${icon(ic)}<h3>${title}</h3><p>${text}</p></div>`).join('')}</div>
</div></section>`
const examples=[
 [2,'Education','Help families find a class near home.','book-open','Mathematics','Grade 10','Kandy · In person'],
 [3,'Customer service','Handle common questions on WhatsApp.','message-circle','When are you open?','Monday to Friday','9 am to 5 pm'],
 [1,'Retail','Follow an order from receipt to pickup.','package','Order received','Packed','Ready for pickup'],
 [6,'Film','Turn a day of footage into a short film.','clapperboard','Rough cut','Colour grade','Final mix'],
 [7,'Social media','Plan a week of posts around one launch.','calendar','Monday · Teaser','Wednesday · Reveal','Friday · Recap'],
 [4,'Events','Make a shot list for the moments that matter.','camera','Opening remarks','On stage','Group portrait']
]
const gallery=`<section class="soft block" aria-label="Project examples"><div class="wrap" data-show>${sectionLabel('Project examples')}<h2>What could we make for you?</h2></div>
<div class="carousel">${examples.map(([n,tag,title,ic,...lines])=>`<a class="use" href="${services[n].url}"><span>${tag}${icon('arrow-up-right')}</span><h3>${title}</h3><div class="mini">${icon(ic)}${lines.map(l=>`<div>${l}</div>`).join('')}</div></a>`).join('')}</div>
<div class="wrap controls"><button aria-label="Previous example" disabled>${icon('chevron-left')}</button><button aria-label="Next example">${arrow}</button></div></section>`
const processSection=`<section class="wrap block" id="approach">${sectionLabel('How we work')}<h2 data-show>From the first conversation to the final handover.</h2>
<div class="steps">${[['Brief','Tell us who the work is for, what needs to change and when you need it.'],['Plan','We agree on a scope and a timeline, then sketch the screens or plan the shots.'],['Review','Try a working build or watch a first cut. Your feedback shapes the next version.'],['Handover','We check the details with you and prepare the site, software or final files for use.']].map(([title,desc],i)=>`<div style="--lag:${i*80}ms" data-show><span>0${i+1}</span><h3>${title}</h3><p>${desc}</p></div>`).join('')}</div></section>`
const about=`<section class="founder block" aria-labelledby="founder-title"><div class="wrap founder-wrap" data-show><figure class="founder-portrait"><img src="/assets/inesh-davin-founder.webp" width="960" height="960" alt="Inesh Davin holding a Sony camera" loading="lazy"><figcaption><img src="/assets/inesh-dev.webp" width="660" height="120" alt="Inesh Dev"></figcaption></figure><div class="founder-copy"><div class="founder-tag"><span></span> Meet the founder</div><h2 id="founder-title">Inesh Davin<span>Founder &amp; CEO</span></h2><p class="founder-lead">Building digital experiences. Telling stories through film.</p><p>Inesh Davin leads Inesh Dev, bringing together software development, design and creative production. His work spans websites, business and education systems, and visual storytelling through Davin Studios. He is also the founder and developer of GuruLens, an education-focused platform built to connect students and teachers.</p><a class="textlink" href="/products/#gurulens">Explore GuruLens <span aria-hidden="true">↗</span></a></div></div></section><section class="soft block"><div class="wrap story">${split('The studio','The work behind Inesh Dev.','Inesh Davin builds tools for everyday tasks, from finding a teacher to organising notes. Through Davin Studios, he also photographs events, shoots video and edits films.')}
<article data-show><h3>Building for education</h3><p>GuruLens grew around a specific problem for families in Sri Lanka. When you’re looking for a teacher, a subject alone is rarely enough. You also need to know where the class is held and whether the format works for you.</p>${link('/products/#gurulens','Explore GuruLens')}</article>
<article data-show><div><img class="davin" width="130" height="44" src="/assets/davin.webp" alt="Davin Studios"><h3>Behind the camera</h3></div><p>Davin Studios is the name behind the photography, videography and editing work. That interest in making films also carries into FrameAI Studio, a desktop video editor coming soon.</p>${link('/services/videography-coverage/','Explore video coverage')}</article></div></section>`
const catalogue=`<section class="wrap block">${sectionLabel('Products &amp; ventures')}<h2>More from Inesh Dev.</h2><div class="catalogue">${ventures.slice(1).map(v=>`<article data-show id="${v.id}"><h3>${mark(v)}</h3><div>${v.kind==='Coming Soon'?release(v):`<strong>${v.kind}</strong>`}<p>${v.desc}</p></div>${link('/contact/?topic='+v.id,'Enquire')}</article>`).join('')}</div></section>`
const cta=`<section class="soft block center"><div class="wrap" data-show><h2>What do you have in mind?</h2><p>A rough idea is enough. Tell us what you want to make and who it’s for.</p><div class="actions">${link('/contact/','Start a project','button')}${link('/about/','About Inesh Dev')}</div></div></section>`
const footGroup=(name,entries)=>`<details open><summary>${name}${icon('chevron-down')}</summary>${entries.map(e=>`<a href="${e.url}">${e.name}</a>`).join('')}</details>`
const footer=`<footer class="dark"><div class="wrap"><div class="footgrid"><div>${logo}<p>Software and media production<br>from Sri Lanka.</p><a href="mailto:${email}">${email}</a><div class="footcontacts"><a href="${callLink}">Call ${call}</a><a href="${whatsappLink}" target="_blank" rel="noopener noreferrer">WhatsApp ${whatsapp}</a></div></div>
 ${footGroup('Development',services.slice(0,4))}${footGroup('Media & marketing',services.slice(4))}${footGroup('Products & ventures',ventures)}
${footGroup('Studio',[{name:'About',url:'/about/'},{name:'All services',url:'/services/'},{name:'How we work',url:'/about/#approach'},{name:'Contact',url:'/contact/'}])}</div>
<div class="end"><span>© ${new Date().getFullYear()} Inesh Dev</span><a href="#top">Back to top ↑</a><button class="motion-setting" id="motion-setting" type="button" aria-pressed="false">Reduce map motion</button><span>Sri Lanka · <time></time></span></div></div></footer>`
const contact=intro('Contact','Let’s talk about your project.','Call, WhatsApp or email Inesh Dev directly, or prepare a short brief below.',`<div class="actions contact-actions"><a class="button" href="${whatsappLink}" target="_blank" rel="noopener noreferrer">${icon('message-circle')} WhatsApp ${whatsapp}</a><a class="chip" href="${callLink}">${icon('phone')} Call ${call}</a><a class="textlink" href="mailto:${email}">${email}</a><button class="chip copy">${icon('copy')} Copy email</button></div>`)+`<section class="block soft"><div class="wrap brief"><div><h2>Project brief</h2><p>Choose a topic and add a few details. This opens a draft in your email app for you to review and send.</p><p>Prefer webmail? Copy the brief and email it to <a href="mailto:${email}">${email}</a>.</p></div>
<form><label>Your name<input required name="name" autocomplete="name" maxlength="85"></label><label>What’s it about?<select name="topic"><option value="">General enquiry</option>${[...services,...ventures].map(item=>`<option value="${item.id}">${item.name}</option>`).join('')}</select></label>
<label>Project details<textarea required maxlength="900" rows="5" name="details" placeholder="Your idea, audience and timing"></textarea></label><div class="choices"><button class="button">Open email draft ${icon('arrow-up-right')}</button><button class="chip" type="button" id="copybrief">Copy brief</button></div><output aria-live="polite"></output></form></div></section>`
const benefits=[
 ['smartphone','Mobile-first design','Layouts for phones and desktops'],
 ['workflow','Custom workflows','Tools that fit your daily tasks'],
 ['aperture','Photo and film','From the shoot to the edit'],
 ['messages-square','Your feedback','Review the work before handover']
]
const serviceSets=[
 ['Web & software',[0,1,2]],
 ['Automation & marketing',[3,7]],
 ['Photography & film',[4,5,6]]
]
const stages=[
 ['Brief','Tell us who you want to reach, what you need and when you need it.'],
 ['Planning','Agree on the scope and timing, then map the screens or prepare a shot list.'],
 ['Production','We build the first working version or capture the images and footage.'],
 ['Review','Try the build or watch the first cut. We use your feedback to refine the details.'],
 ['Handover','Check the finished work with us and receive the site, software or media files.']
]
const servicePage=`<div class="directory">
<section class="service-hero"><div class="wash" aria-hidden="true"></div>
<div class="eyebrow">${symbol('tools')} Our services</div>
<h1>What can we help you <em>make?</em></h1>
<p>Explore development, marketing and media services. Select a service for details and what to include in your brief.</p></section>
<section class="perks breadth" aria-label="Service highlights">${benefits.map(([ic,title,desc],i)=>`<div data-show style="--lag:${i*75}ms"><span class="tileicon">${icon(ic)}</span><h2>${title}</h2><p>${desc}</p></div>`).join('')}</section>
<section class="breadth directory-list" id="services">
<div data-show><div class="eyebrow">${symbol('tiles')} What we do</div>
<h2><em>Development</em> and creative services.</h2>
<p>Choose a service to see what’s involved, from a custom app to a shoot with Davin Studios.</p></div>
${serviceSets.map(([name,ids])=>`<section class="service-group"><h3 data-show>${name}</h3>
<div class="tiles">${ids.map((index,i)=>{const s=services[index];return `<a class="tile" data-show href="${s.url}" style="--lag:${i*70}ms"><span class="tileicon">${icon(s.icon)}</span><h4>${s.name}</h4><p>${s.short}</p><span class="read">View service ${icon('arrow-right')}</span></a>`}).join('')}</div></section>`).join('')}</section>
<section class="breadth workflow" id="approach"><div data-show><div class="eyebrow">${symbol('steps')} How we work</div><h2>From brief to <em>handover.</em></h2><p>See how a project takes shape and where your feedback comes in.</p></div>
<ol class="timeline" data-show>${stages.map(([title,desc],i)=>`<li style="--order:${i}"><span>0${i+1}</span><h3>${title}</h3><p>${desc}</p></li>`).join('')}</ol>
</section>
<section class="wrap connect"><div data-show><div class="eyebrow">${symbol('talk')} Contact Inesh Dev</div><h2><em>What do you</em> have in mind?</h2>
<div class="choices">${link('/contact/',icon('message-circle')+' Start a project','button')}${link('/about/','About Inesh Dev')}</div></div>${map}</section></div>`

const pages=[
 ['/','home','Inesh Dev | Web Development, Software & Media in Sri Lanka','Explore web development, business and education systems, WhatsApp automation, photography, video and social media marketing from Inesh Dev in Sri Lanka.',hero+strip+grid()+'<div id="work">'+demo+'</div>'+gallery+processSection+cta],
 ['/about/','about','About Inesh Dev | Inesh Davin & Davin Studios','Meet Inesh Davin and learn how software, education projects and media production come together at Inesh Dev.',intro('About Inesh Dev','Software and storytelling, under one roof.','An independent technology and creative studio led by Inesh Davin in Sri Lanka.')+about+processSection+cta],
 ['/services/','services','Development & Media Services | Inesh Dev','Explore website development, business systems, education tools, WhatsApp automation, marketing and Davin Studios photography, video and editing.',servicePage],
 ['/products/','products','Products & Ventures | GuruLens and more by Inesh Dev','Try the GuruLens education demo and explore upcoming releases, including FrameAI Studio and DevDesk OS.',intro('Products &amp; Ventures','What we’re building.','Explore our education, creative and productivity projects, from early concepts to interactive previews.')+demo+catalogue+cta],
 ['/contact/','contact','Contact Inesh Dev | Discuss a Project','Contact Inesh Dev at info@ineshdev.us to discuss a software, website, education, marketing or media project.',contact],
 ...services.map(s=>[s.url,'services',s.name+' | Inesh Dev',s.desc,intro(link('/services/','Services'),s.name,s.desc,`<div class="actions">${link('/contact/?topic='+s.id,'Discuss this service','button')}${s.id==='education-systems'?link('/products/#gurulens','Try GuruLens'):link('/services/','All services')}</div>`)+`<section class="soft block"><div class="wrap split" data-show><div>${sectionLabel('Project scope')}<h2>What’s involved</h2><ul class="scope">${s.items.map(l=>`<li>${icon('check')}${l}</li>`).join('')}</ul></div><div><h3>Where to start</h3><p>${s.ask}</p>${link('/contact/?topic='+s.id,'Prepare a brief')}</div></div></section>`+processSection+cta]),
 ['/404.html','','Page not found | Inesh Dev','This page could not be found.',intro('404','Page not found.','The address may have changed.',`<div class="actions">${link('/','Return home','button')}</div>`)]
]
// Decide before first paint. The CSS intro finishes independently of scripts, images and fonts.
const entry=`<script>
{
  const nav=performance.getEntriesByType('navigation')[0]?.type
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const internal=document.referrer.startsWith(location.origin+'/')
  if(!motion.matches && !location.hash && (nav==='reload'||(!internal && nav!=='back_forward'))){
    const root=document.documentElement
    const events=new AbortController()
    function finish(){
      root.classList.remove('entering')
      events.abort()
    }
    for(const event of ['pointerdown','keydown','scroll','pagehide']){
      addEventListener(event,finish,{passive:true,signal:events.signal})
    }
    motion.addEventListener('change',finish,{signal:events.signal})
    document.addEventListener('animationend',event=>{
      if(event.animationName==='headline-glint')finish()
    },{signal:events.signal})
    root.classList.add('entering')
  }
}
</script>`
const base='https://ineshdev.us'
for (const [path,key,title,desc,body] of pages){
 const url=base+path
 const html=`<!doctype html>
<html lang="en" id="top"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title.replaceAll('&','&amp;')}</title><meta name="description" content="${desc}">
${key?`<link rel="canonical" href="${url}">`:'<meta name="robots" content="noindex">'}
<meta property="og:title" content="${title}"><meta property="og:type" content="website"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${base}/assets/social.png"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/dm.woff2" as="font" type="font/woff2" crossorigin>
${key==='home'?entry:''}<link rel="icon" href="/assets/favicon.png"><link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Organization',name:'Inesh Dev',url:base+'/',email,logo:base+'/assets/inesh-dev.webp'})}</script><script defer src="/app.js"></script>
</head><body>${key==='home'?'<div class="boot-splash" aria-hidden="true"><div class="boot-inner"><img src="/assets/inesh-dev.webp" width="660" height="120" alt=""><span class="boot-track"><i></i></span></div></div>':''}${header(key)}<main id="main">${body}</main>${footer}</body></html>`
 if(key)mkdirSync('site'+path,{recursive:true})
 writeFileSync('site'+path+(key?'index.html':''),html)
}
writeFileSync('site/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter(p=>p[1]).map(([path])=>'<url><loc>'+base+path+'</loc></url>').join('')}</urlset>`)
writeFileSync('site/robots.txt','User-agent: *\nAllow: /\nSitemap: '+base+'/sitemap.xml\n')
