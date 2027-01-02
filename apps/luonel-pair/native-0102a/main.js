if(location.hostname==='ryujean77.github.io'){location.replace('https://v2e.luonel.com/')}else{
const icons={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',menu:'M3 6h18M3 12h18M3 18h18',
 home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',
 pair:'M12 8a5 5 0 1 0 0 8 5 5 0 1 0 0-8 M12 8a5 5 0 1 1 0 8 5 5 0 1 1 0-8',
 club:'M3 20v-2a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v2M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M16 4q6 3 0 6m1 3q5 1 4 7',
 talk:'M20 14a4 4 0 0 1-4 4H9l-5 3V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4Z M8 9h8m-8 4h5',
 me:'M4 21a8 7 0 0 1 16 0 M12 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8',
 heart:'M12 21 3 12C-2 4 8 1 12 7c4-6 14-3 9 5Z',
 right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',close:'m5 5 14 14M19 5 5 19',
 pause:'M8 5v14m8-14v14',play:'M7 4v16l12-8Z',plus:'M12 4v16M4 12h16',
 more:'M5 12h.2m6.8 0h.2m6.8 0h.2',check:'m4 12 5 5L20 6',tune:'M3 7h4m4 0h10M3 17h9m4 0h5M7 5h4v4H7zM12 15h4v4h-4z'
};

'use strict'
const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog'),sheet=$('#sheet'),aside=$('aside')
const h=(name,cls,...items)=>{
 const el=document.createElement(name)
 if(cls)el.className=cls
 el.append(...items.flat(Infinity).filter(k=>k!==null&&k!==false&&k!==undefined))
 return el
}
function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',icons[name]);svg.append(path);return svg
}
const box=(...kids)=>h('div','',...kids),line=(...kids)=>h('div','line',...kids),bar=(...kids)=>h('div','bar',...kids),p=t=>h('p','',t),b=t=>h('b','',t),small=t=>h('small','',t),hd=t=>h('h3','',t),note=(...kids)=>h('div','note',...kids),hr=()=>h('hr')
function monogram(x){return h('i','monogram',(x.nick||'나').slice(0,1))}
function photo(n,cls='avatar'){return Object.assign(h('img',cls),{src:'/media/'+n+'.jpg',alt:''})}
let S={},tab='home',focusId='',scope='모두',filter={},area='전체',board='소식',paused=matchMedia('(prefers-reduced-motion: reduce)').matches,toastTimer,busy=false,installPrompt,first=false
const topics=['독서','사진','커피','산책','글쓰기'],areas=['마포','성동','온라인','다른 동네'],times=['주말','평일','언제든'],moods=['조용히','천천히','활기차게'],aims=['친구','연인','취미 짝','동료','가족']
const person=id=>id===S.me.id?S.me:S.users.find(x=>x.id===id),dummy=()=>S.demo&&!S.practice
const label=x=>[x.topic,x.area,x.time].join(' · ')
const title=t=>h('h1','',t)
const niceDate=t=>new Date(t).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'numeric',minute:'numeric'})
function toast(text){
 const el=$('#toast');(dlg.open?dlg:document.body).append(el)
 el.textContent=text;el.className='show';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',3200)
}
const run=fn=>async ev=>{try{await fn(ev)}catch(e){toast(e.message||'다시 확인해 주세요.')}}
function btn(text,fn,cls='outline',name=''){
 const el=h('button',cls,text);el.type='button'
 if(name)el.setAttribute('aria-label',name)
 if(typeof text==='string'&&/^(선택 취소|연결 끊기|삭제|제안 지우기|방 닫기|방 나가기|모임 닫기|참여 제한)/.test(text))el.classList.add('danger')
 el.onclick=run(fn);return el
}
const primary=(t,f)=>btn(t,f,'primary'),sub=(t,f)=>btn(t,f,'sub'),opt=(t,f)=>btn([t,icon('right')],f,'answer')
const round=(name,t,fn,cls='')=>btn(icon(name),fn,'round '+cls,t)
function chips(options,current,fn){return h('div','chips',options.map(x=>{const el=btn(x,()=>fn(x),x===current?'on':'');el.setAttribute('aria-pressed',x===current);return el}))}
const close=()=>{if(dlg.open)dlg.close()}
function modal(t,...kids){
 $('video')?.pause()
 const head=h('h2','',t);head.id='dlgTitle'
 sheet.replaceChildren(line(head,round('close','닫기',close)),...kids.flat().filter(x=>x))
 if(!dlg.open)dlg.showModal()
 dlg.scrollTop=0;sheet.querySelector('button')?.focus({preventScroll:true})
}
dlg.addEventListener('close',()=>{if(!dlg.open&&!paused)$('video')?.play().catch(()=>{});document.body.append($('#toast'))})
function ask(t,msg,action,ok){modal(t,p(msg),bar(primary(action,ok),btn('돌아가기',close)))}
function field(key,text,val='',limit=70,type='text',required=true){
 const el=Object.assign(h('input'),{name:key,type,required,value:val,maxLength:limit,autocomplete:'off'})
 return h('label','field',text,el)
}
function choose(key,text,items,value){
 const el=h('select','',items.map(i=>new Option(i,i,false,i===value)))
 el.name=key;return h('label','field',text,el)
}
function tick(key,text,value=false,required=false){
 return h('label','tick',Object.assign(h('input'),{type:'checkbox',name:key,checked:value,required}),text)
}
function form(fields,text,fn){
 const f=h('form','',fields,Object.assign(h('button','primary',text),{type:'submit'}))
 f.onsubmit=run(async e=>{
  e.preventDefault()
  const data=Object.fromEntries(new FormData(f))
  for(const c of f.querySelectorAll('input[type=checkbox]'))data[c.name]=c.checked
  await fn(data)
 })
 return f
}
async function call(op,params={}){
 if(busy)throw Error('처리 중입니다. 잠시 기다려 주세요.')
 busy=true
 try{
  const r=await fetch('/service',{method:'POST',headers:{'content-type':'application/json','x-luonel':'1'},body:JSON.stringify({op,...params}),cache:'no-store'})
  const data=await r.json()
  if(data.error)throw Error(data.error)
  if(!r.ok)throw Error('다시 시도해 주세요.')
  if(data.start&&!['exit','state'].includes(op)){S=data;startPage();throw Error('모임이 종료되었습니다.')}
  S=data;return data
 }catch(e){throw e instanceof TypeError||e instanceof SyntaxError?Error('연결을 확인하고 다시 시도해 주세요.'):e}
 finally{busy=false}
}
async function change(op,params={},msg='',next){
 const out=await call(op,params)
 close();render()
 if(next)await next(out)
 if(msg)toast(msg)
}
function go(name){if(chosen)history.replaceState({tab:name},'',location.pathname);tab=name;close();render();window.scrollTo(0,0);main.focus({preventScroll:true})}
const row=(x,subtitle,fn)=>btn([photo(x.pic,'thumb'),box(b(x.nick||x.name),small(subtitle)),icon('right')],fn,'row')
const refresh=()=>change('state',{},'새 소식을 확인했어요.')
function render(){
 dismissNative()
 if(S.pending)return waitForHost()
 if(!S.me)return startPage()
 $('#state').textContent=dummy()?'가상 체험':S.practice?'연습 모임':'초대 모임'
 $('nav').replaceChildren(...[['home','홈'],['pair','두 사람'],['club','모임'],['talk','게시판'],['me','내 정보']].map(([name,t])=>{
  const item=btn([icon(name),t],()=>go(name),tab===name?'selected':'')
  if(tab===name)item.setAttribute('aria-current','page')
  return item
 }))
 main.replaceChildren()
 const me=S.me
 aside.replaceChildren(line(b('나의 이야기'),sub('내 기록',()=>go('me'))),
 h('div','my',monogram(me),box(b(me.nick||'내 소개'),p(me.pace+' · '+me.aim+' 찾기'))),
 opt('장면으로 체험하기',scenes),opt('나를 이해하는 질문',selfReport),opt('둘이 함께 읽는 해설',()=>go('pair')),hr(),
 line(b('가까운 모임'),sub('더 보기',()=>go('club'))),
 ...S.clubs.slice(0,2).map(c=>row(c,c.area+' · '+c.when,()=>clubInfo(c))),hr(),
 opt(dummy()?'둘이서 체험하기':'모임 관리',rooms),small('모임 종료 '+niceDate(S.expires)),small('만 19세 이상 · 영상은 연출 장면'))
 ;({home,pair,club,talk,me:profile})[tab]()
 if(!S.demo&&['home','me'].includes(tab))main.prepend(note(b(S.host?'실전 테스트 · 방장':'실전 테스트 · 승인됨'),small('종료 '+niceDate(S.expires)),bar(S.host&&primary('초대 및 승인',rooms),btn(me.hasData?'개인 진단 보기':'생년월일시 입력',selfReport),btn(me.shown?'공유 설정':'소개 공개 설정',editMe)),p('개인 진단 후 소개를 공개하고 추천 분석을 켜세요. 상대와 모두 해설 공유를 켜고 서로를 선택한 뒤 연결에 동의하면 궁합을 볼 수 있습니다.')))
}
const nativeNames={self:['me','내 생일과 성향'],latest:['me','나의 성향'],saved:['me','저장함'],login:['me','페어 로그인'],account:['me','계정 관리'],profile:['me','공개 프로필'],rings:['me','내 키링'],duo:['pair','두 사람 궁합'],find:['pair','100점 찾기'],traits:['pair','성향 사전'],group:['club','여럿 비교'],party:['club','매칭 파티'],programs:['club','파티 프로그램'],events:['club','행사 통계'],member:['club','QR 모임'],messages:['talk','메시지함'],gifts:['talk','마음 선물'],room:['me','내 생일 불러오기']}
const nativeHost=$('#detail'),panelRoot=nativeHost.attachShadow({mode:'open'})
const skin=h('link');skin.rel='stylesheet';skin.href='./features.css'
const detailMain=h('main',''),infoDialog=h('dialog'),infoToast=h('div')
detailMain.tabIndex=-1
infoToast.id='toast';infoToast.setAttribute('role','status')
panelRoot.append(skin,detailMain,infoDialog,infoToast)
const accountButton=$('#pairAccount')
let chosen='',partyHost=false
const tabNames={home:'홈',pair:'두 사람',club:'모임',talk:'게시판',me:'내 정보'}
function showSection(key){
 const current=nativeNames[key]
 if(!current)return
 tab=current[0]
 for(const el of $('nav').children){
  const on=el.textContent.trim()===tabNames[tab]
  el.classList.toggle('selected',on)
  if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')
 }
 const links={me:['self','saved','profile','rings'],pair:['duo','find','traits'],club:['member','group','party','programs',...(partyHost?['events']:[])],talk:['messages','gifts']}
 $('#subnav').replaceChildren(btn([icon('left'),tabNames[tab]],()=>go(tab),'up'),...links[tab].map(k=>btn(nativeNames[k][1],()=>openNative(k),k===key||k==='self'&&key==='latest'?'on':'')))
}
const studio=window.createPairFeatures(panelRoot,{
 back:()=>go(tab),
 section:key=>{if(chosen&&nativeNames[key])showSection(key)},
 user:(login,host)=>{partyHost=host;accountButton.textContent=login?'계정 관리':'로그인';if(chosen)showSection(chosen)},
 unavailable:()=>{accountButton.textContent='계정 확인'}
})
accountButton.onclick=()=>openNative('login')
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{
 if(['member','messages'].includes(e.data))openNative(e.data)
})
function dismissNative(){
 if(!chosen)return
 chosen=''
 studio.leave()
 $('#shell').classList.remove('inspecting')
 nativeHost.hidden=true;$('#subnav').hidden=true;main.hidden=false
}
function openNative(view,receive,replace=false){
 const key=view.split('=')[0],item=nativeNames[key]||['me','내 정보']
 if(!S.me||S.pending)return
 close();$('video')?.pause()
 if(!replace&&key!=='room'&&!view.includes('=')&&chosen!==view){
  if(!chosen)history.replaceState({tab},'',location.pathname)
  history.pushState({view},'',location.pathname+'#'+key)
 }
 chosen=view
 main.hidden=true;nativeHost.hidden=false;$('#subnav').hidden=false
 $('#shell').classList.add('inspecting')
 showSection(nativeNames[key]?key:'account')
 window.scrollTo(0,0)
 studio.open(view,receive?data=>{go('me');receive(data)}:null).catch(err=>toast(err.message))
}
window.addEventListener('popstate',ev=>{
 if(!S.me)return
 if(ev.state?.view)openNative(ev.state.view,null,true)
 else if(ev.state?.tab)go(ev.state.tab)
})
function featureCard(key,title,desc,art){
 const body=box(b(title),small(desc))
 const el=btn([art&&Object.assign(h('img'),{src:'./party-'+art+'.jpg',alt:''}),body,icon('right')],()=>openNative(key),'featureLink')
 return el
}
function featureRow(...rows){return h('div','featureGrid',rows.map(r=>featureCard(...r)))}
function selfTile(full=false){
 const inner=box(small('내 성향'),b('나를 알아보기'),h('span','','생년월일시로 시작하기'))
 const el=btn([inner,icon('right')],()=>openNative('self'),'reflection'+(full?' expanded':'')+' findStart')
 studio.summary().then(v=>{
  if(!v||!el.isConnected)return
  const signs=v.signs||[]
  const chips=h('div','balances',['목','화','토','금','수'].map((t,i)=>h('span','tone'+i,t+(signs[i]>0?' ↑':signs[i]<0?' ↓':' ·'))))
  inner.replaceChildren(small('내 성향 · 다시 보기'),b(v.type),chips)
  if(full)inner.append(small('↑ 강한 기운　↓ 약한 기운　· 기준'))
  el.onclick=run(()=>openNative('latest'))
 }).catch(()=>{})
 return el
}
function recommendation(){
 const el=h('div','recommend')
 const paint=choices=>{
  if(!el.isConnected)return
  const first=choices?.find(r=>person(r.id))
  if(!first){el.replaceChildren(btn('추천 기준 선택하기',suggest));return}
  const u=person(first.id)
  el.replaceChildren(btn([photo(u.pic,'thumb'),box(small(S.demo?'가상 체험 · 취향 추천':'이 모임의 취향 추천'),b(u.nick+' · '+(first.why.join(' · ')||u.topic))),icon('right')],()=>explain(u),'matchRow'),sub('더 보기',suggest))
 }
 queueMicrotask(()=>{if(el.isConnected&&!busy)call('suggest',{mode:'생활'}).then(out=>paint(out.choices)).catch(()=>paint([]));else paint([])})
 return el
}
function home(){
 const list=S.users.filter(x=>Object.entries(filter).every(([k,v])=>v==='전체'||x[k]===v))
 const x=list.find(y=>y.id===focusId)||list[0]
 main.append(h('div','tandem',selfTile(),btn([box(small('두 사람'),b('우리의 궁합'),h('span','','채움 점수와 관계 해설')),icon('right')],()=>openNative('duo'),'reflection second duoStart')),
 recommendation(),
 line(h('h2','browse','사람 둘러보기'),btn([icon('tune'),Object.values(filter).some(v=>v!=='전체')?'조건 변경':'조건 고르기'],filters,'filter')))
 if(!x){main.append(note(p(S.users.length?'조건에 맞는 사람이 없어요.':'상대가 소개를 공개하면 이곳에서 만날 수 있어요.'),bar(btn('필터 해제',()=>{filter={};render()}),btn('새로고침',refresh),btn('모임 관리',rooms),btn('내 소개',editMe))));return}
 focusId=x.id
 const at=list.indexOf(x),move=d=>{focusId=list[(at+d+list.length)%list.length].id;render()}
 const rings=h('div','rings',btn([h('span','',monogram(S.me),icon('plus')),'내 소개'],editMe,'story'),list.map(y=>btn([h('span','',photo(y.pic,'')),y.nick],()=>{focusId=y.id;render()},'story '+(y===x?'active':''))))
 const video=Object.assign(h('video'),{loop:true,muted:true,playsInline:true,poster:'/media/'+x.pic+'.jpg',preload:'none',src:'/media/'+x.pic+'.mp4'})
 video.setAttribute('aria-hidden','true')
 const pause=round(paused?'play':'pause',paused?'영상 재생':'영상 멈춤',()=>{paused=!paused;if(paused)video.pause();else video.play().catch(()=>toast('영상을 불러올 수 없어요.'));update()})
 function update(){pause.replaceChildren(icon(paused?'play':'pause'));pause.setAttribute('aria-label',paused?'영상 재생':'영상 멈춤')}
 const hero=h('section','hero',video,h('div','shade'),h('div','steps',list.map((_,i)=>h('i',i<=at?'done':''))),
 h('div','line top',h('span','',x.area+' · '+x.topic),box(pause,round('more','소개와 안전 메뉴',()=>more(x)))),
 h('div','caption',b(x.nick+'  ·  '+x.time+'  ·  '+x.pace),h('h2',x.line.length>34?'long':'',x.line),
 h('div','actions',primary(x.connected?'대화 열기':'첫 질문 보기',()=>x.connected?chat(x):question(x)),
 round('heart',x.saved?'저장 취소':'소개 저장',()=>change('save',{target:x.id},x.saved?'저장을 취소했어요.':'두 사람에 저장했어요.'),x.saved?'saved':''),
 list.length>1&&h('div','arrows',round('left','이전 소개',()=>move(-1)),round('right','다음 소개',()=>move(1))))))
 let start
 hero.ontouchstart=e=>start=e.touches[0]
 hero.ontouchend=e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))move(dx<0?1:-1)}
 hero.onkeydown=e=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1)}
 main.append(rings,hero,btn([x.nick+' 님과 궁합 보기',icon('right')],()=>(dummy()||x.connected)&&S.me.ready&&x.ready?pairReport(x):explain(x),'why'),
 small(S.demo?'가상 인물과 연출 영상입니다. 실제 개인정보는 쓰지 마세요.':'영상은 관심사를 표현한 연출 장면입니다.'))
 const active=rings.querySelector('.active')
 if(active)rings.scrollLeft=Math.max(0,active.offsetLeft-rings.offsetLeft-rings.clientWidth+active.offsetWidth+8)
 if(!paused&&!dlg.open)video.play().catch(()=>{if(video.isConnected&&!dlg.open){paused=true;update()}})
}
function filters(){
 const f=(k,t,l)=>choose(k,t,['전체',...l],filter[k])
 modal('어떤 만남을 원하세요?',form([f('topic','관심사',topics),f('time','시간대',times),f('area','동네',areas),f('aim','목적',aims)],'적용하기',d=>{filter=d;go('home')}),sub('모두 보기',()=>{filter={};go('home')}))
}
async function suggest(mode='생활'){
 if(typeof mode!=='string')mode='생활'
 const {choices}=await call('suggest',{mode})
 const labels={'생활':'취향과 생활','채움':'궁합 점수','이끌림':'끌림만','둘 다':'끌림과 마찰','밀침':'마찰만','중립':'둘 다 없음'}
 modal('나와 맞는 사람',p('기준을 고르고 이름을 누르면 공통점과 첫 질문을 볼 수 있어요.'),
 chips(Object.values(labels),labels[mode],label=>suggest(Object.keys(labels).find(k=>labels[k]===label))),
 p(mode==='생활'?'같은 목적을 선택한 사람 중 관심사와 생활 방식이 겹치는 순서로 세 명까지 보여 드려요.':mode==='채움'?'같은 목적을 선택하고 분석에 동의한 사람 중 서로의 부족한 부분을 많이 채우는 순서로 봅니다.':'첫 느낌에서 '+({이끌림:'이끌림만',밀침:'밀침만','둘 다':'이끌림과 밀침이 함께',중립:'두 신호 모두 없이'})[mode]+(mode==='중립'?' 나타나는 경우예요.':' 나타난 경우예요.')+' 같은 목적의 동의자 중 등록 순으로 세 명까지 보여요.'),
 small('취향과 생활 외의 기준은 두 사람이 분석에 동의한 경우에만 쓸 수 있어요.'),choices.length?choices.map(x=>row(person(x.id),x.why.join(' · ')||'같은 목적',()=>explain(person(x.id)))):note('이 조건에 해당하는 사람이 아직 없어요.'),btn('내 소개 변경',editMe))
}


