'use strict'
if(location.hostname==='ryujean77.github.io')location.replace('https://v2v.luonel.com/')
else{
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),notice=$('#toast')
const h=(tag,cls,...children)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.append(...children.flat(Infinity).filter(x=>x!==undefined&&x!==null&&x!==false));return el}
const div=(...c)=>h('div','',c),bar=(...c)=>h('div','bar',c),row=(...c)=>h('div','row',c),b=t=>h('b','',t),p=t=>h('p','',t),small=t=>h('small','',t),hd=t=>h('h2','',t),sub=t=>h('h3','',t),note=(...x)=>h('div','note',x),card=(...x)=>h('div','card',x),panel=(...x)=>h('section','panel',x),pill=t=>h('span','pill',t),title=(...x)=>h('h1','',x),pic=(src,cls='')=>Object.assign(h('img',cls),{src,alt:''})
let timer,selectedRoom='',busy=false,page='self',session=null,back=null
function tell(t){(dialog.open?dialog:document.body).append(notice);notice.textContent=t;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',4600)}
const run=fn=>async ev=>{try{await fn(ev)}catch(e){tell(e.message||'다시 시도해 주세요.')}}
function btn(t,fn,cls=''){const el=h('button',cls,t);el.type='button';el.onclick=run(fn);return el}
const primary=(t,f)=>btn(t,f,'primary'),flat=(t,f)=>btn(t,f,'flat')
function close(){if(dialog.open)dialog.close();document.body.append(notice)}
dialog.addEventListener('close',()=>{if(!dialog.open&&dialog.querySelector('input[type=password],input[name=code],input[name=link],.joinCode'))dialog.replaceChildren()})
function modal(t,...c){close();const head=hd(t);head.id='dialog-title';dialog.replaceChildren(h('div','head',head,flat('닫기',close)),...c.flat().filter(Boolean));dialog.showModal();dialog.scrollTop=0}
function field(name,label,val='',opt={}){
 const i=Object.assign(h('input'),{name,autocomplete:'off',value:val,maxLength:40,...opt})
 return h('label','field',label,i)
}
function select(name,label,opts,val){
 const i=h('select','',opts.map(item=>{const [v,t]=Array.isArray(item)?item:[item,item];return new Option(t,v,false,String(v)===String(val))}))
 i.name=name;return h('label','field',label,i)
}
function tick(name,t,required=false,checked=false){
 return h('label','check',Object.assign(h('input'),{type:'checkbox',name,checked,required}),t)
}
const input=el=>el.querySelector('input,select')
function form(children,text,fn){
 const submit=Object.assign(h('button','primary wide',text),{type:'submit'})
 const f=h('form','',children,submit)
 f.onsubmit=run(async e=>{e.preventDefault();if(submit.disabled)return
 const data=Object.fromEntries(new FormData(f));for(const i of f.querySelectorAll('[type=checkbox]'))data[i.name]=i.checked
 submit.textContent='잠시만요…';submit.disabled=true
 try{await fn(data,f)}finally{submit.textContent=text;submit.disabled=false}})
 return f
}
async function api(op,d={}){
 if(selectedRoom&&!['organize','rooms','direct','find','group','preview','key'].includes(op))d={...d,selected:selectedRoom}
 const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json','x-luonel':'1'},body:JSON.stringify({op,...d}),cache:'no-store'})
 const out=await r.json().catch(()=>({error:'연결이 끊겼습니다. 다시 시도하세요.'}))
 if(out.allowance){updateAllowance(out.allowance);delete out.allowance}
 const continuation=r.headers.get('x-search-page')
 if(continuation)Object.defineProperty(out,'continuation',{value:continuation})
 if(r.status===429&&out.quota){
  modal('오늘의 무료 횟수를 다 썼어요',p(out.error),small('한국 시간 0시부터 다시 이용할 수 있어요. QR 모임 참여에는 제한이 없어요.'),bar(primary('확인',close),btn('회원 로그인',()=>signIn()),btn('이용 안내',help)))
  throw Error(out.error)
 }
 if(out.error||!r.ok){
  if(member&&canHost()&&!['direct','find','group'].includes(op))await confirmAccount()
  throw Error(out.error||'요청을 확인하세요.')
 }
 if(['organize','pause','close','leave','clearWaiting','remove','submit'].includes(op)&&typeof BroadcastChannel==='function'){
  const signal=new BroadcastChannel('luonel-room-change')
  signal.postMessage('refresh')
  signal.close()
 }
 return out
}
function show(...c){unmount();unmount=()=>{};close();main.replaceChildren(...c.flat().filter(Boolean));window.scrollTo(0,0);main.focus({preventScroll:true})}
const pages={today:'오늘의 리듬',self:'나의 성향',duo:'두 사람',find:'100점 찾기',group:'여럿 비교',member:'페어 · QR'}
const tabs=()=>{$('nav').replaceChildren(...Object.entries(pages).map(([key,t])=>{const v=btn(t,()=>go(key),key===page?'on':'');v.dataset.short=({today:'리듬',self:'내 성향',duo:'두 사람',find:'100점',group:'여럿',member:'QR'})[key];v.setAttribute('aria-label',t);if(key===page)v.setAttribute('aria-current','page');return v}))}
const empty=()=>({date:'',time:'',calendar:'양력',name:''})
let mine=empty(),other=empty(),roster=[],size=10,split=false,genderMatch=false
const sexLabel=(x,fallback)=>(x.name||fallback)+(x.sex?' ('+x.sex+')':'')
const sample=i=>({date:(1984+i%17)+'-'+String(i%12+1).padStart(2,'0')+'-'+(12+i%9),time:String(10+i%12).padStart(2,'0')+':20',calendar:'양력',name:i===13?'도윤':i===26?'서연':'참가자 '+(i+1)})
function birth(person,prefix='',names=true,team=false,genderOnly=false){
 const gender=select(prefix+'sex',genderOnly?'성별 · 남녀 비교':'성별 · 선택',[['','선택 안 함'],'여성','남성',...genderOnly?[]:['기타']],person.sex||'')
 input(gender).required=genderOnly
 const name=field(prefix+'name','이름 또는 별칭',person.name,{placeholder:'선택',maxLength:18})
 const cal=select(prefix+'calendar','달력',['양력','음력','윤달'],person.calendar)
 const date=field(prefix+'date','생년월일',person.date,{placeholder:'1995-04-23',inputMode:'numeric',required:true,maxLength:10})
 const time=field(prefix+'time','태어난 시각',person.time,{placeholder:'14:30',inputMode:'numeric',maxLength:5})
 const side=select(prefix+'team','그룹',['A','B'],person.team||'A')
 for(const [key,el] of Object.entries({name,calendar:cal,date,time,team:side,sex:gender})){
  const i=input(el)
  i.oninput=()=>{
   if(key==='date')i.value=i.value.replace(/\D/g,'').slice(0,8).replace(/^(\d{4})(\d)/,'$1-$2').replace(/^(.{7})(\d)/,'$1-$2')
   if(key==='time')i.value=i.value.replace(/\D/g,'').slice(0,4).replace(/^(\d{2})(\d)/,'$1:$2')
   person[key]=i.value
  }
  i.onchange=i.oninput
 }
 const fields=div(names?h('div','grid',name,gender):gender,team&&side,h('div','birth',cal,date,time))
 if(person===mine&&(prefix==='p0'||page==='find')&&!person.date){
  let edited=false
  fields.addEventListener('input',()=>{edited=true},{once:true})
  personalRecord().then(({value})=>{
   if(!value?.auto||edited||!fields.isConnected||person.date)return
   for(const [key,field] of Object.entries({date,time,calendar:cal,sex:gender})){
    person[key]=value[key]||''
    input(field).value=person[key]
   }
  }).catch(()=>{})
 }
 return fields
}
function data(a){
 if(!/^\d{4}-\d\d-\d\d$/.test(a.date)||a.time&&!/^\d\d:\d\d$/.test(a.time))throw Error('생년월일 8자리, 시각 4자리로 입력하세요.')
 return {date:a.date,time:a.time,calendar:a.calendar}
}
const rangeHelp=()=>small('한국 출생 · 만 19세 이상 · 00:00~23:59 · 윤년 2월 29일 포함. 23:30부터는 다음 날의 일주로 계산해요. 절기는 실제 출생 시각을 기준으로 봐요. 시각을 비우면 12개 대표 시각의 평균을 보여 드려요.')
function startReel(root){
 const frames=['영화관 앞에서 기다리는 여성','카페에서 웃는 두 사람','기차 안에서 책을 읽는 남성','이어폰을 나눠 낀 두 사람','햇살 아래 산책하는 두 사람','음악을 듣는 남성','한 우산을 쓴 두 사람','재즈 바에서 미소 짓는 여성','요리 수업에서 함께 샐러드를 만드는 두 사람','바닷가에서 함께 사진을 확인하는 세 사람','보드게임을 즐기는 네 사람','감사 편지를 건네는 두 사람','공방에서 도자기를 빚는 남성','해안 길을 걷는 두 사람','미술 시장에서 그림을 보는 여성','야외에서 춤추는 두 사람']
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let paused=motion.matches,over=false,at=0,task
 const order=[0,13,10,5,8,14,3,2,9,1,12,4,11,7,15,6]
 const still=k=>{
  const i=order[k%order.length]
  const el=h('div','still crop'+(i%4),pic('./reel'+Math.floor(i/4)+'.webp'))
  el.setAttribute('role','img')
  el.setAttribute('aria-label',frames[i])
  return el
 }
 const screen=h('div','reel-screen'),count=h('span','count')
 const prev=btn('‹',()=>move(-1)),next=btn('›',()=>move(1)),pause=btn('',()=>{paused=!paused;schedule()})
 prev.setAttribute('aria-label','이전 사진')
 next.setAttribute('aria-label','다음 사진')
 root.setAttribute('aria-label','루오넬의 만남 사진')
 const bar=h('div','reel-controls',count,prev,pause,next)
 root.append(screen,bar)
 function schedule(){
  clearTimeout(task)
  pause.textContent=paused?'자동 재생':'일시정지'
  if(!over&&!paused&&!document.hidden)task=setTimeout(()=>move(1),5200)
 }
 function move(dir){
  at=(at+dir+order.length)%order.length
  const layer=h('div','reel-layer',still(at),still(at+1),still(at+2))
  const old=screen.lastElementChild
  screen.replaceChildren(...(old?[old]:[]),layer)
  if(old){
   old.setAttribute('aria-hidden','true')
   if(motion.matches)old.remove()
   else layer.animate([{opacity:0},{opacity:1}],{duration:780,easing:'ease-in-out'}).onfinish=()=>old.remove()
  }
  count.textContent=String(at+1).padStart(2,'0')+'  /  '+order.length
  schedule()
 }
 screen.onpointerenter=e=>{if(e.pointerType==='mouse'){over=true;schedule()}}
 screen.onpointerleave=()=>{over=false;schedule()}
 const change=()=>{if(motion.matches)paused=true;schedule()}
 motion.addEventListener('change',change)
 document.addEventListener('visibilitychange',schedule)
 unmount=()=>{clearTimeout(task);motion.removeEventListener('change',change);document.removeEventListener('visibilitychange',schedule)}
 move(0)
}
const fmt=x=>x==null?'보류':(x===100?100:x>99.99?99.99:x>0&&x<.01?.01:+x.toFixed(2))+'점'
const whole=x=>x==null?'보류':x<100&&x>99||x>0&&x<1?fmt(x):Math.round(x)+'점'
const stat=(label,value,detail)=>h('div','stat',small(label),h('div','score',value),small(detail))
function home(){
 page='home';tabs()
 const reel=h('section','reel')
 const movie=Object.assign(h('a','intro-film','루오넬 페어 소개'),{href:'/pt3/'})
 const lead=h('div','home-copy',
  h('span','wordmark','LUONEL PAIR'),
  title('나를 알고,',h('br'),h('em','','서로를 알아가는 시간.')),
  h('p','','나의 성향부터 두 사람의 궁합,',h('br'),'새로운 인연을 만나는 매칭파티까지.'))
 const actions=h('div','home-actions',
  btn([h('span','','오늘의 리듬'),h('small','','운세 · 1년 리듬 · 10년 계획  ↗')],()=>go('today'),'dayLink'),
  h('div','home-start',primary('내 성향 알아보기',()=>go('self')),btn('두 사람 궁합 보기',()=>go('duo'))),
  h('div','home-links',movie,btn('메시지함',mailHome,'flat'),btn('이용 안내',help,'flat')),
  h('small','alphaInfo','기존 검사는 페어 계정·저장함·모임과 연결돼요. 리듬과 계획은 기기에서만 다뤄요.'))
 show(h('section','home-intro',lead,reel,actions))
 startReel(reel)
}
const intro=(t,desc)=>div(title(t),p(desc))
function go(key){
 if(key==='home')return home()
 if(page==='home'&&main.querySelector('.home-intro')&&Object.hasOwn(pages,key)){
  history.replaceState({welcome:true},'',location.pathname)
  history.pushState({service:key},'',location.pathname)
 }
 if(key==='today'){
  page='today';tabs()
  const pane=h('section','dayApp')
  show(pane)
  unmount=window.dayView(pane,{load:async()=>{const {value}=await personalRecord();return value?.auto?value:mine},home,tell,member:member?.id})
  return
 }
 if(key==='party')return party()
 page=key;tabs()
 if(key==='self'||key==='duo')return direct(key==='duo')
 if(key==='find')return finder()
 if(key==='group')return group()
 return canHost()?roomList():members()
}
// Closed beta. A party ticket never creates an account or grants the host role.
let member=null,identityReady=false
const roleNames={operator:'운영자',host:'파티 관리자',member:'일반 회원'}
const canHost=()=>['host','operator'].includes(member?.role)
const accountAPI=async(op,data={})=>{
 const r=await fetch('/beta',{method:'POST',headers:{'content-type':'application/json','x-luonel':'1'},cache:'no-store',body:JSON.stringify({op,...data})})
 const out=await r.json().catch(()=>null)
 if(!r.ok||!out)throw Error(out?.error||'계정 연결을 확인해 주세요.')
 return out
}
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('pair-account'):null
function resetAccount(own=true,target=""){
 if(target)history.replaceState(null,"",location.pathname+"#"+target)
 if(own)channel?.postMessage('change')
 close();main.replaceChildren()
 location.reload()
}
if(channel)channel.onmessage=()=>resetAccount(false)
async function confirmAccount(){
 const {user}=await accountAPI('status')
 if(!identityReady&&!member&&!user)identityReady=true
 if(user?.id!==member?.id||user?.role!==member?.role||user?.expires!==member?.expires){
  resetAccount(false)
  throw Error('계정 상태가 바뀌었어요.')
 }
 return user
}
window.addEventListener('pageshow',e=>{if(e.persisted)resetAccount(false)})
function checkMembership(){
 if(document.visibilityState!=='visible'||!identityReady||!member)return
 confirmAccount().catch(()=>{if(canHost()&&['member','party'].includes(page))resetAccount(false)})
}
document.addEventListener('visibilitychange',checkMembership)
setInterval(()=>{if(canHost()&&['member','party'].includes(page))checkMembership()},45000)
const utf=new TextEncoder()
const bytes=s=>Uint8Array.from(s.match(/../g),v=>parseInt(v,16))
const hexOf=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
function storageName(key){return member?'pair.'+member.id+'.'+key:key}
async function storageValue(key,value,expected){
 const user=await confirmAccount(),name=storageName(key)
 if(value===null){localStorage.removeItem(name);return}
 const raw=value===undefined?localStorage.getItem(name):value
 if(raw===null)return null
 if(!user){
  if(value===undefined)return raw
  localStorage.setItem(name,value);return
 }
 const k=await crypto.subtle.importKey('raw',bytes(user.vault),'AES-GCM',false,['encrypt','decrypt'])
 const additionalData=utf.encode(name)
 if(value===undefined){
  const [nonce,body]=raw.split('.')
  const buf=Uint8Array.from(atob(body),c=>c.charCodeAt(0))
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(nonce),additionalData},k,buf)
  return new TextDecoder().decode(clear)
 }
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const encoded=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},k,utf.encode(raw)))
 let str=''
 for(let i=0;i<encoded.length;i+=16384)str+=String.fromCharCode(...encoded.subarray(i,i+16384))
 if(expected!==undefined&&localStorage.getItem(name)!==expected)throw Error('다른 창에서 기기 기록이 변경됐어요.')
 localStorage.setItem(name,hexOf(iv)+'.'+btoa(str))
}
// Every cloud operation is tied to both the account and the session active in this tab.
async function cloud(op,fields={},onLimit=null){
 if(!member)throw Error('먼저 로그인해 주세요.')
 const response=await fetch('/history',{method:'POST',headers:{'content-type':'application/json','x-luonel':'1'},cache:'no-store',
  body:JSON.stringify({...fields,op,account:member.id,session:member.expires})}).catch(()=>null)
 if(!response)throw Error('서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.')
 const result=await response.json().catch(()=>null)
 if(response.status===429&&onLimit){
  onLimit()
  await new Promise(resolve=>setTimeout(resolve,61000))
  await confirmAccount()
  return cloud(op,fields)
 }
 if(response.status===401||response.status===403){resetAccount(false);throw Error('다시 로그인해 주세요.')}
 if(!response.ok||!result||result.error)throw Error(result?.error||'저장함을 확인할 수 없어요. 잠시 후 다시 시도해 주세요.')
 return result
}
const saveCloud=(id,value,revision=null,source='new',retry=null)=>cloud('put',{id,value,revision,source,agreement:'history-1'},retry)
const cloudStatus=()=>cloud('head',{id:'self'})
const cloudItem=async(x,retry=null)=>(await cloud('get',{id:x.id,revision:x.revision},retry)).value
const storageNote=()=>member?'페어 계정에 암호화해 저장합니다. 같은 계정으로 휴대폰과 PC에서 열 수 있고, 삭제하면 모든 기기에 반영돼요.':'이 브라우저를 쓰는 사람이면 누구나 볼 수 있어요. 개인 기기에서만 저장하세요. 사이트 데이터를 지우면 사라져요.'
const kindLabel=x=>x.kind==='group'?'여럿 비교':x.kind==='find'?'생일 찾기':x.kind==='duo'?'두 사람 · 정보와 결과':x.pair||x.names?.length===2?'두 사람 · 결과만':'나의 성향'
function hasLegacy(){
 if(!member)return false
 try{return [selfKey,shelfKey].some(key=>[key,storageName(key)].some(name=>{
  const raw=localStorage.getItem(name);return !!raw&&raw!=='[]'
 }))}catch{return false}
}
async function migrationCandidates(){
 const batches=[],issues=[]
 await confirmAccount()
 for(const source of ['device','guest']){
  for(const key of [selfKey,shelfKey]){
   const name=source==='device'?storageName(key):key
   try{
    const original=localStorage.getItem(name)
    if(!original)continue
    const raw=source==='device'?await storageValue(key):original
    const value=JSON.parse(raw)
    const values=key===selfKey?[value]:value
    if(!Array.isArray(values))throw Error()
    const entries=[]
    for(const v of values){
     try{
      if(key===selfKey){
       entries.push({value:{...data(v),sex:v.sex||'',...(v.auto?{auto:v.auto}:{})},id:'self',title:'내 생년월일시 · '+v.date.slice(0,4)+'년',detail:v.auto?'개인 입력과 최신 성향':'개인 입력',original:v})
      }else{
       if(!v||typeof v.label!=='string'||!Number.isSafeInteger(v.when))throw Error()
       const id=typeof v.id==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(v.id)?v.id:hexOf(await crypto.subtle.digest('SHA-256',utf.encode(JSON.stringify(v))))
       const item={...v,id,kind:v.kind||'report'}
       entries.push({value:item,id,title:item.label,detail:kindLabel(item)+' · '+new Date(item.when).toLocaleDateString('ko-KR'),original:v})
      }
     }catch{issues.push(name)}
    }
    if(entries.length)batches.push({name,source,key,original,values,entries})
   }catch{issues.push(name)}
  }
 }
 return {batches,unreadable:issues.length}
}
// Only remove local originals verified by a matching read-back. Keep changed or failed rows.
async function transferSelected(batches,selected,revision,progress){
 let count=0,retained=0
 const total=selected.size
 for(const batch of batches){
  const done=new Set()
  let error
  for(const entry of batch.entries.slice().reverse()){
   if(!selected.has(entry))continue
   try{
    if(localStorage.getItem(batch.name)!==batch.original)throw Error('기기 기록이 변경됐어요. 목록을 다시 열어 주세요.')
    const retry=()=>progress(count,total,true)
    const result=await saveCloud(entry.id,entry.value,entry.id==='self'?revision:null,batch.source,retry)
    const verified=await cloudItem({id:entry.id,revision:result.revision},retry)
    if(JSON.stringify(verified)!==JSON.stringify(entry.value))throw Error('서버 확인을 마치지 못했어요.')
    done.add(entry.original);count++
    progress(count,total)
   }catch(e){error=e;break}
  }
  if(done.size){
   try{
    await confirmAccount()
    if(batch.original!==localStorage.getItem(batch.name))throw Error()
    const left=batch.values.filter(v=>!done.has(v))
    if(!left.length)localStorage.removeItem(batch.name)
    else if(batch.source==='device')await storageValue(batch.key,JSON.stringify(left),batch.original)
    else localStorage.setItem(batch.name,JSON.stringify(left))
   }catch{retained+=done.size}
  }
  if(error)return {count,retained,error}
 }
 return {count,retained}
}
async function reviewMigration({emailNotice}={}){
 const {batches,unreadable}=await migrationCandidates()
 const entries=batches.flatMap(b=>b.entries)
 const warning=unreadable&&note('읽을 수 없는 기기 기록은 그대로 남겨 둡니다. 원래 사용한 브라우저와 계정을 확인하세요.')
 if(!entries.length)return modal('기존 기록 가져오기',emailNotice,warning||p('이 브라우저에 이전할 기록이 없어요. 예전 기록이 저장된 휴대폰이나 PC에서 같은 계정으로 로그인해 주세요.'),btn('내 정보',accountMenu))
 const profile=entries.some(x=>x.id==='self')?(await cloudStatus()).revision:null
 const rows=[],status=small('선택한 기록이 없어요.')
 const update=()=>{
  const selected=rows.filter(x=>x.input.checked)
  status.textContent=selected.length+'건 선택 · 전체 '+rows.length+'건'
  replace.hidden=!(profile&&selected.some(x=>x.entry.id==='self'))
  input(replace).required=!replace.hidden
 }
 const choose=source=>{
  const group=batches.filter(x=>x.source===source)
  if(!group.length)return null
  return div(sub(source==='guest'?'비회원으로 저장한 기록':'이 계정으로 기기에 저장한 기록'),
   group.flatMap(g=>g.entries.map(entry=>{
    const control=Object.assign(h('input'),{type:'checkbox'})
    control.onchange=()=>{
     if(control.checked&&entry.id==='self')for(const x of rows)if(x.entry!==entry&&x.entry.id==='self')x.input.checked=false
     update()
    }
    rows.push({entry,input:control})
    return h('label','migrationRow',control,div(b(entry.title),small(entry.detail)))
   })))
 }
 const replace=tick('replace','계정에 저장된 기존 생년월일시를 선택한 내용으로 바꿀게요.')
 const feedback=h('div','syncProgress');feedback.setAttribute('role','status')
 const f=form([
  p(member.login+' 계정으로 옮길 기록을 선택하세요.'),
  warning||false,choose('device'),choose('guest'),
  bar(btn('결과 모두 선택',()=>{for(const x of rows)if(x.entry.id!=='self')x.input.checked=true;update()}),flat('선택 해제',()=>{for(const x of rows)x.input.checked=false;update()})),
  status,replace,
  small('저장이 확인된 항목만 이 기기에서 지워요. 다른 기기의 기록은 그 기기에서 가져오세요.'),
  tick('allow','내 기록이며 타인의 정보는 허락을 받았습니다. 선택한 항목을 계정에 암호화해 저장한 뒤 이 기기에서 지우는 데 동의합니다.',true),
  feedback
 ],'선택한 기록 이전',async(d,node)=>{
  const selected=new Set(rows.filter(x=>x.input.checked).map(x=>x.entry))
  if(!selected.size)throw Error('옮길 기록을 먼저 선택해 주세요.')
  if(!d.allow||profile&&[...selected].some(x=>x.id==='self')&&!d.replace)throw Error('이전 동의를 확인해 주세요.')
  const controls=Array.from(dialog.querySelectorAll('input,button'))
  const lock=e=>e.preventDefault()
  dialog.addEventListener('cancel',lock);controls.forEach(c=>c.disabled=true)
  feedback.textContent='저장한 내용을 확인 중이에요.'
  try{
   const result=await transferSelected(batches,selected,profile,(n,total,waiting)=>{feedback.textContent=n+' / '+total+'건 확인'+(waiting?' · 요청이 많아 1분 뒤에 자동으로 이어갑니다.':'')})
   if(!node.isConnected)return
   modal(result.error?'이전 결과 확인':'기존 기록 이전 완료',p(result.count+'건을 계정에 저장했어요.'),
    result.retained&&note('다른 창에서 변경된 기록 등 '+result.retained+'건의 기기 사본이 남아 있어요.')||false,
    result.error&&note(result.error.message+' 확인되지 않은 기록은 이 기기에 남겨 뒀어요.'),
    bar(primary('저장함 열기',saved),btn('내 생년월일 관리',()=>go('self')),hasLegacy()&&btn('남은 기록 확인',reviewMigration)))
  }finally{dialog.removeEventListener('cancel',lock);controls.forEach(c=>c.disabled=false)}
 })
 f.className='migrationForm'
 modal('기존 기록 가져오기',emailNotice,f,flat('나중에 할게요',accountMenu))
 update()
}
function migrationButton(){
 return btn(hasLegacy()?'이 기기의 기존 기록 가져오기':'기존 기록 가져오기',reviewMigration,'syncMove')
}

