const $=s=>document.querySelector(s), main=$('main'), modal=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const user=id=>state.users.find(x=>x.id===id)
const btn=(action,label,id='',cl='')=>`<button type="button" ${action==='menu'||action==='close'?'aria-label="'+t(action==='menu'?'Menu':'Close')+'"':''} class="${cl}" data-a="${action}" data-id="${id}">${label}</button>`
const logo='<strong class="logo"><i>✦</i> Quad</strong>'
const empty=s=>`<article class="muted">${s}</article>`
let state,page='Home',target=0,peer=0,mode='',before=0,query={},authMode='join',busy=false,timer,storyTimer,version=0
const pages=['Home','Friends','Messages','Groups','Events','Notifications','Discover','Saved','Profile','Settings']
const paths=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M3 21V18Q3 14 9 14T15 18V21M9 11A4 4 0 1 1 9.01 11M16 4Q22 8 16 11M18 14Q22 15 22 20','M3 4H21V17H10L4 21V17H3Z M7 9H17M7 13H13','M12 3L22 8 12 13 2 8Z M5 10V17Q12 22 19 17V10M22 8V17','M3 5H21V21H3ZM3 10H21M7 3V7M17 3V7M8 15H11','M4 17H20L18 14V10A6 6 0 0 0 6 10V14ZM10 20Q12 23 14 20','M12 2A10 10 0 1 0 12.01 2M16 8L13 13 8 16 11 11Z','M5 3H19V21L12 16 5 21Z','M12 3A4 4 0 1 0 12.01 3M4 21V19Q4 14 12 14T20 19V21Z','M3 7H7M13 7H21M3 17H12M18 17H21M10 4A3 3 0 1 0 10.01 4M15 14A3 3 0 1 0 15.01 14']
const icons=paths.map(d=>'<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>')
const kinds=['reaction','comment','reply','request','accepted','follow','message','group','event']
const audiences=['public','friends','private']
const me=()=>state.me, pref=()=>state.prefs||{}, person=id=>user(id)||{name:'—'}
const name=id=>esc(person(id).name), date=x=>new Date(x*1000).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'})
const group=id=>state.groups.find(g=>g.id===id), role=g=>state.members.find(x=>x.g===g&&x.u===me())?.role
const member=g=>role(g)&&role(g)!=='invited'
const B=(a,label,id=0,c='')=>btn(a,t(label),id,c)
const photo=(s,c='')=>s?`<img class="${c}" alt="" loading="lazy" src="${esc(s)}">`:''
const avatar=id=>photo(person(id).avatar,'avatar')||`<span class="avatar c${id%4}">${esc(person(id).name.slice(0,1).toUpperCase())}</span>`
const who=id=>btn('Profile',avatar(id)+name(id),id,'person')
const list=(xs,f)=>xs.map(f).join('')||empty(t('Nothing here yet'))
const field=(k,l,val='',type='text',extra='')=>`<label>${t(l)}<input type="${type}" name="${k}" value="${esc(val)}" ${extra}></label>`
const textBox=(v='',l='Text',key='body',max=2000)=>`<label>${t(l)}<textarea name="${key}" maxlength="${max}">${esc(v)}</textarea></label>`
const select=(k,l,opts,val)=>`<label>${t(l)}<select name="${k}">${opts.map(o=>`<option value="${esc(o)}" ${String(o)===String(val)?'selected':''}>${t(o)}</option>`).join('')}</select></label>`
const file=(k,l='Photo',accept='image/jpeg,image/webp,image/png',multi='')=>field(k,l,'','file',`accept="${accept}" ${multi}`)
const hidden=(k,v)=>`<input type="hidden" name="${k}" value="${esc(v)}">`
const form=(a,html,label='Save changes',id=0,c='')=>`<form class="${c}" data-id="${id}" data-action="${a}">${html}<button class="primary">${t(label)}</button></form>`
const pw=(k='pw',l='Password')=>field(k,l,'','password','required minlength="8" maxlength="256"')
const langs=()=>select('lang','Language',['English','Français','العربية'],{fr:'Français',ar:'العربية'}[lang]||'English')
function apply(p){
 lang=p.lang||'en'
 const root=document.documentElement
 root.lang=lang
 root.dir=lang==='ar'?'rtl':'ltr'
 root.dataset.theme=p.theme||'system'
 root.dataset.accent=p.accent||'blue'
 document.title='Quad · '+t(page)
 localStorage.setItem('quad-look',JSON.stringify({lang,theme:p.theme,accent:p.accent}))
}
function warn(s){
 const el=modal.open?$('#notice'):$('#toast')
 el.textContent=t(s)
 clearTimeout(timer)
 timer=setTimeout(()=>el.textContent='',4500)
}
async function call(a,d={}){
 let x
 try{
 const r=await fetch('/'+a,{method:'POST',headers:{'X-Quad':'1','Content-Type':'application/json'},body:JSON.stringify(d)})
 x=await r.json()
 }catch{throw Error('Connection failed')}
 if(x.error)throw Error(strings[x.error]?x.error:'Invalid request')
 return x
}
function auth(){
 const reg=authMode==='join',rec=authMode==='recover'
 main.innerHTML=`<section class="auth"><div class="cover">${logo}<h1>${t('Your campus, in one place.')}</h1></div><article>${langs()}<h2>${t(reg?'Create your account':rec?'Recover account':'Welcome back')}</h2>
 ${form(authMode,(reg?field('name','Full name','','text','required maxlength="40"'):'')+field('email','Email','','email','required')+(rec?field('code','Recovery code'):'')+pw('pw',rec?'New password':'Password'),reg?'Sign up':rec?'Recover account':'Log in')}
 ${B(reg?'login':'join',reg?'Log in':'Sign up')}${rec?B('login','Log in'):B('recover','Forgot password?')}</article></section>`
}
function show(title,html){
 modal.innerHTML=B('close','×',0,'end')+`<h2>${t(title)}</h2><div id="notice" role="alert"></div>`+html
 modal.showModal()
}
function options(){
 const m=person(me()),p=pref()
 const section=(l,h,open=false)=>`<details ${open?'open':''}><summary>${t(l)}</summary>${h}</details>`
 return section('Appearance',select('theme','Theme',['system','light','dark'],p.theme)+select('accent','Accent',['blue','purple','green','orange'],p.accent),true)
 +section('Language and region',langs(),true)
 +section('Profile',form('profile',field('name','Full name',m.name,'text','required maxlength="40"')+textBox(m.bio,'Bio','bio',150)+file('avatar','Profile picture')+file('cover','Cover photo')+['University','Department','Major','Year','Location'].map(k=>field(k.toLowerCase(),k,m[k.toLowerCase()]||'','text','maxlength="100"')).join('')))
 +section('Account',form('password',pw('current','Current password')+pw('pw','New password'),'Change password')+form('code',pw('current','Current password'),'Generate code')+form('erase',pw('current','Current password'),'Delete account'))
 +section('Privacy and security',select('profile','Profile details',audiences,p.profile)+select('posts','Posts',audiences,p.posts)+select('stories','Stories',audiences,p.stories))
 +section('Notifications',form('prefs',kinds.map(k=>`<label><input type="checkbox" name="alerts" value="${k}" ${p.mute?.includes(k)?'':'checked'}> ${t(k)}</label>`).join('')))
 +section('Blocked users',list(state.blocks,x=>esc(x.name)+B('unblock','Unblock',x.id)))
 +section('Active sessions',state.sessions.map(x=>`<p>${t('Expires')} · ${date(x.expires)} ${x.current?t('This device'):B('revoke','Log out',x.id)}</p>`).join('')+B('revoke:all','Log out other sessions'))
 +section('Help and support',`<p>${t('Generate a recovery code in Account before you forget your password. Reports are stored locally for the operator. For help, contact the person running Quad.')}</p>`)
 +B('logout','Log out')
}
const link=(k,u,v)=>state.links.some(r=>r.kind===k&&r.u===u&&r.v===v)
const linked=(k,id,reverse=false)=>state.links.filter(r=>r.kind===k&&(reverse?r.v:r.u)===id).map(r=>reverse?r.u:r.v)
function social(v){
 if(v===me())return B('Settings','Edit')
 if(person(v).demo)return t('Sample')
 return (link('friend',me(),v)?B('remove','Remove friend',v):link('request',v,me())?B('accept','Accept',v,'primary')+B('cancel','Decline',v):link('request',me(),v)?B('cancel','Cancel',v):B('friend','Add friend',v,'primary'))
 +(link('follow',me(),v)?B('unfollow','Unfollow',v):B('follow','Follow',v))+B('chat','Message',v)
}
function profile(){
 const x=user(target)
 if(!x)return empty(t('Nothing here yet'))
 return `<article>${photo(x.cover,'banner')}${who(target)}<p>${esc(x.bio)}</p><small>${[x.university,x.department,x.major,x.year,x.location,x.joined?t('Joined')+' '+date(x.joined):''].filter(Boolean).map(esc).join(' · ')}</small>
 ${social(target)}${target!==me()&&!x.demo?B('block','Block',target)+B('report:user','Report',target):''}
 ${[['Friends',linked('friend',target)],['Followers',linked('follow',target,true)],['Following',linked('follow',target)],['Mutual friends',linked('friend',target).filter(v=>link('friend',me(),v))]].map(([k,xs])=>`<details><summary>${t(k)} · ${xs.length}</summary>${xs.map(who).join('')}</details>`).join('')}
 <details><summary>${t('Photos')}</summary>${feedPosts().flatMap(p=>p.pics).map(s=>photo(s)).join('')}</details></article>`+feed()
}
function students(){
 return [['Received',linked('request',me(),true)],['Sent',linked('request',me())],['Friends',linked('friend',me())],['Students',state.users.filter(x=>!x.demo&&x.id!==me()&&!state.links.some(r=>['friend','request'].includes(r.kind)&&[r.u,r.v].includes(me())&&[r.u,r.v].includes(x.id))).map(x=>x.id)]].map(([k,ids])=>`<h3>${t(k)}</h3>`+list(ids,v=>`<article>${who(v)}${social(v)}</article>`)).join('')
}
const attachment=s=>!s?'':s.startsWith('data:application/pdf;')?`<a href="${esc(s)}" download="Quad.pdf">↓ PDF</a>`:photo(s)
const reactions={Like:'👍',Love:'❤️',Haha:'😂',Wow:'😮',Sad:'😢',Angry:'😡'}
function post(x){
 const likes=state.likes.filter(l=>l.p===x.id),cs=state.comments.filter(c=>c.p===x.id)
 function thread(parent=null,level=0){
 return cs.filter(c=>c.parent===parent).map(c=>`<div class="comment ${level>3?'flat':''}"><b>${name(c.u)}</b><p dir="auto">${esc(c.body)}</p>
 ${B('reply','Reply',c.id)}${c.u===me()?B('editComment','Edit',c.id)+B('deleteComment','Delete',c.id):B('report:comment','Report',c.id)}${thread(c.id,level+1)}</div>`).join('')
 }
 return `<article><header>${who(x.u)}<small>${date(x.t)} ${person(x.u).demo?t('Sample'):''}</small></header>
 ${x.club?btn('groupPage',esc(group(x.club)?.title||t('Groups')),x.club):''}
 <p dir="auto">${esc(x.body)}</p><div class="pics">${x.pics.map(s=>photo(s)).join('')}</div>${attachment(x.doc)}
 ${x.original?B('single','Original post',x.original):''}
 <footer>${Object.keys(reactions).map(k=>btn('react:'+k,`<span title="${t(k)}" aria-label="${t(k)}">${reactions[k]}</span> ${likes.filter(l=>l.kind===k).length||''}`,x.id,likes.some(l=>l.kind===k&&l.u===me())?'active':'')).join('')}</footer>
 ${B('share','Share',x.id)}${B('save',x.saved?'Unsave':'Save',x.id)}
 ${x.u===me()?B('edit','Edit',x.id)+B('pin',x.pinned?'Unpin':'Pin',x.id)+B('delete','Delete',x.id):B('report:post','Report',x.id)}
 <small>${t('Comments')} · ${cs.filter(c=>!c.parent).length} · ${t('Replies')} · ${cs.filter(c=>c.parent).length}</small>
 ${thread()}${form('comment',`<input name="body" required maxlength="2000" placeholder="${t('Write a comment')}">`,'Send',x.id,'row')}</article>`
}
const feedPosts=()=>state.posts.filter(x=>!x.story).sort((a,b)=>page==='Profile'?b.pinned-a.pinned:0)
function feed(){
 const xs=feedPosts()
 return list(xs,post)+(before?B('first','First page'):'')+(state.more&&xs.length?B('next','Next',xs.at(-1).id,'primary'):'')
}
function home(){
 return `<article class="stories">${btn('story','<span class="avatar">+</span>'+t('Your story'))}
 ${state.posts.filter(x=>x.story&&x.t+86400>Date.now()/1000).map(x=>btn('view',avatar(x.u)+name(x.u).split(' ')[0],x.id)).join('')}</article>
 <article class="row">${avatar(me())}${B('post','What’s happening on campus?',0,'prompt')}${B('post','New post',0,'primary')}</article>
 <div class="tabs">${['All posts','Friends','Groups'].map((k,i)=>B('filter:'+['','friends','groups'][i],k,0,mode===['','friends','groups'][i]?'active':'')).join('')}</div>`+feed()
}
const matches=(text,key='search')=>String(text||'').toLowerCase().includes((query[key]||'').toLowerCase())
const search=()=>form('search',field('search','Search',query.search,'search','maxlength="100"')+(page==='Discover'?field('department','Department',query.department)+field('year','Year',query.year)+field('category','Category',query.category):''),'Search',0,'filters')
const groups=()=>list(state.groups.filter(g=>matches(g.title+' '+g.body+' '+g.category)&&matches(g.category,'category')),g=>`<article>${photo(g.pic,'banner')}<small>${esc(g.category)} · ${g.private?t('Private group'):t('public')}</small>${btn('groupPage',esc(g.title),g.id)}<p>${esc(g.body)}</p>${groupButtons(g)}</article>`)
function groupButtons(g){
 return member(g.id)?B('chat','Group chat',-g.id)+(g.u===me()?'':B('leave','Leave',g.id)):!g.private||role(g.id)==='invited'?B('enter','Join',g.id,'primary'):''
}
function invitation(a,id){
 const people=state.users.filter(x=>x.id!==me()&&!x.demo&&(a!=='invite'||!state.members.some(m=>m.g===id&&m.u===x.id)))
 return people.length?form(a,`<select aria-label="${t('Students')}" name="v">${people.map(x=>`<option value="${x.id}">${name(x.id)}</option>`).join('')}</select>`,'Invite',id,'row'):''
}
function club(){
 const g=group(target)
 if(!g)return empty(t('Nothing here yet'))
 return `<article>${photo(g.pic,'banner')}<h2>${esc(g.title)}</h2><p>${esc(g.body)}</p>${groupButtons(g)}
 ${member(target)?invitation('invite',target)+B('post','New post',target,'primary'):''}
 <details><summary>${t('Members')}</summary>${state.members.filter(m=>m.g===target).map(m=>`<div>${who(m.u)}${t(m.role)}
 ${m.u===g.u||m.u===me()?'':role(target)==='admin'&&m.role!=='invited'?form('role',hidden('v',m.u)+select('kind','Members',['member','moderator','admin'],m.role),'Save changes',target)+B('kick','Remove',m.u):role(target)==='moderator'&&m.role==='member'?B('kick','Remove',m.u):''}</div>`).join('')}</details></article>`+feed()
}
function events(){
 return list(state.events.filter(e=>matches(e.title+' '+e.body+' '+e.place)&&(!target||target===e.id)),e=>`<article>${photo(e.pic,'banner')}<small>${date(e.start)} · ${esc(e.place)}</small><h3>${esc(e.title)}</h3><p>${esc(e.body)}</p>
 ${['attending','interested'].map(k=>B('rsvp:'+k,k,e.id,state.attendance.some(r=>r.e===e.id&&r.u===me()&&r.status===k)?'active':'')+state.attendance.filter(r=>r.e===e.id&&r.status===k).map(r=>who(r.u)).join('')).join('')}
 ${B('rsvp:cancel','Cancel',e.id)}${e.u===me()?invitation('inviteEvent',e.id):''}</article>`)
}
const channel=m=>m.club?-m.club:m.u===me()?m.dest:m.u
const unread=m=>m.u!==me()&&!m.seen
const badge=n=>n?`<i class="badge">${n}</i>`:''
const chatName=v=>v<0?esc(group(-v)?.title||'—'):name(v)
function contacts(){
 const ids=[...new Set([...state.messages].reverse().map(channel).concat(state.users.filter(x=>!x.demo&&x.id!==me()).map(x=>x.id),state.groups.filter(g=>member(g.id)).map(g=>-g.id)))]
 return list(ids,v=>btn('chat',(v>0?avatar(v):'◈')+`<span>${chatName(v)}<small>${v>0?t(person(v).online?'Online':'Offline'):t('Group chat')}</small></span>`+badge(state.messages.filter(m=>channel(m)===v&&unread(m)).length),v,'person '+(v===peer?'active':'')))
}
function conversation(){
 const s=$('#find')?.value.toLowerCase()||''
 return state.messages.filter(m=>channel(m)===peer&&m.body.toLowerCase().includes(s)).map(m=>`<div class="bubble ${m.u===me()?'mine':''}">${peer<0?name(m.u):''}<p dir="auto">${esc(m.body)}</p>${attachment(m.attachment)}<small>${date(m.t)} ${m.u===me()?t(m.seen?'Read':'Sent')+B('unsend','Delete',m.id):''}</small></div>`).join('')||empty(t('Nothing here yet'))
}
function chat(){
 return `<div class="chat ${peer?'opened':''}"><article id="contacts">${contacts()}</article><article class="room">${peer?`<header>${B('Messages','Back')}<b>${chatName(peer)}</b></header><input id="find" type="search" placeholder="${t('Search')}"><section id="thread">${conversation()}</section><small id="typing"></small>
 ${form('send',`<input name="body" placeholder="${t('Message')}" maxlength="2000">`+file('attachment','Attachment','image/jpeg,image/png,image/webp,application/pdf'),'Send',peer)}`:empty(t('Messages'))}</article></div>`
}
function notices(){
 return B('seen','Mark all as read')+list(state.alerts,x=>`<article>${btn('jump',name(x.u)+' · '+t(x.kind),x.id,x.seen?'':'active')}<small>${date(x.t)}</small>${x.seen?'':B('seen','Mark as read',x.id)}</article>`)
}
function content(){
 switch(page){
 case 'Home':return home()
 case 'Settings':return options()
 case 'Profile':return profile()
 case 'Saved':return feed()
 case 'Friends':return students()
 case 'Messages':return chat()
 case 'Notifications':return notices()
 case 'Groups':return mode==='group'?club():B('group','Create group',0,'primary')+search()+groups()
 case 'Events':return B('event','Create event',0,'primary')+search()+events()
 case 'Discover':return search()+`<h3>${t('Students')}</h3>`+list(state.users.filter(x=>matches(x.name+' '+(x.university||''))&&matches(x.department,'department')&&matches(x.year,'year')),x=>who(x.id))+`<h3>${t('Groups')}</h3>`+groups()+`<h3>${t('Events')}</h3>`+events()+`<h3>${t('Posts')}</h3>`+feed()
 default:return feed()
 }
}
function nav(){
 return logo+pages.map((k,i)=>btn(k,`<span aria-hidden="true">${icons[i]}</span> ${t(k)} ${badge(k==='Notifications'?state.alerts.filter(x=>!x.seen).length:k==='Messages'?state.messages.filter(unread).length:0)}`,0,page===k?'active':'')).join('')+B('logout','Log out','0','logout')
}
function render(){
 if(state.guest)return auth()
 main.innerHTML=`<div class="layout ${page==='Messages'?'wide':''}"><nav>${nav()}</nav><section class="feed"><header class="heading">${B('menu','☰',0,'menu')}<h2>${t(page)}</h2></header>${content()}</section>
 <aside><article>${who(me())}<small>${esc(person(me()).university||person(me()).bio)}</small></article><article><h3>${t('Campus contacts')}</h3>${contacts()}</article></aside></div>`
 if($('#thread'))$('#thread').scrollTop=$('#thread').scrollHeight
}
function go(k,id=0,m=''){
 page=k;target=k==='Profile'?id||me():id;mode=m||({Profile:'profile',Saved:'saved'}[k]||'')
 peer=0;before=0;query={};window.scrollTo(0,0)
}
async function refresh(){
 version++
 const x=await call('state',{mode,target,id:peer,before,search:page==='Discover'?query.search||'':''})
 state=x
 if(!x.guest){
 if(peer&&(peer>0&&!user(peer)||peer<0&&!member(-peer)))peer=0
 apply(x.prefs)
 if(peer&&x.messages.some(m=>channel(m)===peer&&unread(m))){
 await call('read',{id:peer})
 x.messages.filter(m=>channel(m)===peer&&unread(m)).forEach(m=>m.seen=1)
 }
 }else{modal.close();page='Home';peer=target=0;mode='';query={};before=0}
 render()
}
async function photoData(f){
 if(f.size>15000000)throw Error('Photo too large')
 if(f.type==='application/pdf'){
 if(f.size>1500000)throw Error('Photo too large')
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Invalid file'));r.readAsDataURL(f)})
 }
 const img=await createImageBitmap(f),c=document.createElement('canvas')
 const scale=Math.min(1,1200/Math.max(img.width,img.height))
 c.width=img.width*scale;c.height=img.height*scale
 c.getContext('2d').drawImage(img,0,0,c.width,c.height)
 img.close()
 return c.toDataURL('image/jpeg',.78)
}
async function dataFor(f){
 const raw=new FormData(f),d={}
 for(const [k,v] of raw){
 if(v instanceof File){
 if(!v.size)continue
 if(k==='pics'){
 if(raw.getAll(k).length>4)throw Error('Invalid file')
 ;(d.pics??=[]).push(await photoData(v))
 }else d[k]=await photoData(v)
 }else if(k==='start')d.start=Math.floor(new Date(v).getTime()/1000)
 else if(['v','club','parent'].includes(k))d[k]=Number(v)
 else d[k]=v
 }
 if(f.dataset.action==='prefs')d.mute=kinds.filter(k=>!raw.getAll('alerts').includes(k))
 return d
}
async function act(action,id=0,f=null){
 if(busy)return
 busy=true
 version++
 let [a,kind]=action.split(':')
 const submit=!!f
 try{
 let data=submit?await dataFor(f):{}
 if(kind)data.kind=kind
 const x=state.posts?.find(v=>v.id===id)
 if(!submit){
 if(a==='close')return modal.close()
 if(a==='menu')return show('Menu',nav())
 if(['join','login','recover'].includes(a)){authMode=a;return auth()}
 if(a==='post'||a==='story'||a==='share'){
 const story=a==='story',title=story?'Your story':a==='share'?'Share':'New post'
 return show(title,form(a,textBox()+select('aud','Visibility',audiences,pref()[story?'stories':'posts'])+(a==='share'?'':file('pics',story?'Photo':'Photos', 'image/jpeg,image/png,image/webp',story?'':'multiple'))+(story?t('Visible for 24 hours'):file('doc','Document','application/pdf'))+(a==='post'?hidden('club',id):''),'Share',id))
 }
 if(a==='view'){
 if(!x||x.t+86400<=Date.now()/1000)return await refresh()
 await call('view',{id})
 clearTimeout(storyTimer)
 storyTimer=setTimeout(()=>{modal.close();refresh().catch(()=>warn('Connection failed'))},Math.max(0,(x.t+86400)*1000-Date.now()))
 return show('Stories',who(x.u)+`<section class="story">${photo(x.image)}<p>${esc(x.body)}</p></section>`+(x.u===me()?t('Viewers')+' '+x.views.length+x.views.map(who).join('')+B('delete','Delete',id):''))
 }
 if(a==='edit')return show('Edit',form(a,textBox(x.body)+select('kind','Visibility',audiences,x.aud),'Save changes',id))
 if(a==='reply'||a==='editComment'){
 const c=state.comments.find(v=>v.id===id)
 return show(a==='reply'?'Reply':'Edit',a==='reply'?form('comment',textBox()+hidden('parent',id),'Send',c.p):form(a,textBox(c.body),'Save changes',id))
 }
 if(a==='report')return show('Report',form(action,textBox('','Reason'),'Send',id))
 if(a==='group'||a==='event'){
 const g=a==='group',title=g?'Create group':'Create event'
 return show(title,form(a,field('title','Title','','text','required maxlength="100"')+textBox('','Description')+file('pic','Cover photo')+(g?field('category','Category')+`<label><input type="checkbox" name="kind" value="private"> ${t('Private group')}</label>`:field('place','Location','','text','required')+field('start','Date and time','','datetime-local','required')) ,title))
 }
 }
 if(pages.includes(a))go(a,a==='Profile'?id:0)
 else if(a==='chat'){go('Messages');peer=id}
 else if(a==='groupPage')go('Groups',id,'group')
 else if(a==='single')go('Posts',id,'single')
 else if(a==='filter')go('Home',0,kind)
 else if(a==='next'||a==='first'){before=id;window.scrollTo(0,0)}
 else if(a==='search'){query=data;target=0;before=0}
 else if(a==='jump'){
 const n=state.alerts.find(v=>v.id===id)
 await call('seen',{id})
 if(n.p)go('Posts',n.p,'single')
 else if(n.kind==='message'){go('Messages');peer=n.target}
 else if(n.kind==='group')go('Groups',n.target,'group')
 else if(n.kind==='event')go('Events',n.target)
 else go('Profile',n.u)
 }else{
 if(['erase','delete','deleteComment','block','unsend'].includes(a)&&!confirm(t(a==='erase'?'This permanently deletes your content and groups you own.':'Continue?')))return
 if(a==='kick'){a='role';data={kind:'kick',v:id};id=target}
 if(a==='join')data.lang=lang
 const r=await call(a,{...data,id})
 if(r.code){f.reset();return show('Recovery code',`<p>${t('Save this code offline. It works once.')}</p><code>${esc(r.code)}</code>`)}
 if(['password','logout','erase','recover'].includes(a))authMode='login'
 if(a==='recover'){auth();return warn('Done')}
 if(a==='block')go('Home')
 if(a==='leave'||a==='group')go('Groups')
 if(a==='event')go('Events')
 if(['post','share'].includes(a)&&mode!=='group')go('Home')
 if(['profile','prefs','report','group','event'].includes(a)){modal.close();warn('Done')}
 }
 modal.close()
 await refresh()
 if(a==='send')$('.room input[name=body]')?.focus()
 }catch(e){warn(strings[e.message]?e.message:'Invalid request')}
 finally{busy=false}
}
document.onclick=e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a,+b.dataset.id)}
document.onsubmit=e=>{e.preventDefault();const f=e.target;act(f.dataset.action,+f.dataset.id,f)}
modal.onclose=()=>{clearTimeout(storyTimer);modal.innerHTML=''}
document.onchange=async e=>{
 const el=e.target
 if(el.tagName!=='SELECT'||el.closest('form'))return
 const key=el.name,v=key==='lang'?({'English':'en','Français':'fr','العربية':'ar'})[el.value]:el.value
 try{
 if(state.guest){
 apply({...JSON.parse(localStorage.getItem('quad-look')||'{}'),lang:v})
 auth()
 }else{
 const open=[...document.querySelectorAll('details')].map(s=>s.open)
 await call('prefs',{[key]:v})
 state.prefs[key]=v
 apply(state.prefs)
 if(key==='lang'){
 render()
 document.querySelectorAll('details').forEach((s,i)=>s.open=open[i])
 }
 warn('Done')
 }
 }catch(err){warn(err.message)}
}
let typed=0
document.oninput=e=>{
 if(e.target.id==='find')$('#thread').innerHTML=conversation()
 if(peer&&e.target.name==='body'&&Date.now()-typed>1400){
 typed=Date.now()
 call('typing',{id:peer}).catch(()=>{})
 }
}
let polling=false
async function live(){
 if(!state||state.guest||busy||polling||document.hidden||modal.open)return
 polling=true
 const ticket=version
 try{
 const x=await call('live',{id:peer,revision:state.revision})
 if(ticket!==version||busy)return
 if(x.guest)return await refresh()
 if(x.presence.length!==state.users.length||x.presence.some(([v])=>!user(v))){
 if(!$('input:focus,textarea:focus')&&page!=='Settings'&&![...main.querySelectorAll('input')].some(el=>el.value))await refresh()
 return
 }
 x.presence.forEach(([id,online,typing])=>Object.assign(user(id),{online,typing}))
 if($('#typing'))$('#typing').textContent=state.users.filter(v=>v.typing).map(v=>v.name+' · '+t('Typing…')).join(', ')
 if(!x.messages){
 if($('#contacts')&&!$('#contacts :focus'))$('#contacts').innerHTML=contacts()
 return
 }
 if(['Home','Friends','Saved','Profile','Groups','Events','Posts'].includes(page)&&!$('input:focus,textarea:focus')&&![...main.querySelectorAll('input')].some(el=>el.value)){
 await refresh()
 return
 }
 state.revision=x.revision
 const changed=JSON.stringify(x.messages)!==JSON.stringify(state.messages)
 state.messages=x.messages
 state.alerts=x.alerts
 if(peer&&x.messages.some(m=>channel(m)===peer&&unread(m)))await call('read',{id:peer})
 if(ticket!==version)return
 if(!$('nav :focus'))$('nav').innerHTML=nav()
 if($('#contacts')&&!$('#contacts :focus'))$('#contacts').innerHTML=contacts()
 if(page==='Notifications'&&!$('.feed :focus'))$('.feed').innerHTML=heading()+notices()
 if($('#thread')){
 $('#typing').textContent=state.users.filter(v=>v.typing).map(v=>v.name+' · '+t('Typing…')).join(', ')
 if(changed){const el=$('#thread');el.innerHTML=conversation();el.scrollTop=el.scrollHeight}
 }
 }catch{warn('Connection failed')}finally{polling=false}
}
function heading(){return `<header class="heading">${B('menu','☰',0,'menu')}<h2>${t(page)}</h2></header>`}
apply(JSON.parse(localStorage.getItem('quad-look')||'{}'))
main.innerHTML='<article class="skeleton">'+t('Loading…')+'</article>'
refresh().catch(e=>warn(e.message))
setInterval(live,1800)
setInterval(()=>{if(page==='Home'&&state?.posts?.some(x=>x.story&&x.t+86400<=Date.now()/1000)&&!modal.open&&!busy&&!$('input:focus'))refresh().catch(()=>{})},5000)