const target=x=>({target:x.id})
function more(x){
 modal(x.nick+'의 소개',p(label(x)+' · '+x.aim),p(x.line),opt('첫 질문에 답하기',()=>question(x)),opt('두 사람 이야기',()=>explain(x)),x.skill&&opt(x.skill+' · 협업 제안',()=>propose(x)),
 opt('이 사람 숨기기',()=>ask('서로 보이지 않게 할까요?','선택과 대화, 상대의 모임 참여와 제안이 사라집니다.','숨기기',()=>change('hide',target(x),'숨겼어요.'))),
 opt('신고하고 숨기기',()=>modal('신고 사유',p('방장에게 상대 별칭과 사유가 전달됩니다. 상대를 숨기고 연결을 종료합니다.'),
 ['부적절한 내용','개인정보 요청','불편한 대화','기타'].map(reason=>opt(reason,()=>change('report',{...target(x),reason},'신고하고 숨겼어요.'))))))
}
function question(x){
 modal(x.nick+'의 첫 질문',h('blockquote','',x.question),form([field('text','나만 보는 답변',x.answer,80)],'답변 기록',d=>change('answer',{...target(x),...d},'두 사람에 기록했어요.',()=>explain(person(x.id)))),
 p('내 답은 저장해 두었다가 연결되면 직접 보낼 수 있어요.'),bar(pickBtn(x),btn('공통점 보기',()=>explain(x))))
}
function pickBtn(x){
 if(x.connected)return primary('대화하기',()=>chat(x))
 if(x.mutual)return primary(x.yes?'상대 동의 대기 중':'연결 확인',()=>connect(x))
 if(x.chosen)return btn('선택 취소',()=>cancel(x))
 return primary('이 사람 선택',()=>change('pick',target(x),'',()=>connect(person(x.id))))
}
function cancel(x){ask('선택을 취소할까요?','둘의 선택과 동의가 취소되고 대화가 지워져요.','선택 취소',()=>change('pick',target(x),'선택을 취소했어요.'))}
function connect(x){
 modal(x.mutual?'서로 선택했어요':'내 마음을 기록했어요',dummy()&&small('가상 상대가 자동으로 선택하고 동의하는 체험입니다.'),
 p(x.mutual?x.nick+' 님과 둘 다 동의하면 대화가 열립니다. 두 분 모두 해설 공유를 켜면 서로의 성향과 두 사람의 해설도 읽을 수 있어요.':'상대도 나를 고르면 연결을 확인할 수 있어요. 상대에게 내 선택을 먼저 알리지 않아요.'),
 x.yes?note('상대 동의를 기다리고 있어요.'):x.mutual?primary('연결에 동의',()=>change('agree',{...target(x),confirm:true},'',()=>{const y=person(x.id);y.connected?chat(y):connect(y)})):null,
 bar(btn('다시 확인',()=>change('state',{},'',()=>{const y=person(x.id);if(y)y.connected?chat(y):connect(y)})),sub('선택 취소',()=>cancel(x))))
}
async function chat(x){
 if(!x?.connected)return modal('연결 종료',p('지금은 대화할 수 없어요.'))
 modal(x.nick+' 님과 대화',small(dummy()?'가상 상대가 정해진 질문으로 답해요.':'최근 메시지 20개만 남아요. 연락처나 주소는 쓰지 마세요.'),
 h('div','chat',x.chat.length?x.chat.map(m=>h('p',m.by===S.me.id?'mine':'',m.text)):note(x.question)),
 form([field('text','메시지',x.chat.length?'':x.answer,180)],'보내기',d=>change('message',{...target(x),...d},'',()=>chat(person(x.id)))),
 bar(btn('새로고침',()=>change('state',{},'',()=>chat(person(x.id)))),btn('관계 해설',()=>explain(x)),sub('약속 잡기',()=>meet(x)),sub('대화 후 기록',()=>review(x)),sub('안전 메뉴',()=>more(x)),sub('연결 끊기',()=>cancel(x))))
 const log=$('.chat');log.scrollTop=log.scrollHeight
}
function review(x){
 const values=['아직 모르겠어요','아니요','어느 정도','네']
 modal('대화 후 세 가지 질문',p('두 사람의 해설을 읽기 전에 기록해 보세요. 내 화면에서만 확인할 수 있습니다.'),
 form(['편안하게 말할 수 있었나요?','상대의 말을 이해할 수 있었나요?','다시 이야기하고 싶나요?'].map((q,i)=>choose('q'+i,q,values,x.review?.[i])),'내 기록 저장',d=>change('review',{...target(x),values:Object.values(d)},'기록했어요.')))
}
function pair(){
 const ok=x=>scope==='모두'||(scope==='저장'?x.saved:scope==='선택'?x.chosen:scope==='연결'?x.connected:!!x.answer)
 main.append(line(title('두 사람'),btn('새로고침',refresh)),
 featureRow(['duo','두 사람 궁합','채움 점수와 관계 해설','walk'],['find','100점 찾기','방향별 생일 검색','coffee']),
 bar(btn('91가지 성향 사전',()=>openNative('traits')),btn('저장한 궁합',()=>openNative('saved'))),hd('모임에서 만난 사람'),chips(['모두','저장','내 답','선택','연결'],scope,v=>{scope=v;render()}),
 compatibility(),bar(btn('나와 맞는 사람 찾기',suggest),btn(dummy()?'둘이서 체험하기':'모임 관리',rooms)),p('세 명까지 선택할 수 있어요. 서로 고르고 둘 다 동의하면 대화가 열려요.'))
 const users=S.users.filter(ok)
 if(!users.length)main.append(note('아직 이곳에 소개가 없어요.',opt('홈으로 가기',()=>go('home'))))
 for(const x of users)main.append(h('article','',photo(x.pic),h('div','grow',line(b(x.nick),sub('더 보기',()=>more(x))),small(label(x)),p(x.answer?'내 답 · '+x.answer:x.question),
 bar(pickBtn(x),btn('공통점 보기',()=>explain(x)),x.connected&&sub('대화 후 기록',()=>review(x)),x.mutual&&sub('선택 취소',()=>cancel(x))))))
}
function explain(x){
 const common=['topic','area','time','pace','aim'].filter(k=>S.me[k]===x[k]).map(k=>x[k])
 const ok=(dummy()||x.connected)&&S.me.ready&&x.ready
 modal('나와 '+x.nick, h('div','portraits',monogram(S.me),photo(x.pic)),hd('함께 시작할 이야기'),
 p(common.length?'두 사람 모두 '+common.join(' · ')+'을 선택했어요.':'다른 취향을 발견했어요. 각자 좋아하는 것부터 물어보세요.'),
 note(x.question),
 ok?primary('궁합 점수 보기',()=>pairReport(x)):p(!dummy()&&!x.connected?'서로 선택하고 연결에 동의하면 둘의 해설을 열 수 있어요.':'두 분 모두 내 정보 준비와 해설 공유를 마쳐야 해요.'),
 bar(pickBtn(x),btn('내 소개 설정',editMe),x.connected&&btn('먼저 세 문항 기록',()=>review(x))),dummy()&&small('가상 인물의 해설은 연결 전에 미리 볼 수 있어요.'))
}
const glossary=()=>note('전통적인 해석을 토대로 만든 대화 자료예요. 실제 성격이나 호감, 관계의 결과를 예측할 수 없어요. 경험과 다르면 그 차이를 이야기해 보세요.')
const printBtn=()=>btn('인쇄 · PDF 저장',()=>window.print())
function traits(rows,solo=false){
 const list=h('div','topics'),find=field('search','주제 찾기','',30,'search',false)
 const fill=term=>{
  const result=rows.filter(t=>[t.name,...t.focus,...t.items.map(i=>i.label)].join(' ').includes(term))
  list.replaceChildren(...result.map(t=>h('details','',h('summary','',t.name,h('span','',t.style==='hold'?'판단 보류':t.focus.join(' · ')||'직접 확인')),
  t.style!=='hold'&&p(solo?'나와 가까운지 살펴보세요. '+t.focus.join(' '):'나 · '+(t.focus[0]||'경험을 들어보세요')+' / 상대 · '+(t.focus[1]||'경험을 들어보세요')),
  note(t.ask),small('함께 살펴볼 표현'),t.items.map(i=>box(hd(i.label),p(i.question))))))
  if(!result.length)list.append(p('다른 주제로 찾아보세요.'))
 }
 fill('');find.querySelector('input').oninput=e=>fill(e.target.value.trim())
 return box(hd(solo?'나를 알아가는 질문':'상대를 이해하는 질문'),small(rows.length+'개 주제 · '+rows.flatMap(t=>t.items).length+'개 표현 중 관심 있는 항목을 펼쳐 보세요. 각 표현은 대화 예시예요.'),find,list)
}
async function selfReport(){
 if(!S.me.hasData)return birth()
 const {self:r}=await call('self')
 const axes=['목','화','토','금','수']
 modal((S.me.nick||'나')+' · 나를 이해하기',small('나만 보는 개인 해설'),r.unknown?note('출생 시각을 몰라 개인 해설을 보류했어요. 둘의 첫 느낌에서 확인 가능한 조합만 살펴보세요.'):
 box(hd('다섯 가지 기운'),p('내 안에서 상대적으로 강하거나 덜 드러나는 부분을 읽어 보세요.'),h('div','axes',r.signs.map((v,i)=>box(b(axes[i]),small(v>0?'강함':v<0?'약함':'기준')))),
 note('먼저 생각해 볼 주제 · '+r.traits[0].name,p(r.traits[0].focus.join(' · ')),r.traits[0].ask),glossary(),traits(r.traits,true)),bar(printBtn(),btn('내 정보',birth),!S.demo&&primary('소개와 매칭 설정',editMe)))
}
const number=n=>n==null?'보류':n.toLocaleString('ko-KR',{maximumFractionDigits:2})
const names=a=>a.join(' · ')||'해당 없음'
async function pairReport(x){
 const {result:r}=await call('compare',target(x))
 const table=h('table','',h('thead','',h('tr','',...['기준','나',x.nick].map(t=>h('th','',t)))))
 if(!r.unknown)table.append(h('tbody','',...[['끌림',r.pull],['마찰',r.push]].map(([t,v])=>h('tr','',h('th','',t),v.map(i=>h('td','',number(i)))))))
 modal('두 사람의 궁합',small(S.me.nick+' × '+x.nick),scoreCard(r),bar(btn('다른 사람과 비교',chooser),btn('첫 질문 보기',()=>question(x))),
 note(b('서로에게 물어보세요'),p(r.question)),hd(r.title),p(r.story),h('details','',h('summary','','서로 끌리는 점과 부딪히는 점'),
 p('이끌림 · '+names(r.draw)),p('마찰이 생길 수 있는 부분 · '+names(r.friction)),
 r.unknown?note('출생 시각이 없어 일부 정보만 표시해요.'):
 box(table,small('두 사람 각자의 강도를 표시한 값입니다. 백분율이 아니며 서로 빼거나 합치지 않아요.'),
 p('내가 받는 채움 '+number(r.receive)+'점 · 상대가 받는 채움 '+number(r.give)+'점'),
 hd('나에게 오는 채움'),p(names(r.toward)),hd('상대에게 가는 채움'),p(names(r.away)),note('목은 나무, 화는 불, 토는 흙, 금은 쇠, 수는 물을 뜻해요. 서로 다른 점을 생활에서 찾아보세요. 한 사람이 여행지를 제안할 때 다른 사람은 시간을 정하는 편인가요?'),hd('둘의 방향이 같은 부분'),p(names(r.shared)),traits(r.traits))),
 glossary(),bar(printBtn(),btn('첫 질문',()=>question(x)),pickBtn(x)))
}