const passwordBox=(name,label,current=false)=>field(name,label,'',{type:'password',autocomplete:current?'current-password':'new-password',required:true,maxLength:128,minLength:12,placeholder:'12자 이상'})
const usernameBox=()=>field('login','아이디','',{autocomplete:'username',required:true,maxLength:24,minLength:4,placeholder:'영문, 숫자, 밑줄 4~24자',autocapitalize:'none',spellcheck:false})
const secretField=(name,label,value='')=>field(name,label,value,{type:name==='recovery'?'password':'text',required:true,placeholder:'코드 붙여넣기',autocomplete:'off',autocapitalize:'none',maxLength:64,spellcheck:false})
const cleanCode=s=>s?.replace(/[\s-]+/g,'').toLowerCase()
const checkLogin=s=>/^[a-z0-9_]{4,24}$/.test(s)
const checkCode=s=>/^[a-f0-9]{32}$/.test(s)
function inputProblem(f,name,message){
 const element=f.elements.namedItem(name)
 element.focus()
 element.setCustomValidity(message)
 element.oninput=()=>element.setCustomValidity('')
 element.reportValidity()
}
async function secretProof(login,password){
 const key=await crypto.subtle.importKey('raw',utf.encode(password),'PBKDF2',false,['deriveBits'])
 return hexOf(await crypto.subtle.deriveBits({name:'PBKDF2',salt:utf.encode('pair-beta-v1/'+login),iterations:600000,hash:'SHA-256'},key,256))
}
const membershipConsent='만 19세 이상입니다. 인증과 권한 관리를 위해 아이디, 비밀번호 검증값, 가입 일시, 권한, 기기 기록용 암호화 키를 탈퇴 시까지 보관하고, 운영 확인을 위해 계정별 검사 완료·결과 저장 건수와 오류 여부를 최대 90일간 또는 탈퇴 전까지 집계하는 데 동의합니다.'
let availableSocial=[]
const socialTitle={kakao:'카카오',google:'Google'}
function socialButton(k,label,fn){
 return btn([socialIcon(k),label],fn,'socialButton '+k)
}
function socialIcon(k){
 if(k==='google')return h('span','googleG')
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('aria-hidden','true')
 svg.setAttribute('viewBox','0 0 18 18')
 const paths=[['#000','M9 1C4 1 0 4.1 0 8c0 2.5 1.7 4.7 4.3 5.9L3.2 17q-.2.7.5.4l4.1-2.6L9 15c5 0 9-3.1 9-7S14 1 9 1Z']]
 for(const [color,path] of paths){
  const shape=document.createElementNS(svg.namespaceURI,'path')
  shape.setAttribute('d',path);shape.setAttribute('fill',color);svg.append(shape)
 }
 return svg
}
function emailFields(join,social=false){
 const email=field('email','이메일','',{type:'email',required:true,maxLength:254,autocomplete:'email',placeholder:'name@example.com',autocapitalize:'none'})
 const consent=tick('ack','이메일 확인과 비밀번호 재설정에 사용할 주소를 변경 또는 탈퇴 시까지 보관하는 데 동의합니다.',true)
 const digits=field('emailCode','이메일 확인번호','',{required:true,inputMode:'numeric',autocomplete:'one-time-code',placeholder:'메일로 받은 숫자 8자리',maxLength:8,pattern:'[0-9]{8}'})
 const send=btn('확인번호 받기',async()=>{
  if(send.disabled)return
  const f=input(email).form
  const invite=f.elements.namedItem('invite'),code=cleanCode(invite?.value)
  if(join&&invite&&!checkCode(code))return inputProblem(f,'invite','초대 코드 32자리를 먼저 입력하세요.')
  const current=f.elements.namedItem('current')
  if(current&&!current.reportValidity())return
  if(!input(email).reportValidity()||!input(consent).reportValidity())return
  send.disabled=true
  try{
   const address=input(email).value.trim()
   const login=member?.login,proof=current?await secretProof(login,current.value):undefined
   if(!f.isConnected)return
   await accountAPI('emailCode',{join,social,code,email:address,ack:true,login,proof})
   if(!f.isConnected)return
   tell('확인번호를 보냈어요. 10분 안에 입력해 주세요.')
   send.textContent='확인번호 다시 받기'
   input(digits).focus()
  }finally{send.disabled=false}
 },'wide')
 return [email,consent,send,digits,small('10분 안에 입력하세요. 메일이 안 보이면 스팸함도 확인하세요.')]
}
const emailValues=d=>({email:d.email?.trim(),emailCode:d.emailCode?.trim(),ack:d.ack})
// Only the post-login view offers registration. Opening the form does not send mail.
function loginEmailNotice(){
 if(member?.hasRecoveryEmail!==0)return null
 const later=flat('나중에',()=>{
  const manage=btn('복구 이메일 관리',manageEmail,'wide')
  box.replaceWith(manage)
  manage.focus({preventScroll:true})
 })
 const box=note(sub('복구 이메일을 등록해 주세요'),p('비밀번호를 잊었을 때 이 주소로 재설정 링크를 받을 수 있어요.'),
  bar(primary('이메일 등록하기',manageEmail),later))
 return box
}
async function manageEmail(){
 const {email,google,source}=await accountAPI('emailInfo')
 if(!member)return
 const label=email?'현재 주소  '+email:'아직 확인된 이메일이 없어요.'
 if(google)return modal('Google 복구 이메일',p(label),small(source==='google'?'연결한 Google 주소로 비밀번호 재설정 링크가 가요. 연결을 해제해도 주소는 유지되며 내 정보에서 변경할 수 있어요.':'Google 계정을 다시 확인해야 Google 주소로 비밀번호 재설정 링크를 받을 수 있어요.'),socialButton('google','Google 계정 다시 확인',()=>socialStart('google')),flat('내 정보',accountMenu))
 modal('복구 이메일 관리',p(label),small('비밀번호를 잊었을 때 링크를 받을 이메일을 등록하세요. 주소를 바꾸면 이전 링크는 만료돼요.'),
  form([passwordBox('current','현재 비밀번호',true),emailFields(false)],'확인하고 저장',async(d,f)=>{
   const login=member.login,proof=await secretProof(login,d.current)
   if(!f.isConnected)return
   await accountAPI('emailSave',{...emailValues(d),login,proof})
   member.hasRecoveryEmail=1
   accountMenu();tell('복구 이메일을 저장했어요.')
  }),flat('내 정보',accountMenu))
}
function forgotEmail(){
 modal('비밀번호 찾기',p('페어 아이디를 입력하면 가입할 때 확인한 이메일로 재설정 링크를 보내 드려요. Google을 연결했다면 Google 이메일로 보내요.'),
  form([member?field('login','페어 아이디',member.login,{readOnly:true}):usernameBox()],'재설정 링크 받기',async(d,f)=>{
   const login=d.login.trim().toLowerCase()
   if(!checkLogin(login))return inputProblem(f,'login','페어 아이디를 확인해 주세요.')
   await accountAPI('emailRequest',{login})
   modal('메일함을 확인하세요',p('확인된 이메일이 있는 계정이면 링크를 보내 드려요. 15분 안에 한 번만 사용할 수 있어요.'),small('스팸함도 확인하세요. 이메일 등록 전 가입했다면 Google 로그인이나 미리 보관한 복구 코드를 사용하세요.'),
    bar(btn(member?'내 정보':'로그인으로',member?accountMenu:()=>signIn()),flat('복구 코드 사용',()=>credentialsMenu('reset'))))
  }),flat('미리 받은 복구 코드 사용',()=>credentialsMenu('reset')),flat(member?'내 정보':'로그인으로',member?accountMenu:()=>signIn()))
}
async function emailReset(token){
 const failed=()=>modal('링크를 사용할 수 없어요',p('15분이 지났거나 이미 사용한 링크일 수 있어요. 새 링크를 받아 주세요.'),primary('새 링크 받기',forgotEmail))
 let login
 try{({login}=await accountAPI('emailInspect',{token}))}catch{return failed()}
 if(member&&member.login!==login)return modal('다른 계정에 로그인되어 있어요',p('다른 브라우저에서 메일의 링크를 열어 주세요. 현재 계정은 바뀌지 않았어요.'))
 modal('새 비밀번호 설정',pill(login+' 님'),p('저장한 기록과 권한은 유지돼요. 모든 기기에서 로그아웃되고 기존 복구 코드와 간편 로그인 연결은 해제돼요.'),
  form([passwordBox('next','새 비밀번호'),passwordBox('repeat','새 비밀번호 확인')],'비밀번호 저장',async(d,f)=>{
   if(d.next!==d.repeat)return inputProblem(f,'repeat','비밀번호가 일치하지 않아요.')
   const proof=await secretProof(login,d.next)
   if(!f.isConnected)return
   try{await accountAPI('emailRedeem',{token,login,proof})}catch(e){return tell(e.message)}
   resetAccount(true,'changed')
  }))
}
function socialStart(k,code){
 const label=socialTitle[k]
 const proceed=async()=>{
   // Providers disallow sign-in in a frame. Keep the original view open.
   const popup=embedded?window.open('about:blank','_blank'):null
   if(embedded&&!popup)throw Error('간편 로그인을 위해 팝업을 허용해 주세요.')
   if(popup)popup.opener=null
   try{
    const {url}=await accountAPI('socialStart',{provider:k,code,consent:true})
    if(!popup)return location.assign(url)
    popup.location.replace(url)
    modal('간편 로그인',p('새 창에서 인증을 마치고 돌아오세요. 이 창에서 계정을 확인할 수 있어요.'),btn('로그인 확인',()=>resetAccount(false,'account')))
   }catch(err){popup?.close();throw err}
  }
 modal(label+' 로그인',p(member?member.login+' 계정에 연결합니다. 처음 한 번 페어 비밀번호를 확인해요.':'처음이라면 초대 코드로 가입하거나 기존 페어 아이디를 연결하세요.'),
  small('로그인 식별자는 변환해 연결 해제 또는 탈퇴까지 보관해요. '+(k==='google'?'확인된 Google 이메일을 비밀번호 재설정 주소로 사용하며 이전 주소를 대체합니다. 연결을 해제해도 주소 변경 또는 탈퇴까지 보관해요. ':'')+'사진은 받지 않아요. 아이디로도 이용할 수 있어요.'),
  bar(k==='google'?socialButton(k,'동의하고 Google로 계속하기',proceed):primary('동의하고 계속',proceed),flat('취소',()=>member?accountMenu():signIn(!!code,code))))
}
function socialButtons(box){
 if(!availableSocial.length)return false
 return h('div','socialOptions',availableSocial.map(k=>socialButton(k,k==='google'?(box?'Google로 가입하기':'Google로 로그인하기'):'카카오 로그인',()=>{
  const code=box?cleanCode(input(box).value):''
  if(box&&!checkCode(code))return inputProblem(input(box).form,'invite','초대 코드 32자리를 먼저 입력해 주세요.')
  socialStart(k,code)
 })))
}
function socialBind(info,join){
 const name=socialTitle[info.provider]
 modal(join?'초대 코드로 가입':name+' 계정 연결',
  p(join?(info.invited?'초대 코드가 확인됐어요. ':'')+'처음 한 번 페어 아이디와 비밀번호를 정하면 다음부터 '+name+'로 로그인할 수 있어요.':
   (member?member.login+' 님의 비밀번호를 확인해 주세요.':'이미 페어 아이디가 있다면 한 번만 로그인해 연결하세요.')),
  info.emailHint&&note('비밀번호 재설정 메일은 '+info.emailHint+' 주소로 보내요.'),
  form([join&&!info.invited&&secretField('invite','가입 초대 코드'),join&&!info.emailHint&&emailFields(true,true),!member&&usernameBox(),passwordBox('password',join?'비밀번호':'현재 비밀번호',!join),join&&passwordBox('repeat','비밀번호 확인'),
    tick('agree',join?membershipConsent+' '+name+' 로그인 연결에 동의합니다.':'이 페어 계정에 '+name+' 로그인을 연결합니다.',true)
  ],join?'가입하고 연결하기':'확인하고 연결하기',async(d,f)=>{
   const login=member?.login||d.login.trim().toLowerCase(),code=cleanCode(d.invite)
   if(join&&!info.invited&&!checkCode(code))return inputProblem(f,'invite','초대 코드 32자리를 입력하세요.')
   if(!checkLogin(login))return inputProblem(f,'login','영문, 숫자, 밑줄 4~24자로 입력하세요.')
   if(join&&d.password!==d.repeat)return inputProblem(f,'repeat','비밀번호가 일치하지 않아요.')
   const proof=await secretProof(login,d.password)
   if(!f.isConnected||!dialog.open)return
   await accountAPI('socialBind',{login,code,proof,join,agree:d.agree,...emailValues(d)})
   resetAccount(true,'welcome')
  }),!member&&flat(join?'이미 가입했어요 · 기존 계정 연결':'초대 코드로 새로 가입',()=>socialBind(info,!join)))
}
async function socialManage(){
 const {linked}=await accountAPI('socialList')
 modal('간편 로그인 관리',p('이 기기에서 사용하는 '+member.login+' 계정에 연결해요. 연결을 해제하면 다른 기기에서는 로그아웃돼요.'),
  ['kakao','google'].filter(k=>linked.includes(k)||availableSocial.includes(k)).map(k=>{
   const name=socialTitle[k]
   if(!linked.includes(k))return socialButton(k,name+' 연결하기',()=>socialStart(k))
   return btn(name+' 연결 해제',()=>modal(name+' 연결 해제',form([passwordBox('current','현재 비밀번호',true)],'연결 해제',async(d,f)=>{
    const proof=await secretProof(member.login,d.current)
    if(!f.isConnected||!dialog.open)return
    await accountAPI('socialUnlink',{provider:k,proof})
    await socialManage();tell('연결을 해제했어요.')
   })),'wide')
  }),small('비밀번호를 변경하거나 재설정하면 모든 간편 로그인 연결이 해제돼요.'),flat('내 정보로',accountMenu))
}
function signIn(joining=false,invitation=''){
 const box=joining&&secretField('invite','가입 초대 코드',invitation)
 if(invitation)input(box).type='password'
 modal(joining?'초대 코드로 가입':'페어 로그인',
  small(invitation?'초대 코드가 자동으로 입력됐어요. 사용할 아이디와 비밀번호를 정하세요.':'향기 추천 서비스와 별도로 쓰는 루오넬 페어 전용 계정이에요.'),
  !joining&&note('기존 페어 아이디와 비밀번호를 사용하세요. 계정과 모임은 실제 서비스와 연결돼요. Google 로그인은 기존 페어에서만 지원합니다.',Object.assign(h('a','','기존 페어 열기 ↗'),{href:'https://v2s.luonel.com/#login',target:'_blank',rel:'noreferrer'})),
  form([box,joining&&socialButtons(box),joining&&emailFields(true),usernameBox(),passwordBox('password','비밀번호',!joining),joining&&passwordBox('repeat','비밀번호 확인'),
   joining&&tick('agree',membershipConsent,true)
  ],joining?'가입하고 시작하기':'로그인',async(d,f)=>{
   const login=d.login.trim().toLowerCase(),code=cleanCode(d.invite)
   if(joining&&!checkCode(code))return inputProblem(f,'invite','받은 초대 코드 32자리를 입력하세요.')
   if(!checkLogin(login))return inputProblem(f,'login','영문, 숫자, 밑줄 4~24자로 입력하세요.')
   if(joining&&d.password!==d.repeat)return inputProblem(f,'repeat','비밀번호가 일치하지 않아요.')
   const proof=await secretProof(login,d.password)
   if(!dialog.open||!f.isConnected)return
   await accountAPI(joining?'register':'login',{login,proof,code,agree:d.agree,...emailValues(d)})
   resetAccount(true,'welcome')
  }),bar(flat(joining?'이미 가입했어요 · 로그인':'초대 코드로 가입',()=>signIn(!joining)),!joining&&flat('비밀번호 찾기',forgotEmail)))
}
function copySecret(label,value,box){
 return btn(label,async()=>{
  try{await navigator.clipboard.writeText(value);tell('복사했어요.')}
  catch{if(box){input(box).select();tell('선택한 내용을 복사해 주세요.')}else modal('직접 복사하기',field('link','가입 링크',value,{readOnly:true}))}
 })
}
function operatorReset(){
 if(member?.role!=='operator')return modal('관리 PC로 비밀번호 재설정',p('운영자로 이미 로그인한 휴대폰에서 여세요. 초대 링크를 다시 열거나 로그아웃하지 마세요.'),flat('내 정보',accountMenu))
 const current=member
 const box=field('approval','관리 PC 확인번호','',{type:'password',inputMode:'numeric',autocomplete:'off',required:true,maxLength:16,placeholder:'숫자 12자리'})
 modal('운영자 비밀번호 재설정',pill(current.login+' · 운영자'),
  p('관리 PC에서 페어 비밀번호 재설정 실행기를 열고 화면에 나온 확인번호를 입력하세요. 지금 비밀번호는 필요 없어요.'),
  small('10분 안에 사용하세요. 다섯 번 틀리면 PC에서 새 번호를 받으세요. 확인번호를 다른 사람에게 보내지 마세요.'),
  form([box,passwordBox('next','새 비밀번호'),passwordBox('repeat','새 비밀번호 확인'),
   small('저장한 기록과 운영 권한은 유지돼요. 비밀번호를 바꾸면 모든 기기에서 로그아웃되고 기존 복구 코드와 간편 로그인 연결은 해제돼요.')],
   '새 비밀번호 저장',async(d,f)=>{
    const code=cleanCode(d.approval)
    if(!/^\d{12}$/.test(code))return inputProblem(f,'approval','PC에 표시된 숫자 12자리를 입력하세요.')
    if(d.next!==d.repeat)return inputProblem(f,'repeat','비밀번호가 일치하지 않아요.')
    const proof=await secretProof(current.login,d.next)
    if(!dialog.open||!f.isConnected||member!==current)return
    await accountAPI('operatorReset',{login:current.login,code,proof})
    f.reset()
    resetAccount(true,'changed')
   }),flat('취소',accountMenu))
}
function credentialsMenu(mode){
 const recovery=mode==='recovery',reset=mode==='reset'
 const heading=recovery?'복구 코드 발급':reset?'비밀번호 재설정':'비밀번호 변경'
 const message=recovery?'비밀번호를 잊기 전에 미리 보관하는 비상용 코드예요. 발급하려면 현재 비밀번호가 필요해요. 재발급 시 이전 코드는 만료돼요.':reset?'미리 발급받은 복구 코드로 새 비밀번호를 설정하세요. 간편 로그인 연결이 해제돼요. 복구 코드를 발급하려면 현재 비밀번호가 필요해요. 코드가 없다면 휴대폰 비밀번호 관리자에서 저장된 비밀번호를 확인해 보세요.':'비밀번호를 변경하면 모든 기기에서 로그아웃되고 간편 로그인 연결과 복구 코드가 해제돼요.'
 modal(heading,p(message),form([
   reset?usernameBox():passwordBox('current','현재 비밀번호',true),
   reset&&secretField('recovery','복구 코드'),
   !recovery&&passwordBox('next','새 비밀번호'),!recovery&&passwordBox('repeat','새 비밀번호 확인')
  ],recovery?'일회용 코드 발급':heading,async(d,f)=>{
   const login=reset?d.login.trim().toLowerCase():member.login,code=cleanCode(d.recovery)
   if(reset&&!checkLogin(login))return inputProblem(f,'login','가입한 아이디를 확인해 주세요.')
   if(reset&&!checkCode(code))return inputProblem(f,'recovery','복구 코드 32자리를 입력하세요.')
   if(!recovery&&d.next!==d.repeat)return inputProblem(f,'repeat','비밀번호가 일치하지 않아요.')
   if(!recovery&&!reset&&d.current===d.next)return inputProblem(f,'next','다른 비밀번호를 입력하세요.')
   const proof=await secretProof(login,reset?d.next:d.current)
   const replacement=mode==='changePassword'?await secretProof(login,d.next):undefined
   if(!dialog.open||!f.isConnected)return
   const reply=await accountAPI(mode,{login,proof,code,replacement})
   if(recovery){
    member.hasRecovery=true
    const box=field('code','내 복구 코드',reply.code,{readOnly:true})
    return modal('복구 코드를 보관하세요',box,small('한 번만 보여 드려요. 비밀번호 관리자 등에 아이디와 함께 보관하세요. 운영자에게도 보내지 마세요.'),bar(copySecret('복구 코드 복사',reply.code,box),primary('보관했어요',accountMenu)))
   }
   resetAccount(true,'changed')
  }),flat(reset?'로그인으로 돌아가기':'내 정보로 돌아가기',reset?()=>signIn():accountMenu))
}
async function issueCode(role){
 const {code,ref,expires,url,matrix}=await accountAPI('invite',{role})
 const box=field('code','가입 초대 코드',code,{readOnly:true})
 const canvas=qrImage(matrix)
 canvas.setAttribute('aria-label',roleNames[role]+' 가입 QR 코드')
 modal(roleNames[role]+' 초대',h('div','joinCode',pill('초대 번호 '+ref.slice(0,8).toUpperCase()),canvas,
  small(until(expires)+'까지 한 명만 가입할 수 있어요. 초대할 분께만 QR을 보여 주거나 링크를 보내세요.')),
  bar(copySecret('가입 링크 복사',url),btn('초대 관리',()=>manageBeta('pending'))),
  h('details','accountDetails',h('summary','','코드만 복사하기'),box,copySecret('코드 복사',code,box)),
  small('창을 닫으면 코드를 다시 볼 수 없어요. 잘못 보낸 초대는 초대 번호로 취소하세요.'))
}
function inviteOptions(){
 return bar(primary('일반 회원 초대',()=>issueCode('member')),btn('관리자 초대',()=>ask('파티 관리자로 초대할까요?','이 초대로 가입하면 모임을 개설하고 관리할 수 있어요.',()=>issueCode('host'))))
}
function recoveryLabel(state){
 const label={email:'등록',google:'등록 (Google)',missing:'미등록',google_pending:'Google 재확인 필요'}[state]
 return small('복구 이메일 · '+(label||'확인 불가'))
}
async function manageBeta(list='users',start=0,search=''){
 const users=list==='users'
 const {items,next}=await accountAPI('manage',{list,start,search})
 const nav=(offset=start)=>manageBeta(list,offset,search)
 const change=item=>{
  const host=item.role==='host',role=host?'member':'host'
  ask(host?'관리자 권한을 해제할까요?':'관리자로 지정할까요?',item.login+(host?' 님은 지금 진행 중인 모임도 관리할 수 없게 됩니다. 모임 기록은 종료 시점에 삭제됩니다.':' 님이 새 모임을 만들고 진행할 수 있어요. 다른 관리자의 모임에는 접근할 수 없어요.'),async()=>{
   await accountAPI('role',{id:item.id,role})
   await nav(0);tell('권한을 변경했어요.')
  })
 }
 const revoke=item=>ask('초대를 취소할까요?',roleNames[item.role]+' · '+item.ref.slice(0,8).toUpperCase()+'의 코드와 링크를 더 이상 사용할 수 없어요.',async()=>{
  await accountAPI('revoke',{ref:item.ref});await nav(0);tell('취소했어요.')
 })
 const searchForm=users&&form([field('search','회원 아이디',search,{type:'search',placeholder:'아이디 일부 또는 전체',maxLength:24,autocapitalize:'none',spellcheck:false})],'검색',d=>manageBeta('users',0,d.search.trim()))
 if(searchForm)searchForm.className='memberSearch'
 modal('초대와 권한 관리',inviteOptions(),
  h('div','manageTabs',btn('가입 회원',()=>manageBeta(),users?'primary':''),btn('사용 전 초대',()=>manageBeta('pending'),users?'':'primary')),
  searchForm,users&&search&&flat('검색 지우기',()=>manageBeta()),
  !users&&small('아직 사용하지 않은 초대만 표시합니다. 취소하면 링크와 QR이 즉시 만료돼요.'),
  items.length?items.map(item=>h('div','manageRow',div(b(users?item.login:'초대 '+item.ref.slice(0,8).toUpperCase()),
   small(roleNames[item.role]+' · '+until(users?item.accepted:item.expires)+(users?' 가입':' 만료')),users&&recoveryLabel(item.recovery)),
   users?btn(item.role==='host'?'권한 해제':'관리자 지정',()=>change(item)):btn('초대 취소',()=>revoke(item)))):note(users?'해당 회원이 없어요.':'사용 전 초대가 없어요.'),
  bar(start>0&&btn('이전',()=>nav(start-10)),next&&btn('다음',()=>nav(start+10)),flat('내 정보',accountMenu)))
}