function club(){
 const list=S.clubs.filter(c=>area==='전체'||(area==='내 모임'?(c.joined||c.queued):c.area===area))
 main.append(line(title('동네 모임'),btn([icon('plus'),'만들기'],createClub)),
 featureRow(['member','QR 모임','참여 · 진행 관리','camera'],['group','여럿 비교','개인별 궁합 순위','talk'],['party','매칭 파티','추첨과 베스트 커플','smile'],['programs','파티 프로그램','함께하는 활동 10가지','cinema']),
 bar(btn('행사 통계',()=>openNative('events')),btn('첫 대화 질문',()=>openNative('first-lu'))),
 hd('모임 둘러보기'),chips(['전체','내 모임',...areas],area,v=>{area=v;render()}),
 h('div','grid',list.map(c=>btn([photo(c.pic,''),hd(c.name),small(c.area+' · '+c.when),b(c.queued?'대기 중':c.joined?'참여 중':c.members>=c.cap?'대기 가능':c.members+' / '+c.cap+'명')],()=>clubInfo(c),'event'))),
 list.length?hr():note('이곳에 첫 모임을 열어 보세요.'),opt('연령대별 첫 모임 아이디어',programs),opt('함께할 사람과 재능 찾기',()=>{board='재능';go('talk')}))
}
function createClub(){
 modal('새 모임 만들기',small('정확한 주소와 연락처는 적지 마세요. 이 방 안에서만 보여요.'),
 form([field('name','모임 이름','',30),choose('area','동네',areas,S.me.area),field('when','언제 만날까요?','토요일 오후 2시',30),choose('cap','정원',Array.from({length:19},(_,i)=>String(i+2)),'4'),field('desc','무엇을 할까요?','',100)],'모임 열기',d=>{area='전체';return change('club',{...d,cap:+d.cap},'모임이 열렸어요.')}))
}
function clubInfo(c){
 modal(c.name,photo(c.pic,'banner'),hd(c.area+' · '+c.when),p(c.desc),small('개설 '+person(c.by).nick+' · '+c.members+' / '+c.cap+'명 · 대기 '+c.waiting+'명'),
 p('자리가 나면 대기한 순서로 참여하게 됩니다.'),
 c.by===S.me.id?btn('모임 닫기',()=>ask('모임을 닫을까요?','참가와 대기 목록도 지워져요.','모임 닫기',()=>change('closeClub',{club:c.id},'모임을 닫았어요.'))):
 primary(c.joined?'참여 취소':c.queued?'대기 취소':c.members>=c.cap?'대기 신청':'함께하기',()=>change('join',{club:c.id},'',()=>clubInfo(S.clubs.find(g=>g.id===c.id)))))
}
const ideas=[['19–24세','낮 시간 30분 · 네 명이 읽은 책 한 권씩 소개하기'],['25–29세','퇴근 후 30분 · 동네에서 같은 색 사진 찍기'],['30대','평일 저녁 40분 · 두 사람이 번갈아 오늘 이야기 듣기'],['40대','주말 오전 · 함께 작은 수업 준비하기'],['50대','주말 낮 · 공원 걷고 짧은 글 한 편 읽기'],['60대','오후 · 계절 사진에 한 줄 붙이기'],['70세 이상','접근하기 쉬운 실내에서 20분 · 차 한 잔과 이야기']]
function programs(){modal('첫 모임 아이디어',p('원하는 방식으로 골라 보세요. 나이는 추천 순서에 사용하지 않아요.'),ideas.map(([age,text])=>box(hd(age),p(text))),btn('모임 보기',()=>go('club')))}
function propose(x){
 modal(x.nick+' 님에게 제안',p('함께 나눌 재능 · '+x.skill),form([field('text','어떤 일을 같이 해 볼까요?','',130)],'제안하기',d=>change('propose',{...target(x),...d},'제안을 남겼어요.')))
}
function talk(){
 main.append(line(title('게시판'),btn('새로고침',refresh)),
 featureRow(['messages','메시지함','요청과 대화','story'],['gifts','마음 선물','감사 카드와 포인트','letter']),
 chips(['소식','재능','제안함'],board,v=>{board=v;render()}))
 if(board==='재능'){
  main.append(p('함께할 일을 찾는 사람이 직접 공개한 재능입니다.'),btn('내 재능 설정',editMe))
  const users=S.users.filter(x=>x.skill)
  if(!users.length)main.append(note('아직 공개된 재능이 없어요.'))
  for(const x of users)main.append(row(x,x.skill+' · 협업 제안',()=>propose(x)))
  return
 }
 if(board==='제안함'){
  if(!S.proposals.length)main.append(note('아직 주고받은 제안이 없어요.'))
  for(const q of S.proposals){
   const mine=q.from===S.me.id
   main.append(hd(person(mine?q.to:q.from).nick+(mine?' 님에게':' 님이 보낸 제안')),p(q.text),b(q.state),
    bar(!mine&&['수락','보류','완료'].map(state=>btn(state,()=>change('proposal',{id:q.id,state},'상태를 변경했어요.'))),sub('제안 지우기',()=>change('proposal',{id:q.id,cancel:true},'지웠어요.'))),hr())
  }
  return
 }
 main.append(primary('한 줄 남기기',()=>write()),p('같은 방에서 나눈 짧은 이야기예요.'))
 for(const t of S.posts){
  const x=person(t.by)
  main.append(h('article','',photo(x.pic),h('div','grow',line(b(x.nick),x===S.me?ownerTools(t):sub('소개 보기',()=>more(x))),p(t.text),
   bar(btn([icon('heart'),String(t.hearts)],()=>change('heart',{post:t.id}),t.liked?'liked':'sub','공감 '+t.hearts+'개'),btn('답글 '+t.replies.length,()=>write(t),'sub replyBtn')),
   t.replies.map(r=>h('div','reply',b(person(r.by).nick),p(r.text),r.by===S.me.id&&ownerTools(t,r))))))
 }
}
function ownerTools(t,r){
 return bar(sub('수정',()=>write(t,r,true)),sub('삭제',()=>ask('글을 삭제할까요?','삭제한 글은 복구할 수 없어요.','삭제',()=>change('delete',{post:t.id,reply:r?.id},'지웠어요.'))))
}
function write(t,r,edit=false){
 modal(edit?'글 수정':t?'답글 쓰기':'새 이야기',t&&!edit&&note(t.text),small('개인정보와 연락처는 쓰지 마세요.'),
 form([field('text','한 줄 이야기',edit?(r||t).text:'',r||t&&!edit?120:160)],'저장하기',d=>change(edit?'edit':t?'reply':'post',{...d,post:t?.id,reply:r?.id},'저장했어요.')))
}
function editMe(){
 const a=S.me
 modal('내 소개 만들기',small(S.demo?'가상 별칭과 가상 이야기로만 연습하세요.':'별칭으로 참여하세요. 연락처와 실명은 쓰지 마세요.'),
 form([field('nick','별칭',a.nick,14),h('div','cols',choose('aim','만남 목적',aims,a.aim),choose('area','동네',areas,a.area),choose('topic','관심사',topics,a.topic),choose('pace','대화 속도',moods,a.pace),choose('time','시간대',times,a.time)),
 field('line','나의 한 줄 · 비우면 자동 작성',a.line.replaceAll('\n',' '),70,'text',false),field('question','첫 질문',a.question,72),
 tick('talent','다른 사람의 협업 제안을 받을게요.',!!a.skill),field('skill','나눌 재능 · 제안을 받을 때만',a.skill,44,'text',false),
 hd('공개 범위'),tick('adult','만 19세 이상입니다.',false,true),tick('terms','방이 종료될 때까지 소개와 활동 내용을 저장하는 데 동의합니다.',false,true),
 tick('shown','이 방에서 내 소개를 공개합니다.',a.shown),tick('match','같은 목적을 선택한 사람과 첫 느낌·채움으로 후보를 찾는 데 동의합니다. 연결 전에도 서로의 분류나 순서를 알 수 있어요.',a.match),tick('share',dummy()?'가상 상대와 내 해설을 비교합니다.':'연결에 동의한 상대와 성향 및 관계 해설을 공유합니다.',a.share),
 small('목적 변경이나 해설 공유 해제 시 연결과 대화가 삭제됩니다. 소개를 비공개로 바꾸면 모임 참여, 게시물과 제안도 삭제됩니다.')],
 '소개 저장',d=>change('update',{...d,notice:'adult-1'},'소개를 저장했어요.')))
 const f=sheet.querySelector('form').elements
 const auto=btn('선택한 분위기로 한 줄 만들기',()=>{f.line.value=f.time.value+'에 '+f.pace.value+' '+f.topic.value+' 이야기를 나눌 '+f.aim.value+(f.aim.value==='친구'||f.aim.value==='동료'?'를':'을')+' 찾아요.'},'sub')
 f.line.parentElement.after(auto)
}
function birth(prefill=null){
 const a=S.me
 const forget=a.hasData&&opt('내 해설 정보 삭제',()=>ask('해설 정보를 지울까요?','모든 연결과 대화도 삭제됩니다.','삭제',()=>change('forget',{},'삭제했어요.')))
 if(S.demo)return modal('가상의 나 선택',p('준비해 둔 가상 사례 40개 중 하나를 골라 해설의 차이를 확인하세요.'),S.practice&&small('사례를 변경하면 연결이 끊깁니다. 내 소개에서 공유를 다시 켜 주세요.'),
 form([choose('index','체험 번호',Array.from({length:40},(_,i)=>String(i+1)),String((a.sample??13)+1))],'선택하고 읽기',d=>change('sample',{index:Number(d.index)-1},'',selfReport)),forget)
 modal('내 출생 정보',p('한국 출생 기준 · 1940년 이후 · 만 19세 이상. 음력도 숫자 그대로 입력하세요. 00:00~23:59와 윤년 2월 29일도 지원해요. 23:30부터는 다음 날의 일주로 계산해요. 절기는 실제 출생 시각을 기준으로 봐요.'),
 note('루오넬은 개인 진단을 위해 생년월일·시각·달력 종류를 서버에서 처리합니다. 입력 원문은 저장하지 않으며 변환값과 동의 기록은 '+niceDate(S.expires)+'까지 이 방에서만 사용합니다. 방장과 상대에게 생일과 시각을 제공하지 않습니다.'),
 small('입력을 거절하면 개인 진단과 궁합을 이용할 수 없어요. 추천과 공유는 내 소개에서 따로 동의합니다. 내 정보 → 내 출생 정보 관리에서 지울 수 있습니다. 다시 입력하면 기존 연결과 대화가 삭제됩니다. 변경은 5회까지 가능합니다.'),
 btn('페어에서 내 생일과 성향 확인 · 불러오기',()=>openNative('room',data=>birth(data))),
 small('자동 저장은 위의 개인 화면에서 동의할 수 있어요. 아래 칸에만 입력하면 모임 종료 시까지 사용해요.'),
 form([choose('calendar','달력',['양력','음력','윤달'],prefill?.calendar||'양력'),field('date','생년월일 · 예시 1990-05-20',prefill?.date||'',10),field('time','출생 시각 · 모르면 비워 두세요',prefill?.time||'',5,'time',false),tick('adult','만 19세 이상입니다.',false,true),tick('self','내 출생 정보가 맞습니다.',false,true),tick('process','위 목적과 보관 기간에 따른 정보 처리에 동의합니다.',false,true)],'내 해설 읽기',d=>change('input',{...d,notice:'adult-1'},'',selfReport)),forget)
}
const weeks=['나에게 편한 첫 대화의 속도','상대에게 물어보고 싶은 것','둘이 시도할 작은 약속','다음 만남에서 바꾸고 싶은 점']
function plan(){
 modal('나의 4주 계획',small('모임이 끝나면 지워져요. 계속 보려면 인쇄하거나 기기에 PDF로 저장하세요.'),
 weeks.map((q,i)=>box(hd((i+1)+'주 · '+q),p(S.me.tasks[i+1]||'아직 기록이 없어요.'),sub('기록하기',()=>modal(q,form([field('text','한 줄 계획',S.me.tasks[i+1]||'',90,'text',false)],'저장',d=>change('task',{...d,week:i+1},'',plan)))))),printBtn())
}
function profile(){
 const a=S.me
 main.append(line(title('내 정보'),btn('계정 관리',()=>openNative('account'))),
 selfTile(true),
 featureRow(['self','내 생일 관리','입력 · 자동 저장','camera'],['saved','저장함','성향과 관계 기록','letter'],['profile','공개 프로필','공개 범위 관리','story'],['rings','내 키링','연결과 질문','coffee']),
 opt('다섯 기운 · MBTI · 에니어그램',()=>openNative('latest')),opt('91가지 성향 사전',()=>openNative('traits')),
 line(hd('이 모임의 소개'),btn('소개 수정',editMe)),h('div','my',monogram(a),box(b(a.nick||'내 소개를 만들어 주세요.'),p(label(a)))),note(a.line||'오늘은 어떤 만남을 원하세요?',p(a.question)),
 small('소개 '+(a.shown?'공개':'비공개')+' · 해설 공유 '+(a.share?'켜짐':'꺼짐')),
 opt('나를 이해하는 질문',selfReport),opt(S.demo?'가상 사례 바꾸기':'내 출생 정보 관리',birth),opt('나의 4주 계획',plan),opt('장면으로 체험하기',scenes),opt('연령대별 첫 모임',programs),opt('서비스 살펴보기',products),opt('초대와 모임 관리',rooms),opt('휴대폰에 설치',install),
 hd('숨긴 사람'),S.hidden.length?box(S.hidden.map(x=>line(b(x.nick),sub('숨김 해제',()=>change('restore',target(x),'숨김을 해제했어요.'))))):p('숨긴 사람이 없어요.'),hr(),small('이 방은 '+niceDate(S.expires)+'에 끝납니다.'),btn(S.host?'방 닫기 · 전체 삭제':'방 나가기 · 내 정보 삭제',exitRoom))
}


function exitRoom(){
 ask(S.host?'모두의 방을 닫을까요?':'방에서 나갈까요?',S.host?'이 방의 모든 기록이 삭제됩니다. 되돌릴 수 없어요.':'이 방에서 내 기록과 대화를 지웁니다. 다시 들어오려면 새 초대가 필요해요.','삭제하고 나가기',async()=>{await call('exit');startPage()})
}
function rooms(){
 if(!S.me)return startPage()
 const reports=S.reports.map(r=>line(box(b(r.nick),small(r.reason)),sub('참여 제한',()=>ask('이 사람을 내보낼까요?','이 방에서 해당 사람의 기록과 접근이 삭제됩니다.','내보내기',()=>change('moderate',target(r),'처리했어요.')))))
 modal(dummy()?'둘이서 체험하기':S.host?'모임 관리':'초대 모임',p(dummy()?'친구와 각자 휴대폰 한 대씩 준비하세요. ① 한 명이 연습 방을 만드세요. ② 한 명 초대하기를 눌러 주소를 친구에게 보내세요. ③ 각자 가상 사례와 소개를 공개한 뒤 두 사람 메뉴에서 서로를 선택하세요.':'이 방은 '+niceDate(S.expires)+'까지 열려 있어요. 최대 40명이 함께합니다.'),
 S.demo&&note('연습은 만 19세 이상만 참여해 주세요. 가상 별칭과 예시만 사용하고 개인정보를 쓰지 마세요.'),
 dummy()?bar(primary('연습 방 만들기',()=>ask('새 연습 방을 만들까요?','이전 체험은 이어서 볼 수 없어요. 만 19세 이상이며 가상 사례만 쓰는 데 동의해 주세요.','동의하고 만들기',()=>change('practice',{accept:true},'',rooms)))):
 box(S.host&&primary('한 명 초대하기',invite),S.management&&manage(),opt('소개 공개와 해설 공유 설정',editMe),opt('내 해설 준비',birth),opt('선택과 연결 확인',()=>go('pair')),btn('새로고침',refresh)),
 S.host&&reports.length?box(hd('신고 내역'),reports):null,hr(),sub(S.host?'방 닫기':'방 나가기',exitRoom))
}
async function invite(){
 const r=await call('invite')
 const link=location.origin+'/#join='+r.invite
 const text=h('textarea','');text.value=link;text.readOnly=true;text.setAttribute('aria-label','일회용 초대 주소')
 modal('한 명 초대하기',p('15분 동안 한 번만 쓸 수 있어요. 신뢰하는 성인 한 명에게만 전달하세요. 주소로 들어온 뒤 같은 브라우저로 이용하세요.'),text,!S.demo&&note('초대받은 분에게 확인번호 6자리를 개인적으로 받으세요. 직접 초대한 분인지 확인한 다음 승인하세요.'),
 bar(primary('주소 복사',async()=>{try{await navigator.clipboard.writeText(link);toast('복사했어요.')}catch{text.select();toast('선택된 주소를 복사해 주세요.')}}),S.demo?btn('내 소개 설정',editMe):btn('확인번호 승인',rooms)))
}
function manage(){
 const m=S.management
 return box(hd('초대한 사람 확인'),small('신청 대기 '+m.waiting+'명 · 승인 '+m.members.length+'명'),p('본인에게 직접 받은 번호만 입력하세요. 번호를 모르는 사람은 승인하지 마세요.'),
 form([field('code','확인번호 6자리','',6)],'참여 승인',d=>change('approve',d,'승인했습니다.',rooms)),
 bar(btn('명단 새로고침',()=>change('state',{},'',rooms)),btn('미사용 초대와 대기 취소',()=>ask('남은 초대를 취소할까요?','승인한 분은 계속 참여합니다.','취소 확정',()=>change('resetPending',{},'취소했습니다.',rooms)))),
 m.members.map(x=>line(b(x.nick),sub('참여 종료',()=>ask('참여를 종료할까요?',x.nick+' 님의 기록과 연결을 지웁니다.','종료',()=>change('dismiss',{target:x.id},'종료했습니다.',rooms))))),hr())
}
function waitForHost(){
 close();$('nav').replaceChildren();aside.replaceChildren();$('#state').textContent='승인 대기'
 main.replaceChildren(title('초대받은 분인지 확인할게요'),p('아래 번호를 초대한 방장에게 직접 알려 주세요. 다른 분과 공유하지 마세요.'),h('div','report',small('내 확인번호'),h('strong','',S.code),p(niceDate(S.expires)+'까지 유효')),
 p('방장에게 승인받은 뒤 이 화면에서 계속하세요.'),bar(primary('승인 확인',async()=>{await call('state');if(S.pending)return toast('아직 확인 중입니다.');if(S.start){startPage();return toast('신청이 만료되거나 취소됐어요.')}go('me');birth()}),btn('신청 취소',async()=>{await call('exit');startPage()})))
}
function organizer(ticket){
 if(S.me&&!S.demo){go('me');return rooms()}
 if(S.pending)return waitForHost()
 if(S.practice){go('me');return toast('연습 방에서 나간 뒤 전용 실행기를 다시 열어 주세요.')}
 const [room,code]=ticket.split('.')
 close();$('nav').replaceChildren();aside.replaceChildren()
 main.replaceChildren(title('실전 테스트 방 개설'),p('방장 전용입니다. 이 주소는 2분 동안 한 번만 사용할 수 있습니다. 남에게 전달하지 마세요.'),
 form([tick('accept','만 19세 이상이며 모임 기록을 개설 후 최대 24시간 보관하는 데 동의합니다.',false,true)],'초대 전용 방 열기',async d=>{await call('redeem',{...d,room,ticket:code});go('me');rooms()}))
}
function startPage(ticket){
 close();tab='home';scope='모두';filter={};focusId='';$('nav').replaceChildren();aside.replaceChildren();$('#state').textContent='루오넬'
 if(ticket){
  const [room,code]=ticket.split('.')
  main.replaceChildren(title('같이 이야기할까요?'),p('초대받은 방은 개설 후 최대 24시간 열려요. 별칭과 소개는 직접 공개할 때만 다른 사람에게 보여요.'),
  note('실전 방에서는 초대한 방장에게 직접 번호를 알려 승인받아야 합니다. 연습 방은 가상 사례만 사용하세요. 참여를 거절하면 입장하지 않습니다.'),
  form([tick('accept','만 19세 이상이며 모임 참여와 방 종료 시까지의 기록 보관에 동의합니다.',false,true)],'초대 수락',async d=>{await call('enter',{...d,room,ticket:code});if(S.pending)return waitForHost();go('me');editMe()}),sub('돌아가기',init))
 }else main.replaceChildren(title('나를 알고, 함께 걷기'),p('내가 편한 대화에서 시작해 함께하고 싶은 사람을 찾아보세요.'),bar(primary('가상 체험 시작',async()=>{await call('demo');go('home')})))
}
async function install(){
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return toast('이미 앱으로 이용 중입니다.')
 if(installPrompt){const evt=installPrompt;installPrompt=null;await evt.prompt();return}
 modal('휴대폰에 설치',hd('아이폰 · 아이패드'),p('Safari에서 열고 공유 메뉴에서 ‘홈 화면에 추가’를 선택하세요. ‘웹 앱으로 열기’가 보이면 켜세요.'),hd('안드로이드'),p('Chrome 메뉴에서 ‘앱 설치’ 또는 ‘홈 화면에 추가’를 선택하세요.'),hd('컴퓨터'),p('Chrome이나 Edge 주소창에서 설치 아이콘을 누르세요.'),note('초대 수락 전에 설치하는 것을 권합니다. 앱과 브라우저는 참여 기록이 따로 관리될 수 있어요. 해설과 대화에는 인터넷이 필요합니다.'))
}
function help(){
 modal('루오넬',p('내 정보에서 소개와 개인 해설을 확인한 다음 홈에서 첫 질문을 골라 보세요. 두 사람에서 서로 선택하고 동의한 뒤 대화를 나눌 수 있어요.'),glossary(),hd('기록과 안전'),p('한 방은 최대 24시간 열려요. 실제 연락처와 주소, 민감한 내용은 적지 마세요. 불편하면 소개의 더 보기에서 숨기거나 신고하세요. 방장이 신고를 확인할 수 있습니다.'),p('공용 기기에서는 내 정보에서 방을 나가세요. 기기에 저장한 문서와 초대 주소는 직접 관리해 주세요.'),
 S.me&&opt('모임 관리',rooms),S.me&&opt('장면으로 체험하기',scenes),opt('서비스 살펴보기',products),opt('설치 방법',install),small('연출 영상 Mixkit · 서체 Pretendard'))
}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e})
window.addEventListener('appinstalled',()=>{installPrompt=null;toast('설치했어요.')})