const quotaNames={solo:'나의 성향',duo:'두 사람 궁합',find:'생일 찾기',group:'여럿 비교'}
const quotaKeys=Object.keys(quotaNames)
let allowance=null
const quotaText=limit=>limit===null?'무제한':limit+'회'
const resetMessage='비회원은 이 브라우저 기준으로 한국 시간 매일 0시에 다시 시작해요.'
function allowanceGrid(a,personal=false){
 return h('div','allowGrid',quotaKeys.map(k=>{
  const n=a.effective[k]
  return div(small(quotaNames[k]),b(quotaText(n)),personal&&n!==null&&small('오늘 '+Math.max(0,n-(a.used?.[k]||0))+'회 남음'))
 }))
}
function quotaNotice(k){
 if(member)return false
 const tag=h('small','allowNotice')
 tag.dataset.quota=k
 tag.textContent=quotaLabel(k)
 return tag
}
function quotaLabel(k){
 if(!allowance)return '오늘의 비회원 이용 횟수는 이용 안내에서 확인하세요.'
 const n=allowance.effective[k]
 return n===null?'비회원 · 오늘 무제한':'비회원 · 오늘 '+n+'회 중 '+Math.max(0,n-allowance.used[k])+'회 남음 · 한국 시간 0시 초기화'
}
function updateAllowance(a){
 allowance=a
 document.querySelectorAll('[data-quota]').forEach(x=>x.textContent=quotaLabel(x.dataset.quota))
}
async function refreshAllowance(){
 const next=await api('guestInfo')
 updateAllowance(next)
 return next
}
function helpQuota(){
 const box=h('section','allowBox')
 const paint=a=>box.replaceChildren(hd('하루 무료 이용 횟수'),p(a.beta?'1월 15일까지 클로즈 베타 · 비회원 기본 횟수의 2배':'비회원에게 적용되는 횟수입니다.'),allowanceGrid(a,!member),
  small(resetMessage+' 로그인한 회원과 QR 모임 참여는 이 제한을 받지 않아요.'),
  small('여럿 비교와 생일 찾기에서 개별 궁합을 열면 두 사람 궁합 1회가 사용돼요. 예시, 다음 페이지, 저장한 결과 다시 보기는 무료예요.'),
  small('익명 쿠키로 이용 횟수를 세고 최근 90일간 집계합니다. 생년월일과 결과는 집계에 남기지 않아요.'))
 if(allowance)paint(allowance)
 else box.append(small('오늘 남은 횟수를 확인하고 있어요.'))
 refreshAllowance().then(paint).catch(()=>{if(!allowance)box.replaceChildren(small('이용 횟수를 확인하지 못했어요. 잠시 후 다시 열어 주세요.'))})
 return box
}
function betaWelcome(){
 const a=allowance,key='pair-benefit-20270115'
 if(!a?.beta||dialog.open)return
 try{if(Number(localStorage.getItem(key))>Date.now())return}catch{}
 const mute=tick('hideBeta','1일간 보지 않기')
 const remember=()=>{try{if(input(mute).checked)localStorage.setItem(key,String(Date.now()+86400000));else localStorage.removeItem(key)}catch{tell('이 브라우저에서 설정을 저장할 수 없어요.')}}
 input(mute).addEventListener('change',remember)
 modal('클로즈 베타 이용 안내',h('section','betaWelcome',pill('2027년 1월 15일까지'),hd('매일 무료 검사 2배'),p('비회원도 아래 횟수만큼 이용할 수 있어요.'),allowanceGrid(a),small(resetMessage+' 1월 16일부터 기본 횟수로 돌아가요.'),small('회원은 횟수 제한 없이 이용하세요. QR 모임 참여도 무료예요.')),mute,primary('시작하기',close))
}
async function limitsEditor(){
 const a=await accountAPI('guestStats',{days:1})
 const controls=quotaKeys.map(k=>{
  const amount=field(k,quotaNames[k],String(a.limits[k]??1),{type:'number',required:true,min:1,max:9999,inputMode:'numeric'})
  const off=tick('off_'+k,'무제한',false,a.limits[k]===null),preview=small('')
  const render=()=>{const x=input(amount);x.disabled=input(off).checked
   preview.textContent='현재 적용 · '+(x.disabled?'무제한':x.value&&x.validity.valid?quotaText(Number(x.value)*(a.beta?2:1)):'1~9,999 입력')}
  input(off).onchange=render;input(amount).oninput=render;render()
  return h('div','limitRow',amount,off,preview)
 })
 modal('비회원 무료 횟수 설정',p('하루 기본 횟수를 입력하세요. 무제한을 체크하면 해당 검사 제한이 해제됩니다.'),
  a.beta&&note('1월 15일까지 기본 횟수의 2배가 적용됩니다. 1월 16일 0시부터 입력한 숫자로 돌아갑니다.'),
  form([...controls,small('이미 사용한 횟수는 유지됩니다. 저장 즉시 다음 검사부터 반영합니다.')],'설정 저장',async d=>{
   const limits=Object.fromEntries(quotaKeys.map(k=>[k,d['off_'+k]?null:Number(d[k])]))
   const updated=await accountAPI('guestSet',{limits,version:a.version})
   updateAllowance(updated)
   await guestBoard()
   tell('무료 횟수를 저장했습니다.')
  }),flat('취소',()=>guestBoard()))
}
async function guestBoard(days=7){
 if(member?.role!=='operator')return accountMenu()
 const a=await accountAPI('guestStats',{days}),t=a.totals,num=n=>Number(n).toLocaleString('ko-KR')
 const unit=(name,value)=>div(small(name),b(num(value)))
 const group=select('grain','기간 단위',[['day','일별'],['week','주별'],['month','월별']],'day')
 const rows=div()
 const paint=()=>{
  const groups=new Map(),grain=input(group).value
  for(const point of a.trend){
   let key=point.date
   if(grain==='month')key=key.slice(0,7)
   if(grain==='week'){const d=new Date(key+'T00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);key=d.toISOString().slice(0,10)+' 주'}
   const val=groups.get(key)||[0,0,0]
   groups.set(key,[val[0]+point.guests,val[1]+point.members,val[2]+point.blocked])
  }
  rows.replaceChildren(h('div','usageLine usageHeader',h('span','','기간'),'비회원','회원','제한'),
   ...[...groups].reverse().map(([label,v])=>h('div','usageLine',b(label),v.map(x=>h('span','',num(x))))))
 }
 input(group).onchange=paint;paint()
 modal('비회원 사용량',small(a.from+' ~ '+a.to+' · 한국 시간'),
  h('div','usagePeriod',[1,7,30,90].map(k=>btn(k===1?'오늘':k+'일',()=>guestBoard(k),days===k?'primary':''))),
  h('div','usageSummary',unit('방문 브라우저',t.visitors),unit('비회원 검사',t.guests),unit('회원 검사',t.members)),
  small('익명 브라우저 수는 실제 인원과 다를 수 있어요. 회원 검사에는 QR 모임에서 요청한 검사도 포함됩니다.'),
  hd('검사별 완료 건수'),h('div','allowGrid',quotaKeys.map(k=>div(small(quotaNames[k]),b(num(t[k])+'건')))),
  note('한도 도달 후 요청 '+num(t.blocked)+'건 · 하루 5회 이상 막힌 브라우저 '+num(t.repeat)+'개'),
  small('반복 요청은 참고 지표예요. 개인이나 부정 사용 여부는 알 수 없어요.'),
  hd('오늘의 비회원 한도'),allowanceGrid(a),primary('검사별 무료 횟수 설정',limitsEditor),
  hd('이용 추이'),group,rows,small('기간 안의 검사 완료 건수와 제한된 요청 수입니다. 주별 기준은 월요일입니다.'),
  bar(btn('새로고침',()=>guestBoard(days)),btn('아이디별 사용량',()=>usageBoard()),flat('내 정보',accountMenu)))
}
async function usageBoard(days=7,q='',filter='all',start=0){
 if(member?.role!=='operator')return accountMenu()
 const {from,to,totals:t,items}=await accountAPI('usage',{days,q,filter,start})
 if(member?.role!=='operator')return
 const n=x=>x.toLocaleString('ko-KR')
 const find=form([field('query','아이디 검색',q,{type:'search',maxLength:24,placeholder:'전체 또는 일부 입력',autocapitalize:'none',spellcheck:false})],'검색',d=>usageBoard(days,d.query.trim(),filter))
 find.className='memberSearch'
 const stat=(key,value)=>div(small(key),b(value))
 const list=items.map(x=>h('div','usageLine',b([x.login,recoveryLabel(x.recovery)]),h('span','',n(x.completed)),h('span','',n(x.saved)),h('span',x.failed?'hasError':'',x.failed?'있음':'없음')))
 modal('아이디별 사용량',btn('비회원 사용량과 무료 횟수',()=>guestBoard()),
  small((days===1?to:from+' ~ '+to)+' · 한국 시간'),
  h('div','usagePeriod',[1,7,30,90].map(k=>btn(k===1?'오늘':k+'일',()=>usageBoard(k,q,filter),days===k?'primary':''))),
  find,bar(btn(filter==='errors'?'전체 보기':'오류 있는 아이디만',()=>usageBoard(days,q,filter==='errors'?'all':'errors')),q&&flat('검색 지우기',()=>usageBoard(days,'',filter))),
  h('div','usageSummary',stat('검사 완료',n(t.completed)+'건'),stat('결과 저장',n(t.saved)+'건'),stat('오류 계정',n(t.errors)+'명')),
  row(b('조회 계정 '+n(t.n)+'개'),flat('새로고침',()=>usageBoard(days,q,filter,start))),
  t.n>0&&Number.isInteger(t.missing)&&small('복구 이메일 등록 '+n(t.n-t.missing-t.pending)+'명 · 미등록 '+n(t.missing)+'명'+(t.pending?' · Google 재확인 필요 '+n(t.pending)+'명':'')),
  items.length?div(h('div','usageLine usageHeader',h('span','','아이디'),'완료','저장','오류'),list):note('조건에 맞는 계정이 없어요.'),
  bar(start>0&&btn('이전',()=>usageBoard(days,q,filter,start-10)),start+10<t.n&&btn('다음',()=>usageBoard(days,q,filter,start+10)),flat('내 정보',accountMenu)),
  h('details','accountDetails',h('summary','','집계 기준'),
   p('로그인 후 검사 결과를 새로 계산한 횟수예요. 여럿 비교는 한 번에 1건이고, 개별 관계를 다시 계산하면 별도로 셉니다. 예시, 저장한 결과 열기, 다음 페이지는 제외해요.'),
   p('결과 저장은 클라우드에 새로 저장한 횟수예요. 나중에 삭제해도 횟수는 유지됩니다. 내 정보 저장과 기기 기록 이전은 제외해요.'),
   p('오류는 검사 또는 결과 저장 요청이 서버에서 실패한 적이 있으면 표시해요. 입력 오류가 포함되며, 기기에서 중단된 요청은 알 수 없어요.'),
   small('2026년 12월 31일 기능 적용 이후부터 집계합니다. 운영자는 이 화면에서 점수와 해설을 볼 수 없어요.')))
}
const dashboardButton=()=>btn('행사 대시보드',()=>eventBoard())
const eventTime=n=>new Date(n).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const pct=(n,d)=>n==null||!d?'미측정':(n*100/d).toFixed(1)+'%'
async function personal(op,d={}){
 if(!member)throw Error('로그인 후 이용해 주세요.')
 const current=member
 const out=await accountAPI(op,{...d,account:current.id,session:current.expires})
 if(current!==member)throw Error('다시 로그인해 주세요.')
 return out
}
function csvFile(rows){
 const quote=x=>'"'+String(x??'미측정').replace(/^[\s]*[=+\-@]/,"'$&").replace(/"/g,'""')+'"'
 const a=h('a'),url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.href=url;a.download='luonel-events.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
async function eventBoard(days=30,all=member?.role==='operator',offset=0){
 if(!canHost())return accountMenu()
 const {totals:t,items,all:whole}=await personal('eventBoard',{days,all,offset})
 const goPage=n=>eventBoard(days,whole,n)
 const download=()=>csvFile([['번호','행사','종료 일시 KST','방식','종료','참여','동의','상호 수락 인원'],...items.map(x=>[x.ref,x.label,eventTime(x.ended),modes[x.kind],x.automatic?'만료':'직접',x.participants,x.consenting,x.connected])])
 const details=x=>{
  const meter=h('progress')
  meter.max=x.consenting||1;meter.value=x.connected||0;meter.setAttribute('aria-label','집계 동의자 중 상호 수락 인원')
  return panel(row(pill(x.automatic?'자동 종료':'직접 종료'),small(eventTime(x.ended)+' · 한국 시간')),
   hd(x.label||'행사 '+x.ref),small(modes[x.kind]+' · '+x.ref),
   p('참여 '+x.participants+'명'),x.connected===null?small('상호 수락 미측정 · 동의자 5명 미만 또는 다른 운영 방식'):
    div(b('동의 '+x.consenting+'명 중 상호 수락 '+x.connected+'명 · '+pct(x.connected,x.consenting)),div(meter)))
 }
 base(title('행사 대시보드'),p((whole?'전체 진행자':'내가 연 행사')+' · 최근 '+days+'일'),
  bar(...[7,30,90].map(n=>(n===days?primary:btn)(n+'일',()=>eventBoard(n,whole))),btn('새로고침',()=>goPage(0))),
  member.role==='operator'&&btn(whole?'내 행사만 보기':'전체 행사 보기',()=>eventBoard(days,!whole)),
  panel(hd('행사 '+t.events+'회 · 누적 참여 '+t.participants+'명'),
   b('상호 수락 '+pct(t.connected,t.consenting)),
   p(t.measured?'측정한 '+t.measured+'회에서 동의 '+t.consenting+'명 중 '+t.connected+'명':'집계 가능한 상호 수락 결과가 없어요.'),
   small('자동 종료 '+t.automatic+'회 · 미측정 '+(t.events-t.measured)+'회. 진행자와 퇴장자를 빼고 행사별로 한 번씩 셉니다. 실출석이나 재대화 수치와 달라요.')),
  items.length?bar(btn('이 페이지 CSV 저장',download),small((offset+1)+'–'+(offset+items.length)+' / '+t.events+'회')):note('아직 저장한 행사가 없어요. 새 모임에서 행사 통계를 켜고 참여자가 있는 상태로 종료해 보세요.'),
  items.map(details),bar(offset>0&&btn('이전',()=>goPage(offset-20)),offset+items.length<t.events&&btn('다음',()=>goPage(offset+20))),
  small('행사 통계를 켠 새 모임에 한해 종료 시 합계를 최대 90일 보관합니다. 합계 없이 종료하거나 참여자가 없는 경우는 제외합니다.'),
  bar(btn('내 모임 목록',roomList),flat('내 정보',accountMenu)))
}
const sideName=side=>side==='lu'?'루':'오'
const ringName=x=>sideName(x.side)+' · '+x.tag.slice(-8)
const tagUrl=tag=>'https://v2s.luonel.com/#ring='+tag
function loginAndReturn(target){
 try{sessionStorage.setItem('pair-after-login',JSON.stringify({target,until:Date.now()+600000}))}catch{}
 signIn()
}
function afterLogin(){
 try{
  const key='pair-after-login',raw=sessionStorage.getItem(key)
  sessionStorage.removeItem(key)
  const saved=JSON.parse(raw)
  if(saved?.until>Date.now()&&/^(events|rings|ring=[a-f0-9]{32})$/.test(saved.target))return saved.target
 }catch{}
 return ''
}
function saveNdef(x){
 const uri=new TextEncoder().encode(x.url)
 const bytes=new Uint8Array([0xd1,1,uri.length+1,0x55,0,...uri])
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
 const download=h('a');download.href=url;download.download='ring-'+x.tag.slice(-8)+'.ndef';download.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function issueRing(side){
 ask(sideName(side)+' 키링 주소를 발급할까요?','등록 코드는 지금 한 번만 표시돼요. 주소와 코드를 분리해 보관하세요.',async()=>{
  const x=await personal('ringIssue',{side,confirm:true}),canvas=qrImage(x.matrix)
  canvas.setAttribute('aria-label','키링 공개 주소 QR')
  const code=x.code.match(/.{4}/g).join('-')
  const save=()=>{const a=h('a');a.href=canvas.toDataURL();a.download='ring-'+x.tag.slice(-8)+'.png';a.click()}
  base(title(ringName(x)),hd('키링에 기록할 공개 주소'),canvas,field('link','NDEF · URI',x.url,{readOnly:true,maxLength:100}),
   bar(copySecret('주소 복사',x.url),btn('QR 저장',save),btn('NDEF 파일 저장',()=>saveNdef(x))),hd('소유자에게 따로 줄 등록 코드'),
   field('code','최초 한 번만 표시',code,{readOnly:true}),copySecret('등록 코드 복사',code),
   note('코드는 태그나 공개 QR에 넣지 마세요. 등록 기한은 '+eventTime(x.expires)+' 한국 시간까지입니다. 잃어버리면 미등록 발급을 취소하고 새로 발급하세요.'),
   btn('기록 완료 · 목록으로',ringsHome))
 })
}
function stopRing(x,discard=false){
 ask(discard?'발급을 취소할까요?':'이 키링을 영구 해제할까요?',ringName(x)+'의 주소와 등록 코드가 작동하지 않게 됩니다. 저장한 질문도 사라져요. 다시 사용하려면 새 주소로 기록해야 합니다.',async()=>{
  await personal(discard?'ringDiscard':'ringRemove',{tag:x.tag,confirm:true});await ringsHome();tell('기존 키링 주소를 해제했어요.')
 })
}
function claimForm(tag=''){
 return form([!tag&&field('tag','키링 공개 주소 또는 번호','',{maxLength:110,required:true}),
  field('code','동봉된 등록 코드 24자리','',{required:true,maxLength:40,type:'password',autocomplete:'off'}),
  tick('confirm','이 계정에 연결합니다. 등록 코드는 한 번만 사용할 수 있고 연결은 영구 해제 또는 탈퇴할 때까지 유지됩니다.',true)],'내 계정에 연결',async d=>{
   const id=tag||d.tag.trim().replace(/^https:\/\/v2s\.luonel\.com\/#ring=/,'')
   if(!/^[a-f0-9]{32}$/.test(id))throw Error('키링의 공개 주소를 확인해 주세요.')
   await personal('ringClaim',{tag:id,code:d.code.toLowerCase().replace(/[\s-]/g,''),confirm:d.confirm})
   await ringsHome();tell('내 키링으로 연결했어요.')
  })
}
async function keepCard(question,chosen){
 if(!member)return accountMenu()
 const list=chosen?[chosen]:(await personal('ringList')).items
 if(!list.length)return modal('먼저 키링을 연결해 주세요.',btn('내 키링',ringsHome))
 modal('내 질문 한 장',p(question),small('선택한 키링에 질문만 저장합니다. 이전 질문은 교체됩니다. 내 계정에서만 볼 수 있고 직접 지우거나 키링을 해제하면 삭제돼요.'),
  list.map(x=>btn(ringName(x)+'에 저장',async()=>{
   await personal('ringCard',{tag:x.tag,prompt:question,confirm:true});close();tell('키링에 질문을 저장했어요.')
  },'wide')))
}
function myCard(x){
 return panel(hd(ringName(x)),small('연결일 '+eventTime(x.linked)),x.prompt?div(p(x.prompt),
  btn('질문 지우기',()=>ask('질문을 지울까요?','키링 연결은 그대로 유지돼요.',async()=>{await personal('ringCard',{tag:x.tag,prompt:'',confirm:true});await ringsHome()}))):small('대화 질문을 열어 마음에 드는 한 장을 골라 보세요.'),
  bar(primary('질문 열기',()=>ringLanding(x.tag)),btn('분실 · 영구 해제',()=>stopRing(x))))
}
async function ringsHome(){
 if(!member)return loginAndReturn('rings')
 const {items,pending}=await personal('ringList')
 base(title('내 키링'),p(member.login+' 님 · '+items.length+' / 20개'),
  items.map(myCard),h('details','',h('summary','','새 키링 연결'),claimForm()),
  small('공개 주소만으로는 소유자를 알 수 없어요. 등록 코드가 없는 공용 질문 카드에는 계정을 연결할 수 없습니다.'),
  member.role==='operator'&&div(hd('키링 발급'),p('공개 주소는 태그에, 등록 코드는 별도 동봉 카드에 넣어 주세요.'),
   bar(btn('루 발급',()=>issueRing('lu')),btn('오 발급',()=>issueRing('o'))),
   h('details','',h('summary','','미등록 '+pending.length+'개 · 발급 후 90일 유효'),
    pending.map(x=>div(h('b','ring-stamp',ringName(x)),small(eventTime(x.issued)),bar(copySecret('주소 복사',tagUrl(x.tag)),btn('NDEF 파일 저장',()=>saveNdef({...x,url:tagUrl(x.tag)})),btn('발급 취소',()=>stopRing(x,true))))))),
  flat('내 정보',accountMenu))
}
async function ringLanding(tag){
 const {side}=await accountAPI('ringInfo',{tag})
 if(!side)return base(hd('사용할 수 없는 키링입니다.'),p('주소가 만료되었거나 해제됐어요.'),btn('루오넬 홈',home))
 const own=member?(await personal('ringList')).items.find(x=>x.tag===tag):null
 await openQuestions(side,{tag,own})
}
function topicFields(v={}){
 return [field('film','영화 제목 · 선택',v.film||'',{maxLength:48}),
 field('lu','루 · 이 영화만의 질문',v.lu||'',{maxLength:110,placeholder:'예시 · 마지막 장면에서 왜 돌아섰을까요?'}),
 field('o','오 · 다른 시선의 질문',v.o||'',{maxLength:110,placeholder:'예시 · 주인공에게 어떤 말을 해 주고 싶나요?'}),
 small('공통 첫 질문 다음에 보여요. 직접 쓴 질문은 참가자가 개인 키링에 저장할 수 있으니 개인정보를 적지 마세요.')]
}
function editTopics(s){
 modal('영화와 질문 설정',form(topicFields(s.topics),'모임에 반영',d=>change('topics',d)))
}
async function openQuestions(side,ring=null){
 let room=null
 try{const r=await api('poll');if(r.me||r.owner)room=r}catch{tell('모임을 확인하지 못해 공통 질문을 보여 드립니다.')}
 conversationCard(side,room,ring)
}
function accountMenu({emailNotice}={}){
 modal('내 정보',h('div','betaCard',pill('CLOSED BETA'),hd(member?member.login+' 님':'루오넬 페어'),
  p(member?roleNames[member.role]+' · '+until(member.expires)+'까지 로그인 유지':'초대받은 분만 가입할 수 있어요. 성향과 궁합, QR 참여는 로그인 없이 이용하세요.'),
  !member&&bar(primary('로그인',()=>signIn()),btn('초대 코드로 가입',()=>signIn(true)))),
  !member&&socialButtons(),
  member&&(emailNotice||btn('복구 이메일 관리',manageEmail,'wide')),
  member&&availableSocial.length>0&&btn('간편 로그인 관리',socialManage,'wide'),
  member&&small('운영자는 아이디별 복구 이메일 등록 상태와 최근 90일의 검사 완료·결과 저장 건수, 오류 여부를 확인할 수 있어요. 이 화면에는 이메일 주소, 점수, 해설이 표시되지 않아요.'),
  member&&bar(primary('메시지함',mailHome),btn('내 프로필',editProfile)),
  member&&bar(btn('내 키링',ringsHome),canHost()&&dashboardButton()),
  sub(member?'내 클라우드 저장함':'비회원 저장함'),small(storageNote()),
  bar(btn('저장함 열기',saved),btn('내 생년월일 관리',()=>go('self'))),
  member?h('div','syncBox',small('가입 전이나 이전 버전에서 이 기기에 저장한 기록은 직접 선택해 옮길 수 있어요.'),migrationButton()):p('가입 후 새로 저장하는 기록은 휴대폰과 PC에서 볼 수 있어요. 기존 기록은 동의한 항목만 옮겨요.'),
  canHost()&&bar(primary('파티 관리',party),btn('QR 모임 관리',()=>go('member'))),
  member?.role==='operator'&&btn('신고 관리',()=>reportBoard(),'primary wide'),
  member?.role==='operator'&&btn('비회원 사용량과 무료 횟수',()=>guestBoard(),'primary wide'),
  member?.role==='operator'&&btn('아이디별 사용량',()=>usageBoard(),'primary wide'),
  member?.role==='operator'&&btn('초대와 권한 관리',()=>manageBeta(),'primary wide'),
  member?.role==='operator'&&btn('비밀번호를 잊었어요 · 관리 PC로 재설정',operatorReset,'wide'),
  member&&h('details','accountDetails',h('summary','','비밀번호와 복구 코드'),
   small(member.hasRecovery?'복구 코드를 발급했어요. 새로 발급하면 이전 코드는 만료돼요.':'현재 비밀번호로 복구 코드를 미리 발급해 두세요. 비밀번호를 잊었을 때 쓸 수 있어요.'),
   btn('이메일로 비밀번호 재설정',forgotEmail,'wide'),
   bar(btn(member.hasRecovery?'복구 코드 재발급':'복구 코드 발급',()=>credentialsMenu('recovery')),btn('비밀번호 변경',()=>credentialsMenu('changePassword')))),
  member&&bar(btn('로그아웃',async()=>{await accountAPI('logout');resetAccount()}),flat('회원 탈퇴',()=>ask('탈퇴할까요?','이 계정과 클라우드 기록, 이 브라우저의 회원 저장 기록을 삭제해요. 신고된 자료는 접수일부터 30일간 별도로 보관해요. 다른 기기의 회원 기록도 다시 열 수 없어요. 참여 중인 모임은 먼저 나가거나 종료하세요.',async()=>{
   const current=await api('poll')
   if(!current.expired||canHost()&&(await api('rooms')).items.length)throw Error('페어 · QR에서 모임을 먼저 종료하거나 나가 주세요.')
   await accountAPI('withdraw',{id:member.id,confirm:true})
   try{for(const name of [shelfKey,selfKey])localStorage.removeItem(storageName(name))}finally{resetAccount()}
  }))),flat('이용 안내',help))
}
function attendee(){
 page='party';tabs()
 base(h('section','betaCard',pill('PARTY · 참가자'),title('매칭 파티에 초대받으셨나요?'),
  p('휴대폰 카메라로 주최자의 QR을 찍거나 초대 링크를 여세요. 가입하지 않아도 참여할 수 있어요.'),
  primary('참여 중인 모임 확인',async()=>{const s=await api('poll');if(s.expired)return tell(s.locked?'모임을 만든 계정으로 로그인해 주세요.':'아직 참여 중인 모임이 없어요. 주최자의 QR을 확인하세요.');return display(s)})),
  panel(hd('참여 전에 알아두세요'),p('모임 이름과 결과 공개 범위를 확인한 뒤 동의해 주세요. 참가 정보는 모임 종료 시 삭제되며 최대 24시간 유지돼요. 신고된 메시지와 대화명은 접수일부터 30일간 별도 보관돼요.'),
  small('모임은 지정된 관리자만 만들 수 있어요. 가입 초대 코드와 모임 QR은 서로 달라요.'),!member&&flat('관리자 로그인',()=>signIn())))
}


// A personal input is independent of saved reports and party participation.
const selfKey='luonel.self.1'
const embedded=location.pathname==='/inside'&&window.parent!==window
const discoveryHost='https://v2.luonel.com',roomHost='https://v2e.luonel.com'
const parentSite=embedded?(location.ancestorOrigins?.[0]||(document.referrer?new URL(document.referrer).origin:'')):''
let roomPicker=false
function returnToRoom(person){
 if(!roomPicker||parentSite!==roomHost)return false
 return btn('초대 모임 입력란에 불러오기',()=>ask('내 생년월일시를 모임 입력란에 채울까요?','달력, 생년월일과 시각만 전달해요. 모임에 제출하려면 다음 화면에서 별도로 동의해야 해요.',()=>{
  window.parent.postMessage({type:'pair-return',view:'room',value:data(person)},roomHost)
 }))
}

async function loadSelf(revision){
 const raw=member?null:await storageValue(selfKey)
 const v=member?await cloudItem({id:'self',revision}):raw?JSON.parse(raw):null
 if(!v)return null
 if(typeof v.date!=='string'||typeof v.time!=='string'||!['양력','음력','윤달'].includes(v.calendar)||!['','남성','여성','기타'].includes(v.sex))throw Error('저장된 정보를 확인해 주세요.')
 return {...empty(),...data(v),sex:v.sex}
}
// Keep the latest personal report and its exact inputs in a single revision.
async function personalRecord(){
 if(member){
  const {revision}=await cloudStatus()
  return {revision,value:revision?await cloudItem({id:'self',revision}):null}
 }
 const raw=await storageValue(selfKey)
 return {raw,value:raw?JSON.parse(raw):null}
}
function latestReading(v,back){
 return primary('내 성향 다시 보기',()=>{
  result(v.auto.report,['나'],back,false)
  if(roomPicker&&parentSite===roomHost)main.prepend(returnToRoom(v))
 })
}
function personalForm(){
 const opt=tick('remember','내 생년월일시·달력·선택 성별과 최신 성향을 '+(member?'계정에':'이 브라우저에')+' 삭제할 때까지 자동 저장하는 데 동의해요. 페어 화면에서 함께 사용하며 모임에는 자동 공개하지 않아요.')
 const check=input(opt),notice=small('저장하지 않아도 검사할 수 있어요.'),tools=div()
 const person=mine,fields=birth(person,'',false)
 const f=form([tools,fields,rangeHelp(),opt,notice],'내 성향 확인하기',async(d,formEl)=>{
  const own={...data(person),sex:person.sex||''},prior=snapshot
  const ok=d.remember&&prior&&!check.disabled
  const {report}=await api('direct',{people:[data(own)],personal:true})
  if(!formEl.isConnected)return
  let msg=''
  if(ok&&check.checked){
   try{
    const value={...own,auto:{when:Date.now(),report,consent:'personal-1'}}
    if(member)await saveCloud('self',value,prior.revision)
    else{
     if((await storageValue(selfKey))!==prior.raw)throw Error('저장 정보가 바뀌었어요.')
     await storageValue(selfKey,JSON.stringify(value))
    }
    msg='내 정보와 성향을 자동 저장했어요.'
   }catch(e){msg='검사는 완료했지만 자동 저장하지 못했어요. '+e.message}
  }
  if(!formEl.isConnected)return
  result(report,['나'],()=>go('self'),true)
  if(roomPicker&&parentSite===roomHost)main.prepend(returnToRoom(own))
  if(msg)tell(msg)
 })
 let snapshot=null,dirty=false,turn=0
 check.disabled=true
 fields.addEventListener('input',()=>{
  if(!dirty&&snapshot?.value?.auto){
   check.checked=false
   notice.textContent='내 정보 변경 시 다시 체크하면 기존 생일과 성향을 교체해요. 다른 사람의 정보는 저장하지 마세요.'
  }
  dirty=true
 })
 async function restore(){
  const id=++turn
  try{
   const state=await personalRecord()
   if(!f.isConnected||id!==turn)return
   const v=state.value
   if(snapshot&&state.revision===snapshot.revision&&state.raw===snapshot.raw){check.disabled=false;return}
   snapshot=state;check.disabled=false
   check.checked=!!v?.auto&&!dirty
   tools.replaceChildren()
   if(!dirty){
    const values=v||(id===1?person:empty())
    for(const key of ['calendar','date','time','sex']){
     person[key]=values[key]||''
     f.elements.namedItem(key).value=person[key]
    }
   }
   if(v?.auto){
    tools.append(bar(latestReading(v,()=>go('self')),returnToRoom(v),flat('자동 저장 끄고 삭제',()=>ask('생일과 성향을 삭제할까요?',(member?'모든 기기에서':'이 브라우저에서')+' 자동 저장한 내 정보와 성향을 지워요. 따로 저장한 결과는 유지돼요.',async()=>{
     if(member)await cloud('delete',{id:'self',revision:state.revision,confirm:true})
     else{
      if((await storageValue(selfKey))!==state.raw)throw Error('저장 정보가 바뀌었어요. 다시 열어 주세요.')
      await storageValue(selfKey,null)
     }
     mine=empty();go('self');tell('자동 저장을 끄고 삭제했어요.')
    }))))
    notice.textContent='최근 성향은 검사 횟수 차감 없이 다시 볼 수 있어요. 체크를 풀면 이번 검사는 저장하지 않아요.'
   }else if(v)notice.textContent='이전에 저장한 내 정보를 불러왔어요. 동의하면 성향도 함께 저장해요.'
  }catch{check.disabled=true;notice.textContent='저장 정보를 불러오지 못했어요. 지금은 저장 없이 검사할 수 있어요.'}
 }
 f.setAttribute('data-cloud-profile','');f.refresh=restore
 queueMicrotask(restore)
 return f
}
function selfTools(){
 const area=div()
 async function render(){
  let revision=null,stored
  if(member){
   const state=await cloudStatus()
   revision=state.revision;stored=!!revision
  }else{
   try{stored=localStorage.getItem(selfKey)!==null}catch{area.replaceChildren(small('이 브라우저는 저장을 허용하지 않아요. 입력과 분석은 계속할 수 있어요.'));return}
  }
  if(page==='self'&&stored){
   const previous=member?await cloudItem({id:'self',revision}):JSON.parse(await storageValue(selfKey))
   if(previous?.auto){area.replaceChildren();return}
  }
  const load=async()=>{
   const v=await loadSelf(revision)
   if(!v)throw Error('저장된 내 정보가 없어요.')
   Object.assign(mine,v);go(page);tell('내 정보를 불러왔어요. 내용을 확인해 주세요.')
  }
  const remove=()=>ask('저장한 내 정보를 지울까요?',(member?'이 계정의 모든 기기에서 저장한 내 정보를 지웁니다.':'이 브라우저에 저장한 내 정보를 지웁니다.')+' 현재 입력란과 자동 저장한 성향도 지워요. 따로 저장한 결과와 모임 기록은 유지돼요.',async()=>{
   if(member)await cloud('delete',{id:'self',revision,confirm:true})
   else await storageValue(selfKey,null)
   mine=empty();go(page);tell('저장한 내 정보를 지웠어요.')
  })
  const save=()=>{
   const v={...data(mine),sex:mine.sex||''}
   modal(stored?'내 정보 바꾸기':'내 정보 저장',p('생년월일, 달력 종류, 입력한 시각과 성별만 저장해요. 자동 저장한 성향이 있다면 지워져요. '+storageNote()),
    form([tick('agree',stored?'기존 내 정보를 이 내용으로 바꿀게요.':member?'이 계정에 내 정보를 저장할게요.':'이 기기에 내 정보를 저장할게요.',true)],'확인하고 저장',async(d,f)=>{
     await api('direct',{people:[data(v)],purpose:'validation'})
     if(!f.isConnected||!dialog.open||!d.agree)return
     if(member)await saveCloud('self',v,revision)
     else await storageValue(selfKey,JSON.stringify(v))
     go('self');tell(member?'내 정보를 계정에 저장했어요.':'내 정보를 이 기기에 저장했어요.')
    }))
  }
  area.replaceChildren(bar(page==='self'&&btn(stored?'생일만 저장':'내 정보 저장',save),stored&&btn('내 정보 불러오기',load),stored&&flat('내 정보 삭제',remove)))
 }
 const refresh=()=>render().catch(e=>area.replaceChildren(note(e.message,btn('다시 확인',refresh))))
 if(member){
  area.setAttribute('data-cloud-profile','')
  area.refresh=refresh
  area.append(small('계정에 저장한 내 정보를 확인하고 있어요.'))
 }
 refresh()
 return area
}

// Copy only direct inputs. QR participation and group records never feed this save path.
function pairSnapshot(people){
 if(!Array.isArray(people)||people.length!==2)throw Error('두 사람의 정보를 확인해 주세요.')
 return people.map(person=>{
  if(!person||typeof person.name!=='string'||person.name.length>18||
   !['양력','음력','윤달'].includes(person.calendar)||!['','남성','여성','기타'].includes(person.sex??'')||
   typeof person.date!=='string'||typeof person.time!=='string')throw Error('두 사람의 입력 내용을 확인해 주세요.')
  return {...data(person),name:person.name.trim(),sex:person.sex||''}
 })
}
const pairNames=people=>people.map((v,i)=>sexLabel(v,i?'상대':'나'))
function loadDuo(record){
 const people=pairSnapshot(record.people)
 const restore=()=>{
  ;[mine,other]=people
  go('duo')
  tell('두 사람 정보를 불러왔어요. 수정 후 저장하면 새 기록으로 남아요.')
 }
 if([mine,other].some(p=>p.date||p.time||p.name||p.sex||p.calendar!=='양력')){
  return ask('두 사람 정보를 불러올까요?','현재 입력란을 저장한 내용으로 바꿔요. 기존 저장 기록은 유지돼요.',restore)
 }
 restore()
}
function saveDuo(inputPeople,report){
 const people=pairSnapshot(inputPeople),names=pairNames(people)
 const label=names.join(' × ')
 const title=field('title','저장할 이름',label,{required:true,maxLength:60})
 modal('두 사람 정보와 결과 저장',form([title,
  p('두 사람의 이름 또는 별칭, 선택한 성별, 양력·음력 구분, 생년월일과 입력한 시각, 궁합 결과를 함께 저장해요.'),
  small(storageNote()+' 저장할 때마다 새 기록이 생겨요.'),
  tick('allowPair',member?'두 사람 모두 이 계정의 클라우드에 정보를 저장하는 데 동의했어요.':'두 사람 모두 이 브라우저에 정보를 저장하는 데 동의했어요.',true)
 ],'저장하기',async(d,f)=>{
  if(!d.allowPair)throw Error('두 사람의 저장 동의를 확인해 주세요.')
  const value=report||(await api('direct',{people:people.map(data)})).report
  if(!f.isConnected||!dialog.open||!f.elements.allowPair.checked)return
  if(!value?.traits)throw Error('궁합을 확인하지 못했어요. 다시 시도해 주세요.')
  const item={kind:'duo',people,names,report:value,label:d.title.trim()||label,id:crypto.randomUUID(),when:Date.now()}
  await addResult(item)
  close()
  openDuo(item)
  tell('저장함에서 두 사람 정보와 궁합을 다시 볼 수 있어요.')
 }))
}
function openDuo(item){
 result(item.report,item.names,saved,'saved',{record:item})
}
function direct(two){
 const people=two?[mine,other]:[mine]
 const head=two?intro('우리 둘의 궁합','서로 채워 주는 부분과 닮은 점을 살펴보세요. 성별은 표시용이며 궁합 점수는 생년월일시로 계산해요.'):div(title('나는 어떤',h('br'),h('em','','사람일까?')),p('내가 편한 대화 방식과 약속을 잡는 습관을 알아보세요. MBTI와 에니어그램도 함께 볼 수 있어요.'))
 const formEl=!two?personalForm():form([two?h('div','two',people.map((a,i)=>card(sub(i?'상대방':'나'),birth(a,'p'+i)))):birth(mine,'',false),rangeHelp()],two?'두 사람 궁합 보기':'내 성향 확인하기',()=>compare(people,()=>direct(two),two))
 const content=div(head,quotaNotice(two?'duo':'solo'),two&&bar(btn('저장한 두 사람 불러오기',()=>showShelf(true))),formEl,
  two&&btn('두 사람 정보와 결과 저장',()=>{if(formEl.reportValidity())saveDuo(people)},'wide'),selfTools(),bar(!two&&btn('91가지 성향 사전',glossary),btn('가상 예시로 보기',()=>compare(two?[sample(13),sample(26)]:[sample(13)],()=>direct(two),two,true)),flat(two?'회원 동의로 보기 →':'두 사람 궁합 →',()=>go(two?'member':'duo'))),small((two?'두 사람 정보는 자동 저장하지 않아요. ':'나의 성향은 동의한 경우에만 자동 저장해요. ')+(member?'저장하면 계정에 동기화돼요.':'저장하면 이 브라우저에만 남아요.')+' 다른 분의 정보는 허락받은 범위에서만 사용하세요.'))
 if(two)return show(content)
 const reel=h('section','reel')
 show(h('div','landing',content,reel))
 startReel(reel)
}
async function compare(people,prev,directPair=false,demo=false){
 const inputs=directPair?pairSnapshot(people):people
 const {report}=await api('direct',{people:inputs.map(data),purpose:demo?'demo':undefined})
 result(report,pairNames(inputs),prev,true,directPair?{people:inputs}:null)
}
const easy=[
 ['내 방식으로 해 보고 싶어요','시작한 일은 끝까지 꼼꼼하게 확인해요','막히면 혼자 더 해 보는 편이에요','다른 생각이 떠오르면 하던 일을 잠시 멈춰요','작은 일 하나를 끝내도 뿌듯해요','한 가지에 빠지면 시간 가는 줄 몰라요'],
 ['직접 해 보면 더 잘 배워요','정해진 순서가 있으면 배울 때 편해요','왜 그런지 알면 오래 기억해요','왜 배우는지 알아야 마음이 움직여요'],
 ['스스로 정한 기준을 지키고 싶어요','누군가를 도울 때 보람을 느껴요','목표가 분명하면 힘이 나요','나만의 방식으로 표현하고 싶어요','생각할 시간이 충분해야 편해요','다른 방법도 하나쯤 준비해 두면 안심돼요','새로운 경험을 기대해요','중요한 일은 직접 이끌고 싶어요','사람들 사이에서 접점을 찾아요'],
 ['기쁜 일이 생기면 나누고 싶어요','불편한 일이 생기면 바로 풀고 싶어요','걱정이 생기면 마음에 오래 남아요','결정한 일도 한 번 더 생각해 봐요','아쉬운 순간을 오래 떠올려요','위험할 수 있는 일을 미리 살펴요','뜻밖의 일에 놀라면 잠깐 멈춰요'],
 ['생각을 정리한 뒤 움직여요','내 마음이 어떤지 먼저 살펴요','몸으로 느끼는 감각을 따라가요'],
 ['누군가와 얘기하면 기운이 나요','혼자 조용히 쉬면 기운이 나요','그날에 따라 혼자 쉬기도, 사람을 만나기도 해요'],
 ['실제 예를 들으면 금방 이해해요','전체 그림부터 알면 이해가 쉬워요','큰 그림과 구체적인 예가 모두 필요해요'],
 ['결정할 때 이유와 조건을 먼저 따져요','결정이 사람들에게 어떤 영향을 줄지 먼저 생각해요','조건과 사람의 마음을 함께 살펴요'],
 ['약속은 미리 정해 두면 마음이 편해요','약속은 그날 상황에 맞춰 정하는 게 편해요','중요한 약속만 미리 정해 두는 편이에요'],
 null,null,null,null,
 ['먼저 만나자고 말하는 편이에요','상대가 제안하면 내 의견을 보태요'],
 ['생각이 떠오르면 바로 말해요','할 말을 정리한 뒤에 이야기해요','편한 자리에서는 바로 말하고 중요한 자리에서는 생각을 정리해요'],
 ['새로운 사람을 여럿 만나는 게 즐거워요','가까운 몇 명과 깊이 얘기하는 게 좋아요'],
 ['모임에서는 직접 참여하고 싶어요','처음엔 분위기부터 살피는 편이에요'],
 ['활기찬 활동을 좋아해요','조용한 활동이 편해요'],
 null,
 ['설명할 때 예시부터 꺼내요','설명할 때 큰 흐름부터 말해요'],
 ['아이디어를 들으면 가능한지 따져 봐요','아직 해 보지 않은 가능성을 상상해요'],
 ['한번 따라 해 보면 익히기가 쉬워요','원리를 먼저 이해하고 따라 해 봐요'],
 ['익숙한 방법부터 시도해요','새로운 방법을 떠올리는 게 재미있어요'],
 ['어디에 쓸 수 있는지가 중요해요','어떤 의미가 있는지 알고 싶어요'],
 null,
 ['이유를 차근차근 설명하며 설득해요','상대의 마음을 헤아리며 설득해요'],
 ['문제가 생기면 원인을 먼저 찾아요','문제가 생기면 사람들의 기분을 먼저 살펴요'],
 ['궁금한 건 바로 질문해요','여러 의견이 어울리는 지점을 찾아요'],
 ['더 나아질 점이 먼저 눈에 들어와요','상대의 이야기를 끝까지 들어 줘요','상대가 원하는지 보고 조언할지 정해요'],
 ['어떤 결과를 냈는지 먼저 봐요','얼마나 애썼는지 먼저 봐요'],
 ['의견이 달라도 중요한 기준은 지키고 싶어요','의견이 다르면 둘 다 괜찮은 방법을 찾아요','중요한 건 지키고 나머지는 조율해요'],
 ['원하는 걸 분명하게 말해요','상대가 부담을 느끼지 않게 부탁해요'],
 ['계획이 바뀌면 다른 방법을 금방 찾아요','한번 정한 계획은 되도록 지키고 싶어요','작은 변경은 괜찮지만 큰 변화에는 준비가 필요해요'],
 ['가능한 방법을 여러 개 생각해 둬요','순서와 준비물을 정리해 두면 편해요'],
 ['내 속도에 맞춰 여유 있게 해요','정한 순서대로 하나씩 처리해요'],
 ['해 보지 않은 일에도 먼저 도전해요','익숙한 것부터 천천히 시작해요']
]
for(const [i,j] of [[9,5],[10,6],[11,7],[12,5],[18,6],[24,7]])easy[i]=easy[j]
const scenes={
 5:['지친 날 저녁','친구한테 “오늘 이런 일이 있었어” 하고 털어놓다 보면 한결 가벼워져요.','집에 돌아와 잠시 휴대폰을 내려놓고 혼자 있어야 다시 이야기할 힘이 생겨요.','친구와 잠깐 통화한 다음 혼자 산책하고 싶을 수 있어요.'],
 8:['주말 약속을 잡을 때','“토요일 두 시에 역 앞에서 보자”처럼 시간과 장소가 정해지면 안심돼요.','“토요일에 만나서 날씨 보고 정하자”는 말이 편하게 들려요.','만날 시간은 정하고 무엇을 먹을지는 당일에 고르는 식이에요.'],
 14:['의견을 물어볼 때','메뉴를 고를 때 “나는 여기 가고 싶어” 하고 바로 말하는 편이에요.','식당 후보를 살펴보고 나서 “여기가 좋겠다” 하고 답하는 편이에요.','점심 메뉴는 금방 고르지만 여행 계획을 물어보면 생각할 시간이 필요해요.'],
 28:['친구가 고민을 털어놓을 때','“그럼 이렇게 해 보는 건 어때?”라는 말이 먼저 나올 수 있어요.','“그때 많이 힘들었겠다” 하고 이야기를 더 들어 주는 편이에요.','조언이 필요할지 그냥 들어 주면 좋을지 먼저 물어보는 편이에요.'],
 30:['생각이 다를 때','여행에서 꼭 보고 싶은 곳이 있다면 이유를 설명하고 일정에 남겨 두고 싶어요.','각자 가고 싶은 곳을 하나씩 골라 함께 갈 방법을 찾아요.','꼭 가고 싶은 곳 한 군데를 고른 뒤 나머지는 상대에게 맡기는 식이에요.'],
 32:['갑자기 비가 올 때','산책을 못 하게 되면 근처 카페나 전시장을 금방 찾아봐요.','산책을 기대했다면 시간을 조금 늦춰서라도 걸을 수 있는지 먼저 살펴봐요.','잠깐 내리는 비라면 기다리고 오래 올 것 같으면 다른 일정을 찾아봐요.']
}
const shelfKey='luonel.readings.1'
async function readShelf(){
 try{const a=JSON.parse(await storageValue(shelfKey)||'[]');if(Array.isArray(a))return a}catch{}
 throw Error('저장함을 열 수 없어요. 이 브라우저의 사이트 데이터 설정을 확인하세요.')
}
async function writeShelf(a){
 try{await storageValue(shelfKey,a.length?JSON.stringify(a):null)}
 catch{throw Error('저장하지 못했어요. 브라우저의 저장 공간과 사이트 데이터 설정을 확인하세요.')}
}
function saveBtn(label,item,action='결과 저장'){
 const withBirth=item.kind!=='report'
 return btn(action,()=>{
  const title=field('title','저장할 이름',label.slice(0,60),{required:true,maxLength:60})
  modal(member?'계정에 저장':'이 기기에 저장',form([title,
   p(withBirth?(item.kind==='group'?'상세 해설을 다시 보려면 참가자의 이름, 성별, 생년월일시와 순위를 함께 저장합니다. 모두에게 저장 허락을 받았을 때만 이용하세요.':'검색을 이어 볼 수 있도록 내 생년월일시, 검색 조건과 이 페이지의 결과를 함께 저장합니다.'):'표시된 이름과 성별, 점수와 해설을 저장해요. 입력한 생년월일시는 저장하지 않아요.'),
   small(storageNote()),
   (withBirth||member)&&tick('agree',member?(item.kind==='group'||item.names?.length===2?'관련된 분들의 허락을 받았으며 이 계정의 클라우드에 저장하는 데 동의합니다.':'이 계정의 클라우드에 저장하는 데 동의합니다.'):'위 정보를 이 브라우저에 저장하는 데 동의합니다.',true)],'저장하기',async d=>{
    await addResult({...item,id:crypto.randomUUID(),label:d.title.trim()||label,when:Date.now()})
    close();tell('저장했어요. 화면 위 저장함에서 다시 볼 수 있어요.')
   }))
 })
}
async function addResult(item){
 if(member)return saveCloud(item.id,item)
 await writeShelf([item,...await readShelf()])
}
async function cloudList(){
 const items=[]
 let before
 do{
  const page=await cloud('list',{before})
  items.push(...page.items)
  before=page.before
 }while(before)
 const through=items[0]?.seq
 items.sort((a,b)=>b.when-a.when)
 return {items,through}
}
function saved(){return showShelf(false)}
async function showShelf(pairsOnly){
 const current=main.firstElementChild
 const {items:all,through}=member?await cloudList():{items:await readShelf()}
 if(current!==main.firstElementChild)return
 const list=pairsOnly?all.filter(x=>x.kind==='duo'):all
 const back=()=>showShelf(pairsOnly)
 const latest=pairsOnly?null:(await personalRecord().catch(()=>null))?.value
 if(current!==main.firstElementChild)return
 const full=x=>member?cloudItem(x):x
 async function open(entry){
  const x=await full(entry)
  if(x.kind==='duo')return openDuo(x)
  if(x.kind==='group')return ranks(x.scores,x.list,saved,(a,b,prev)=>compare([a,b],prev),x.pick,x.limit,true)
  if(x.kind==='find')return findNow(x)
  result(x.report,x.names,saved,'saved')
 }
 const remove=x=>ask(x.kind==='duo'?'두 사람 정보와 결과를 삭제할까요?':'이 결과를 삭제할까요?',x.label+' · '+(member?'모든 기기의 계정 저장함에서 삭제합니다. ':'')+'삭제하면 되돌릴 수 없어요.',async()=>{
  if(member)await cloud('delete',{id:x.id,revision:x.revision,confirm:true})
  else await writeShelf((await readShelf()).filter(v=>v.id!==x.id))
  await back()
 })
 const clear=()=>ask('저장한 결과를 모두 지울까요?',(member?'이 목록의 결과를 모든 기기의 계정 저장함에서 삭제합니다.':'이 브라우저의 비회원 결과를 삭제합니다.')+' 함께 저장한 입력 정보도 지워요. 내 생년월일은 별도로 관리해요.',async()=>{
  if(member)await cloud('clear',{through,confirm:true})
  else await writeShelf([])
  await saved()
 })
 const view=h('div','compact',bar(btn('← 서비스로',()=>go(page)),pairsOnly?btn('전체 저장함',saved):all.some(x=>x.kind==='duo')&&btn('두 사람 정보만 보기',()=>showShelf(true)),!pairsOnly&&list.length>0&&flat('전체 삭제',clear)),
 intro(pairsOnly?'저장한 두 사람':member?member.login+' 님의 저장함':'비회원 저장함',pairsOnly?'결과를 바로 보거나 두 사람 정보를 불러와 수정할 수 있어요.':member?'같은 계정으로 로그인한 모든 기기에서 볼 수 있어요. 생년월일시는 내 정보에서 관리하세요.':'이 브라우저에만 저장한 기록이에요. 로그인한 뒤 직접 선택해서 계정으로 옮길 수 있어요.'),
 member&&h('div','syncStrip',pill('클라우드 · '+list.length+'건'),btn('새로고침',back),hasLegacy()&&migrationButton()),
 latest?.auto&&panel(sub('내 성향 · 자동 저장'),bar(latestReading(latest,saved),btn('내 정보 관리',()=>go('self')))),
 list.length?list.map(x=>panel(sub(x.label),small(kindLabel(x)+' · '+new Date(x.when).toLocaleString('ko-KR')),
  bar(primary('다시 보기',()=>open(x)),x.kind==='duo'&&btn('정보 불러오기',async()=>loadDuo(await full(x))),flat('삭제',()=>remove(x))))):
 note(pairsOnly?'저장한 두 사람이 없어요. 두 사람 화면에서 정보를 입력한 뒤 두 사람 정보와 결과 저장을 눌러 주세요.':latest?.auto?'별도로 저장한 결과는 없어요.':'아직 저장한 결과가 없어요.'))
 if(member){
  view.setAttribute('data-cloud-shelf','')
  view.refresh=back
 }
 show(view)
}
function refreshCloud(){
 if(!member||document.visibilityState!=='visible'||dialog.open)return
 const target=main.querySelector('[data-cloud-shelf],[data-cloud-profile]')
 if(target?.refresh)run(target.refresh)()
}
document.addEventListener('visibilitychange',refreshCloud)
window.addEventListener('focus',refreshCloud)

// Cards use a fixed, name-free copy deck. Never snapshot the report DOM.
const cardPrompts=[
 '하루 끝에 지쳤을 때, 어떻게 쉬면 좋을까?',
 '우리 둘이 저녁 모임을 연다면 각자 무엇을 맡을까?',
 '고민이 생기면 들어 줄까, 같이 방법을 찾을까?',
 '같이 보낸 하루 중 어떤 순간을 오래 기억하고 싶어?',
 '둘이 처음 배워 보고 싶은 건 뭐야?'
]
function paintCard(canvas,content,tall){
 const w=1080,H=tall?1920:1350,c=canvas.getContext('2d')
 canvas.width=w;canvas.height=H
 const pair=content.score!=null
 const y=tall?274:104,cy=tall?842:584,end=tall?1614:1240
 const cream='#fff6de',mint='#d7f6bc'
 const font=(size,weight)=>c.font=weight+' '+size+'px P, sans-serif'
 function text(s,x,y,size,weight,color,align='center'){
  font(size,weight);c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y)
 }
 function words(s,y,size,max,weight,color){
  let rows
  do{
   font(size,weight);rows=['']
   for(const word of s.split(' ')){
    const next=(rows.at(-1)+' '+word).trim()
    if(c.measureText(next).width>max)rows.push(word)
    else rows[rows.length-1]=next
   }
   if(rows.length<=2&&rows.every(t=>c.measureText(t).width<=max))break
   size-=2
  }while(size>26)
  rows.forEach((line,i)=>text(line,w/2,y+(i-(rows.length-1)/2)*size*1.27,size,weight,color))
 }
 function bloom(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'#10372e00');c.fillStyle=g;c.fillRect(0,0,w,H)
 }
 function ring(x,y,r1,r2,width,color){
  c.beginPath();c.ellipse(x,y,r1,r2,.506,0,Math.PI*2)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
 const bg=c.createLinearGradient(0,0,w,H)
 bg.addColorStop(0,'#102823');bg.addColorStop(.55,'#164d43');bg.addColorStop(1,'#101f21')
 c.fillStyle=bg;c.fillRect(0,0,w,H)
 bloom(120,cy-280,690,'#63986a90');bloom(980,cy+34,600,'#85c6be73');bloom(830,H+100,550,'#d5884948')
 for(let k=0;k<2;k++){
  const x=396+k*288
  for(let n=6;n>=1;n--)ring(x,cy,278+n*8,380+n*10,1.2,'#fffdd92b')
  const g=c.createLinearGradient(x-200,cy-370,x+200,cy+370)
  g.addColorStop(0,k?'#ccfdbbcc':'#ffedbade');g.addColorStop(.42,'#fffbe522');g.addColorStop(1,k?'#a7f6eae0':'#ffdbaaab')
  ring(x,cy,278,380,6,g)
 }
 bloom(540,cy,430,'#092d2bda')
 ring(519,y,31,46,8,cream);ring(559,y,31,46,8,mint)
 text('LUONEL   PAIR',540,y+90,30,620,cream)
 text(pair?'우리의 채움지수':'나의 관계 성향',540,cy-125,46,550,mint)
 if(pair){
  const score=whole(content.score)
  const size=score.length>4?146:196
  text(score,540,cy+12,size,750,cream)
  text(content.unknown?'출생 시각 미상 · 평균 점수':'서로를 채워 주는 정도',540,cy+162,35,450,cream)
 }else words(content.headline,cy+39,75,766,700,cream)
 const bottom=tall?1355:1025
 text(pair?'둘이 나눌 질문':'내 마음을 전하는 한마디',540,bottom,33,600,mint)
 words('“'+content.line+'”',bottom+98,48,874,550,cream)
 text('루오넬 페어    ·    v2s.luonel.com',540,end,30,500,'#dee6d9')
}
function shareCard(source){
 let tall=false,index=0,file=null,revision=0
 const pair=source.score!=null
 const canvas=h('canvas','sharePreview')
 canvas.setAttribute('role','img')
 const info=small(),feed=btn('피드 4:5',()=>draw(false)),story=btn('스토리 9:16',()=>draw(true))
 const download=btn('이미지 저장',()=>{
  if(!file)return
  const link=h('a')
  const url=URL.createObjectURL(file)
  link.href=url;link.download=file.name
  dialog.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
 })
 const send=primary('공유하기',async()=>{
  if(!file)return
  try{await navigator.share({files:[file]})}
  catch(e){if(e.name!=='AbortError')tell('이미지를 저장한 뒤 원하는 앱에서 열어 주세요.')}
 })
 const next=flat('질문 바꾸기',()=>{index=(index+1)%cardPrompts.length;return draw(tall)})
 const noteLine=small(pair?'이름과 생년월일은 카드에 담지 않아요. 두 사람 모두 동의한 경우에만 공유해 주세요.':'이름과 생년월일은 카드에 담지 않아요.')
 async function draw(vertical){
  const turn=++revision
  tall=vertical;file=null;download.disabled=send.disabled=true
  for(const [el,on] of [[feed,!tall],[story,tall]]){
   el.classList.toggle('primary',on);el.setAttribute('aria-pressed',String(on))
  }
  info.textContent='카드를 만들고 있어요…'
  const content=pair?{score:source.score,unknown:source.unknown,line:cardPrompts[index]}:source
  await document.fonts.ready
  if(turn!==revision||!canvas.isConnected||!dialog.open)return
  paintCard(canvas,content,tall)
  canvas.setAttribute('aria-label',(pair?'채움지수 '+whole(source.score):content.headline)+' · '+content.line)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(turn!==revision||!canvas.isConnected||!dialog.open)return
  if(!blob)throw Error('이미지를 만들지 못했어요. 다시 열어 주세요.')
  file=new File([blob],'luonel-pair-'+(tall?'story':'feed')+'.png',{type:'image/png'})
  let canShare=false
  try{canShare=!!navigator.share&&!!navigator.canShare?.({files:[file]})}catch{}
  send.hidden=!canShare;send.disabled=!canShare;download.disabled=false
  download.classList.toggle('primary',!canShare)
  info.textContent=canShare?'공유 목록에서 Instagram을 선택하거나 이미지를 저장해 올려 주세요.':'이미지를 저장한 뒤 Instagram에서 게시물이나 스토리로 올려 주세요.'
 }
 modal(pair?'우리 궁합 카드':'내 성향 카드',h('div','shareBox',bar(feed,story,pair&&next),canvas,bar(send,download),noteLine,info))
 return draw(false)
}
const reportTools=(r,names,prev,save,duo,soloCard)=>bar(
 btn(save==='saved'?'← 저장함':'← 돌아가기',prev),
 duo?.people&&primary('두 사람 정보와 결과 저장',()=>saveDuo(duo.people,r)),
 duo?.record&&btn('정보 불러오기',()=>loadDuo(duo.record)),
 save===true&&saveBtn(names.length===2?names.join(' × '):names[0]+'의 성향',{kind:'report',names,report:r},duo?.people?'결과만 저장':'결과 저장'),
 save&&(soloCard||Number.isFinite(r.mutual))&&btn('카드 공유',()=>shareCard(soloCard||{score:r.mutual,unknown:!!r.unknown})),
 flat('인쇄 · PDF',()=>window.print()))
function solarNote(r,names){
 const tags=[r.solar].flat().map((k,i)=>k&&({before:'절기가 바뀌기 전',after:'절기가 바뀐 뒤',both:'시각을 몰라 절기가 바뀌기 전과 후 모두'})[k]?names[i]+' · '+({before:'절기가 바뀌기 전',after:'절기가 바뀐 뒤',both:'시각을 몰라 절기가 바뀌기 전과 후 모두'})[k]:null).filter(Boolean)
 return tags.length?small('절기 적용 기준 (한국 표준시) · '+tags.join(' / ')):null
}
$('#guide').before(Object.assign(btn('파티',party),{id:'partyBtn'}))
$('#guide').before(Object.assign(btn('저장함',saved),{id:'shelf'}))
$('#guide').before(Object.assign(btn('내 정보',accountMenu),{id:'myInfo'}))
function typeProfile(list){
 const pct=v=>v==null?'자료 부족':Number(v.toFixed(1))+'%'
 const axes=['EI','SN','TF','JP'].map((key,j)=>{
  const t=list[5+j],values=t.items.map(x=>x.a)
  const i=values.includes(null)||values[0]===values[1]?-1:values[0]>values[1]?0:1
  return {key,t,values,i,letter:key[i]||'?',close:t.style==='middle'}
 })
 const entries=list[2].items.map(({a},i)=>({i,a,name:['원칙을 지키는 사람','도움을 주는 사람','목표를 이루는 사람','개성을 표현하는 사람','깊이 탐구하는 사람','미리 준비하는 사람','새로움을 즐기는 사람','앞장서는 사람','의견을 조율하는 사람'][i]}))
 const ordered=entries.filter(x=>x.a!=null).sort((x,y)=>y.a-x.a)
 const high=ordered.filter(x=>x.a===ordered[0].a)
 const top=high.length===1?high[0]:null
 const type=axes.map(x=>x.letter).join('')
 const en=top?(top.i+1)+'번':high.length?'공동 1위':'자료 부족'
 const text=top?top.name:high.length?high.map(x=>x.i+1+'번').join(' · '):'유형을 고르기 어려워요'
 const letters=axes.map(({t,i})=>i<0?'중간':t.items[i].label).join(' · ')
 const mb=h('details','more',h('summary','','MBTI 네 가지 기준 보기'),p('두 모습 중 비중이 큰 쪽을 글자로 표시해요. 같거나 계산이 어려우면 ?로 남겨요.'),
 axes.map(({key,t,values,i,close},j)=>div(h('div','line',b(t.name),small(close?'양쪽이 비슷해요':i<0?'자료 부족':key[i])),small(t.items.map((x,k)=>key[k]+' '+x.label+' '+pct(x.a)).join('  /  ')),p(easy[5+j][i<0||close?2:i]))))
 const enne=h('details','more',h('summary','','에니어그램 9가지 유형 보기'),p('아홉 가지 중 비중이 가장 큰 유형을 먼저 보여요. 비중이 비슷하면 두 설명을 함께 읽어 보세요.'),
 ordered.map(({i,a,name})=>div(h('div','line',b((i+1)+'번 · '+name),small(pct(a))),p(easy[2][i]))))
 return {label:type+' · '+en,view:h('div','types',small('생년월일로 풀이한 참고용 유형이에요. 정식 설문 결과와 다를 수 있어요.'),
 h('div','typetiles',div(small('MBTI'),sub(type),small(letters)),div(small('에니어그램'),sub(en),small(text))),
 top&&list[2].style==='middle'&&small('2순위인 '+(ordered[1].i+1)+'번과 차이가 작아요.'),mb,enne)}
}
// The same explanation appears in the glossary and alongside each personal or pair result.
const traitGuide=[
 ["학습행동 · 배울 때 드러나는 습관","학습행동",[["반항형","선택권","남이 정해 준 방법에 의문을 갖고 자기 방식을 시험하려는 경향이에요.","정해진 독후감 대신 인상 깊은 장면을 그림으로 정리해도 되는지 물어요."],["완벽형","꼼꼼한 마무리","스스로 세운 기준에 맞을 때까지 빠진 부분을 점검하는 편이에요.","발표를 앞두고 표의 숫자와 단위를 다시 맞춰 봐요."],["고군분투형","혼자 해결하기","막히는 부분이 있어도 스스로 풀어 보려는 마음이 커요.","친구에게 풀이를 묻기 전에 다른 방법으로 한 번 더 풀어 봐요."],["잡념형","다른 생각으로 관심이 옮겨감","공부하다가 떠오른 생각이나 주변 자극에 주의가 옮겨가기 쉬워요.","글을 읽다가 관련 여행지가 떠올라 지도를 펼쳐 봐요."],["만족형","작은 성취","한 단계를 마친 데서 기쁨을 느끼고 다음 일에 힘을 얻어요.","외국어 표현 세 개를 익히면 달력에 표시하고 뿌듯해해요."],["외골수형","한 주제에 몰입하기","흥미를 느낀 한 가지를 오래 붙들고 깊이 알아가는 편이에요.","사진 수업이 끝난 뒤에도 같은 장소에서 빛을 바꿔 가며 찍어 봐요."]]],
 ["학습성격 · 새로운 것을 배우는 방식","학습성격",[["행동형","직접 해 보기","몸을 움직여 시도하고 그 결과를 보면서 배우는 방식이에요.","악기 수업에서 먼저 한 소절을 따라 쳐 봐요."],["규범형","정해진 순서","기준과 절차가 분명할 때 배우기 편해요.","요리하기 전에 재료의 양과 조리 순서를 확인해요."],["탐구형","원리 이해하기","왜 그런 결과가 나오는지 알아야 이해가 깊어져요.","빵이 부푸는 이유가 궁금해서 발효 과정을 찾아봐요."],["이상형","목적과 의미","배울 내용이 자신이 바라는 모습이나 가치와 연결될 때 의욕이 생겨요.","가족의 이야기를 남기고 싶어서 영상 편집을 배워요."]]],
 ["에니어그램 · 중요하게 여기는 것","에니어그램",[["1번유형","원칙","옳다고 생각하는 기준을 지키고 어긋난 부분을 바로잡고 싶어 해요.","모임 회비를 모두에게 같은 기준으로 정산하자고 해요."],["2번유형","도움","다른 사람의 필요를 알아차리고 힘이 되어 줄 때 보람을 느껴요.","처음 온 사람이 혼자 있으면 옆에 앉아 사람들을 소개해요."],["3번유형","성취","목표를 세우고 눈에 보이는 결과를 낼 때 힘을 얻어요.","달리기를 시작하며 첫 5km 완주 날짜를 정해요."],["4번유형","개성","자신만의 감정과 경험을 고유한 방식으로 표현하고 싶어 해요.","같은 영화를 보고도 자신에게만 특별했던 한 장면을 글로 남겨요."],["5번유형","탐구","혼자 충분히 살펴보고 이해할 시간을 중요하게 여겨요.","새 프로젝트를 맡으면 관련 자료를 읽고 질문을 정리해요."],["6번유형","신뢰와 대비","누구를 믿고 무엇을 준비할 수 있는지 확인하면 안심해요.","여행 전에 비상 연락처와 놓친 기차를 대신할 교통편을 찾아둬요."],["7번유형","새로운 가능성","새로운 즐거움을 기대하고 여러 선택지를 열어 두고 싶어 해요.","쉬는 날에 가 보고 싶은 전시와 시장을 지도에 모아 둬요."],["8번유형","주도성","중요한 일에서 직접 방향을 정하고 책임지려는 마음이 커요.","행사 장소가 취소되면 대체 장소를 알아보겠다고 먼저 나서요."],["9번유형","조화","서로 편안하게 지낼 수 있도록 의견 사이의 접점을 찾아요.","산책을 원하는 친구와 쉬고 싶은 친구에게 공원 옆 카페를 제안해요."]]],
 ["칠정 · 마음을 움직이는 일곱 감정","칠정",[["희","기쁨","반가운 일이나 성취에서 느끼는 즐거움이에요.","기다리던 소식을 듣고 가까운 사람에게 바로 전화해요."],["노","분노","중요한 선을 넘었거나 부당하다고 느낄 때 일어나는 화예요.","예고 없이 약속이 거듭 취소되자 속이 상해 이유를 물어요."],["우","근심","아직 정해지지 않은 일이 마음에 걸려 걱정하는 감정이에요.","늦게 귀가하는 가족이 무사히 도착했는지 신경이 쓰여요."],["사","깊이 생각함","마음에 남은 일을 여러 번 되짚으며 그 의미를 헤아리는 모습이에요.","대화가 끝난 뒤 친구가 한 말의 뜻을 곱씹어요."],["비","슬픔","잃거나 떠나보낸 대상에 대한 아픔과 아쉬움이에요.","오래 다니던 가게가 문을 닫자 그곳에서 보낸 시간이 그리워요."],["공","두려움","위험을 느끼거나 예상할 때 자신을 보호하고 싶은 마음이에요.","높은 곳에 올라가기 전에 안전 난간이 있는지 확인해요."],["경","놀람","예상하지 못한 자극에 순간적으로 마음이나 몸이 반응하는 모습이에요.","갑자기 큰 소리가 나자 하던 말을 멈추고 돌아봐요."]]],
 ["성격 중심 · 무엇에 먼저 반응할까","성격 중심",[["사고중심","생각","상황을 이해하고 정보를 정리하는 데서 반응이 시작돼요.","갑자기 일정이 바뀌면 먼저 무엇이 달라졌는지 정리해요."],["감정중심","마음","자신과 주변 사람이 어떻게 느끼는지를 먼저 알아차려요.","일정이 바뀌면 오래 기다린 친구가 실망했을지 떠올려요."],["본능중심","몸의 감각과 행동","몸으로 느낀 신호를 따라 상황에 바로 대응하는 편이에요.","비가 쏟아지면 일행이 피할 수 있는 처마부터 찾아 움직여요."]]],
 ["대화와 휴식 · 에너지 회복","대화와 휴식 MBTI",[["외향","교류하며 충전하기","사람들과 이야기를 나누거나 함께 움직이며 기운을 얻어요.","바쁜 하루 끝에 친구와 통화하며 긴장을 풀어요."],["내향","혼자 충전하기","외부 자극을 잠시 줄이고 혼자 생각을 정리하며 기운을 얻어요.","모임이 끝나면 잠깐 혼자 걸으며 쉬어요."]]],
 ["정보 이해 · 처음 보는 내용","정보 이해 MBTI",[["감각","확인한 사실","직접 보고 들은 정보와 구체적인 사례를 바탕으로 이해해요.","처음 가는 곳은 건물 사진과 출구 번호를 먼저 봐요."],["직관","연결과 의미","여러 단서가 어떻게 이어지는지 큰 흐름을 그리며 이해해요.","새 동네 지도를 보고 길과 상권의 관계부터 파악해요."]]],
 ["결정 기준 · 선택의 근거","결정 기준 MBTI",[["사고","논리와 기준","선택지에 같은 기준을 적용해 어느 쪽이 더 타당한지 따져요.","여행 숙소의 가격과 이동 시간을 표로 비교해요."],["감정","가치와 영향","자신이 중요하게 여기는 가치와 선택이 사람들에게 미칠 영향을 살펴요.","일행이 불편해하지 않을 숙소를 고르려고 각자의 사정을 물어요."]]],
 ["일정 잡기","MBTI",[["판단","미리 확정하기","할 일과 시점을 미리 정해 두면 마음이 편해요.","주말에 만날 식당을 수요일에 예약해 둬요."],["인식","여지를 남기기","새 정보에 따라 선택을 바꿀 수 있도록 여유를 두고 싶어 해요.","약속 장소에 도착해서 날씨와 기분에 따라 코스를 골라요."]]],
 ["대화와 휴식 · 생각 정리","대화와 휴식",[["외향","대화하며 정리하기","밖으로 말을 꺼내고 상대의 반응을 들으면서 생각이 선명해져요.","고민을 친구에게 설명하다가 원하는 게 무엇인지 깨달아요."],["내향","스스로 정리하기","자신의 생각을 먼저 살펴본 뒤 다른 사람과 나누는 게 편해요.","고민이 생기면 메모장에 적어 본 다음 친구에게 연락해요."]]],
 ["정보 이해 · 기억에 남는 것","정보 이해",[["감각","구체적인 장면","실제로 겪은 일의 세부 단서를 중심으로 내용을 떠올려요.","회의를 돌아보며 누가 어떤 표현을 썼는지 기억해요."],["직관","공통된 흐름","개별 장면을 연결하는 의미나 반복되는 패턴에 주목해요.","회의에서 반복해 나온 이야기를 한 가지 주제로 묶어요."]]],
 ["결정 기준 · 갈림길에서","결정 기준",[["사고","조건 비교","이유와 결과가 앞뒤에 맞는지 따져 선택해요.","약속 시간을 바꿀 때 각자 얼마나 기다리게 되는지 계산해요."],["감정","사람의 입장","선택에 담긴 뜻과 당사자가 느낄 마음을 고려해요.","약속을 먼저 잡은 친구가 서운하지 않게 변경 이유를 설명해요."]]],
 ["대화와 휴식 · 모임에서","대화와 휴식",[["외향","함께 반응하기","사람들과 반응을 주고받으며 활동에 흥미를 느껴요.","책 모임에서 다른 사람의 감상을 들으니 할 말이 더 떠올라요."],["내향","내면을 살피기","자기 안에서 생각을 가다듬는 시간이 있으면 참여하기 편해요.","책 모임에서 인상 깊은 문장을 표시한 뒤 생각을 나눠요."]]],
 ["첫 제안","",[["능동성","먼저 시작하기","원하는 만남이나 활동을 먼저 제안하는 경향이에요.","친해지고 싶은 사람에게 이번 주에 차 한잔하자고 먼저 말해요."],["수동성","제안에 응답하기","상대가 제시한 방향을 듣고 자신의 의견을 보태는 편이에요.","차를 마시자는 말을 들으면 편한 시간과 장소를 제안해요."]]],
 ["의견 표현","",[["표현적","바로 말하기","생각과 느낌을 바로 드러내며 대화하는 편이에요.","메뉴판을 보자마자 먹고 싶은 음식을 말해요."],["보유적","생각을 모아 말하기","생각을 정리한 뒤 말할 때와 표현을 고르는 편이에요.","메뉴를 훑어보고 다른 사람의 의견을 들은 뒤 원하는 음식을 말해요."]]],
 ["만남의 폭","",[["다양성 추구","넓은 교류","서로 다른 사람을 만나 여러 경험과 관점을 접하는 걸 좋아해요.","행사에서 자리를 옮겨 가며 처음 보는 사람들과 인사를 나눠요."],["밀접성 추구","깊은 교류","소수의 사람과 자주 만나 서로를 깊이 알아가는 걸 좋아해요.","행사 뒤 친해진 한 사람과 따로 만나 이야기를 이어 가요."]]],
 ["참여 방식","",[["참여지향","활동에 뛰어들기","다른 사람과 직접 무언가를 하면서 상황을 익혀요.","첫 모임에서 준비물을 나눠 주는 역할을 자원해요."],["명상지향","관찰하고 돌아보기","먼저 지켜보고 느낀 점을 되짚으며 참여할 방식을 찾아요.","모임의 진행 방식을 살핀 뒤 마지막에 느낀 점을 나눠요."]]],
 ["활동의 속도","",[["열성적","활기찬 활동","움직임과 반응이 활발한 자리에서 즐거움을 느껴요.","여럿이 리듬에 맞춰 춤추는 수업을 골라요."],["정적","차분한 활동","자극이 적고 자기 속도를 유지할 수 있는 환경이 편해요.","조용한 공방에서 한 작품을 천천히 완성해요."]]],
 ["정보 이해 · 새 일을 시작할 때","정보 이해",[["감각","경험에서 출발하기","눈앞에서 확인할 수 있는 정보나 이전 경험을 출발점으로 삼아요.","행사를 준비하며 지난 참가자 수와 실제 사용한 예산을 확인해요."],["직관","가능성에서 출발하기","여러 정보 사이의 연결을 보고 앞으로 일어날 변화를 그려 봐요.","행사 주제를 바꾸면 어떤 새로운 사람들이 올지 상상해요."]]],
 ["설명의 순서","",[["구체성","세부 사항부터","정확한 수치나 사례부터 제시해 상대가 장면을 그릴 수 있게 해요.","여행 계획을 설명할 때 출발 시간과 탈 기차부터 알려줘요."],["전체성","큰 맥락부터","목적과 전체 구성을 먼저 말한 뒤 세부 내용으로 들어가요.","이번 여행은 바닷가에서 푹 쉬는 게 목적이라고 먼저 말해요."]]],
 ["아이디어 검토","",[["현실성","실행 조건","지금 가진 자원과 시간으로 실제로 할 수 있는지 먼저 살펴요.","옥상 상영회를 열자는 말에 전기와 대관료부터 확인해요."],["추상성","가능한 개념","구체적인 제약을 따지기 전에 생각을 더 넓게 펼쳐 봐요.","옥상 상영회를 동네의 추억을 나누는 축제로 발전시킬 방법을 그려 봐요."]]],
 ["함께 배우기","",[["경험적","실습을 통해 이해하기","직접 시도하며 얻은 감각과 결과에서 방법을 익혀요.","카메라 설정을 하나씩 바꾸고 사진이 어떻게 달라지는지 봐요."],["이론적","원리로 이해하기","설명이나 개념을 먼저 이해하고 실제 상황에 적용해요.","빛의 양과 셔터 속도의 관계를 배운 뒤 촬영해요."]]],
 ["새 방법 시도","",[["전통성","익숙한 방식 활용","오랫동안 사용해 효과를 확인한 방법을 선호해요.","가족이 즐겨 먹던 조리법을 그대로 따라 해요."],["창의성","새로운 조합","기존 요소를 다르게 연결하거나 새로운 방식을 만들어 보는 걸 즐겨요.","같은 요리에 제철 재료를 넣어 새로운 맛을 내 봐요."]]],
 ["목표 설명","",[["실용성","쓰임새","목표를 이뤘을 때 생활에서 무엇이 달라질지 중요하게 생각해요.","외국어를 배우면 여행 중 직접 길을 물을 수 있다고 말해요."],["관념성","목표가 지닌 의미","목표가 자신이 추구하는 생각이나 가치와 어떻게 연결되는지 살펴요.","외국어를 배우며 다른 문화의 생각을 이해하고 싶다고 말해요."]]],
 ["결정 기준 · 함께 정할 때","결정 기준",[["사고","공통 원칙","누구에게나 설명할 수 있는 기준과 근거를 중심으로 판단해요.","발표 기회를 정할 때 지난번에 맡은 순서를 확인해요."],["감정","개인에게 중요한 것","결정에 참여하는 사람들이 무엇을 중요하게 여기는지 먼저 살펴요.","발표를 꼭 해 보고 싶거나 이번에는 쉬고 싶은 사람이 있는지 물어요."]]],
 ["설득 방식","",[["논리","근거를 연결하기","이유와 근거를 차례로 제시해 상대가 납득하도록 도와요.","모임 장소를 바꾸면 왕복 이동 시간이 얼마나 줄어드는지 알려줘요."],["정서","마음에 공감하기","상대가 어떤 감정을 느끼는지 헤아리며 제안의 의미를 전해요.","퇴근 후 먼 길을 오는 게 힘들었을 것 같아 가까운 곳을 찾았다고 말해요."]]],
 ["문제 바라보기","",[["이성","원인과 해결책","문제가 생긴 경위를 살펴보고 해결할 단서를 찾아요.","친구가 기차를 놓쳤다고 하면 다음 열차 시간을 찾아봐요."],["감성","감정과 경험","그 일을 겪은 사람이 어떤 마음일지 먼저 떠올려요.","기차를 놓친 친구에게 많이 당황했을 텐데 괜찮은지 물어요."]]],
 ["회의 방식","",[["질문지향","물으며 확인하기","질문을 통해 모호한 부분과 놓친 조건을 확인해요.","행사 일정을 정하기 전에 비가 오면 어떻게 할지 물어요."],["협응지향","의견을 연결하기","참여자들이 제시한 의견을 모아 함께 실행할 방법을 찾아요.","야외 활동과 실내 모임을 원하는 사람들의 제안을 반나절씩 나눠 담아요."]]],
 ["피드백 · 조언을 건넬 때","조언을 건넬 때",[["비평적","개선점 찾기","기준에 비춰 살펴보고 더 나아질 부분을 짚어 주는 방식이에요.","친구의 발표를 듣고 첫 장에 사례를 넣어 보자고 제안해요."],["수용적","의도부터 이해하기","상대가 전하려던 뜻을 충분히 듣고 받아들이는 방식이에요.","친구의 발표에서 가장 마음에 남은 문장을 들려주고 뜻을 더 물어봐요."]]],
 ["성과 확인","",[["결과중심","도달한 목표","처음 세운 목표에 얼마나 도달했는지로 성과를 살펴요.","독서 모임을 마치고 계획한 책을 몇 권 읽었는지 세어 봐요."],["과정중심","노력과 변화","목표에 이르는 동안 기울인 노력이나 배운 점에 주목해요.","책을 다 읽지 못했어도 매일 읽는 습관이 생긴 점을 반겨요."]]],
 ["의견 차이","",[["신념","중요한 기준 지키기","의견이 달라도 자신이 중요하게 여기는 원칙을 지키려 해요.","여럿이 원해도 당사자가 허락하지 않은 사진은 올리지 않겠다고 말해요."],["화합","함께 받아들일 방법","의견이 엇갈릴 때 서로 동의할 수 있는 대안을 찾아요.","공개를 원하는 사람들끼리 따로 사진을 찍자고 제안해요."]]],
 ["말투","",[["강인","분명한 요청","원하는 행동이나 한계를 직접적이고 명확한 말로 전해요.","“약속 시간이 바뀌면 출발 전에 꼭 알려줘.”"],["온건","부드러운 요청","상대가 부담을 덜 느끼도록 여지를 두고 부드럽게 말해요.","“시간이 달라지면 출발 전에 알려줄 수 있을까?”"]]],
 ["계획 변경","",[["유연성","상황에 맞춰 바꾸기","조건이 달라지면 기존 계획을 바꿔 다른 방법을 찾아요.","비가 오면 야외 산책 대신 근처 전시를 보자고 해요."],["일관성","정한 방향 유지하기","조건이 달라져도 처음 정한 방향과 약속을 지키려 해요.","비가 그치길 기다렸다가 예정대로 산책하고 싶어 해요."]]],
 ["준비 방식","",[["개방성","선택지 남겨 두기","상황에 따라 고를 수 있도록 여러 가능성을 열어 둬요.","나들이 후보지를 몇 곳 골라 두고 당일에 결정해요."],["체계성","미리 정리하기","필요한 준비물과 순서를 미리 나눠 정리해요.","나들이 전날 시간표와 챙길 물건을 목록으로 만들어요."]]],
 ["일의 순서","",[["느긋함","속도 조절하기","정해진 기한 안에서 그날의 흐름에 맞춰 순서와 속도를 조절해요.","이사 준비를 하며 시간이 나는 날 손에 잡히는 물건부터 포장해요."],["순차성","단계별로 진행하기","일의 순서를 정하고 한 단계를 마친 뒤 다음으로 넘어가요.","이사 준비를 할 때 방마다 순서를 정하고 한 방씩 포장해요."]]],
 ["새로운 도전","",[["모험성","낯선 시도","결과가 불확실해도 새로운 경험에서 얻을 것에 기대를 걸어요.","여행 중 처음 보는 운동의 체험 수업에 신청해요."],["안정성","익숙한 출발","예상할 수 있는 범위에서 시작해 차츰 경험을 넓혀 가요.","익숙한 운동부터 해 보고 강사의 안내에 따라 새 동작을 배워요."]]]
]
const traitText=t=>String(t).toLowerCase().replace(/[\s·]/g,'')
function traitSection(i,topic,summaryText,mode,names){
 const [title,,definitions]=traitGuide[i]
 const items=definitions.map(([name,meaning,definition,example],j)=>{
  const x=topic?.items[j]
  const value=v=>v==null?'보류':Number(v.toFixed(1))+'%'
  const score=mode==='solo'?value(x.a):mode==='pair'?'일치 '+fmt(x.score):''
  return h('section','traitEntry',h('div','line',b(name+' · '+meaning),score&&small(score)),
   mode==='pair'&&small(names[0]+' '+value(x.a)+' · '+names[1]+' '+value(x.b)),
   p(definition),h('small','',b('예시　'),example),mode==='pair'&&x.advice&&small('대화 제안　'+x.advice))
 })
 return h('details','traitGroup',h('summary','',title,summaryText&&h('span','',summaryText)),
  mode==='pair'&&p(topic.advice),items)
}
function traitBrowser(mode,topics,caption,names){
 const search=field('traitSearch','성향 이름이나 일상 장면으로 검색','',{type:'search',placeholder:'예시 · 보유적, 걱정, 약속, 5번'})
 const stack=div(),count=small()
 count.setAttribute('role','status')
 const groups=traitGuide.map(([title,alias,defs],i)=>{
  const topic=topics?.[i]
  const node=traitSection(i,topic,caption?.(i)||'',mode,names)
  const text=traitText([title,alias,topic?.name,...defs.flat(),...easy[i],...(scenes[i]||[])].join(' '))
  return {node,text}
 })
 function fill(){
  const q=traitText(input(search).value)
  const visible=groups.filter(g=>g.text.includes(q)).map(g=>g.node)
  for(const node of visible)node.open=!!q
  count.textContent=q?visible.length+'개 주제 · 비교할 수 있게 같은 주제의 항목을 함께 보여 드려요.':'36개 주제 · 91개 항목'
  stack.replaceChildren(...(visible.length?visible:[p('일치하는 항목이 없어요. 더 짧은 단어로 찾아보세요.')]))
 }
 input(search).oninput=fill
 fill()
 const toggle=expanded=>{for(const group of stack.querySelectorAll('details'))group.open=expanded}
 return h('div','traitBrowser',search,bar(btn('모두 펼치기',()=>toggle(true)),btn('모두 접기',()=>toggle(false))),count,stack)
}
function glossary(){
 page='self';tabs()
 show(h('div','compact',bar(btn('← 나의 성향',()=>go('self'))),title('91가지 성향 사전'),
  p('주제를 누르면 각 성향의 뜻과 일상 예시가 나와요. 같은 이름이 여러 번 등장하면 상황에 따라 어떻게 드러나는지 비교해 보세요.'),
  small('루오넬에서 쓰는 말의 뜻을 정리했어요. 예시는 나를 돌아보기 위한 참고 자료예요.'),
  traitBrowser('guide'),bar(primary('내 성향 확인하러 가기',()=>go('self')))))
}
const elements=['나무','불','흙','쇠','물']
const energyStories=[
 ['목','시작하고 키우기','새로운 일을 제안하고 작은 시도를 차근차근 키워 가는 모습이에요.','새싹이 흙을 뚫고 나와 햇빛을 따라 가지를 뻗는 모습과 닮았어요.','“우리 주말에 같이 걸어 볼까? 처음엔 집 앞 공원부터 가 보자.”'],
 ['화','마음을 표현하기','기쁜 마음이나 반가움을 말과 표정으로 드러내며 사람들 사이에 활기를 더하는 모습이에요.','모닥불이 주변을 환하게 비추고 곁에 앉은 사람까지 따뜻하게 해 주는 것과 같아요.','“와 줘서 정말 반가워. 네가 오니까 훨씬 즐겁다!”'],
 ['토','서로의 속도 맞추기','서로 다른 사정을 살피고 모두가 편안하게 지낼 방법을 찾는 모습이에요.','서로 다른 나무들이 한곳에서 뿌리내릴 수 있게 받쳐 주는 흙과 같아요.','“둘 다 퇴근 시간이 다르니까 먼저 온 사람이 편히 기다릴 수 있는 카페에서 만나자.”'],
 ['금','기준을 세우고 정리하기','중요한 것과 덜 중요한 것을 가려서 결정하고, 할 수 있는 범위를 분명히 말하는 모습이에요.','가위로 불필요한 가지를 다듬어 남겨 둘 가지가 잘 보이게 하는 것과 같아요.','“오늘은 장소만 정하자. 예약은 내가 내일 오전까지 할게.”'],
 ['수','귀 기울이고 유연하게 바꾸기','상대의 이야기를 충분히 듣고 상황에 맞춰 생각이나 계획을 바꾸는 모습이에요.','바위를 만나면 옆으로 돌아서도 계속 흘러가는 냇물과 닮았어요.','“오늘 많이 지쳤구나. 멀리 가는 대신 근처에서 가볍게 먹을까?”']
]
function energyButtons(signs,compact){
 const level=i=>signs[i]>0?'강함':signs[i]<0?'약함':'기준'
 function explain(index){
  const story=h('div','energyStory')
  story.setAttribute('aria-live','polite')
  const choices=energyStories.map(([key],i)=>btn([energyIcon(i),key],()=>select(i)))
  function select(i){
   const [key,theme,plain,image,example]=energyStories[i]
   choices.forEach((choice,j)=>choice.setAttribute('aria-pressed',String(i===j)))
   story.replaceChildren(pill(key+' · '+elements[i]+'  /  내 결과 '+level(i)),sub(theme),
    b('쉽게 말하면'),p(plain),b('비유하면'),p(image),note(b('일상에서 하는 말'),p(example)),
    small('강함과 약함은 내 기준선과의 차이예요. 예시는 기운의 뜻을 풀어 쓴 것으로, 실제 성격을 단정하지 않아요.'))
  }
  select(index)
  modal('나의 다섯 기운',h('div','energyChoices',choices),story)
 }
 return h('div',compact?'energyArt':'selfEnergy',energyStories.map(([key],i)=>{
  const button=btn([energyIcon(i),b(key),!compact&&small(elements[i]),!compact&&small(level(i))],()=>explain(i))
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-label',[key,elements[i],level(i),'설명 보기'].join(' '))
  return button
 }))
}
function energyIcon(i){
 const shapes=[
  'M16 28V13M16 20l-5-5m5 2 5-5M16 3C11 3 10 7 9 9a7 7 0 0 0 1 14h12a7 7 0 0 0 1-14c-1-3-3-6-7-6Z',
  'M17 2c1 8-9 9-6 16-3-1-4-4-4-5-6 12 6 16 9 16s15-4 9-18c-1 4-3 5-3 5 2-6-2-11-5-14ZM16 28c-4-1-5-4 0-10 5 6 4 9 0 10Z',
  'M2 25 13 6l6 11 4-6 7 14ZM9 13l4 2 3-3M16 22l3-5M6 29h20',
  'M3 12l6-7h14l6 7-13 16ZM3 12h26M9 5l3 7 4 16 4-16 3-7M12 12l4-7 4 7',
  'M16 3C13 9 6 15 6 19a10 10 0 0 0 20 0c0-4-7-10-10-16ZM10 19q0 5 5 6'
 ]
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const path=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('aria-hidden','true')
 svg.setAttribute('viewBox','0 0 32 32')
 path.setAttribute('d',shapes[i])
 svg.append(path)
 return svg
}
function soloPhoto(frame){
 return h('span','soloPhoto still crop'+frame%4,pic('./reel'+Math.floor(frame/4)+'.webp'))
}
function everyday(r,a,prev,save){
 const list=r.traits
 const selectSide=i=>{const t=list[i];if(t.style==='hold')return -1
  if(t.items.length===2&&(!t.focus?.length||t.focus[0]==='양쪽이 비슷함'))return 2
  const v=t.items.map(x=>x.a),top=Math.max(...v)
  return v.filter(x=>x===top).length===1?v.indexOf(top):-1}
 const say=i=>{const k=selectSide(i);return easy[i][k]||'상황에 따라 두 모습이 모두 나타날 수 있어요'}
 const story=i=>{const q=scenes[i],k=selectSide(i);return h('section','example',small(q[0]),sub(say(i)),p(q[k+1]&&k>=0?q[k+1]:q[3]))}
 const guide=traitBrowser('solo',list,say)
 const reading={
  5:[['대화하면서 마음이 풀려요','답답한 일을 말로 풀면서 내 생각도 정리할 수 있어요.','오늘 좀 힘들었어. 잠깐 내 얘기 들어 줄래?'],['혼자 쉬어야 다시 힘이 나요','잠깐 혼자 있으면 내 기분을 살피고 차분하게 이야기하기 쉬워요.','잠깐만 쉬고 싶어. 저녁에 내가 먼저 전화할게.']],
  8:[['약속이 정해져야 마음이 놓여요','막연한 약속도 날짜와 장소를 정해 실제 만남으로 이어 가기 쉬워요.','토요일 두 시 어때? 어디 갈지는 같이 고르자.'],['여유가 있을 때 더 즐거워요','계획을 조금 열어 두면 그날의 날씨나 기분에 맞춰 즐길 거리를 잘 찾아요.','만날 시간만 먼저 정하고, 가서 뭘 할지 고를까?']],
  14:[['내 생각을 말로 잘 꺼내요','다들 눈치를 볼 때 먼저 의견을 내서 대화를 시작할 수 있어요.','나는 이게 좋은데, 네 생각도 궁금해.'],['생각을 정리한 뒤 말해요','말하기 전에 한 번 더 생각해서 꼭 필요한 이야기를 골라낼 수 있어요.','조금 더 생각해 보고 오늘 저녁에 답해도 될까?']],
  28:[['고민을 들으면 해결책이 떠올라요','막막한 일을 작은 단계로 나눠서 다음에 할 일을 찾는 데 도움을 줄 수 있어요.','지금은 들어 주면 좋겠어, 아니면 같이 방법을 찾아볼까?'],['먼저 상대의 이야기를 들어요','상대가 말을 마칠 때까지 기다려 줘서 속마음을 편히 꺼내도록 도울 수 있어요.','그때 어떤 마음이었어? 조금 더 듣고 싶어.']],
  30:[['중요한 기준을 쉽게 놓지 않아요','의견이 엇갈릴 때도 무엇을 꼭 지켜야 하는지 분명하게 짚을 수 있어요.','나는 이게 제일 중요해. 너한테 꼭 필요한 건 뭐야?'],['둘 다 편한 방법을 찾아요','서로 원하는 게 달라도 각자 한 가지씩은 챙길 수 있는 방법을 찾아요.','나는 산책하고 싶어. 네가 좋아하는 카페까지 걸어갈까?']],
  32:[['계획이 틀어져도 다음 방법을 찾아요','예상과 다른 일이 생겨도 지금 할 수 있는 일을 찾아 분위기를 바꿀 수 있어요.','비가 오네. 근처에서 차 마시면서 기다려 볼까?'],['정한 약속을 소중하게 여겨요','예상 밖의 일이 생기면 처음 약속한 걸 지킬 방법부터 살펴봐요.','오늘 걷기로 한 게 기대됐어. 비가 그치면 조금 늦게라도 걸을까?']]
 }
 const order=[5,8,14,28,30,32]
 const gap=i=>Math.abs(list[i].items[0].a-list[i].items[1].a)
 const first=order.filter(i=>[0,1].includes(selectSide(i))).sort((i,j)=>gap(j)-gap(i))[0]
 const mainLine=first===undefined?['상황에 따라 편한 방식이 달라요','대화와 휴식, 약속과 계획에서 어느 한쪽으로 크게 기울지 않았어요.','나는 오늘은 조용히 쉬고 싶은데 넌 어때?']:reading[first][selectSide(first)]
 const person=a==='나'||a.startsWith('나 (')?'나의 성향'+a.slice(1):a+' 님의 성향'
 const headline=h('section','portrait',hd(mainLine[0]),p(mainLine[1]),h('div','speech',small('내 마음을 전하는 한마디'),b('“'+mainLine[2]+'”')))
 const explain=first===undefined?null:h('details','why',h('summary','','이 해석이 나온 이유'),p('아래 여섯 가지 상황 중 두 모습의 차이가 가장 크게 나온 주제예요.'),list[first].items.map((x,j)=>h('div','line',b(easy[first][j]),small(Number(x.a.toFixed(1))+'%'))),small('비율은 이 주제 안에서 두 모습의 비중을 뜻해요. 실제 행동을 측정한 수치는 아니에요.'))
 const actions=reportTools(r,[a],prev,save,null,{headline:mainLine[0],line:mainLine[2]})
 if(parentSite===discoveryHost&&r.discovery){
  const find=primary('나와 맞는 사람 찾기',()=>window.parent.postMessage({type:'pair-return',view:'self',value:r.discovery},discoveryHost))
  headline.append(find,small('다섯 가상 인물과의 궁합과 성향 요약을 발견 화면에서 봐요. 생년월일시는 보내지 않아요.'))
 }
 const profile=typeProfile(list)
 const {section,display}=readingView(r,[a],person,save,actions,[
  ['유형','내 성격 유형',profile.label,soloPhoto(7)],
  ['일상','일상 속 나','여섯 가지 생활 장면',soloPhoto(12)],
  ['기운','나의 다섯 기운','아이콘을 눌러 보세요',energyButtons(r.signs,true)],
  ['성향','91가지 성향','주제별 풀이와 예시',soloPhoto(2)]
 ],prev)
 section(0,'MBTI와 에니어그램',profile.view)
 section(1,'일상에서 어떤 모습일까요?',explain,h('div','pairStories',order.map(story)))
 section(2,'나의 다섯 기운',p('내 기준선과 비교한 값이에요. 강하거나 약해도 좋고 나쁨을 뜻하지 않아요. 각 기운을 누르면 뜻과 비유, 일상에서 쓰는 말을 볼 수 있어요.'),energyButtons(r.signs,false))
 section(3,'36개 주제 · 91가지 성향',p('주제를 누르면 뜻과 예시를 볼 수 있어요. 비율은 같은 주제에서 각 모습이 차지하는 비중이에요. 외향 60%, 내향 40%라면 대화하며 기운을 얻는 쪽에 조금 더 가깝다는 뜻이에요. 실제 행동 빈도와는 다를 수 있어요.'),guide)
 display(headline,div(small('생일에 따른 전통 해석을 일상에 빗댄 참고 자료예요. 심리 검사를 대신할 수 없어요.'),bar(primary('두 사람 궁합 보기',()=>go('duo')),save&&btn(save==='saved'?'저장함으로':'다시 입력',prev))))
}

const sharedScenes={
 5:[['이야기를 나누며 쉬고','혼자 조용히 쉬고','그날에 맞게 쉬고'],'둘 다 얘기하며 기운을 얻는 편이에요.','둘 다 말없이 쉬는 시간이 편한 편이에요.','오늘은 통화가 좋을지, 혼자 쉬고 싶은지 먼저 물어보세요.','“잠시만 쉬고 나서 통화할까?”처럼 다시 얘기할 시간을 정해 보세요.'],
 8:[['약속을 미리 정하고','당일에 상황을 보며 정하고','일부만 미리 정하고'],'두 분 다 약속을 미리 정하는 게 편해요.','두 분 다 당일에 정할 수 있는 여유를 좋아해요.','다음 주말에 가고 싶은 곳을 하나씩 말해 보세요.','시간만 먼저 정하고 장소는 당일에 골라 보세요.'],
 14:[['바로 의견을 말하고','생각을 정리한 뒤 말하고','중요한 일만 더 생각하고'],'두 분 다 생각을 바로 말하는 편이에요.','두 분 다 한 번 생각한 뒤 말하는 게 편해요.','먼저 상대의 말을 끝까지 들은 뒤 내 생각을 덧붙여 보세요.','바로 답이 오지 않아도 기다려 주세요. “저녁까지 생각해 보고 얘기할까?”라고 물어보세요.'],
 28:[['해결책을 먼저 찾고','이야기를 먼저 듣고','상황에 따라 조언하고'],'둘 다 도울 방법부터 찾는 편이에요.','둘 다 우선 마음을 들어 주는 편이에요.','고민을 꺼낸 사람이 어떤 도움을 원하는지 들어 보세요.','“그냥 들어 줄까, 아니면 방법을 같이 찾을까?”라고 물어보세요.'],
 30:[['내 기준을 지키고','둘의 뜻을 맞추고','중요한 부분만 지키고'],'두 분 모두 꼭 지키고 싶은 기준이 있어요.','두 분 모두 의견을 맞추는 게 편해요.','정말 원하는 것을 한 가지씩 먼저 얘기해 보세요.','각자 꼭 하고 싶은 일 하나씩을 정한 다음 나머지를 조율해 보세요.'],
 32:[['다른 방법을 금방 찾고','원래 계획을 지키고','필요한 부분만 바꾸고'],'둘 다 계획을 바꾸는 데 큰 부담이 없는 편이에요.','둘 다 약속한 대로 하는 걸 좋아해요.','함께 정한 계획이 아직 괜찮은지 확인해 보세요.','비가 와서 산책이 어렵다면, 다른 곳으로 가기 전에 “시간만 바꿔 볼까?”라고 물어보세요.']
}
function togetherStory(t,i,a,bn){
 const [,left,right,alike,different]=sharedScenes[i]
 const side=k=>t.focus?.[k]==='양쪽이 비슷함'?2:t.items[0][k?'b':'a']>50?0:1
 const l=side(0),r=side(1)
 const picture={5:'walk.jpg',8:'cinema.jpg',14:'story.jpg',28:'talk.jpg',30:'table.webp',32:'rain.jpg'}
 const photo=Object.assign(pic('./party-'+picture[i]),{loading:'lazy',decoding:'async'})
 const caption=(name,k)=>h('div','pairVoice',b(name),h('span','',easy[i][k]))
 const summary=!t.focus?.length?sub('한 가지 방식으로 정하기 어려운 주제예요.'):l===r?
  sub(l===2?'두 분 다 상황에 따라 다르게 행동하는 편이에요.':l===0?left:right):div(caption(a,l),caption(bn,r))
 return h('section','example',h('div','pairMoment',photo,small(scenes[i][0])),summary,p(l===r?alike:different))
}
function pairSummary(parts){
 const order=[8,5,14,28,30,32]
 const example=order.find(i=>parts[i].style==='contrast')??order.find(i=>parts[i].style==='shared')
 if(example===undefined)return ['둘만의 약속을 만들어 보세요.','미리 정해 두고 싶은 것과 그날 고르고 싶은 것을 하나씩 말해 보세요.']
 const [,left,right,alike,different]=sharedScenes[example]
 const differentWays=parts[example].style==='contrast'
 const hints={5:'쉬면서 기운을 되찾는 방법이 달라요.',8:'약속을 정하는 속도가 달라요.',14:'의견을 꺼내는 속도가 달라요.',28:'고민을 들어주는 방식이 달라요.',30:'의견이 다를 때 중요하게 여기는 것이 달라요.',32:'계획이 틀어졌을 때 대처하는 방식이 달라요.'}
 return differentWays?[hints[example],different]:[parts[example].items[0].a>50?left:right,alike]
}
function pairGauge(value,label){
 const g=document.createElementNS('http://www.w3.org/2000/svg','svg')
 g.setAttribute('viewBox','0 0 112 112')
 g.setAttribute('aria-hidden','true')
 for(const kind of ['track','arc']){
  if(kind==='arc'&&!Number.isFinite(value))continue
  const c=document.createElementNS(g.namespaceURI,'circle')
  for(const [key,v] of Object.entries({cx:56,cy:56,r:51,pathLength:100,'class':kind}))c.setAttribute(key,v)
  if(kind==='arc')c.setAttribute('stroke-dasharray',value+' 100')
  g.append(c)
 }
 return h('div','pairGauge',g,small(label),h('b',whole(value).length>4?'precise':'',whole(value)))
}
function pairDirection(from,to,score,elements){
 const meter=Number.isFinite(score)&&Object.assign(h('progress'),{max:100,value:score})
 if(meter)meter.setAttribute('aria-label',from+' 님이 '+to+' 님에게 주는 채움')
 return h('div','pairDirection',h('div','pairLine',b(from+' → '+to),h('strong','',fmt(score))),meter,
  elements?.length?small('채워 주는 기운 · '+elements.join(' · ')):null)
}
function readingView(r,names,heading,save,actions,list,prev){
 const targets=[],buttons=[],tiles=[]
 const hero=Object.assign(h('section','pairHero'),{tabIndex:-1})
 actions.lastElementChild.onclick=()=>{close();window.print()}
 const backButton=actions.firstElementChild
 backButton.textContent='‹ 돌아가기'
 const toolsLabel=save==='saved'?'공유 · 관리':save?'저장 · 공유':'인쇄 · PDF'
 const menu=btn(toolsLabel,()=>save?modal(names.length===1?'내 성향 결과':'두 사람의 결과',actions):window.print())
 const rail=h('div','pairRail')
 rail.setAttribute('role','navigation')
 rail.setAttribute('aria-label',heading+' 바로 가기')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function jump(node){
  node.focus({preventScroll:true})
  node.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})
 }
 const toSummary=()=>jump(hero)
 rail.append(btn('↑ 요약',toSummary))
 function section(i,heading,...children){
  const el=h('section','pairChapter',hd(heading),...children)
  el.id='reading-'+i
  el.tabIndex=-1
  el.setAttribute('aria-label',heading)
  targets.push(el)
  const [label,name,description,photo]=list[i]
  const image=typeof photo==='string'?pic('./'+photo):photo
  if(image.tagName==='IMG')image.decoding='async'
  const interactive=image.classList.contains('energyArt')
  const tile=btn([!interactive&&image,h('span','pairCaption',b(name),small(description)),h('span','pairDown','↓')],()=>jump(el),interactive?'energyJump':'pairTile')
  tile.lastElementChild.setAttribute('aria-hidden','true')
  const shortcut=btn(label,()=>jump(el))
  for(const button of [tile,shortcut])button.setAttribute('aria-controls',el.id)
  buttons.push(shortcut)
  rail.append(shortcut)
  tiles.push(interactive?h('div','pairTile energySummary',image,tile):tile)
 }
 function display(brief,footer){
  hero.append(h('div','pairHead',backButton,title(heading),menu),
   brief,
   ...[solarNote(r,names),r.unknown&&note('출생 시각 미상 · 대표 시각을 같은 비중으로 계산한 참고값이에요.'+(r.range?' 채움 범위 '+r.range.map(fmt).join(' ~ '):''))].filter(Boolean),
   h('div','pairTiles',tiles),btn('전체 해설 이어 읽기 ↓',()=>jump(targets[0]),'pairContinue'))
  show(h('div',names.length===1?'pairRead personal':'pairRead',hero,rail,targets,footer,bar(primary('요약으로',toSummary),btn('돌아가기',prev),btn('처음으로',home))))
  let frame=0,active=-1
  function sync(){
   frame=0
   const boundary=rail.offsetHeight+36
   let current=-1
   for(let i=0;i<targets.length;i++)if(targets[i].getBoundingClientRect().top<=boundary)current=i
   if(current===active)return
   active=current
   buttons.forEach((el,i)=>i===active?el.setAttribute('aria-current','location'):el.removeAttribute('aria-current'))
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(sync)}
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',schedule)
  unmount=()=>{window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);cancelAnimationFrame(frame)}
 }
 return {section,display}
}

const relationHints={
 '삼합':['같은 방향에 마음이 모일 때','세 가지 기호가 한 묶음인 조합이에요. 여기서는 세 가지가 다 모이지 않아도 두 사람에게 같은 묶음의 서로 다른 기호가 있으면 표시해요.','둘 다 영화를 좋아해요. 한 사람은 영화를 고르고, 다른 사람은 같이 볼 곳을 찾아요.'],
 '형':['서로의 방식이 걸릴 때','정해진 짝이나 같은 기호의 반복에서 찾는 마찰의 이름이에요. 같은 일을 해도 각자 익숙한 방식을 고집할 때를 떠올려 보세요.','한 사람은 조언을 건넸는데 다른 사람은 지적받았다고 느껴요. “먼저 들어 줄까, 방법을 같이 찾을까?”라고 물어보세요.'],
 '충':['방향이 엇갈릴 때','서로 반대편에 놓인 기호의 짝이에요. 선택이 다른 순간을 떠올려 보세요.','쉬는 날 한 사람은 나가고 싶고 한 사람은 집에서 쉬고 싶어요.'],
 '원진':['기대가 어긋날 때','서운함이 생기기 쉬운 상황을 돌아보는 조합이에요.','조용히 기다려 준 배려가 무관심처럼 느껴질 수 있어요.'],
 '일반합':['둘이 자연스럽게 맞을 때','두 기호가 한 쌍을 이뤄요. 함께하기 편했던 때를 떠올려 보세요.','말하지 않아도 둘 다 조용한 카페를 골라요.'],
 '계절합':['생활 리듬이 비슷할 때','같은 계절에 속한 기호가 만나는 조합이에요.','둘 다 아침 산책을 좋아해서 약속을 잡기 쉬워요.'],
 '요철합':['서로 다른 역할이 잘 맞을 때','서로 다른 부분이 맞물리는 모습을 떠올리는 조합이에요.','한 사람은 길을 잘 찾고 다른 사람은 시간을 잘 챙겨요.'],
 '행합':['함께 움직이기 편할 때','어떤 일을 같이 시작하기 쉬웠는지 돌아보는 조합이에요.','“걸어 볼까?”라는 말에 상대가 바로 신발을 신어요.']
}
function firstFeeling(r,a,bn){
 const variable=r.unknown&&!r.draw.length&&!r.friction.length&&r.solar?.includes('both')
 const group=(label,words)=>div(sub(label),words.length?words.map(word=>{
  const hint=relationHints[word]
  return hint?h('div','meaning',b(hint[0]+' · '+word),p(hint[1]),small('예를 들면　'+hint[2])):p(word)
 }):p('이 기준에 해당하는 조합이 없어요.'))
 const strength=(label,values)=>div(b(label),...values.map((v,i)=>row(i?bn:a,h('strong','',v.toLocaleString('ko-KR',{maximumFractionDigits:2})))))
 const compare=(label,v)=>v[0]===v[1]?v[0]===0?label+'은 둘 다 0이에요.':label+'은 두 사람의 값이 같아요.':label+'은 '+(v[0]>v[1]?a:bn)+' 쪽에 해당하는 기호의 영향이 더 크게 계산됐어요.'
 return h('details','more meaningBox',h('summary','','인력과 척력 자세히 보기'),
  p('태어난 해와 달을 나타내는 기호를 두 사람 사이에서 짝지어 봐요. 인력은 서로 끌리는 단서, 척력은 서로 불편할 수 있는 단서예요. 두 가지가 함께 나올 수도 있어요.'),
  variable?note('태어난 시각에 따라 조합이 달라져요. 위의 두 경우를 함께 읽어 주세요.'):
   [group('인력 · 이끌림',r.draw),group('척력 · 마찰',r.friction),small('이름 옆의 상황은 이해를 돕는 예시예요. 두 사람의 실제 행동을 예측한 결과는 아니에요.')],
  sub('강도는 어떻게 읽나요?'),
  r.pull&&r.push?[h('div','strength',strength('인력',r.pull),strength('척력',r.push)),p(compare('인력',r.pull)+' '+compare('척력',r.push))]:p('출생 시각을 모르면 강도 숫자는 표시하지 않아요. 값이 없다는 것과 0은 달라요.'),
  p('강도는 각 사람에게 해당하는 조합이 얼마나 강하게 반영됐는지 합친 값이에요. 같은 조합이라도 각자 기호의 비중이 달라 값이 다를 수 있어요.'),
  p('0은 이 계산에서 더해진 힘이 없다는 뜻이에요. 100은 만점이 아니어서 1,000도 나올 수 있어요. 같은 항목에서 숫자가 클수록 계산상 강도가 커요.'),
  note(b('누가 더 좋아하는지 알 수 있을까요?'),p('예를 들어 인력 1,000과 500은 계산값이 두 배 차이 나요. 마음이 두 배 크다는 뜻은 아니에요. 척력이 0이어도 다툴 수 있어요. 두 값을 빼서 궁합을 정하지 않아요.')))
}
function scoreKey(r){
 return h('details','more meaningBox',h('summary','','0점과 100점의 뜻 · 52.8점이 1위인 이유'),
  sub('채움지수 · 서로 돕는 방향'),p('예를 들어 내게 부족한 기운을 10칸으로 볼 때 상대가 6칸을 채워 주면 내가 받는 채움은 60점이에요. 두 방향을 따로 계산해요. 한 방향에서 전혀 못 채우면 0점, 다 채우면 100점이에요.'),
  p('서로 채움은 두 방향 중 낮은 쪽에 더 영향을 받는 평균이에요. 한쪽이 0점이면 서로 채움도 0점이고 두 방향 모두 100점이어야 100점이에요. 예를 들어 100점과 25점이면 서로 채움은 40점이에요.'),
  note(b('이 두 사람의 결과'),p('첫 번째 사람이 받는 채움 '+fmt(r.receive)+' · 상대가 받는 채움 '+fmt(r.give)+' · 서로 채움 '+fmt(r.mutual)+' · 성향 매칭 '+fmt(r.similar)),small('첫 화면은 읽기 쉽게 반올림해요. 보류는 계산할 기준이 부족한 경우예요.'),r.unknown&&p('출생 시각이 없으면 여러 시각에서 각각 계산한 결과를 평균해요. 위 두 방향의 평균값만으로 최종 점수를 다시 구하면 달라질 수 있어요.')),
  sub('성향 매칭 · 얼마나 닮았을까요?'),p('같은 주제에서 두 사람의 성향 비율이 겹치는 정도를 평균해요. 0점은 겹치는 부분이 없고 100점은 비율이 모두 같다는 뜻이에요.'),
  p('가상 참가자 8번과 10번은 채움 0점, 성향 80.93점이에요. 비슷한 부분이 많아도 서로 부족한 부분은 그대로일 수 있어요.'),
  sub('52.8점인데도 1위일 수 있어요'),p('앱의 가상 참가자 10명을 모두 짝지으면 45쌍이에요. 1번과 10번의 채움은 52.8점으로 이 중 1위예요. 45쌍 중 한 쌍이니 이 모임에서 상위 약 2.2%예요.'),
  p('점수는 그대로여도 비교할 사람이 바뀌면 순위가 달라져요. 50점대는 50점 이상 60점 미만이라는 뜻이에요. 상위 50%나 연애 성공 확률을 뜻하지 않아요.'),
  small('두 사람만 비교한 결과로는 전체 인구 중 몇 위인지 알 수 없어요.'))
}
function rankShare(rows){
 const valid=rows.filter(x=>Number.isFinite(x.mutual))
 const end=new Map()
 valid.forEach((x,i)=>end.set(x.mutual,i+1))
 return value=>{
  if(!end.has(value)||valid.length<2)return ''
  const n=end.get(value)
  const pct=+(100*n/valid.length).toFixed(1)
  return n===valid.length?' · 동점 포함 '+n+'쌍 중 '+n+'쌍이 이 점수 이상':' · 이 목록 상위 약 '+pct+'% ('+valid.length+'쌍 중 '+n+'쌍)'
 }
}
function result(r,names,prev,save=false,duo=null){
 const [a,bn]=names
 if(!bn)return everyday(r,a,prev,save)
 const parts=r.traits
 const lines=traitBrowser('pair',parts,i=>parts[i].focus?.join(' / ')||'한쪽으로 치우치지 않음',names)
 const list=[
  ['채움','서로 주는 힘','두 방향의 채움지수','party-coffee.jpg'],
  ['관계','이끌림과 마찰','우리의 첫 느낌','party-talk.jpg'],
  ['일상','둘만의 일상','여섯 가지 대화 장면','party-rain.jpg'],
  ['성향','91가지 성향','닮은 점과 다른 점','party-camera.jpg']
 ]
 const how=pairSummary(parts)
 const {section,display}=readingView(r,names,a+' × '+bn,save,reportTools(r,names,prev,save,duo),list,prev)
 section(0,'서로에게 주는 것',p('상대에게 넉넉한 기운이 내게 부족한 부분을 얼마나 채워 주는지 봐요. 화살표 앞이 주는 사람, 뒤가 받는 사람이에요.'),
  h('div','pairFlow',pairDirection(bn,a,r.receive,r.toward),pairDirection(a,bn,r.give,r.away)),
  note(b('서로 채움 · '+fmt(r.mutual)),p('두 방향을 함께 본 점수예요. 예를 들어 한 사람이 아이디어를 내고 다른 사람이 실행 순서를 잡아 주는 모습을 떠올려 보세요.')))
 section(1,'이끌림과 마찰',sub(r.title.replaceAll('밀침','마찰')),p(r.story.replaceAll('밀침','마찰')),h('blockquote','pairQuote',small('둘이 나눠 볼 질문'),r.question),
  firstFeeling(r,a,bn))
 section(2,'우리 둘은 이럴 때 어때요?',h('div','pairStories',[5,8,14,28,30,32].map(i=>togetherStory(parts[i],i,a,bn))))
 section(3,'36개 주제 · 91가지 성향',sub('성향 매칭 · '+fmt(r.similar)),
  p('비율은 한 주제 안에서 각 성향의 비중이에요. 두 사람의 비율이 가까울수록 해당 항목의 일치 점수가 높아요. 성향 매칭은 주제별로 겹치는 부분을 평균한 참고값이에요.'),note('예를 들어 한 성향의 비중이 60%와 40%라면 차이는 20%포인트라서 이 항목의 일치는 80점이에요. 100점은 두 비중이 같고 0점은 한쪽이 100%, 다른 쪽이 0%인 경우예요.'),lines)
 display(h('div','pairBrief',h('div','pairGauges',pairGauge(r.mutual,'궁합 · 채움지수'),pairGauge(r.similar,'성향 매칭')),
   div(h('p','pairLead',how[0]),p(how[1]),small('채움과 성향은 각각 100점 기준이에요. 점수가 높을수록 더 많이 채우거나 더 닮았다는 뜻이에요.'),scoreKey(r))),
  note('전통 해석을 응용한 대화 자료입니다. 실제 호감, 관계의 성공 확률이나 심리 진단으로 해석하지 마세요.'))
}

const directions=['서로 채움','내가 받는 채움','상대가 받는 채움','세 방향 한 번에']
const searchHints=['두 사람이 서로 채워 주는 정도를 봐요.','상대가 내게 부족한 부분을 얼마나 채워 주는지 봐요.','내가 상대에게 부족한 부분을 얼마나 채워 주는지 봐요.','세 방향의 일치 건수를 비교하고, 원하는 방향의 생년월일시만 펼쳐 봐요.']
function yearWindow(date){
 const year=Number(date.slice(0,4))
 if(!/^\d{4}/.test(date)||year<1920||year>2027)return null
 return {from:Math.max(1940,year-20),to:Math.min(2007,year+20)}
}
let query={direction:0,score:100,band:false,skip:0}
let searchYear=''
function finder(){
 const direction=select('direction','방향',directions.map((v,i)=>[i,v]),query.direction)
 const hint=small(searchHints[query.direction])
 hint.setAttribute('role','status')
 input(direction).onchange=()=>hint.textContent=searchHints[+input(direction).value]
 const me=birth(mine,'',false)
 const yearField=(key,label)=>field(key,label,'',{type:'number',inputMode:'numeric',placeholder:'자동',min:1940,max:2007,required:true})
 const from=yearField('from','상대 출생 연도부터'),to=yearField('to','출생 연도까지')
 const custom=searchYear===mine.date.slice(0,4)&&query.from!=null
 function applyYears(range){
  input(from).value=range?.from??''
  input(to).value=range?.to??''
 }
 const reset=()=>applyYears(yearWindow(mine.date))
 applyYears(custom?query:yearWindow(mine.date))
 let year=mine.date.slice(0,4)
 const onDate=()=>{
  const next=mine.date.slice(0,4)
  if(next!==year){year=next;reset()}
 }
 const date=me.querySelector('input[name=date]')
 date.addEventListener('input',onDate)
 date.addEventListener('change',onDate)
 const bounds=h('div','yearWindow',small('내 출생연도 앞뒤 20년을 기본으로 잡아요. 1940~2007년 안에서 직접 바꿀 수 있어요.'),btn('앞뒤 20년으로',reset))
 show(h('div','compact birthday',intro('나와 100점인 생일 찾기','원하는 점수로 한 방향을 검색하거나 세 방향을 함께 비교해 보세요.'),
 bar(btn('내 프로필 · 공개 설정',editProfile),btn('메시지함',mailHome)),small('검색 결과에서 조건에 맞는 공개 회원 후보를 볼 수 있어요. 프로필은 직접 공개하기 전까지 비공개예요.'),
 quotaNotice('find'),selfTools(),form([me,small('내 출생 시각이 필요해요. 개별 궁합 해설을 열면 두 사람 궁합 1회가 사용돼요.'),h('div','cols',direction,select('score','목표 점수',[100,90,80],query.score)),hint,tick('band','90점과 80점은 해당 점수대까지 포함',false,query.band),
 h('div','cols',from,to),bounds],'생년월일시 찾기',d=>{
  if(+d.from>+d.to)throw Error('시작 연도를 마지막 연도보다 늦지 않게 입력해 주세요.')
  searchYear=mine.date.slice(0,4)
  query={direction:+d.direction,score:+d.score,from:+d.from,to:+d.to,band:d.band,skip:0}
  return findNow()
 }),p('1940년 1월 1일부터 2007년 12월 31일까지 윤년 2월 29일을 포함해 하루 12개 대표 시각을 검색합니다. 모든 분을 검색하지는 않습니다. 특정인의 출생 기록이 아닙니다.')))
}
async function findNow(entry=null){
 const person={...(entry?.person||mine)},opts={...(entry?.opts||query)}
 if(!person.time)throw Error('내가 태어난 시각을 입력해 주세요.')
 const all=opts.direction===3
 const original=main.firstElementChild
 const found=entry?.found||await api('find',{people:[data(person)],query:opts})
 if(!entry&&main.firstElementChild!==original)return
 const pages=all?found.byDirection:[found]
 const matched=pages.findIndex(page=>page.count>0)
 let index=all?(entry?.active??Math.max(matched,0)):0
 const target=opts.score+(opts.band&&opts.score!==100?'점대':'점')
 const titleText=all?target+' · 세 방향 비교':directions[opts.direction]+' '+target
 function render(focus=false){
  const dir=all?index:opts.direction,r=pages[index],s=r.skip??opts.skip??0
  const value=x=>[x.mutual,x.receive,x.give][dir]
  const goBack=()=>render()
  const cardRow=x=>btn([div(b(x.date+'  '+x.time),small('서로 '+fmt(x.mutual)+' · 나 '+fmt(x.receive)+' · 상대 '+fmt(x.give))),h('strong','',fmt(value(x))+' ›')],()=>compare([person,{...x,calendar:'양력',name:'가상 상대'}],goBack))
  const switcher=all&&h('div','directions',pages.map((page,i)=>{
   const name=['서로 채움','내가 받음','상대가 받음'][i]
   const control=btn([h('span','',name),b(page.count.toLocaleString()+'건')],()=>{if(index!==i){index=i;render(true)}})
   control.setAttribute('aria-pressed',String(index===i))
   control.setAttribute('aria-label',directions[i]+' '+page.count+'건')
   control.setAttribute('aria-controls','birth-results')
   return control
  }))
  const details=Object.assign(h('section','birthResults',hd(directions[dir]+' '+target),
   small(searchHints[dir]),r.count>0&&small((s+1).toLocaleString()+'–'+Math.min(s+12,r.count).toLocaleString()+' / '+r.count.toLocaleString()+'건 · 양력'),
   h('div','list',r.count?r.result.map(cardRow):div(note('일치하는 조건이 없어요.'+(r.best?' 검색 범위에서 가장 높은 점수를 대신 보여 드려요.':'')),r.best&&cardRow(r.best)))),
   {id:'birth-results'})
  const count=found.checked.toLocaleString()
  const info=all?count+'가지 출생 조건을 확인했어요. 같은 생일과 시각이 여러 방향에 포함될 수 있어요.':count+'가지 중 '+r.count.toLocaleString()+'가지 일치 · 양력 대표 시각'
  const membersLabel=b('조건에 맞는 공개 회원')
  const screen=h('div','block searchResult',bar(entry?.demo?btn('← 내 생일로 찾기',finder):entry?btn('← 저장함',saved):btn('← 조건 변경',finder),!entry&&saveBtn(titleText+' 찾기',{kind:'find',found:all?found:r,active:index,opts:{...opts,skip:all?0:s},person:data(person)})),
   intro(titleText,opts.from+'~'+opts.to+'년 · '+info),switcher,all&&small('위에서 방향을 누르면 아래 목록이 바뀌어요.'),
   !entry?.demo&&note(membersLabel,small('아래는 생일 조합이에요. 실제 회원은 프로필을 공개한 분만 따로 볼 수 있어요.'),
    bar(primary('후보 보기',()=>browseCandidates(person,{...opts,direction:dir},directions[dir]+' '+target)),btn('내 프로필',editProfile))),details,
   bar(!entry&&s>0&&btn('이전',e=>more(e,s-12)),!entry&&s+12<r.count&&primary('다음 12개',e=>more(e,s+12)),
    entry?btn('이 조건으로 다시 검색',()=>{mine={...empty(),...person};query={...opts,skip:0};searchYear=mine.date.slice(0,4);return findNow()}):btn('회원 일치 확인',()=>existCheck({...opts,direction:dir}))),
   small('생년월일시를 누르면 두 사람의 상세 해설을 봅니다. 회원 일치 확인은 선택한 방향으로 같은 QR 모임에서 동의한 참여자만 확인해요.'))
  async function more(e,skip){
   const el=e.currentTarget
   el.disabled=true
   try{
    const next=await api('find',{people:[data(person)],query:{...opts,direction:dir,skip},continuation:found.continuation})
    if(!screen.isConnected)return
    pages[index]=next
    render()
   }finally{el.disabled=false}
  }
  show(screen)
  if(member&&!entry)mailCall('candidates',{birth:data(person),query:{...opts,direction:dir}}).then(v=>{
   if(membersLabel.isConnected)membersLabel.textContent='공개 회원 후보 · '+v.codes.length+'명'+(v.partial?' (일부 조회)':'')
  }).catch(()=>{membersLabel.textContent='후보 보기에서 다시 확인해 주세요.'})
  if(focus)switcher.children[index].focus({preventScroll:true})
 }
 render()
}

function combinationHelp(count,mode){
 const box=note();box.setAttribute('aria-live','polite')
 function explain(){
  const n=+input(count).value
  if(!Number.isInteger(n)||n<2||n>40){box.textContent='2명부터 40명까지 입력해 주세요.';return}
  const a=Math.ceil(n/2),b=n-a,k=input(mode).value
  box.textContent=k==='all'?'각자 본인을 뺀 '+(n-1)+'명 모두와 비교해요. 두 사람의 순서를 바꾼 경우는 한 번만 세서 총 '+n*(n-1)/2+'쌍이에요.':k==='sex'?'남성과 여성끼리만 비교해요. 예를 들어 남성 '+a+'명과 여성 '+b+'명이면 '+a*b+'쌍이에요. 성별은 비교 대상을 고를 때만 써요.':'A그룹은 B그룹하고만 비교해요. 같은 그룹끼리는 제외해요. 예를 들어 A '+a+'명과 B '+b+'명이면 '+a*b+'쌍이에요.'
 }
 input(count).addEventListener('input',explain);input(mode).addEventListener('change',explain);explain()
 return box
}
function group(){
 const count=field('size','검사 인원 · 2~40명',size,{type:'number',min:2,max:40,required:true})
 const mode=select('mode','비교 방식',[['all','모든 조합'],['ab','A와 B 그룹끼리'],['sex','남녀 간 조합만']],genderMatch?'sex':split?'ab':'all')
 show(h('div','block',intro('여럿의 궁합 순위','여러 명을 한 번에 비교하면 1회예요. 개별 해설을 열면 두 사람 궁합 1회가 사용돼요.'),quotaNotice('group'),
 form([h('div','cols',count,mode),bar([4,10,20,40].map(n=>btn(n+'명',()=>{input(count).value=n;input(count).dispatchEvent(new Event('input'))}))),combinationHelp(count,mode)],'직접 입력하기',d=>{size=+d.size;genderMatch=d.mode==='sex';split=d.mode==='ab';roster=Array.from({length:size},(_,i)=>roster[i]||{...empty(),team:i<size/2?'A':'B'});entries()}),
 bar(btn('가상 10명 체험',()=>{size=10;split=input(mode).value==='ab';genderMatch=input(mode).value==='sex';roster=Array.from({length:10},(_,i)=>({...sample(i),sex:genderMatch?(i<5?'남성':'여성'):'',team:i<5?'A':'B'}));entries()}),btn('QR로 정보 받기',()=>go('member')))))
}
function entries(){
 const sheet=Object.assign(h('textarea'),{rows:4,placeholder:'별칭,1994-05-12,08:20,A,양력'})
 show(div(bar(btn('← 인원 설정',group)),quotaNotice('group'),hd(size+'명 · '+(genderMatch?'남녀 간 비교':split?'그룹 간 비교':'전체 비교')),p('시각을 모르면 비워 두세요. 이름은 결과와 직접 저장한 순위에 표시돼요.'),rangeHelp(),
 h('details','',h('summary','','표에서 여러 줄 붙여넣기'),p('이름, 생년월일, 시각, 그룹, 달력, 성별 순으로 쉼표 또는 탭으로 구분해 한 줄에 한 명씩 넣으세요.'),sheet,btn('입력란에 적용',()=>{
 const rows=sheet.value.trim().split(/\r?\n/);if(rows.length!==size)throw Error(size+'명에 맞춰 주세요.')
 roster=rows.map((l,i)=>{const [name,date='',time='',team,calendar,sex]=l.split(/[,\t]/).map(x=>x.trim());return {name:name.slice(0,18),sex:['여성','남성','기타'].includes(sex)?sex:'',date:date.replace(/\D/g,'').replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3'),time:time.replace(/^(\d\d)(\d\d)$/,'$1:$2'),calendar:['음력','윤달'].includes(calendar)?calendar:'양력',team:['A','B'].includes(team)?team:roster[i].team}});entries()})),
 form([h('div','grid roster',roster.map((x,i)=>card(pill((i+1)+'번'),birth(x,'p'+i, true,split,genderMatch))))],'궁합 순위 보기',async()=>{
 const teams=genderMatch?roster.map(x=>x.sex==='남성'?'A':'B'):split?roster.map(x=>x.team):null
 if(genderMatch&&new Set(teams).size!==2)throw Error('남성과 여성을 각각 한 명 이상 입력해 주세요.')
 if(split&&new Set(teams).size!==2)throw Error('A와 B 그룹을 모두 지정해 주세요.')
 const {scores}=await api('group',{people:roster.map(data),teams})
 ranks(scores,roster,entries,(a,b,prev)=>compare([a,b],prev))
 })))
}
function ranks(scores,list,prev,open,pick='all',limit=30,stored=false){
 const results=h('div','list'),name=i=>sexLabel(list[i],'참가자 '+(i+1))
 const label=i=>name(i)==='참가자 '+(i+1)?name(i):(i+1)+'번 · '+name(i)
 const choose=select('participant','순위 보기',[['all','전체 커플 순위'],['best','참가자별 1위 모아보기'],...list.map((_,i)=>[String(i),label(i)])],pick)
 const status=note();status.setAttribute('aria-live','polite')
 const tools=bar(btn(stored?'← 저장함':'← 돌아가기',prev))
 const mineRows=i=>scores.filter(x=>x.i===i||x.j===i).map(x=>x.i===i?x:{...x,i,j:x.i})
 function paint(){
  const again=()=>ranks(scores,list,prev,open,pick,limit,stored)
  const best=pick==='best',all=pick==='all'
  const rows=best?list.flatMap((_,i)=>{
   const both=mineRows(i).filter(x=>x.mutual!=null)
   return both.length?both.filter(x=>x.mutual===both[0].mutual):[{i}]
  }):all?scores:mineRows(+pick)
  status.textContent=best?'참가자 번호 순으로 각자의 1위를 보여요. 같은 점수면 모두 표시해요.':all?'전체 '+scores.length+'쌍 · 채움지수가 높은 순서예요.':label(+pick)+' 기준 · '+rows.length+'명의 상대를 높은 점수부터 보여요.'
  if(open!==paired&&!stored)tools.replaceChildren(btn('← 돌아가기',prev),saveBtn(list.length+'명 궁합 순위',{kind:'group',scores,list,pick,limit}))
  const share=rankShare(rows)
  let place=1
  results.replaceChildren(...rows.slice(0,limit).map(({i,j,mutual,similar,range},n)=>{
   if(j==null)return note(label(i)+' · 비교 가능한 상대가 없어요.')
   if(n&&mutual!==rows[n-1].mutual)place=n+1
   const pos=mutual==null?'미산출':(best?1:place)+'위'
   return btn([div(b(best?label(i)+' → '+label(j):all?pos+'  '+label(i)+' × '+label(j):pos+'  '+label(j)),small((best?'1위 · ':'')+'성향 '+fmt(similar)+(best?'':share(mutual))+(range?' · 시각 미상 참고 범위 '+range.map(fmt).join('~'):''))),h('strong','',fmt(mutual)+' ›')],()=>open(list[i],list[j],again))
  }))
  if(!rows.length)results.append(note('비교할 상대가 아직 없어요.'))
  if(limit<rows.length)results.append(btn('30개 더 보기',()=>{limit+=30;paint()}))
 }
 input(choose).onchange=e=>{pick=e.target.value;limit=30;paint()}
 paint();show(h('div','block',tools,intro('궁합 순위',list.length+'명 · '+scores.length+'쌍을 비교했어요. 이름을 선택하면 그 사람과 잘 맞는 상대를 1위부터 볼 수 있어요.'),canHost()&&open!==paired&&prizeBar(scores,list),choose,status,h('details','more meaningBox',h('summary','','순위와 상위 비율 읽는 법'),p('큰 숫자는 100점 기준의 채움지수예요. 순위는 반올림 전 채움지수 순서로 매겨요. 성향 점수는 닮은 정도를 따로 보여 줘요.'),p('상위 비율은 선택한 목록의 계산 가능한 쌍 중 내 점수 이상인 쌍의 비율이에요. 동점은 모두 포함하고 미산출은 빼요. 참가자별 1위만 모을 때는 비율을 표시하지 않아요.'),p('예를 들어 45쌍 중 공동 1위가 두 쌍이면 둘 다 상위 약 4.4%예요. 다른 모임이나 전체 인구의 순위는 달라요.')),small('점수를 누르면 두 사람의 해설을 볼 수 있어요. 같은 상대가 여러 사람의 1위가 될 수 있어요. 시각이 없으면 대표 시각의 평균을 사용해요.'),results))
}
const programs=[
 ['오늘의 한 문장',4,'요즘 나를 가장 잘 설명하는 한 문장은 뭔가요?','내 성향 첫 문장을 읽고 내 말로 바꿔요. 실제 나와 달라도 좋아요.','채팅에 한 줄씩 적고 신호에 맞춰 전송해요. 마음이 가는 문장에 반응을 남겨요.','옆 사람과 30초씩 소개한 뒤 상대의 문장에서 기억나는 단어 하나를 돌려줘요.','자기소개를 생략하거나 별칭만 말해도 괜찮다고 안내하세요.'],
 ['쉬는 날의 선택',5,'금요일 밤, 친구와 통화할까요? 혼자 산책할까요?','MBTI의 대화와 휴식을 읽고 오늘 실제로 하고 싶은 쪽을 골라요.','통화는 숫자 1, 산책은 2, 둘 다라면 3을 채팅에 남기고 다른 선택을 한 사람의 이유를 들어요.','손가락으로 동시에 답하고 선택이 다른 분과 1분씩 쉬는 방법을 나눠요.','결과와 선택이 달라진 순간에 어떤 일이 있었는지 물어보세요.'],
 ['아홉 가지 마음',6,'여행을 갈 때 내가 가장 먼저 챙기는 것은?','에니어그램 아홉 설명 중 마음에 드는 말 하나를 고르고 여행에서 있었던 일로 소개해요.','소회의실 세 명이 돌아가며 설명해요. 나머지 두 명은 그 사람에게 맡기고 싶은 일을 제안해요.','세 명이 한 팀이 되어 길 찾기, 식당 예약, 사진 찍기 등 서로 잘할 것 같은 일을 나눠요.','유형 번호를 맞히게 하지 말고 기억에 남는 이야기를 하나씩 들어 보세요.'],
 ['취향 공통점 세 개',6,'둘 다 좋아하지만 처음엔 몰랐던 것은 뭘까요?','서로 동의한 두 사람이 관계 해설을 열기 전에 먹을 것, 음악, 쉬는 장소에서 공통점을 하나씩 찾아요.','둘씩 소회의실에서 세 단어를 함께 적고 가장 뜻밖이었던 하나만 채팅으로 소개해요.','짝과 종이를 반으로 접어 각자 적은 뒤 펼쳐요. 겹치지 않으면 서로 영업하고 싶은 취향 하나를 골라요.','세 개가 안 나와도 괜찮아요. 점수와 실제 공통점이 달랐는지 둘만 이야기하세요.'],
 ['비 오는 토요일',7,'공원에서 만나기로 했는데 비가 오면 어떻게 할까요?','두 사람 해설에서 약속이나 계획 변경을 읽고 둘 다 편한 대안을 하나 만들어요.','소회의실에서 각자 장소를 제안하고 합의한 시간과 장소를 한 문장으로 남겨요.','서로 다른 계획을 30초씩 말한 다음 종이에 최종 약속 한 줄을 적어요.','상대 제안 중 어떤 부분을 반영했는지 말하게 하고 마무리하세요.'],
 ['서로 채우는 역할',6,'둘이 작은 저녁 모임을 연다면 무엇을 맡고 싶나요?','두 사람의 채움 방향을 보고 실제로 자신 있는 일과 도움받고 싶은 일을 하나씩 말해요.','둘이 번갈아 채팅에 준비할 일 하나와 부탁할 일 하나를 쓰고 역할을 나눠요.','메뉴와 초대 방법을 의논하고 각자 맡고 싶은 일을 한 가지씩 정해요.','점수가 낮거나 역할이 겹쳐도 대화를 이어 가세요. 맡고 싶은 이유에 집중합니다.'],
 ['두 번의 첫 대화',8,'다음 주에 한 가지를 새로 배운다면 무엇을 고를까요?','상위 3명 모임이라면 각자만 결과를 봐요. 서로 대화에 동의한 분과 두 번, 3분씩 만나요.','진행자가 소회의실을 두 번 배정해요. 1분은 방 이동, 마지막 1분은 기억에 남은 질문을 적어요.','마주 앉은 두 줄 중 한 줄만 한 칸씩 이동해요. 홀수면 한 조만 세 명으로 대화해요.','개인별 순위는 중복될 수 있어요. 순위를 공개하거나 상대를 지정하지 마세요.'],
 ['고마운 마음 한 장',4,'오늘 내 이야기를 편하게 들어 준 분이 있나요?','상호 동의 모임에서 둘 다 선물에 동의하면 연결된 상대에게 감사 카드를 보낼 수 있어요.','개인 화면에서 카드와 포인트를 고르고 확인해요. 받은 분은 새로고침으로 확인해요.','각자 휴대폰으로 보내고 감사했던 순간을 직접 한마디 전해요.','한 사람에게 한 번, 0점 카드도 가능합니다. 보내지 않아도 되고 받은 수를 비교하지 마세요.'],
 ['행운의 한 자리',4,'당첨된다면 다음 대화 주제로 무엇을 고를까요?','관리자 모임에서 추첨에 동의한 사람 중 한 명을 뽑아요. 직접 비교에서는 참여를 허락한 명단만 쓰세요.','진행자만 추첨을 누르고 당첨자가 원하면 별칭을 읽어요. 당첨자가 다음 질문을 골라요.','당첨자가 좋아하는 계절이나 음식을 주제로 정해요. 테이블마다 한 명씩 답해요.','QR 관리자 추첨은 같은 참가자의 중복 당첨을 제외합니다. 당첨자가 원치 않으면 발표를 건너뛰세요.'],
 ['오늘의 베스트 커플',5,'오늘 서로에게서 새로 발견한 점은 뭔가요?','시상에 동의한 사람들의 조합 중 서로 채움이 가장 높은 두 사람을 확인해요. 같은 최고점이면 공동 수상이에요.','두 사람에게 먼저 따로 의사를 묻고 모두 원할 때만 별칭을 소개해요. 각자 상대에게 질문 하나를 남겨요.','발표에 동의한 두 사람에게 서로의 좋은 점 한 가지를 말할 기회를 드려요. 사진은 따로 허락을 받아요.','점수는 둘을 소개할 계기예요. 공개를 원하지 않으면 전체 박수로 마치세요.']
]
const giftNames={flower:'🌹 장미 한 송이',coffee:'☕ 커피 한 잔',star:'⭐ 반짝이는 별'}
const giftOpt='연결된 상대와 감사 카드 및 무료 모임 포인트를 주고받습니다. 모임이 끝나면 소멸하며 현금이나 상품으로 바꿀 수 없어요.'
const prizeOpt='추첨과 베스트 커플 후보에 참여합니다. 관리자가 당첨·시상 결과를 확인하고, 별칭 발표 전에는 따로 허락을 구합니다.'
function giftPanel(x,me){
 if(!x.ok)return
 if(!x.gift)return small('선물은 내 정보 공개 설정에서 두 사람 모두 선물을 허용하면 열려요.')
 const {sent,received}=x.gift
 const info=v=>giftNames[v.card]+' · '+v.amount+'P'
 function sendGift(){
  const opts=[0,5,10,20].filter(n=>n<=me.balance).map(n=>[String(n),n?n+'P':'카드만 보내기'])
  modal(x.name+' 님에게 선물',form([select('card','감사 카드',Object.entries(giftNames),'flower'),select('amount','함께 보낼 포인트',opts,'0'),small('보유 '+me.balance+'P · 같은 상대에게 한 번만 보낼 수 있어요. 카드는 그림 선물이며 실제 상품은 제공되지 않아요.')],'보낼 내용 확인',v=>ask('이대로 선물할까요?',x.name+' 님에게 '+info(v)+'를 보냅니다. 보낸 뒤에는 취소할 수 없어요.',async()=>{await change('gift',{target:x.id,card:v.card,amount:Number(v.amount)});tell('마음을 전했어요.')})))
 }
 return div(received&&note('받은 선물 · '+info(received)),sent?small('보낸 선물 · '+info(sent)):btn('카드 · 포인트 선물하기',sendGift))
}
function announce(pairs,value){
 modal('오늘의 베스트 커플',hd('서로 채움 '+fmt(value)),pairs.map(pair=>p(pair.join(' × '))),small('최고점이 같으면 모두 표시해요. 두 사람에게 허락을 받은 뒤 별칭만 소개하세요.'),btn('확인',close))
}
function prizeBar(scores,list){
 const won=new Set()
 const admin=!scores
 async function draw(){
  if(admin){
   const r=await api('draw')
   if(!r.winner)throw Error('모임을 다시 확인해 주세요.')
   await members()
   return celebrate(r.winner,r.left)
  }
  const allowed=list.filter(x=>!won.has(x))
  if(!allowed.length)throw Error('모두 한 번씩 당첨됐어요.')
  let k
  do{k=crypto.getRandomValues(new Uint32Array(1))[0]}while(k>=Math.floor(4294967296/allowed.length)*allowed.length)
  const pick=allowed[k%allowed.length];won.add(pick)
  celebrate(pick.name||'참가자 '+(list.indexOf(pick)+1),allowed.length-1)
 }
 function celebrate(name,left){modal('행운의 주인공',h('div','winner',name),p('남은 추첨 대상 '+left+'명'),btn('확인',close))}
 async function best(){
  if(admin){const {pairs,value}=await api('champions');if(!pairs)throw Error('모임을 다시 확인해 주세요.');return announce(pairs,value)}
  if(scores[0]?.mutual==null)throw Error('시상 가능한 조합이 없어요.')
  const label=i=>list[i].name||'참가자 '+(i+1)
  announce(scores.filter(r=>r.mutual===scores[0].mutual).map(x=>[label(x.i),label(x.j)]),scores[0].mutual)
 }
 const act=(t,f)=>btn(t,()=>ask(t,admin?'시상에 동의한 분만 대상으로 해요. 추첨은 한 번 뽑으면 당첨자로 기록돼요.':'직접 입력한 모든 참가자가 추첨과 시상에 동의했나요? 추첨은 이 순위 화면을 벗어나면 초기화돼요.',f))
 return div(bar(act('행운 추첨',draw),act('베스트 커플',best),btn('파티 진행',party)),admin&&small('추첨과 시상에 동의한 참가자만 포함해요. 이번 모임의 당첨자는 다시 뽑히지 않아요.'))
}
const introSlides=[
 ['루오넬 페어 매칭 파티','나를 소개하고 서로를 알아보는 시간','진행자용 가이드와 10가지 대화 프로그램','참가자 화면 열기를 누른 뒤 화상 회의에서 새로 열린 창만 공유하세요.','내 QR 모임에서 모임을 고르고 PT 진행을 누르면 참가자 화면에 해당 QR이 떠요. 확장 화면에는 참가자 창만 옮겨 주세요.','프로그램은 모두 선택입니다. 불편한 질문은 언제든 건너뛸 수 있다고 먼저 말하세요.'],
 ['오늘은 무엇을 해 볼까요?','추천 순서 · 40분','입장과 동의 5분, 오늘의 한 문장 4분, 쉬는 날의 선택 5분, 비 오는 토요일 7분, 두 번의 첫 대화 8분, 감사 카드 4분, 마무리 7분','상호 동의 모임을 열고 소회의실 이동을 준비하세요.','마주 보는 두 줄과 자유롭게 쉴 자리를 마련하세요.','시상 중심 행사라면 관리자 모임을 이용하고 감사 카드 대신 행운 추첨을 진행하세요.'],
 ['모임을 만들고 초대해요','페어 · QR에서 제목과 정원, 비교 방식을 정해요.','2~40명이 가입 없이 참여해요. 사진과 연락처는 선택입니다. 만 19세 이상만 참여해요.','모임 링크 복사를 눌러 초대한 사람에게만 전하세요.','모임 QR을 참가자에게만 보여 주세요. 휴대폰 카메라로 스캔하면 열려요.','초대 주소는 공개 게시하지 마세요. 접수 중단을 누르면 기존 링크가 만료됩니다.'],
 ['누가 어떤 결과를 볼까요?','모임을 만들기 전에 공개 범위를 고르세요.','관리자 전용은 전체 순위와 추첨, 시상에 적합해요. 상위 1명 또는 3명 방식은 각자 자기 결과만 봐요.','상호 동의 방식에서는 요청과 수락 후에 두 사람의 해설을 봐요.','선물을 주고받으려면 상호 동의 방식으로 만드세요.','관리자 모임에서 참가자에게 전체 명단을 보여 주지 마세요. 서로 다른 모임 방식은 동시에 쓸 수 없습니다.'],
 ['내 성향부터 살펴봐요','나의 성향에서 생년월일 8자리와 태어난 시각을 입력해요.','양력·음력·윤달을 구분해요. 시각을 모르면 12개 대표 시각의 평균을 참고해요. QR 참가자는 내 성향 보기를 누르세요.','개인 결과에서 나와 닮은 문장 한 줄만 골라요.','내 결과는 내 휴대폰에서만 열고 원하는 만큼만 소개해요.','한국 출생 · 만 19세 이상 · 00:00~23:59 · 윤년 2월 29일 포함. 23:30부터는 다음 날의 일주로 계산해요.'],
 ['내 해석을 읽는 방법','첫 문장을 읽고 내 경험과 비교해 보세요.','이 해석이 나온 이유를 누르면 두 모습의 비중을 볼 수 있어요. MBTI 네 기준과 에니어그램 아홉 유형도 펼쳐 보세요.','내가 느끼는 모습과 다른 부분이 있으면 한 가지 적어 보세요.','같은 유형도 다르게 행동한 순간을 옆 사람과 나눠요.','출생 정보를 이용한 해석입니다. 정식 성격 검사나 관계의 성공 확률로 소개하지 마세요.'],
 ['두 사람의 점수는 어떻게 볼까요?','채움은 서로 보완하는 정도, 성향은 닮은 정도예요.','예를 들어 가상 인물 도윤과 서연의 채움은 71.85점, 성향은 63.19점입니다. 방향별로 내가 받는 부분과 주는 부분도 봅니다.','서로 동의한 두 사람이 각자 화면에서 해설을 읽으세요.','약속과 대화에서 서로 조율하고 싶은 부분 한 가지만 골라요.','점수를 발표하거나 상대의 출생 정보를 대신 공개하지 마세요. 성별로 점수를 가감하지 않습니다.'],
 ['나와 맞는 생일을 찾아요','100점 찾기에서 내 출생 시각과 원하는 연도 범위를 입력해요.','서로, 내가 받는 채움, 상대가 받는 채움 중 하나를 골라 100점, 90점, 80점을 찾아요. 일치하는 생일이 없으면 최고점을 따로 보여 줍니다.','검색 결과는 가상의 생일과 대표 시각이에요. 실제 회원 명단과 구분하세요.','모임 참여자 일치 확인은 같은 모임에서 동의한 분이 있는지만 알려 줘요.','회원 일치 확인에는 모임에 제출한 내 출생 정보가 사용됩니다. 검색 결과로 다른 사람을 특정하지 마세요.'],
 ['여럿이 만나면 누구와 비교할까요?','10명이 전부 비교하면 45쌍, 다섯 명씩 두 그룹이면 25쌍이에요.','모든 조합은 한 쌍을 한 번만 세요. A와 B는 다른 그룹하고만 비교해요. 남녀 간 조합도 고를 수 있어요.','여럿 비교에서 가상 10명으로 순위 보기를 먼저 연습하세요.','참가자별 1위를 모아 보거나 이름을 골라 개인별 순위를 봐요.','같은 상대가 여러 명의 1위일 수 있어요. 대화 상대 배정은 서로의 의사를 확인하세요.'],
 ['감사 카드와 포인트','상호 동의 모임에서 연결된 두 사람이 모두 선물을 허용하면 열려요.','시작할 때 각자 30P를 받아요. 카드만 보내거나 5·10·20P를 담아 상대 한 명에게 한 번 선물할 수 있어요.','받은 분은 페어 · QR에서 새로고침을 눌러요.','내 정보 공개 설정에서 언제든 선물을 끌 수 있어요.','모임 전용 무료 포인트입니다. 실제 상품이나 현금으로 바꿀 수 없고 모임 종료 시 사라집니다.']
]
const closingSlide=['마음에 남은 한마디','오늘 대화에서 기억에 남은 말이 있나요?','결과 저장을 누르면 회원은 같은 계정에서, 비회원은 이 브라우저에서 다시 볼 수 있어요. QR 모임은 최대 24시간 유지됩니다.','상호 수락 후 1:1 메시지를 보내세요. 회원 두 분이 동의하면 모임 후에도 대화할 수 있어요.','상대에게 먼저 물어본 뒤에만 연락처를 나누세요.','동의 철회 · 나가기를 안내하고 행사를 마칠 때 진행자가 모임 종료를 눌러 주세요.']
let venue='offline',unmount=()=>{}
async function party(){
 if(member)await confirmAccount()
 if(!canHost())return attendee()
 page='party';tabs()
 const online=venue==='online'
 const view=h('div','party',intro('매칭 파티 관리','두 사람이 처음 만난 순간부터 마무리까지, 오늘 모임에 어울리는 활동을 골라 보세요.'),
 bar(primary('PT 가이드 · 진행자',()=>present(0)),btn('참가자용만 보기',()=>window.open('./audience.html'+(selectedRoom?'#show.'+selectedRoom:''),'_blank','noopener')),btn('QR 모임 열기',()=>go('member')),btn('여럿 비교 시작',()=>go('group'))),
 note('추첨과 베스트 커플은 관리자 모임이나 직접 비교에서, 카드와 포인트는 상호 동의 모임에서 이용해요.'),
 bar(...[['offline','오프라인'],['online','온라인']].map(([v,t])=>btn(t,()=>{venue=v;party()},venue===v?'primary':''))),
 hd('파티 프로그램 10가지'),
 programs.map(([name,min,q,intro,on,off,memo],i)=>h('details','activity',h('summary','',name,h('span','',min+'분')),sub(q),p(intro),small(online?'온라인 진행':'오프라인 진행'),p(online?on:off),small(memo),bar(primary('진행 화면 열기',()=>present(i+introSlides.length))))),
 bar(btn('직접 명단 추첨',lottery),btn('발표 처음부터',()=>present(0))))
 show(view)
}
function lottery(){
 const area=Object.assign(h('textarea'),{rows:6,maxLength:900,placeholder:'별칭을 한 줄에 하나씩 입력하세요.'})
 modal('직접 명단 추첨',p('동의받은 별칭만 넣으세요. 생년월일 없이 최대 40명까지 뽑을 수 있어요.'),area,primary('추첨 시작',()=>{
  const pool=area.value.split(/\n/).map(s=>s.trim()).filter(Boolean)
  if(!pool.length||pool.length>40||pool.some(s=>s.length>18)||new Set(pool).size!==pool.length)throw Error('서로 다른 별칭을 18자 이내로 입력하세요.')
  const done=[]
  function next(){
   let k
   do{k=crypto.getRandomValues(new Uint32Array(1))[0]}while(k>=Math.floor(4294967296/pool.length)*pool.length)
   done.unshift(pool.splice(k%pool.length,1)[0])
   modal('행운의 주인공',h('div','winner',done[0]),p('당첨 순서 · '+[...done].reverse().join(' · ')),small('현재 추첨에서 중복 없이 뽑아요. 창을 닫으면 기록이 사라져요.'),bar(pool.length>0&&primary('다음 추첨 · '+pool.length+'명 남음',next),btn('끝내기',close)))
  }
  next()
 }))
}
const partyPhotos={
 '루오넬 페어 매칭 파티':['table.webp','카드를 들고 둥근 테이블에서 대화하는 네 사람'],
 '내 해석을 읽는 방법':['story.jpg','자신의 경험을 들려주는 참가자'],
 '오늘의 한 문장':['coffee.jpg','두 잔의 커피를 들고 먼저 말을 건네는 모습'],
 '아홉 가지 마음':['camera.jpg','카메라를 든 두 사람이 함께 웃는 모습'],
 '취향 공통점 세 개':['cinema.jpg','같은 영화를 보러 온 두 사람'],
 '비 오는 토요일':['rain.jpg','비옷을 입고 약속 장소에서 만난 두 사람'],
 '두 번의 첫 대화':['talk.jpg','마주 보고 미소 지으며 이야기하는 두 사람'],
 '고마운 마음 한 장':['letter.jpg','테이블 위에 작고 하얀 카드를 내려놓는 손'],
 '오늘의 베스트 커플':['smile.jpg','영화관에서 함께 웃는 두 사람'],
 '마음에 남은 한마디':['walk.jpg','저녁 골목길을 나란히 걸어가는 두 사람']
}
const partyCards={
 '오늘은 무엇을 해 볼까요?':['진행 순서','40분','입장 5분  ·  대화 24분','감사 카드 4분  ·  마무리 7분','M24 5a19 19 0 1 0 .01 0M24 12v12l9 5'],
 '모임을 만들고 초대해요':['초대장 예시','금요일의 만남','저녁 7시  ·  10명','초대 링크로 입장해요.','M4 10h40v28H4zM4 11l20 16 20-16M4 38l14-16m12 0 14 16'],
 '누가 어떤 결과를 볼까요?':['공개 범위','상호 동의','한 사람이 대화를 요청하고','상대가 수락하면 해설이 열려요.','M9 20h30v22H9zM15 20v-6a9 9 0 0 1 18 0v6M24 28v6'],
 '내 성향부터 살펴봐요':['나를 소개하는 예시','먼저 듣는 편','“처음엔 조용해도 친해지면','제가 먼저 약속을 잡아요.”','M24 5a8 8 0 1 0 .01 0M7 41a17 14 0 0 1 34 0Z'],
 '나와 맞는 생일을 찾아요':['검색 조건 예시','서로 채움','목표 90점','원하는 연도 범위에서 찾아요.','M6 10h36v31H6zM6 19h36M15 5v10M33 5v10M17 29l5 5 10-10'],
 '감사 카드와 포인트':['선물 예시','30P → 25P','카드에 5P를 담아 보내면','내게 25P가 남아요.','M5 18h38v8H5zM9 26v16h30V26M24 18v24M24 18C-7 18 18-10 24 18C30-10 55 18 24 18'],
 '쉬는 날의 선택':['금요일 밤','통화할까?','아니면 혼자 걸을까?','지금 더 끌리는 쪽을 골라요.','M40 31A18 18 0 0 1 17 7a19 19 0 1 0 23 24ZM34 5v14M27 12h14'],
 '서로 채우는 역할':['저녁 모임 준비 예시','둘이 나눠요','“제가 메뉴를 정할게요.”','“그럼 제가 친구들을 초대할게요.”','M6 5v13q0 6 6 6t6-6V5M12 5v38M38 5q-11 6-11 22h11M38 5v38'],
 '행운의 한 자리':['추첨 질문 예시','하루가 빈다면','“내일 하루가 통째로 비면','어디로 떠나고 싶으세요?”','M24 3l6 14 15 1-12 10 4 16-13-9-13 9 4-16L3 18l15-1Z']
}
const sceneMap={
 '내 해석을 읽는 방법':[3,2,'시장에 전시된 그림을 천천히 살펴보는 여성'],
 '오늘의 한 문장':[2,2,'한 테이블에서 대화 카드를 고르는 네 사람'],
 '아홉 가지 마음':[2,1,'바닷가에서 사진을 함께 확인하는 여행 친구들'],
 '취향 공통점 세 개':[3,1,'바닷길을 함께 걷는 두 사람'],
 '비 오는 토요일':[1,2,'한 우산 아래에서 이야기를 나누는 두 사람'],
 '고마운 마음 한 장':[2,3,'감사 편지를 건네는 두 사람'],
 '오늘의 베스트 커플':[3,3,'야외 파티에서 즐겁게 춤추는 두 사람']
}
function partyArt(name){
 if(sceneMap[name]){
  const [sheet,cell,label]=sceneMap[name]
  const still=h('div','art still crop'+cell,pic('./reel'+sheet+'.webp'))
  still.setAttribute('role','img');still.setAttribute('aria-label',label)
  return still
 }
 if(partyPhotos[name]){
  const [file,alt]=partyPhotos[name]
  const photo=pic('./party-'+file,'art')
  photo.alt=alt
  photo.fetchPriority='high'
  return photo
 }
 const [label,heading,line,ending,path]=partyCards[name]
 const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag)
 const icon=svg('svg'),stroke=svg('path')
 stroke.setAttribute('d',path)
 icon.setAttribute('viewBox','0 0 48 48')
 icon.setAttribute('aria-hidden','true')
 icon.append(stroke)
 return h('aside','party-card',icon,small(label),b(heading),h('span','',line),h('span','',ending))
}
async function present(at){
 if(member)await confirmAccount()
 if(!canHost())return attendee()
 page='party'
 const deck=[...introSlides,...programs,closingSlide]
 const stage=h('section','stage')
 show(stage)
 let interval,until=0,left=0,started=false
 let audience,viewerUrl,linked=false,watch
 const launch=primary('참가자 화면 열기',openWindow)
 const manage=location.protocol==='https:'&&btn('모임 만들기 · 관리',()=>window.open('./#member','_blank','noopener'))
 const status=small('참가자 창만 공유하거나 확장 화면으로 옮기세요.')
 const origin=location.protocol==='file:'?'*':location.origin
 function sync(){
  if(linked&&audience&&!audience.closed)audience.postMessage({type:'luonel-slide',at,left,until:started?until:0},origin)
 }
 function receive(e){
  if(!audience||e.source!==audience||(origin!=='*'&&e.origin!==origin)||e.data!=='luonel-ready')return
  linked=true
  status.textContent='연결됨 · 참가자 창만 공유하세요.'
  launch.textContent='참가자 창 보기'
  sync()
 }
 function openWindow(){
  if(audience&&!audience.closed){audience.focus();sync();return}
  viewerUrl??='./audience.html'
  audience=window.open(viewerUrl+'#show'+(selectedRoom?'.'+selectedRoom:''),'_blank','popup,width=1280,height=800,resizable=yes')
  if(!audience){status.textContent='팝업이 차단됐어요. 이 사이트의 팝업을 허용한 뒤 다시 눌러 주세요.';return}
  linked=false
  status.textContent='참가자 화면 연결 중…'
  clearInterval(watch)
  watch=setInterval(()=>{
   if(audience.closed){
    clearInterval(watch);linked=false
    launch.textContent='참가자 화면 다시 열기'
    status.textContent='참가자 창이 닫혔어요. 현재 장에서 다시 열 수 있어요.'
   }
  },600)
 }
 window.addEventListener('message',receive)
 const endScreen=()=>{if(audience&&!audience.closed)audience.close()}
 window.addEventListener('pagehide',endScreen)
 const disconnect=()=>{
  window.removeEventListener('pagehide',endScreen)
  clearInterval(watch);window.removeEventListener('message',receive)
  endScreen()
  if(viewerUrl?.startsWith('blob:'))URL.revokeObjectURL(viewerUrl)
 }
 const cleanup=()=>{disconnect();clearInterval(interval);window.removeEventListener('keydown',onKey);if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{})}
 unmount=cleanup
 function full(){if(document.fullscreenElement)return document.exitFullscreen();if(stage.requestFullscreen)return stage.requestFullscreen();tell('이 기기에서는 가로 화면으로 돌려 보세요.')}
 function key(i){at=Math.min(deck.length-1,Math.max(0,i));draw()}
 function onKey(e){
  if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.target.matches('button,select')&&[' ','Enter','ArrowDown','ArrowUp'].includes(e.key))return
  if(e.target.matches('select'))return
  const f={ArrowRight:()=>key(at+1),' ':()=>key(at+1),ArrowLeft:()=>key(at-1),Escape:party,f:full,s:()=>modal('진행자 메모',p(deck[at].at(-1)),btn('확인',close))}[e.key]
  if(typeof f==='function'&&['ArrowRight','ArrowLeft',' ','Escape','f','s'].includes(e.key)){e.preventDefault();f()}
 }
 window.addEventListener('keydown',onKey)
 function draw(){
  clearInterval(interval);started=false
  const [name,min,q,desc,on,off,memo]=typeof deck[at][1]==='number'?deck[at]:[deck[at][0],0,...deck[at].slice(1)]
  const online=venue==='online'
  const choose=select('slide','',deck.map((x,i)=>[String(i),(i+1)+' / '+deck.length+' · '+x[0]]),at)
  input(choose).setAttribute('aria-label','슬라이드 이동')
  input(choose).onchange=e=>key(+e.target.value)
  const clock=btn('',toggle),reset=()=>{clearInterval(interval);started=false;left=min*60;render()}
  function render(){sync();clock.textContent=(started?'일시정지 ':left===0?'다시 시작 ':left===min*60?'시작 ':'계속 ')+String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')}
  function tickClock(){left=Math.max(0,Math.ceil((until-Date.now())/1000));if(left===0){clearInterval(interval);started=false}render()}
  function toggle(){if(started){tickClock();clearInterval(interval);started=false;render();return}if(!left)left=min*60;until=Date.now()+left*1000;started=true;render();interval=setInterval(tickClock,300)}
  reset()
  const detail=p(online?on:off),mode=btn(online?'온라인':'오프라인',()=>{venue=venue==='online'?'offline':'online';mode.textContent=venue==='online'?'온라인':'오프라인';detail.textContent=venue==='online'?on:off})
  const controls=h('div','deckhead',choose,mode,btn('전체 화면',full),btn('나가기',party))
  const art=at===8||at===6?null:partyArt(name)
  const content=h('article','slide'+(at===0?' cover':at===deck.length-1?' closing':min&&at%2?' reverse':at===8||at===6?' metric':''),div(title(name),sub(q),p(desc),detail),at===8||at===6?h('div','figures',at===8?[sub('10명'),b('45쌍'),small('모든 조합'),b('25쌍'),small('A 5명 × B 5명')]:[sub('도윤 × 서연'),b('71.85'),small('서로 채움'),b('63.19'),small('성향 매칭')]):art)
  stage.replaceChildren(h('div','host-line',b('진행자 전용'),status,manage,launch),controls,content,h('div','deckfoot',btn('이전',()=>key(at-1)),btn('진행 메모',()=>modal('진행자 메모',p(memo),btn('확인',close))),min>0&&clock,min>0&&flat('초기화',reset),primary(at===deck.length-1?'마치기':'다음',()=>at===deck.length-1?party():key(at+1))))
  stage.scrollTop=0
 }
 draw()
}

function help(){modal('이용 안내',helpQuota(),Object.assign(h('a','helpFilm','루오넬 페어 소개　›'),{href:'/pt3/'}),bar(btn('91가지 성향 사전',glossary),canHost()&&primary('PT 가이드 · 진행자',()=>present(0)),btn(canHost()?'파티 프로그램 10가지':'파티 참여 방법',party)),p('나의 성향은 한 명, 두 사람은 나와 상대의 생년월일시를 직접 입력합니다. 두 사람의 허락을 받은 후 정보와 결과를 함께 저장하면 저장함에서 다시 보거나 불러올 수 있어요. 결과에서 카드 공유를 누르면 피드나 스토리용 이미지를 만들 수 있어요. 여럿 비교에서는 인원과 그룹을 정할 수 있어요.'),rangeHelp(),p('채움지수는 서로 부족한 방향을 얼마나 채우는지 봅니다. 성향 점수는 닮은 정도입니다. 연애 성공 확률이나 건강 진단이 아닙니다.'),p('홈 화면에 추가하려면 iPhone Safari의 공유 메뉴 또는 Android Chrome의 설치 메뉴를 사용하세요.'),btn('확인',close))}
$('#guide').onclick=help;$('#logo').onclick=home
$('#clear').onclick=()=>{mine=empty();other=empty();roster=[];go('self');tell('입력란을 비웠어요. 저장한 내 정보와 결과는 별도로 삭제하세요.')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
const modes={admin:'관리자만 전체 순위 보기',one:'각자 내 상위 1명 보기',three:'각자 내 상위 3명 보기',member:'서로 동의한 두 사람만 보기'}
const until=v=>new Date(v).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const base=(...c)=>show(h('div','block',...c))
const limited=k=>k==='one'||k==='three'
async function roomList(){
 if(!canHost())return members()
 await confirmAccount()
 const {items,guest}=await api('rooms')
 selectedRoom=''
 session=null
 page='member';tabs()
 if(!items.length&&!guest)return newEvent(false)
 base(intro('내 QR 모임','같은 관리자 계정으로 휴대폰과 PC에서 최대 10개까지 관리해요. 다른 기기에서 변경했다면 새로고침을 누르세요. 모임은 24시간 동안 열려요.'),
  bar(primary('새 모임 만들기',newEvent),dashboardButton(),btn('새로고침',roomList)),
  items.map(x=>panel(row(pill(x.paused?'접수 중단':x.count>=x.limit?'정원 마감':'접수 중'),small(x.count+' / '+x.limit+'명')),
   hd(x.title),p(modes[x.kind]),small(until(x.until)+' 종료'),
   bar(primary('모임 관리',()=>openRoom(x.room)),btn('PT 진행',()=>openRoom(x.room,true))))),
  guest&&btn('참여 중인 모임 보기',()=>openRoom('')))
}
async function openRoom(id,slides=false){
 const out=await api('poll',{selected:id})
 if(out.expired){await roomList();return tell('이미 종료됐거나 이 계정으로 관리할 수 없는 모임이에요.')}
 selectedRoom=out.managedRoom||''
 if(slides&&selectedRoom)return present(0)
 return display(out)
}
const roomNav=()=>bar(btn('내 모임 목록',roomList),dashboardButton(),btn('새 모임 만들기',newEvent))
function newEvent(showList=true){
 if(!canHost())return attendee()
 const capacity=field('limit','정원 · 2~40명','10',{type:'number',min:2,max:40,required:true}),scope=select('groups','매칭 범위',[['all','모든 조합'],['split','A와 B 그룹끼리'],['sex','남녀 간 조합만']], 'all')
 const mode=select('kind','결과 공개 방식',Object.entries(modes),'admin')
 const info=note('관리자가 전체 순위와 관계 해설을 확인해요. 참가자에게 다른 사람의 정보는 보이지 않아요.')
 input(mode).onchange=e=>info.textContent=e.target.value==='admin'?'관리자만 전체 순위와 제출 정보를 확인해요.':e.target.value==='member'?'공개에 동의한 참여자끼리 요청하고 수락하면 서로의 궁합과 해설을 볼 수 있어요.':'개설자를 포함해 누구도 전체 순위를 볼 수 없어요. 참가자마다 본인의 상위 결과만 보여요.'
 base(showList?btn('내 모임 목록',roomList):panel(row(b('내 QR 모임'),btn('새로고침',roomList)),p('이 계정에 연결된 모임이 없어요.'),small('이전에 만든 모임이 있다면 만들었던 기기에서 QR 모임 관리를 한 번 열고 여기서 새로고침하세요.')),intro('QR로 모임 시작하기','추첨과 시상은 관리자 방식, 포인트 선물은 서로 동의한 두 사람 방식에서 이용해요. 같은 관리자 계정으로 휴대폰과 PC에서 함께 관리할 수 있어요. 참가자는 QR을 스캔합니다.'),
 form([field('title','모임 제목','',{required:true,maxLength:32,placeholder:'예시 · 토요일 독서 모임'}),h('div','cols',capacity,scope),combinationHelp(capacity,scope),small('실제 비교 수는 참여 인원과 그룹 구성에 따라 달라져요.'),mode,info,
 h('details','',h('summary','','영화와 질문 설정 · 선택'),topicFields()),
 tick('archive','종료 또는 24시간 만료 시 행사 합계를 최대 90일 저장합니다. 진행자와 운영자만 조회해요.',false,true),
 field('eventLabel','통계용 행사명 · 선택, 개인정보 제외','',{maxLength:32,placeholder:'예시 · 2월 영화 모임'}),
 small('행사명을 비워 두면 자동 번호로 표시합니다. 본래 모임 제목은 남기지 않습니다.'),
 tick('ok','만 19세 이상입니다. 참여자의 동의 범위 안에서만 이용하고, 24시간 안에 모임이 종료되는 것을 확인했습니다.',true)],'모임 QR 만들기',d=>change('organize',{...d,additional:true,limit:+d.limit,bySex:d.groups==='sex',groups:d.groups==='split'||d.groups==='sex'})),
 p('이미 초대받으셨나요? 휴대폰 카메라로 주최자의 QR을 찍거나 받은 초대 링크를 여세요.'),btn('직접 입력으로 비교',()=>go('group')))
}
function qrImage(matrix){
 const n=matrix.length+8,canvas=h('canvas','qr'),c=canvas.getContext('2d')
 canvas.width=canvas.height=n*8;c.fillStyle='white';c.fillRect(0,0,n*8,n*8);c.fillStyle='#101411'
 matrix.forEach((line,y)=>[...line].forEach((k,x)=>{if(k==='1')c.fillRect(8*(4+x),8*(4+y),8,8)}))
 canvas.setAttribute('aria-label','모임 참가 QR 코드');return canvas
}
function codeBlock(s){
 const canvas=qrImage(s.matrix)
 const copy=async()=>{try{await navigator.clipboard.writeText(s.url);tell('참여 링크를 복사했어요.')}catch{modal('참여 링크',p(s.url))}}
 const download=()=>{const a=h('a');a.href=canvas.toDataURL();a.download='luonel-invite.png';a.click()}
 return h('div','invitation',canvas,div(hd('휴대폰으로 스캔하세요'),p('링크를 아는 분은 신청할 수 있어요. 참여자에게만 보여 주세요.'),bar(btn('링크 복사',copy),btn('QR 저장',download))))
}
function contact(x){
 const i=x.info||{}
 return div([i.phone,i.email,i.insta&&'인스타그램 '+i.insta,i.address].filter(Boolean).map(s=>small(s)))
}
const mini=x=>h('div','inline',x.photo?pic(x.photo,'avatar'):h('span','initial',x.name.slice(0,1)),div(b(sexLabel(x,'')),x.team&&small(x.team+' 그룹')))
async function paired(x,y,prev=members){
 const r=await api('pair',{first:x?.id,target:y.id})
 result(r.report,r.names,prev)
}
function ask(t,text,fn){
 modal(t,p(text),bar(primary('확인',async()=>{close();await fn()}),btn('취소',close)))
}
const countOpt='선택 · 종료 시 상호 수락 인원 집계에 동의합니다. 진행자를 제외한 동의자가 5명 이상일 때, 동의한 사람끼리의 합계만 진행자가 확인하고 저장할 수 있어요. 종료 전까지 공개와 동의 관리에서 바꿀 수 있어요.'
function showSummary(report){
 session=null;selectedRoom=''
 const counted=report.consenting!==null
 const lines=['종료 시점 참여 '+report.participants+'명 · 진행자 제외',
  counted?'집계 동의 '+report.consenting+'명':'상호 수락 미측정 · 동의자 5명 미만 또는 집계 대상이 아닌 모임',
  counted?'동의자끼리 상호 수락한 참여자 '+report.connected+'명 · 1인 1회':'',
  '철회하고 나간 사람은 제외됩니다. 실제 출석·재대화·유료 결제 수치는 별도로 확인하세요.'].filter(Boolean)
 const save=()=>{
  const url=URL.createObjectURL(new Blob(['\uFEFF루오넬 페어\r\n'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}))
  const a=h('a');a.href=url;a.download='luonel-summary.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 base(pill('모임 종료'),title('오늘의 모임 결과'),lines.map(p),report.archived?note('행사 합계를 대시보드에 저장했어요.',dashboardButton()):note('이 화면을 벗어나면 다시 볼 수 없어요. 필요하면 합계만 저장하세요.'),
  bar(primary('합계 저장',save),btn('모임 목록',roomList)))
}
const endBtn=()=>btn('이 모임 종료',()=>{
 const target=selectedRoom
 const finish=async withSummary=>{
  if(target!==selectedRoom){close();return members()}
  close()
  const result=await api('close',{withSummary})
  if(result.summary)return showSummary(result.summary)
  return display(result)
 }
 modal('이 모임을 종료할까요?',p((session?.title||'이 모임')+'의 임시 대화와 참여 기록을 삭제해요. 두 사람이 동의해 메시지함에 옮긴 대화는 유지돼요. 신고 자료는 30일간 별도 보관돼요.'),
  small(session?.archive?'합계를 보면 참여자가 있는 행사 통계가 최대 90일 저장돼요. 합계 없이 종료하면 저장하지 않습니다. 화면 공유를 먼저 꺼 주세요.':'합계는 지금 한 번만 볼 수 있어요. 화면 공유를 먼저 꺼 주세요.'),
  bar(primary('종료하고 합계 보기',()=>finish(true)),btn('합계 없이 종료',()=>finish(false)),btn('취소',close)))
})
const leaveBtn=()=>btn('동의 철회 · 나가기',()=>ask('내 기록을 지울까요?','모임 소개와 임시 대화가 삭제돼요. 서로 동의해 옮긴 대화는 메시지함에서 별도로 끊을 수 있어요.',()=>change('leave')))
async function change(op,d={}){
 const out=await api(op,d);close();return display(out)
}
async function members(){
 const out=await api('poll')
 if(out.locked&&member)await confirmAccount()
 return display(out)
}
async function display(s){
 session=s
 if(s.locked)return base(hd('모임 관리가 잠겨 있어요.'),p('모임을 만든 관리자 계정으로 로그인해 주세요.'),btn('내 정보',accountMenu))
 if(s.expired){if(canHost()){await roomList();return tell('모임 목록을 갱신했어요.')}return newEvent()}
 if(s.managedRoom)selectedRoom=s.managedRoom
 const introBox=div(row(pill(modes[s.kind]),btn('새로고침',members)),title(s.title),small((s.pending?'승인 대기 · ':'참여 '+s.count+' / '+s.limit+'명 · ')+until(s.until)+'까지'))
 if(!s.pending)introBox.append(bar(btn('오늘의 대화 질문',()=>conversationCard('lu',s)),(s.owner||s.url)&&btn('영화와 질문 설정',()=>editTopics(s))))
 if(s.pending)return base(introBox,note('관리자에게 이 번호를 직접 알려 주세요.',h('div','score',s.pin),'승인 후 새로고침하세요.'),bar(primary('승인 확인',members),leaveBtn()))
 if(s.owner){
  page='member';tabs()
  const admin=s.kind==='admin'
  base(roomNav(),introBox,primary('이 모임으로 PT 진행',()=>present(0)),s.paused?note('접수가 중단됐어요.'):codeBlock(s),
   !admin&&!s.paused&&s.count<s.limit&&primary('나도 참여하기',()=>join(s.url.split('#join=')[1])),
   admin&&prizeBar(),admin&&small('참가자가 동의하고 제출하면 자동으로 명단에 추가됩니다. 새로고침해 확인하세요.'),
   admin&&s.list.some(x=>x.won)&&note('추첨 당첨 · '+s.list.filter(x=>x.won&&x.awards).map(x=>x.name).join(' · ')),admin&&bar(primary('전체 순위와 해설 보기',async()=>{const v=await api('rank');ranks(v.scores,v.list,members,paired)})),
   admin?s.list.map(x=>panel(row(mini(x),btn('제외',()=>ask(x.name+' 님을 제외할까요?','관련 기록을 삭제합니다.',()=>change('remove',{target:x.id})))),x.raw&&p([x.raw.calendar,x.raw.date,x.raw.time||'시간 미상'].join(' · ')),contact(x))):note('이 방식에서는 개설자도 참가 명단과 전체 순위를 볼 수 없습니다. 각자 자기 기기로 결과를 확인하세요.'),
   bar(btn(s.paused?'다시 받기':'접수 중단',()=>ask('접수 방식을 바꿀까요?','기존 QR과 대기 신청은 만료됩니다.',()=>change('pause',{paused:!s.paused}))),endBtn()))
  return
 }
 const me=s.me
 const actions=bar(primary('내 성향 보기',async()=>{const v=await api('self');result(v.report,[sexLabel(me,'나')],members)}),btn('내 정보 공개 설정',()=>settings(s)),s.kind==='member'&&me.push&&!me.messagePush&&btn('기존 요청 알림 끄기',()=>pushSetup(true)),s.kind==='member'&&btn(me.messagePush?'모임 알림 끄기':'요청·메시지 알림 받기',()=>pushSetup(me.messagePush)),leaveBtn())
 const panelTitle=div(introBox,hd(me.name+' 님'),s.kind==='member'&&me.gifts&&note('내 모임 포인트 · '+me.balance+'P',small('모임 종료 시 사라져요. 새로고침으로 선물을 확인하세요.')),actions)
 const foot=s.url&&div(roomNav(),primary('이 모임으로 PT 진행',()=>present(0)),h('details','',h('summary','','모임 QR 다시 보기'),codeBlock(s)),endBtn())
 if(s.kind==='admin')return base(panelTitle,note('제출했습니다. 다른 사람과의 순위는 관리자만 볼 수 있어요.'))
 if(!me.show)return base(panelTitle,note('소개가 비공개입니다. 공개 설정에서 매칭에 참여할 수 있어요.'),foot)
 if(limited(s.kind)){
  const {list}=await api('top')
  return base(panelTitle,hd('나와 잘 맞는 사람'),small('같은 모임에서 공개한 사람만 비교해요. 참여자가 바뀌면 순위도 달라집니다.'),
   list.length?list.map((x,i)=>panel(row(pill((i+1)+'위'),mini(x)),h('div','score',fmt(x.score.mutual)),small('성향 '+fmt(x.score.similar)+(x.score.range?' · 시각 미상 참고값':'')),contact(x),bar(btn('관계 해설 보기',()=>paired(null,x))))):note('다른 참여자를 기다리고 있어요. 잠시 뒤 새로고침해 주세요.'),foot)
 }
 base(panelTitle,hd('루오넬 페어'),small('요청을 보낸 뒤 상대가 수락하면 서로의 해설과 공개한 정보를 확인할 수 있습니다.'),
  s.list.length?s.list.map(x=>panel(mini(x),x.ok&&contact(x),giftPanel(x,me),x.ok&&primary('1:1 메시지',()=>conversation(null,x)),x.incoming&&!x.ok&&p('매칭 요청이 왔습니다.'),bar(x.ok?primary('우리 궁합 보기',()=>paired(null,x)):x.out?pill('응답 대기'):primary(x.incoming?'동의하고 보기':'매칭 요청',()=>ask('두 사람의 정보를 공유할까요?','상대방도 동의하면 궁합과 성향 해설을 공유하고 1:1 메시지를 주고받을 수 있어요. 알림을 허용한 상대에게 알림이 갑니다.',()=>change('accept',{target:x.id,confirm:true}))),x.out&&btn(x.ok?'연결 끊기':'요청 취소',()=>change('cancel',{target:x.id})),!x.ok&&btn('거절 · 숨기기',()=>change('decline',{target:x.id}))))):note('아직 공개한 참여자가 없어요.'),foot)
}


function settings(s){
 const me=s.me
 modal('공개와 동의 관리',form([s.kind!=='admin'&&tick('show','같은 모임에서 별칭과 사진을 공개하고 매칭에 참여합니다.',false,me.show),
 s.kind!=='admin'&&tick('contact','매칭된 상대도 연락처 공개를 선택하면 내 연락처를 보여 줍니다.',false,me.contact),
 s.kind!=='admin'&&tick('listed','다른 참여자의 검색 조건과 일치할 때 내 이름 없이 일치 여부만 알립니다.',false,me.listed),
 !s.url&&s.kind==='member'&&tick('countMe',countOpt,false,me.countMe),
 s.kind==='member'&&tick('gifts',giftOpt,false,me.gifts),s.kind==='admin'&&tick('awards',prizeOpt,false,me.awards),
 tick('erase','저장한 사진, 연락처, 공개한 출생 원문을 삭제합니다.'),small('전체 기록을 지우려면 동의 철회 · 나가기를 선택하세요.')],'설정 저장',d=>change('visibility',d)),leaveBtn())
}
async function resize(file){
 if(!file?.size)return ''
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>12582912)throw Error('12MB 이하 JPG, PNG 또는 WebP를 선택하세요.')
 const source=await createImageBitmap(file)
 try{
  const c=h('canvas'),edge=Math.min(source.width,source.height)
  for(const n of [280,220,160]){
   c.width=c.height=n
   c.getContext('2d').drawImage(source,(source.width-edge)/2,(source.height-edge)/2,edge,edge,0,0,n,n)
   const jpeg=c.toDataURL('image/jpeg',.76)
   if(jpeg.length<=44000)return jpeg
  }
  throw Error('조금 더 작은 사진으로 선택하세요.')
 }finally{source.close()}
}
async function join(token){
 page='member';tabs()
 const [room,ticket]=token.split('.'),s=await api('preview',{room,ticket})
 if(room!==selectedRoom)selectedRoom=''
 if(s.expired)throw Error('모임이 만료됐어요.')
 const a=empty(),admin=s.kind==='admin'
 const photo=field('image','내 사진 · 선택','',{type:'file',accept:'image/jpeg,image/png,image/webp'})
 const optional=h('details','',h('summary','','사진 · 연락처 · 루오넬 주소 선택 입력'),photo,
 field('phone','연락처','',{type:'tel',maxLength:22}),field('email','이메일','',{type:'email',maxLength:100}),field('insta','인스타그램','',{maxLength:36,placeholder:'@아이디'}),field('address','루오넬 주소','',{maxLength:150,placeholder:'luonel.com/아이디 또는 루오넬.com/아이디'}))
 const description=admin?'모임 관리자만 별칭, 선택한 성별·사진·연락처, 순위와 관계 해설을 봅니다. 생년월일시 원문은 별도 선택한 경우에만 관리자에게 보여요.':limited(s.kind)?'본인의 상위 결과만 봅니다. 내가 다른 사람의 상위 결과에 들면 상대에게 내 별칭, 선택한 성별·사진과 둘의 성향 및 관계 해설이 보입니다.':'공개에 동의한 사람끼리 별칭과 선택한 성별·사진을 보고 서로 수락하면 궁합과 성향 해설을 보고 1:1 메시지를 나눠요. 임시 대화는 모임 종료 시 삭제돼요. 로그인한 두 사람이 별도로 동의하면 회원 메시지함으로 옮겨져요.'
 base(pill(modes[s.kind]),title(s.title),p(description),
 form([field('alias','내 이름 또는 별칭','',{required:true,maxLength:18}),s.groups&&!s.bySex&&select('team','내 그룹',['A','B'],'A'),birth(a,'',false,false,!!s.bySex),rangeHelp(),optional,
 note('루오넬은 모임의 진단과 매칭을 위해 출생 정보로 만든 계산값과 제공한 정보를 '+until(s.until)+'까지 저장합니다. 동의를 거절하면 모임에 참여하지 않습니다. 페어 메뉴에서 언제든 내 기록을 삭제할 수 있어요.'),
 tick('adult','본인 정보이며 만 19세 이상입니다.',true),tick('ok','위 목적과 보관 기간 및 결과 제공 범위를 읽고 참여에 동의합니다.',true),
 admin&&tick('awards',prizeOpt),s.kind==='member'&&tick('gifts',giftOpt),
 s.archive&&small('종료 당시 참여 인원과 선택한 통계의 합계를 진행자와 운영자가 최대 90일 조회할 수 있습니다. 개별 선택과 명단은 저장하지 않습니다.'),
 s.kind==='member'&&tick('countMe',countOpt),
 admin?tick('raw','관리자에게 생년월일시 원문도 제공합니다. 선택 사항입니다.'):tick('show','이 모임의 매칭을 위해 별칭과 사진, 위 범위의 결과를 공개합니다.',limited(s.kind)),
 !admin&&tick('contact','상대도 공개하면 매칭 결과에 내 연락처와 주소를 함께 보여 줍니다.'),
 !admin&&tick('listed','내 이름을 표시하지 않고 다른 참여자의 점수 조건과 일치하는지 알려 줍니다.')],
 '동의하고 참여하기',async d=>{
  const {alias,phone,email,insta,address,team,adult,ok,show,contact,raw,listed}=d
  await change('submit',{room,ticket,countMe:d.countMe,gifts:d.gifts,awards:d.awards,name:alias,sex:a.sex||'',team,phone,email,insta,address,adult,ok,show,contact,raw,listed,kind:s.kind,permission:'pair-1',birth:data(a),photo:await resize(d.image)})
 }),flat('돌아가기',members))
}
async function existCheck(d){
 const s=await api('poll')
 if(!s.me||s.kind==='admin')return modal('참여자 일치 확인',p('상호 공개에 동의한 이 모임 참여자만 대상으로 해요. 다른 회원 명부와는 연결되지 않아요.'),btn('페어 · QR',()=>{close();go('member')}))
 const out=await api('exists',{direction:d.direction,score:d.score,band:d.band})
 modal('모임 참여자 일치 확인',hd(out.exists?'일치하는 참여자가 있어요.':'공개에 동의한 참여자 중 일치하는 분이 없어요.'),p('지금 직접 입력한 날짜와 별개로 QR로 등록한 내 출생 정보를 기준으로 '+directions[d.direction]+' '+d.score+(d.band&&d.score!==100?'점대':'점')+'를 찾았습니다. 이름과 생일은 표시하지 않아요.'))
}
async function deviceSubscription(){
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('이 브라우저는 알림을 지원하지 않아요. iPhone은 홈 화면에 추가한 앱에서 열어 주세요.')
 if(await Notification.requestPermission()!=='granted')throw Error('알림이 꺼져 있어요. 브라우저의 사이트 설정에서 알림을 허용해 주세요.')
 const reg=await navigator.serviceWorker.register('/sw.js')
 await navigator.serviceWorker.ready
 const {key}=await api('key')
 if(!key)throw Error('현재 알림을 등록할 수 없어요. 잠시 후 다시 시도해 주세요.')
 const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
 return sub.toJSON()
}
async function pushSetup(off){
 // The same browser subscription also serves the member inbox.
 return change('subscribe',off?{endpoint:''}:{subscription:await deviceSubscription()})
}
function pushPanel(){
 const label=b('이 기기 알림'),state=small('알림 상태 확인 중…'),actions=bar()
 state.setAttribute('role','status')
 const box=h('div','pushPanel',div(label,state),actions)
 const support='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window
 async function refresh(){
  const reg=support?await navigator.serviceWorker.getRegistration():null
  const sub=await reg?.pushManager.getSubscription()
  const {enabled,connected,available}=await mailCall('pushStatus',{endpoint:sub?.endpoint})
  if(!box.isConnected)return
  const active=connected&&support&&Notification.permission==='granted'
  label.textContent='이 기기 알림 · '+(active?'켜짐':'꺼짐')
  state.textContent=!support?'지원 브라우저에서 열어 주세요. iPhone은 홈 화면에 추가한 앱에서 이용하세요.':
   !available?'지금은 알림을 등록할 수 없어요.':Notification.permission==='denied'?'브라우저 사이트 설정에서 알림을 허용해 주세요.':
   active?'로그아웃 또는 로그인 만료까지 요청과 새 메시지를 알려 드려요.':'로그인 중에만 알림을 받아요. 이름과 본문은 표시하지 않아요.'
  async function toggle(on){
   for(const button of actions.children)button.disabled=true
   try{
    const identity=mailIdentity()
    const data=on?{subscription:await deviceSubscription()}:{}
    await api('mail',{action:on?'pushOn':'pushOff',...identity,...data})
    await refresh()
   }finally{for(const button of actions.children)button.disabled=false}
  }
  actions.replaceChildren()
  if(!active&&available&&support&&Notification.permission!=='denied')actions.append(btn('알림 켜기',()=>toggle(true)))
  if(active)actions.append(btn('시험 알림',async e=>{
   const button=e.currentTarget
   button.disabled=true
   try{await mailCall('pushTest');tell('시험 알림을 전송했어요. 기기의 알림을 확인하세요.')}
   finally{await refresh();button.disabled=false}
  }))
  if(enabled)actions.append(btn('알림 끄기',()=>toggle(false)))
 }
 refresh().catch(()=>{state.textContent='알림 상태를 확인할 수 없어요. 메시지함을 새로고침해 주세요.'})
 return box
}
function reportDialog(name,source,submit,back=close){
 const what={profile:'공개 프로필 사본과 사진',request:'대화 요청 정보',message:'선택한 메시지 한 통',room:'선택한 모임 메시지 한 통'}[source]
 const detail=mailInput('추가 설명 · 선택, 300자 이내','detail')
 detail.querySelector('textarea').required=false
 modal('신고하기',b(name+' 님'),p(what+' 및 대화명과 신고 내용을 운영자가 검토합니다. 대화 삭제·모임 종료·탈퇴 후에도 신고 자료는 30일간 별도로 보관됩니다.'),
  small('상대에게 신고자를 알리지 않아요. 차단이 필요하면 신고 후 별도로 선택하세요.'),
  form([select('reason','신고 사유',['스팸·광고','욕설·괴롭힘','성적 불쾌감','사칭·사기','개인정보 침해','기타']),
   detail,small('기타 사유는 설명을 적어 주세요. 연락처 등 개인 정보는 적지 마세요.'),tick('confirm','신고 자료와 보관 기간을 확인했어요.',true)],
   '신고 접수하기',async d=>{
    const out=await submit({...d,source,detail:d.detail.trim()})
    if(!out.receipt)throw Error('대화 상태가 바뀌었어요. 새로고침하고 다시 확인해 주세요.')
    await back()
    tell('신고를 접수했어요. 접수번호 '+out.receipt)
   }),flat('취소',back))
}
let reportLoad=0
async function reportBoard(closed=false,offset=0){
 if(member?.role!=='operator')return accountMenu()
 const current=++reportLoad,previous=main.firstElementChild
 const {items,more}=await mailCall('reports',{closed,offset})
 if(current!==reportLoad||previous!==main.firstElementChild)return
 const source={profile:'프로필',message:'메시지',request:'대화 요청',room:'모임 메시지'}
 const status={open:'접수',reviewed:'검토 완료',dismissed:'반려'}
 const reload=()=>reportBoard(closed,offset)
 async function detail(id){
  const {item:x}=await mailCall('reportDetail',{id})
  if(current!==reportLoad||!main.querySelector('.reportQueue'))return
  const resolve=outcome=>ask(status[outcome]+'로 처리할까요?','신고 상태만 변경하며 계정은 그대로 유지돼요.',async()=>{
   await mailCall('resolveReport',{id,outcome})
   if(current===reportLoad&&main.querySelector('.reportQueue'))await reportBoard()
   tell('신고를 '+status[outcome]+'로 처리했어요.')
  })
  modal('신고 검토',h('div','reportEvidence',pill(source[x.source]+' · '+status[x.outcome]),hd(x.reason),
   small('접수번호 '+id.slice(0,8)+' · '+mailTime(x.created)),p('대상 · '+x.label+' ('+(x.account||'비회원 또는 탈퇴')+')'),
   sub('신고된 항목'),x.photo&&pic(x.photo,'reportPhoto'),p(x.evidence),sub('신고자 설명'),p(x.detail||'추가 설명 없음'),
   small('열람 기한 · '+mailTime(x.expires)),x.reviewed&&small('처리 · '+mailTime(x.reviewed))),
   x.outcome==='open'&&bar(primary('검토 완료',()=>resolve('reviewed')),btn('반려',()=>resolve('dismissed'))))
 }
 show(mailBox(row(pill('운영자'),btn('계정으로',accountMenu)),h('h1','reportQueue','신고 관리'),
  bar(btn('접수 대기',()=>reportBoard(),!closed?'primary':''),btn('처리 내역',()=>reportBoard(true),closed?'primary':''),btn('새로고침',reload)),
  small('신고된 항목만 확인할 수 있어요. 접수일로부터 30일간 보관합니다.'),
  items.length?items.map(x=>btn([div(b(x.reason+' · '+x.label),small(source[x.source]+' · '+mailTime(x.created))),pill(status[x.outcome])],()=>detail(x.id),'mailItem')):note('표시할 신고가 없어요.'),
  bar(offset>0&&btn('이전',()=>reportBoard(closed,offset-20)),more&&btn('다음',()=>reportBoard(closed,offset+20)))))
}
async function openExample(kind){
 if(kind==='gift'){
  page='member';tabs()
  const result=note('커피 한 잔과 5P를 고른 뒤 아래에서 확인해 보세요.')
  result.setAttribute('role','status')
  const amounts=[['0','카드만 보내기'],['5','5P'],['10','10P'],['20','20P']]
  const practice=form([select('card','감사 카드',Object.entries(giftNames),'coffee'),select('amount','함께 보낼 포인트',amounts,'5')],'보낼 내용 확인',v=>{
   result.replaceChildren(b('해준 님에게 '+giftNames[v.card]+' · '+v.amount+'P'),p('소담에게 남을 포인트는 '+(30-Number(v.amount))+'P예요. 연습이라 실제로 보내지 않아요.'))
  })
  show(h('div','compact',title('소담의 감사 카드 연습'),p('가상 예시예요. 실제 모임에서는 서로 수락하고 둘 다 선물을 허용해야 해요.'),practice,result,btn('처음으로',home)))
  return
 }
 if(kind==='hello'||kind==='talk'){
  const name=kind==='hello'?'오늘의 한 문장':'두 번의 첫 대화'
  const i=programs.findIndex(item=>item[0]===name)
  return i<0?party():present(introSlides.length+i)
 }
 if(kind==='find'){
  page='find';tabs()
  const loading=note('도윤의 가상 생일 예시를 찾고 있어요.')
  show(loading)
  try{
   const person=sample(13),opts={direction:0,score:100,from:1995,to:1999,band:false,skip:0}
   const found=await api('find',{people:[data(person)],query:opts,purpose:'demo'})
   if(loading.isConnected)await findNow({person,opts,found,demo:true})
  }catch(e){
   if(loading.isConnected)show(hd('예시를 열지 못했어요.'),btn('다시 보기',()=>openExample(kind)),btn('직접 찾기',finder))
  }
  return
 }
 const solo=kind==='self',groupDemo=kind==='group'
 page=groupDemo?'group':solo?'self':'duo'
 tabs()
 const loading=note('가상 예시를 불러오고 있어요.')
 show(loading)
 const again=()=>go(groupDemo?'group':solo?'self':'duo')
 try{
  const people=groupDemo?Array.from({length:10},(_,i)=>sample(i)):solo?[sample(13)]:[sample(13),sample(26)]
  const out=await api(groupDemo?'group':'direct',{purpose:'demo',people:people.map(data),...(groupDemo?{teams:null}:{})})
  if(!loading.isConnected)return
  if(groupDemo)return ranks(out.scores,people,again,(a,b,prev)=>compare([a,b],prev,false,true))
  result(out.report,pairNames(people),again,true,solo?null:{people:pairSnapshot(people)})
  const hero=main.querySelector('.pairHero')
  hero.querySelector('.pairHead').after(small(solo?'도윤의 가상 예시 · ‘내 마음을 전하는 한마디’를 읽고 내 말로 바꿔 보세요.':'도윤과 서연의 가상 예시 · 두 사람의 결과를 함께 읽어 보세요.'))
  if(kind==='share')hero.querySelector('.pairHead button:last-child').click()
  const target=kind==='give'?main.querySelector('#reading-0'):kind==='weekend'?main.querySelector('#reading-2 .example:nth-child(2)'):null
  if(target){
   target.tabIndex=-1
   target.focus({preventScroll:true})
   target.scrollIntoView({block:'center',behavior:'instant'})
  }
 }catch(e){
  if(loading.isConnected)show(hd('가상 예시를 열지 못했어요.'),p('연결을 확인한 뒤 다시 시도해 주세요.'),bar(primary('다시 보기',()=>openExample(kind)),btn('직접 입력하기',again)))
  else throw e
 }
}
// Account conversations are independent of the room cookie and of the saved reading.
const mailIdentity=()=>({account:member?.id??null,session:member?.expires??null})
const mailCall=(action,fields={})=>api('mail',{...fields,action,...mailIdentity()})
const mailTime=stamp=>new Date(stamp).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
const mailPhoto=x=>x.photo?pic(x.photo,'mailPhoto'):h('span','mailInitial',x.nickname.slice(0,1))
const mailName=x=>h('div','mailName',mailPhoto(x),div(b(x.nickname),small('코드 끝자리 · '+x.code.slice(-5))))
const mailBox=(...content)=>h('section','mailBox',content)
const mailInput=(label,name,maxLength=300,value='')=>h('label','field',label,Object.assign(h('textarea','mailText'),{name,maxLength,value,rows:3,required:true,autocomplete:'off'}))
function mailLogin(){
 modal('회원 메시지함',p('모임 밖에서 대화하고 프로필을 관리하려면 로그인해 주세요. QR 모임에서는 비회원도 서로 수락한 뒤 대화할 수 있어요.'),
  bar(primary('로그인',()=>signIn()),btn('초대 코드로 가입',()=>signIn(true))))
}
function mailRequest(x,back){
 const opt=!!x.discover
 modal(x.nickname+' 님에게',mailName(x),
  p(opt?'첫 쪽지를 한 통 보낼 수 있어요. 상대가 수락하면 대화가 이어져요.':'상대가 수락하기 전에는 대화 요청과 내 대화명만 표시돼요.'),
  small('연락처와 생일은 공유되지 않아요. 신고된 쪽지는 접수일부터 30일간 보관돼요. 개인 정보는 적지 마세요.'),
  form([opt&&mailInput('첫 쪽지 · 300자 이내','text')],opt?'첫 쪽지 보내기':'대화 요청하기',async d=>{
   await mailCall('request',{code:x.code,...opt?{text:d.text}:{}})
   close();await mailHome();tell('요청을 보냈어요. 상대의 수락을 기다려 주세요.')
  }),back&&flat('카드로 돌아가기',back))
}
async function mailHome(){
 if(!member)return mailLogin()
 const before=main.firstElementChild
 const {profile,threads,people}=await mailCall('list')
 if(before!==main.firstElementChild)return
 page='messages';tabs()
 const pending=threads.filter(t=>t.state==='pending'),active=threads.filter(t=>t.state==='active')
 const muted=threads.filter(t=>t.state==='blocked')
 const item=t=>btn([mailName(t),h('span','mailTag',t.state==='pending'?(t.outgoing?'수락 대기':'받은 요청'):t.unread?'새 쪽지 '+t.unread:mailTime(t.updated))],()=>conversation(t.id),'mailItem')
 const code=field('code','내 메시지 코드',profile.code,{readOnly:true})
 const receive=tick('discover','다른 회원 누구에게나 첫 쪽지 한 통 받기',false,!!profile.discover)
 const prefs=()=>modal('메시지 수신 설정',form([
  field('nickname','대화명 · 2~16자',profile.nickname,{required:true,maxLength:16}),
  small('대화명은 공개 프로필과 함께 사용해요. 로그인 아이디나 실명은 쓰지 마세요.'),
  receive,small('켜면 회원의 첫 쪽지 목록에 대화명과 메시지 코드가 표시돼요. 끄면 새 첫 쪽지를 받지 않으며 기존 대화와 코드로 보내는 빈 요청은 유지돼요. 프로필 검색 공개는 따로 설정해요.'),
  code,copySecret('내 코드 복사',profile.code,code)
 ],'저장하기',async d=>{await mailCall('settings',{nickname:d.nickname,discover:d.discover});close();await mailHome();tell('수신 설정을 저장했어요.')}))
 const request=()=>modal('메시지 코드로 요청',p('코드를 받은 상대에게 대화명과 수락 요청만 보내요.'),form([
  field('code','상대의 메시지 코드','',{maxLength:16,required:true})
 ],'대화 요청하기',async d=>{await mailCall('request',{code:d.code.trim().toLowerCase()});close();await mailHome();tell('대화를 요청했어요.')}))
 const others=h('details','mailPeople',h('summary','','첫 쪽지를 받는 회원 · '+people.length),
  small('받기에 동의한 회원에게 한 통만 보낼 수 있어요.'),
  people.map(x=>btn([mailName(x),b('첫 쪽지')],()=>mailRequest(x),'mailItem')))
 show(mailBox(
  row(pill('1:1 메시지'),btn('새로고침',mailHome)),
  title('메시지함'),h('div','mailMe',mailName(profile),pill(profile.discover?'첫 쪽지 받는 중':'수락 후 대화')),
  bar(primary('수신 설정 · 내 코드',prefs),btn('코드로 요청',request),btn('내 프로필',editProfile)),
  pushPanel(),small('대화별 최근 100통을 보관해요. 대화를 끊으면 양쪽 기록이 삭제돼요. 신고한 자료는 30일간 별도 보관해요.'),
  pending.length>0&&div(hd('대화 요청'),pending.map(item)),
  hd('나의 대화'),active.length?active.map(item):note('아직 시작한 대화가 없어요.',small('메시지 코드를 주고받거나 100점 찾기에서 공개 프로필을 만나 보세요.'),btn('100점 찾기',()=>go('find'))),
  others,muted.length>0&&h('details','mailPeople',h('summary','','차단한 회원 · '+muted.length),
   muted.map(t=>btn([mailName(t),b('차단 해제')],()=>ask('차단을 해제할까요?','이전 메시지는 복구되지 않아요.',async()=>{await mailCall('unblock',{thread:t.id});await mailHome()}),'mailItem'))),
  flat('홈으로',home)))
}
async function conversation(thread,peer=null){
 const room=!!peer,back=room?members:mailHome
 const call=(action,fields={})=>room?api('roomMail',{...mailIdentity(),target:peer.id,action,...fields}):mailCall(action,{thread,...fields})
 const start=main.firstElementChild
 const initial=await call('read')
 if(start!==main.firstElementChild)return
 if(initial.expired)return members()
 if(initial.link)return conversation(initial.link)
 const t=initial.thread,name=room?peer.name:t.nickname
 const log=h('div','mailLog')
 log.setAttribute('role','log');log.setAttribute('aria-label','두 사람의 메시지')
 const state=div(),status=small(''),actions=bar()
 const container=mailBox(bar(btn(room?'← 모임으로':'← 메시지함',back),btn('새로고침',()=>refresh())),hd(name+' 님과의 대화'),
  !room&&small('메시지 코드 끝자리 · '+t.code.slice(-5)),state,log,status,actions)
 let stopped=false,revision=0,signature='',lastKeep=''
 function paint(out){
  const key=JSON.stringify(out.entries)
  if(key!==signature){
   const end=!signature||log.scrollHeight-log.scrollTop-log.clientHeight<70
   signature=key
   log.replaceChildren(...(out.entries.length?out.entries.map(e=>h('div',e.mine?'bubble mine':'bubble',small((e.mine?'나':name)+' · '+mailTime(e.stamp)),p(e.body),
    !e.mine&&btn('신고',()=>reportDialog(name,room?'room':'message',d=>call('report',{...d,seq:e.seq})),'flat reportLink'))):[small('아직 메시지가 없어요.')]))
   if(end)log.scrollTop=log.scrollHeight
  }
  if(room){
   const keep=[out.keeping,out.invited].join()
   if(keep===lastKeep)return
   lastKeep=keep
   const choose=()=>ask(out.keeping?'이어가기 동의를 취소할까요?':'모임이 끝난 뒤에도 대화할까요?',
    out.keeping?'둘 다 동의하기 전에는 취소할 수 있어요.':'둘 다 동의하는 즉시 대화명과 메시지 코드를 서로 공유하고 지금 대화가 각자 회원 메시지함으로 옮겨져요. 이후에는 모임을 나가도 유지되며 메시지함에서 끊을 수 있어요. 출생 정보와 연락처는 옮기지 않아요.',
    ()=>refresh('keep',{confirm:!out.keeping}))
   state.replaceChildren(note(small('모임에서는 최근 30통만 보여요. '+until(out.until)+' 또는 모임 종료 시 삭제돼요. 신고된 메시지는 접수일부터 30일간 별도 보관돼요.'),
    p(out.keeping?'내 동의 완료 · 상대의 동의를 기다려요.':out.invited?'상대가 모임 후에도 대화를 이어가고 싶어 해요.':'둘 다 동의하면 종료 후에도 회원 메시지함에 남아요.'),
    member?btn(out.keeping?'이어가기 동의 취소':'모임 후에도 대화하기',choose):btn('로그인하고 이어가기',()=>signIn())))
  }else state.replaceChildren(small(out.thread.state==='pending'?(out.thread.outgoing?'상대의 수락을 기다리고 있어요.':'요청을 수락하면 서로 대화할 수 있어요.'):'최근 100통 · 신고된 메시지는 30일 별도 보관 · 개인 정보는 적지 마세요.'))
 }
 async function refresh(action='read',fields={}){
  if(stopped||!container.isConnected)return
  const now=++revision
  try{
   const out=await call(action,fields)
   if(stopped||now!==revision||!container.isConnected)return
   if(out.expired){stopped=true;return members()}
   if(out.link)return conversation(out.link)
   if(!room&&t.state!==out.thread.state)return conversation(thread)
   paint(out);status.textContent=''
   return true
  }catch(e){
   if(stopped||now!==revision)return
   if(action==='read'){stopped=true;container.replaceChildren(hd('대화를 다시 확인해 주세요.'),p(e.message),btn('돌아가기',back))}
   else status.textContent=e.message
  }
 }
 const end=()=>ask('대화를 끊고 차단할까요?','두 사람의 메시지가 모두 삭제돼요. 신고 자료는 30일간 별도 보관해요. 차단을 해제하기 전에는 다시 요청할 수 없어요.',async()=>{await call('block');await mailHome()})
 if(room||t.state==='active'){
  const composer=form([mailInput('메시지 · 300자 이내','text')],'보내기',async(d,f)=>{
   if(await refresh('send',{text:d.text})){
    if(f.elements.text.value===d.text)f.elements.text.value=''
    log.scrollTop=log.scrollHeight
   }
  })
  composer.className='mailComposer'
  container.insertBefore(composer,actions)
  actions.append(room?flat('모임 연결 끊기',()=>ask('모임 연결을 끊을까요?','모임 대화와 이어가기 요청이 삭제돼요.',()=>change('decline',{target:peer.id}))):flat('대화 끊기 · 차단',end))
 }else if(t.outgoing)actions.append(btn('요청 취소',async()=>{await call('withdraw');await mailHome()}))
 else actions.append(primary('대화 수락',async()=>{await call('accept',{confirm:true});await conversation(thread)}),
  btn('거절 · 차단',()=>ask('거절하고 차단할까요?','첫 쪽지를 삭제하고 새 요청을 막아요.',async()=>{await call('decline');await mailHome()})))
 if(!room&&t.state==='pending'&&!t.outgoing)actions.append(flat('요청 신고',()=>reportDialog(name,'request',d=>call('report',d))))
 show(container);paint(initial)
 let pending=false
 const timer=setInterval(async()=>{
  if(document.hidden||stopped||pending||dialog.open||container.querySelector('button:disabled'))return
  pending=true
  try{await refresh()}finally{pending=false}
 },room?15000:8000)
 unmount=()=>{stopped=true;clearInterval(timer)}
}
async function editProfile(){
 if(!member)return mailLogin()
 const {profile,card:current}=await mailCall('profile')
 const personal=empty()
 const info=birth(personal,'',false)
 info.querySelector('label')?.remove()
 const photo=field('image','카드 사진 · 선택','',{type:'file',accept:'image/jpeg,image/png,image/webp'})
 const hide=()=>ask('프로필을 비공개로 바꿀까요?','검색용 소개와 사진, 계산값을 삭제해요. 기존 대화와 첫 쪽지 수신 설정은 유지돼요.',async()=>{
  await mailCall('hide');await editProfile();tell('프로필을 비공개로 바꿨어요.')
 })
 modal('내 프로필',pill(current?'100점 찾기에 공개 중':'비공개'),current&&btn('프로필 비공개로 변경',hide),
  form([field('nickname','대화명 · 2~16자',profile.nickname,{maxLength:16,required:true}),
   field('interest','관심사 · 선택',current?.interest||'',{placeholder:'산책, 영화, 전시',maxLength:32}),
   mailInput('한 줄 소개 · 120자 이내','bio',120,current?.bio||''),
   current?.photo&&pic(current.photo,'mailPhoto'),photo,current?.photo&&tick('erase','기존 사진 지우기'),
   small('대화명은 메시지함과 같아요. 본인 사진만 사용하고 연락처나 정확한 주소는 쓰지 마세요.'),
   current?h('details','',h('summary','','검색용 출생 정보 바꾸기'),info):info,
   small('본인의 생일과 출생 시각을 입력해요. 검색용으로 입력 연도와 계산값만 보관합니다. 생일과 시각은 카드에 표시하지 않지만 좁은 검색 범위나 결과 조합으로 추정될 수 있어요.'),
   tick('confirm','본인 정보이며 다른 회원의 조건에 맞을 때 대화명, 소개, 관심사, 선택 사진과 메시지 코드를 공개합니다.',true),
   small('언제든 비공개로 바꿀 수 있어요. 첫 쪽지 받기는 메시지함에서 따로 설정해요. 신고된 프로필 사본은 비공개 전환 후에도 접수일부터 30일간 보관돼요.')
  ],current?'공개 프로필 저장':'프로필 공개하기',async d=>{
   const changed=personal.date||personal.time||!current
   if(changed&&!personal.time)throw Error('출생 시각을 입력해 주세요.')
   await mailCall('publish',{nickname:d.nickname,bio:d.bio,interest:d.interest,confirm:d.confirm,
    photo:await resize(d.image),keepPhoto:!d.image?.size&&!d.erase,birth:changed?data(personal):undefined})
   close();tell('프로필을 공개했어요. 조건에 맞는 다른 회원에게만 보여요.')
  }))
}
async function browseCandidates(person,opts,label){
 if(!member)return mailLogin()
 const start=main.firstElementChild
 const {codes,partial}=await mailCall('candidates',{birth:data(person),query:opts})
 if(start!==main.firstElementChild)return
 if(!codes.length)return modal('공개 회원 후보',hd('아직 일치하는 공개 회원이 없어요.'),
  p(label+' · '+opts.from+'~'+opts.to+'년'),small('생일 검색 결과와 실제 회원은 달라요. 나 자신과 비공개 프로필은 제외돼요.'),bar(btn('내 프로필',editProfile),btn('조건 바꾸기',finder)))
 const deck=h('div','profileDeck'),counter=pill(''),stage=h('div','profileStage'),prev=btn('← 이전',()=>move(-1)),next=btn('다음 →',()=>move(1))
 stage.setAttribute('aria-live','polite')
 deck.tabIndex=0
 deck.append(row(b(label),counter),stage,row(prev,small('좌우로 밀어 보기'),next),
  small((partial?'일부 회원 기준 · ':'')+'점수는 대화를 위한 참고값이에요. 실제 관계의 성공 확률을 뜻하지 않아요.'))
 let i=0,version=0,startX=null
 function move(delta){if(i+delta>=0&&i+delta<codes.length){i+=delta;return draw()}}
 async function draw(){
  const v=++version
  counter.textContent=(i+1)+' / '+codes.length
  prev.disabled=i===0;next.disabled=i===codes.length-1
  stage.replaceChildren(small('프로필을 열고 있어요…'))
  const {card:x}=await mailCall('candidate',{code:codes[i],birth:data(person),query:opts})
  if(v!==version||!deck.isConnected)return
  if(!x){stage.replaceChildren(note('지금은 볼 수 없는 프로필이에요.'));return}
  const hero=x.photo?pic(x.photo,'profilePicture'):h('div','profileLetter',x.nickname.slice(0,1))
  hero.draggable=false
  const cta=x.thread?primary('대화 확인',()=>conversation(x.thread)):
   primary(x.discover?'첫 쪽지 보내기':'대화 요청하기',()=>mailRequest(x,open))
  stage.replaceChildren(hero,hd(x.nickname),x.interest?pill(x.interest):small(''),p(x.bio),cta,flat('프로필 신고',()=>reportDialog(x.nickname,'profile',d=>mailCall('report',{...d,code:x.code}),open)))
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)stage.animate([{opacity:.5,transform:'translateX(5px)'},{opacity:1,transform:'none'}],{duration:160})
 }
 deck.onpointerdown=e=>{
  if(!e.isPrimary||e.target.closest('button'))return
  startX={x:e.clientX,y:e.clientY}
  deck.setPointerCapture(e.pointerId)
 }
 deck.onpointercancel=()=>{startX=null}
 deck.onpointerup=run(e=>{
  if(!startX||!e.isPrimary)return
  const dx=e.clientX-startX.x,dy=e.clientY-startX.y
  startX=null
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)return move(dx<0?1:-1)
 })
 deck.onkeydown=run(e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();return move(e.key==='ArrowLeft'?-1:1)}
 })
 function open(){modal('공개 회원 후보',deck);deck.focus({preventScroll:true});return draw()}
 return open()
}
function conversationCard(side,room=null,ring=null){
 const lu=side==='lu'
 const questions=lu?['영화가 끝나도 마음에 남은 장면은 무엇이었나요?','그 장면에 들어간다면 누구 옆에 앉고 싶나요?','이번 주, 다시 보고 싶은 풍경이 있나요?']:['영화 속 인물에게 어떤 말을 건네고 싶었나요?','내가 편안하게 이야기할 수 있는 장소는 어디인가요?','다음에 함께 해 보고 싶은 작은 일은 무엇인가요?']
 const t=room?.topics
 if(t?.[side])questions.splice(1,0,t[side])
 else if(t?.film)questions.splice(1,0,lu?'‘'+t.film+'’에서 한 장면을 다시 찍는다면 어디를 고를까요?':'‘'+t.film+'’의 결말 다음 날에는 어떤 일이 일어날까요?')
 let i=0
 function draw(){
  const next=btn(i===questions.length-1?'처음 질문으로':'다른 질문',()=>{i=(i+1)%questions.length;draw()})
  base(pill('루오넬 페어 · '+(lu?'루':'오')),t?.film&&sub(t.film),small((i+1)+' / '+questions.length+(i===1&&(t?.[side]||t?.film)?' · 오늘의 영화 질문':'')),title(questions[i]),p('한 분씩 이야기해 주세요. 답하고 싶지 않은 질문은 건너뛰어도 좋아요.'),
   bar(next,btn('짝의 질문 보기',()=>conversationCard(lu?'o':'lu',room,ring))),
   member&&btn('내 키링에 이 질문 저장',()=>keepCard(questions[i],ring?.own)),
   ring?.own&&panel(hd('내 키링 · '+ringName(ring.own)),ring.own.prompt&&p(ring.own.prompt),btn('내 키링 관리',ringsHome)),
   ring&&!ring.own&&(member?h('details','',h('summary','','내 키링으로 등록'),claimForm(ring.tag)):btn('로그인 후 내 키링 연결',()=>loginAndReturn('ring='+ring.tag))),
   room&&btn('모임으로 돌아가기',members),
   small('답은 기록하지 않아요. 키링을 읽는 것만으로 상대와 연결되지 않습니다. 모임 참여는 진행자의 QR을 이용하세요.'),flat('루오넬 홈',home))
 }
 draw()
}
async function route(initial){
 const hash=typeof initial==='string'?initial:location.hash.slice(1);history.replaceState(null,'',location.pathname)
 if(hash==='events'||hash==='rings'){
  home()
  if(!member)return loginAndReturn(hash)
  return hash==='events'?eventBoard():ringsHome()
 }
 if(/^ring=[a-f0-9]{32}$/.test(hash)){home();return ringLanding(hash.slice(5))}
 if(hash==='first-lu'||hash==='first-o')return openQuestions(hash.slice(6))
 if(/^join=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(hash)){
  try{return await join(hash.slice(5))}catch(e){return base(hd('참여를 확인해 주세요.'),p(e.message),btn('내 모임 보기',members))}
 }
 if(/^example-(self|duo|give|weekend|share|group|find|gift|hello|talk)$/.test(hash))return openExample(hash.slice(8))
 if(/^signup=[a-f0-9]{32}$/.test(hash)){
  home()
  if(member)return modal('이미 로그인했어요',p('다른 아이디로 가입하려면 로그아웃한 뒤 초대 링크를 다시 열어 주세요. 기존 회원의 관리자 지정은 운영자에게 요청하세요.'),btn('내 정보',accountMenu))
  return signIn(true,hash.slice(7))
 }
 if(['social','social-error','social-cancel','login'].includes(hash)){
  history.replaceState(null,'',location.pathname+'#account')
  home()
  if(hash==='social'){
   try{
    const info=await accountAPI('socialFinish')
    if(info.needsLink)return socialBind(info,!member&&info.invited)
    return resetAccount(true,'welcome')
   }catch(e){accountMenu();tell(e.message);return}
  }
  member?accountMenu():signIn()
  if(hash!=='login')tell(hash==='social-cancel'?'로그인을 취소했어요.':'인증이 만료되었거나 연결하지 못했어요. 다시 시도해 주세요.')
  return
 }
 if(hash.startsWith('reset-email=')){home();return emailReset(hash.slice(12))}
 if(hash==='forgot'){home();return forgotEmail()}
 if(hash==='email'){home();return member?manageEmail():signIn()}
 if(hash==='operator-reset'){home();return operatorReset()}
 if(hash==='changed'){
  home();signIn();tell('비밀번호를 변경했어요. 다시 로그인해 주세요.');return
 }
 if(hash==='welcome'){
  const resume=afterLogin();if(member&&resume)return route(resume)
  home()
  const options={emailNotice:loginEmailNotice()}
  if(member&&hasLegacy())return reviewMigration(options).catch(e=>{accountMenu(options);tell(e.message)})
  return accountMenu(options)
 }
 if(hash==='reports'){home();return reportBoard()}
 if(hash==='guests'){home();return member?.role==='operator'?guestBoard():accountMenu()}
 if(hash==='usage'){home();return member?.role==='operator'?usageBoard():accountMenu()}
 if(hash==='account'||hash==='signup'){home();return hash==='signup'&&!member?signIn(true):accountMenu()}
 if(hash==='messages'||hash==='profile'){home();return hash==='messages'?mailHome():editProfile()}
 if(hash==='traits')return glossary()
 if(hash==='pt')return present(0)
 if(hash==='party')return party()
 await go(Object.hasOwn(pages,hash)?hash:'home')
}
navigator.serviceWorker?.addEventListener('message',run(e=>e.data==='messages'?mailHome():go('member')))
window.addEventListener('popstate',run(e=>{
 if(location.hash)return
 if(e.state?.welcome)home()
 else if(Object.hasOwn(pages,e.state?.service)){page=e.state.service;return go(page)}
}))
window.addEventListener('hashchange',run(route))
run(async()=>{
 const initial=location.hash.slice(1)
 if(initial.startsWith('signup=')||initial.startsWith('reset-email='))history.replaceState(null,'',location.pathname)
 try{
  const {user,remaining,providers}=await accountAPI('status')
  availableSocial=[]
  identityReady=true
  if(user){
   const {id,login,role,expires,hasRecovery,hasRecoveryEmail}=user
   member={id,login,role,expires,hasRecovery,hasRecoveryEmail}
   $('#myInfo').classList.add('signed')
   setTimeout(()=>resetAccount(false),Math.max(2000,remaining))
  }
 }catch{tell('계정 연결을 확인할 수 없어요. 저장하려면 새로고침하세요.')}
 const regular=!initial||['home','self','duo','find','group'].includes(initial)
 if(regular)try{await refreshAllowance()}catch{}
 if(embedded&&[discoveryHost,roomHost].includes(parentSite)){
  window.parent.postMessage({type:'pair-status',signed:!!member},parentSite)
  roomPicker=initial==='room'&&parentSite===roomHost
 }
 if(initial==='saved'){home();return saved()}
 await route(roomPicker?'self':initial)
 if(initial&&regular&&!embedded)betaWelcome()
})()
}