// A tour opens the ordinary screen and marks the next real control.
function serviceGuide({open,home,show,live}){
 const root=document.querySelector('main'),dialog=document.querySelector('dialog'),panel=document.querySelector('#sheet')
 const lessons={
  score:['궁합 점수 보기','나와 상대가 서로 부족한 부분을 얼마나 채우는지 100점 만점으로 봐요.','홈 → 우리 궁합은 몇 점일까?','궁합을 볼 사람의 이름을 누르세요.','맨 위의 궁합 점수가 채움지수예요. 아래에서 점수의 뜻과 두 사람이 나눌 질문을 확인하세요.'],
  find:['나와 맞는 사람 찾기','처음 만날 사람을 고를 때 관심사와 생활 방식이 어떻게 맞는지 볼 수 있어요.','홈 → 나와 맞는 사람 찾기','추천 이유를 읽고 궁금한 사람의 이름을 누르세요.','두 사람의 공통점과 첫 질문을 확인하세요. 대화를 시작하기 전에 꺼낼 이야기예요.'],
  together:['둘이서 체험하기','친구와 각자의 휴대폰으로 같은 연습 방에 들어가 서로를 선택해 보는 기능이에요.','홈 → 둘이서 체험하기',live?'‘연습 방 만들기’를 누르면 확인 창이 열려요. 새 방을 만들면 이전 체험은 끝나요.':'한 화면으로 연습하려면 ‘함께 질문 고르기’를 누르세요. 각자의 휴대폰을 쓰려면 ‘두 기기로 체험하기’를 선택하세요.',live?'여기서 돌아가도 괜찮아요. 만들기에 동의하면 방장이 ‘한 명 초대하기’로 주소를 보냅니다. 두 사람이 소개를 공개하고 서로 선택한 뒤 동의하면 대화가 열려요.':'한 사람씩 질문에 답하고 이번 주에 지킬 약속 하나를 정해 보세요.'],
  club:['동네 모임 찾기','같은 관심사를 가진 사람과 만날 장소와 시간을 찾아요.','모임 → 모임 사진','참여하고 싶은 모임의 사진을 누르세요.','지역, 시간과 남은 자리를 확인하세요. 참여를 원할 때만 아래 참여 버튼을 누르세요.'],
  work:['재능으로 협업하기','필요한 도움을 줄 수 있는 사람의 공개 기술을 살펴봐요.',live?'게시판 → 재능':'모임 → 재능 교환',live?'함께 일해 보고 싶은 사람을 눌러 제안 화면을 여세요.':'기범의 영사기 정비처럼 필요한 기술을 찾고 ‘협업 제안 연습’을 누르세요.',live?'무엇을 함께하고 싶은지 적어 보세요. 보내기 전에 상대와 내용을 확인하세요.':'제안 버튼이 취소 버튼으로 바뀝니다. 실제로 상대에게 전송되지는 않아요.'],
  talk:['게시판에서 답하기','관심 있는 주제에 짧은 답글을 달며 대화를 시작해요.','게시판 → 답글','답하고 싶은 글 아래 답글 버튼을 누르세요.',live?'답글은 같은 방에 보입니다. 공개해도 괜찮은 내용인지 확인하고 등록하세요.':'답을 고르면 글 아래에 내 답이 보여요. 수정하거나 삭제할 수 있어요.'],
  me:['내 소개 만들기','편한 시간과 분위기를 골라 나를 소개할 문장을 준비해요.',live?'내 정보 → 소개 수정':'내 정보 → 편한 분위기',live?'소개 수정을 눌러 내용을 확인하세요.':'원하는 분위기를 눌러 보세요.','어떤 사람을 만나고 싶은지, 언제 만날 수 있는지 들어갔는지 확인하세요.']
 }
 let key='',step=0
 function button(label,fn,cls=''){
  const el=document.createElement('button');el.type='button';el.textContent=label;el.className=cls
  el.addEventListener('click',e=>{e.stopPropagation();fn()});return el
 }
 function clean(){
  document.querySelectorAll('.learn').forEach(el=>el.remove())
  document.querySelectorAll('.point').forEach(el=>el.classList.remove('point'))
 }
 function stop(){clean();key='';step=0}
 function list(){
  stop()
  open('사용법 따라 하기','원하는 일을 고르세요. 실제 화면에서 누를 버튼을 표시해 드려요.',Object.entries(lessons).map(([k,v])=>[v[0],v[2],()=>intro(k)]))
 }
 function intro(k){
  stop();const v=lessons[k];if(!v)return list()
  open(v[0],v[1],[[v[2],'화면에서 따라 하기',()=>{key=k;step=1;home(k);draw()}],['다른 사용법 보기','',list]])
 }
 function draw(){
  clean();if(!key)return
  const target=dialog.open?panel:root
  const [name,purpose,path,tip,done]=lessons[key]
  const hint=document.createElement('div');hint.className='learn';hint.setAttribute('role','status')
  const top=document.createElement('div'),title=document.createElement('b'),text=document.createElement('p')
  const controls=show(key,step,target).filter(Boolean)
  const single=step===1&&!['score','find','together'].includes(key)
  const finished=step===3
  title.textContent=(finished?'확인':'따라 하기')+' · '+name
  top.append(title,button('안내 닫기',stop,'quiet'));hint.append(top,text)
  text.textContent=finished?done:step===1&&!single?path+' 버튼을 누르세요.':controls.length?tip:'지금은 선택할 항목이 없어요. 아래 안내를 확인해 주세요.'
  if(!controls.length&&!finished&&key==='together')text.textContent='이미 참여한 방에서는 소개와 초대 상태를 확인하세요. 두 사람이 소개를 공개하고 서로 선택한 뒤 동의하면 대화가 열려요.'
  if(!finished)controls.forEach(c=>c.classList.add('point'))
  if(finished||!controls.length){
   const foot=document.createElement('div');foot.className='end';foot.append(button('다른 사용법 보기',list));hint.append(foot)
  }
  if(dialog.open)target.firstElementChild.after(hint);else target.prepend(hint)
  if(dialog.open)dialog.scrollTop=0;else window.scrollTo(0,0)
  const first=controls[0];if(first&&!finished)first.focus({preventScroll:true})
 }
 document.addEventListener('click',ev=>{
  if(!key||ev.target.closest('.learn'))return
  const b=ev.target.closest('button,a');if(!b)return
  if(!b.classList.contains('point')&&!(step===2&&key==='find'&&b.closest('.chips'))){stop();return}
  const lesson=key,was=step,old=b.parentElement
  const changed=b.closest('.chips')&&step===2&&lesson==='find'
  const advance=()=>{
   if(!key||key!==lesson||step!==was)return
   if(b.isConnected&&old===b.parentElement&&!dialog.open&&['work','me'].includes(lesson)===false)return
   step=changed?2:was===1&&['score','find','together'].includes(key)?2:3
   if(key==='score'&&step===3&&!panel.querySelector('.scorebox'))return stop()
   draw()
  }
  const monitor=new MutationObserver(()=>{if(!b.isConnected||dialog.open&&panel.querySelector('.learn')===null||!old.isConnected){monitor.disconnect();advance()}})
  monitor.observe(document.querySelector('body'),{subtree:true,childList:true})
  setTimeout(()=>monitor.disconnect(),7000)
 },true)
 dialog.addEventListener('close',()=>{if(!dialog.open&&panel.querySelector('.learn'))stop()})
 return {list,intro}
}


const menuItem=(symbol,name,info,fn)=>btn([icon(symbol),h('span','',b(name),info&&small(info)),icon('right')],fn,'answer menurow')
function chooser(){
 const users=S.users.filter(u=>u.ready&&S.me.ready&&(dummy()||u.connected))
 modal('우리 궁합은 몇 점일까?',p('궁합을 보고 싶은 사람을 한 명 고르세요. 점수와 그 이유를 바로 보여 드려요.'),
 users.length?users.map(x=>row(x,label(x),()=>pairReport(x))):note('아직 궁합을 볼 수 있는 상대가 없어요. 두 사람이 서로 선택하고 연결에 동의한 뒤, 각자 내 소개에서 해설 공유를 켜 주세요.',bar(btn('내 소개 설정',editMe),btn('서로 선택하기',()=>go('pair')))),
 btn('채움지수란?',()=>modal('채움지수란?',p(scoreMeaning),p('예를 들어 한쪽이 먼저 계획을 세우고 다른 쪽이 놓친 세부 사항을 챙겨 주는 모습처럼, 서로 보완하는 부분을 살펴보는 거예요.'),primary('상대 고르기',chooser)),'outline'))
}
const scoreMeaning='루오넬은 두 사람의 궁합 점수를 채움지수라고 불러요. 태어날 때의 다섯 기운 중 내게 부족한 것을 상대가, 상대에게 부족한 것을 내가 얼마나 채워 주는지 양쪽에서 살펴봐요.'
function scoreCard(r){
 const known=!r.unknown&&Number.isFinite(r.mutual)
 const whole=known?Math.round(r.mutual):null
 const display=known&&whole>0&&whole<100?whole:r.mutual
 return h('div','scorebox',b('두 사람의 궁합 · 채움지수'),h('strong','',known?'궁합 '+number(display)+'점 / 100점':'아직 점수를 낼 수 없어요'),known&&display!==r.mutual&&small('반올림 전 '+number(r.mutual)+'점'),p(known?scoreMeaning:'비교할 정보가 부족해요. 0점으로 계산된 건 아니에요.'),known&&h('p','limit',(r.mutual===0?'한쪽에서 채워지는 부분이 없다는 뜻이에요. ':'')+'호감의 크기나 만남의 성공 확률은 알 수 없어요.'))
}
const begin=()=>h('div','entry',
 btn([b([icon('search'),'나와 맞는 사람 찾기']),small('취향이 비슷한 사람')],()=>suggest(),'findStart'),
 btn([b([icon('club'),dummy()?'둘이서 체험하기':'모임 관리']),small(dummy()?'친구와 함께 시작':'내 방과 초대 확인')],rooms,'duoStart'))
const compatibility=()=>btn([icon('pair'),h('span','','우리 궁합은 몇 점일까?'),small('채움지수 보기'),icon('right')],chooser,'scorelink')
function menu(){
 if(!S.me)return help()
 modal('전체 메뉴',menuItem('play','사용법 따라 하기','실제 화면에서 한 단계씩',guide.list),
 hd('사람을 만나고 싶어요'),menuItem('search','나와 맞는 사람 찾기','관심사와 생활 방식 비교',()=>suggest()),
 menuItem('pair','우리 궁합은 몇 점일까?','상대를 골라 궁합 점수 보기',chooser),
 menuItem('club',dummy()?'둘이서 체험하기':'모임 관리','연습 방과 초대 확인',rooms),
 menuItem('heart','두 사람 · 선택과 대화','저장한 사람과 연결 상태 확인',()=>go('pair')),
 hd('함께하고 싶어요'),menuItem('club','동네 모임','모임 찾기와 참여',()=>go('club')),
 menuItem('talk','게시판','짧은 글과 답글',()=>{board='소식';go('talk')}),
 menuItem('plus','재능 교환','협업 제안과 받은 답변',()=>{board='재능';go('talk')}),
 hd('내 정보와 도움말'),menuItem('me','내 정보','내 소개, 해설, 공개 범위',()=>go('me')),
 opt('장면으로 체험하기',scenes),opt('서비스와 요금',products),opt('앱 설치',install),opt('이용 안내와 안전',help))
}
const guide=serviceGuide({live:true,open:(name,description,items)=>modal(name,p(description),items.map(([label,desc,fn],i)=>items.length===2&&i===0?btn([b(label),small(desc)],fn,'guideStart'):menuItem('right',label,desc,fn))),
 home:k=>{if(k==='work'||k==='talk')board=k==='work'?'재능':'소식';go(({me:'me',club:'club',talk:'talk',work:'talk'})[k]||'home')},
 show:(k,s,el)=>{
  if(s===3)return []
  if(s===2)return k==='together'?[...el.querySelectorAll('.bar .primary')].slice(0,1):[...el.querySelectorAll('button.row')]
  const sel={score:'.scorelink',find:'.findStart',together:'.duoStart',club:'.event',work:'button.row',me:'.line .outline',talk:'.replyBtn'}[k]
  return [...el.querySelectorAll(sel)]
 }})


$('#help').replaceChildren(icon('menu'),'전체 메뉴');$('#help').setAttribute('aria-label','전체 메뉴')
$('#install').onclick=run(install);$('#help').onclick=menu;$('#brand').onclick=run(()=>S.me?go('home'):init())
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
async function init(){
 const hash=location.hash.slice(1);history.replaceState(null,'',location.pathname)
 try{
  await call('state')
  if(S.pending)return waitForHost()
  if(/^organize=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(hash))return organizer(hash.slice(9))
  if(/^join=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(hash))return startPage(hash.slice(5))
  if(S.start)await call('demo')
  if(!S.me)throw Error('세션을 시작할 수 없어요.')
  tab=Object.hasOwn(tabNames,hash)?hash:'home'
  render()
  if((Object.hasOwn(nativeNames,hash)&&hash!=='room')||/^first-(lu|o)$/.test(hash))openNative(hash,null,true)
  if(hash==='guide')guide.list()
  if(hash==='score')chooser()
  if(hash==='suggest')await suggest()
  if(hash==='together')rooms()
 }catch(e){main.replaceChildren(title('잠시 멈췄어요'),p(e.message),btn('다시 열기',init))}
}
window.addEventListener('hashchange',()=>{if(!history.state?.view&&!history.state?.tab)void init()})
init()

function meet(x){
 const slots=['평일','주말'].filter(v=>[x,S.me].every(p=>p.time===v||p.time==='언제든'))
 const submit=d=>change('meet',{...target(x),...d},'',()=>meet(person(x.id)))
 modal('함께할 시간',p('나 · '+S.me.time+' / '+x.nick+' · '+x.time),x.date?
 box(note(x.date.slot+' · '+(x.date.ok?'서로 확인했어요.':x.date.by===S.me.id?'답을 기다려요.':'상대가 제안했어요.')),bar(!x.date.ok&&x.date.by!==S.me.id&&primary('시간 확인',()=>submit({})),btn('취소하기',()=>submit({cancel:true})))):
 slots.length?bar(slots.map(slot=>primary(slot+' 제안',()=>submit({slot})))):note('편한 시간대가 겹치지 않아요. 대화로 먼저 조율해 보세요.'),small('함께 가능한 시간대만 확인해요. 실제 예약은 진행하지 않습니다.'),btn('대화로 돌아가기',()=>chat(x)))
}
function scenes(){
 const stories=[
 ['두 자리',41862,'같은 극장에서 12년을 보낸 서와 윤. 마지막 상영이 끝나고 서는 남은 표 한 장이 늘 자기 몫이었다는 걸 알게 됩니다.','숫자로 읽지 못한 마음이 있었나요?',()=>go('pair'),'둘의 이야기 보기'],
 ['커피는 한 잔',100345,'영화표는 두 장인데 커피는 한 잔. 소담이 두 번째 컵을 들자 영화 모임 초대장이 보입니다.','영화를 본 뒤 한 장면만 나눈다면요?',()=>{const c=S.clubs.find(x=>x.name.includes('영화'));c?clubInfo(c):go('club')},'모임 둘러보기'],
 ['마지막 한 바퀴',40741,'문희는 극장이 닫히기 전 마지막 영사기 소리를 남기고 싶어요. 동네 정비사 기범이 손을 내밉니다.','누구에게 어떤 도움을 청하고 싶어요?',()=>{board='재능';go('talk')},'재능 찾기'],
 ['사진 밖의 사람',34408,'늘 사진을 찍어 주던 태경이 카메라 앞에 섭니다. 이번엔 자신을 직접 소개하려고 해요.','나를 한 줄로 소개한다면요?',editMe,'소개 만들어 보기']]
 function show(i){
  const [name,pic,text,q,fn,cta]=stories[i]
  modal(name,small('가상 이야기 · '+(i+1)+' / 4'),photo(pic,'banner'),p(text),note(q),bar(primary(cta,fn),btn('다음 이야기',()=>show((i+1)%4))))
 }
 show(0)
}

function products(){
 modal('서비스 살펴보기',note('지금은 무료 체험 기간이에요. 유료 과정은 준비 중이며 아래는 예상 요금입니다. 신청하거나 결제할 수 없어요.'),
 hd('혼자 시작할 때'),p('소개 한 줄, 관심사, 첫 대화 연습 · 무료'),p('개인 해설 · 1회 4,900원'),p('4주 동행 · 14,900원'),p('진행자와 소개 문장 다듬기 · 30분 39,000원'),
 hd('두 사람이 함께할 때'),p('채움 예시와 대화 질문 · 무료'),p('관계 해설 · 1회 9,900원'),p('함께하는 4주 · 24,000원'),p('진행자와 약속 한 장 만들기 · 60분 79,000원'),S.me&&btn('나부터 시작하기',()=>go('me')))
}
}
