'use strict'
if(location.hostname==='ryujean77.github.io')location.replace('https://v2s.luonel.com/')
else{
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog'),notice=$('#toast')
const h=(tag,cls,...children)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.append(...children.flat(Infinity).filter(x=>x!==undefined&&x!==null&&x!==false));return el}
const div=(...c)=>h('div','',c),bar=(...c)=>h('div','bar',c),row=(...c)=>h('div','row',c),b=t=>h('b','',t),p=t=>h('p','',t),small=t=>h('small','',t),hd=t=>h('h2','',t),sub=t=>h('h3','',t),note=(...x)=>h('div','note',x),card=(...x)=>h('div','card',x),panel=(...x)=>h('section','panel',x),pill=t=>h('span','pill',t),title=(...x)=>h('h1','',x),pic=(src,cls='')=>Object.assign(h('img',cls),{src,alt:''})
let timer,busy=false,page='self',session=null,back=null
function tell(t){(dialog.open?dialog:document.body).append(notice);notice.textContent=t;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='',4600)}
const run=fn=>async ev=>{try{await fn(ev)}catch(e){tell(e.message||'다시 시도해 주세요.')}}
function btn(t,fn,cls=''){const el=h('button',cls,t);el.type='button';el.onclick=run(fn);return el}
const primary=(t,f)=>btn(t,f,'primary'),flat=(t,f)=>btn(t,f,'flat')
function close(){if(dialog.open)dialog.close();document.body.append(notice)}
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
 const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json','x-luonel':'1'},body:JSON.stringify({op,...d}),cache:'no-store'})
 const out=await r.json().catch(()=>({error:'연결이 끊겼습니다. 다시 시도하세요.'}))
 if(out.error||!r.ok)throw Error(out.error||'요청을 확인하세요.')
 return out
}
function show(...c){unmount();unmount=()=>{};close();main.replaceChildren(...c.flat().filter(Boolean));window.scrollTo(0,0);main.focus({preventScroll:true})}
const pages={self:'나의 성향',duo:'두 사람',find:'100점 찾기',group:'여럿 비교',member:'페어 · QR'}
const tabs=()=>{$('nav').replaceChildren(...Object.entries(pages).map(([key,t])=>{const v=btn(t,()=>go(key),key===page?'on':'');if(key===page)v.setAttribute('aria-current','page');return v}))}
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
 return div(names?h('div','grid',name,gender):gender,team&&side,h('div','birth',cal,date,time))
}
function data(a){
 if(!/^\d{4}-\d\d-\d\d$/.test(a.date)||a.time&&!/^\d\d:\d\d$/.test(a.time))throw Error('생년월일 8자리, 시각 4자리로 입력하세요.')
 return {date:a.date,time:a.time,calendar:a.calendar}
}
const rangeHelp=()=>small('한국 출생 · 만 19세 이상 · 01:00–22:59. 시각을 비우면 12가지 대표 시각의 평균을 참고값으로 봅니다. 절기는 바뀌는 시각을 기준으로 계산합니다. 양력 2월 29일은 제외합니다.')
const garden=()=>h('div','garden',[['rose','orange'],['eucalyptus','lavender'],['geranium','frankincense']].map(items=>div(items.map(t=>pic('/'+t+'.webp')))))
const fmt=x=>x==null?'보류':(x===100?100:x>99.99?99.99:x>0&&x<.01?.01:+x.toFixed(2))+'점'
const whole=x=>x==null?'보류':x<100&&x>99||x>0&&x<1?fmt(x):Math.round(x)+'점'
const stat=(label,value,detail)=>h('div','stat',small(label),h('div','score',value),small(detail))
const intro=(t,desc)=>div(title(t),p(desc))
function go(key){
 if(key==='party')return party()
 page=key;tabs()
 if(key==='self'||key==='duo')return direct(key==='duo')
 if(key==='find')return finder()
 if(key==='group')return group()
 return members()
}
// A personal input is independent of saved reports and party participation.
const selfKey='luonel.self.1'
function loadSelf(){
 const raw=localStorage.getItem(selfKey)
 if(!raw)return null
 const v=JSON.parse(raw)
 if(!v||typeof v.date!=='string'||typeof v.time!=='string'||!['양력','음력','윤달'].includes(v.calendar)||!['','남성','여성','기타'].includes(v.sex))throw Error('저장된 정보를 확인해 주세요.')
 return {...empty(),...data(v),sex:v.sex}
}
function selfTools(){
 let stored
 try{stored=localStorage.getItem(selfKey)!==null}catch{return small('이 브라우저는 저장을 허용하지 않아요. 입력과 분석은 계속할 수 있어요.')}
 const load=()=>{
  const v=loadSelf()
  if(!v)throw Error('저장된 내 정보가 없어요.')
  Object.assign(mine,v)
  go(page)
  tell('내 정보를 불러왔어요. 내용을 확인해 주세요.')
 }
 const remove=()=>ask('저장한 내 정보를 지울까요?','이 브라우저의 내 정보와 현재 내 입력란을 비워요. 저장함의 결과와 모임 기록은 별도로 관리해요.',()=>{
  localStorage.removeItem(selfKey)
  mine=empty()
  go(page)
  tell('저장한 내 정보를 지웠어요.')
 })
 const save=()=>{
  const v={...data(mine),sex:mine.sex||''}
  modal(stored?'내 정보 바꾸기':'내 정보 저장',p('생년월일, 달력 종류, 입력한 시각과 성별만 이 브라우저에 저장해요. 같은 브라우저를 쓰는 사람도 불러올 수 있으니 개인 기기에서만 사용하세요.'),
   form([tick('agree',stored?'기존 내 정보를 이 내용으로 바꿀게요.':'이 기기에 내 정보를 저장할게요.',true)],'확인하고 저장',async()=>{
    await api('direct',{people:[data(v)]})
    try{localStorage.setItem(selfKey,JSON.stringify(v))}catch{throw Error('저장 공간과 브라우저 설정을 확인해 주세요.')}
    go('self')
    tell('내 정보를 저장했어요. 다음에는 내 정보 불러오기를 누르세요.')
   }))
 }
 return bar(page==='self'&&btn(stored?'내 정보 수정 저장':'내 정보 저장',save),stored&&btn('내 정보 불러오기',load),stored&&flat('내 정보 삭제',remove))
}
function fourTypes(r){
 const list=r.constitution
 if(!list?.length)return note(b('사상체질'),p('이전에 저장한 결과예요. 나의 성향에서 생년월일을 다시 입력하면 네 유형의 비중도 볼 수 있어요.'))
 const top=list.filter(x=>x.share.toFixed(1)===list[0].share.toFixed(1))
 return panel(hd('사상체질'),sub(top.map(x=>x.name+'인').join(' · ')+(top.length>1?'의 비중이 같아요':'의 비중이 가장 커요')),
  list.map(x=>h('div','line',b(x.name+'인'),small(x.share.toFixed(1)+'%'))),
  small('생년월일로 풀이한 네 유형의 상대적인 비중이에요. 한의학적 체질 진단이나 건강 판단에 사용할 수 없어요.'))
}
function direct(two){
 const people=two?[mine,other]:[mine]
 const head=two?intro('우리 둘의 궁합','서로 채워 주는 부분과 닮은 점을 살펴보세요. 성별은 표시용이며 궁합 점수는 생년월일시로 계산해요.'):div(title('나는 어떤',h('br'),h('em','','사람일까?')),p('내가 편한 대화 방식과 약속을 잡는 습관을 알아보세요. 사상체질과 MBTI, 에니어그램도 함께 볼 수 있어요.'))
 const formEl=form([two?h('div','two',people.map((a,i)=>card(sub(i?'상대방':'나'),birth(a,'p'+i)))):birth(mine,'',false),rangeHelp()],two?'두 사람 궁합 보기':'내 성향 확인하기',()=>compare(people,()=>direct(two)))
 const content=div(head,formEl,selfTools(),bar(btn('가상 예시로 보기',()=>compare(two?[sample(13),sample(26)]:[sample(13)],()=>direct(two))),flat(two?'회원 동의로 보기 →':'두 사람 궁합 →',()=>go(two?'member':'duo'))),small('직접 입력한 정보는 자동 저장하지 않아요. 저장을 선택하면 이 브라우저에만 남습니다. 다른 분의 정보는 허락받은 범위에서만 사용하세요.'))
 show(two?content:h('div','landing',content,garden()))
}
async function compare(people,prev){
 const {report}=await api('direct',{people:people.map(data)})
 result(report,people.map((x,i)=>sexLabel(x,i?'상대':'나')),prev,true)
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
function readShelf(){
 try{const a=JSON.parse(localStorage.getItem(shelfKey)||'[]');if(Array.isArray(a))return a}catch{}
 throw Error('저장함을 열 수 없어요. 이 브라우저의 사이트 데이터 설정을 확인하세요.')
}
function writeShelf(a){
 try{if(a.length)localStorage.setItem(shelfKey,JSON.stringify(a));else localStorage.removeItem(shelfKey)}
 catch{throw Error('저장하지 못했어요. 브라우저의 저장 공간과 사이트 데이터 설정을 확인하세요.')}
}
function saveBtn(label,item){
 const withBirth=item.kind!=='report'
 return btn('결과 저장',()=>{
  const title=field('title','저장할 이름',label.slice(0,60),{required:true,maxLength:60})
  modal('이 기기에 저장',form([title,
   p(withBirth?(item.kind==='group'?'상세 해설을 다시 보려면 참가자의 이름, 성별, 생년월일시와 순위를 함께 저장합니다. 모두에게 저장 허락을 받았을 때만 이용하세요.':'검색을 이어 볼 수 있도록 내 생년월일시, 검색 조건과 이 페이지의 결과를 함께 저장합니다.'):'표시된 이름과 성별, 점수와 해설을 저장해요. 입력한 생년월일시는 저장하지 않아요.'),
   small('이 브라우저를 쓰는 사람은 누구나 열어 볼 수 있어요. 기기 간 동기화는 되지 않으며 사이트 데이터를 지우면 사라집니다.'),
   withBirth&&tick('agree','위 정보를 이 브라우저에 저장하는 데 동의합니다.',true)],'저장하기',d=>{
    writeShelf([{...item,id:crypto.randomUUID(),label:d.title.trim()||label,when:Date.now()},...readShelf()])
    close();tell('저장했어요. 화면 위 저장함에서 다시 볼 수 있어요.')
   }))
 })
}
function saved(){
 const list=readShelf()
 function open(x){
  if(x.kind==='group')return ranks(x.scores,x.list,saved,(a,b,prev)=>compare([a,b],prev),x.pick,x.limit,true)
  if(x.kind==='find')return findNow(x)
  result(x.report,x.names,saved,'saved')
 }
 const remove=x=>ask('이 결과를 삭제할까요?',x.label+' · 삭제하면 되돌릴 수 없어요.',()=>{writeShelf(readShelf().filter(v=>v.id!==x.id));saved()})
 show(h('div','compact',bar(btn('← 서비스로',()=>go(page)),list.length>0&&flat('전체 삭제',()=>ask('저장한 결과를 모두 지울까요?','이 기기의 저장함을 비웁니다. 되돌릴 수 없어요.',()=>{writeShelf([]);saved()}))),
 intro('저장함','이 브라우저에 직접 저장한 결과만 보여요. QR 모임 기록은 모임에서 관리하세요.'),
 list.length?list.map(x=>panel(sub(x.label),small((x.kind==='group'?'여럿 비교':x.kind==='find'?'생일 찾기':x.names.length===2?'두 사람':'나의 성향')+' · '+new Date(x.when).toLocaleString('ko-KR')),bar(primary('다시 보기',()=>open(x)),flat('삭제',()=>remove(x))))):note('저장한 결과가 없어요. 직접 입력한 결과 화면에서 ‘결과 저장’을 눌러 보세요.')))
}
const reportTools=(r,names,prev,save)=>bar(btn(save==='saved'?'← 저장함':'← 돌아가기',prev),save===true&&saveBtn(names.length===2?names.join(' × '):names[0]+'의 성향',{kind:'report',names,report:r}),flat('인쇄 · PDF',()=>window.print()))
function solarNote(r,names){
 const tags=[r.solar].flat().map((k,i)=>k&&({before:'절기가 바뀌기 전',after:'절기가 바뀐 뒤',both:'시각을 몰라 절기가 바뀌기 전과 후 모두'})[k]?names[i]+' · '+({before:'절기가 바뀌기 전',after:'절기가 바뀐 뒤',both:'시각을 몰라 절기가 바뀌기 전과 후 모두'})[k]:null).filter(Boolean)
 return tags.length?small('절기 적용 기준 (한국 표준시) · '+tags.join(' / ')):null
}
$('#guide').before(Object.assign(btn('파티',party),{id:'partyBtn'}))
$('#guide').before(Object.assign(btn('저장함',saved),{id:'shelf'}))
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
 return h('section','types',hd('두 가지로 보는 내 성향'),small('생년월일로 풀이한 참고용 유형이에요. 정식 설문 결과와 다를 수 있어요.'),
 h('div','typetiles',div(small('MBTI'),sub(type),small(letters)),div(small('에니어그램'),sub(en),small(text))),
 top&&list[2].style==='middle'&&small('2순위인 '+(ordered[1].i+1)+'번과 차이가 작아요.'),mb,enne)
}
function everyday(r,a,prev,save){
 const list=r.traits
 const selectSide=i=>{const t=list[i];if(t.style==='hold')return -1
  if(t.items.length===2&&(!t.focus?.length||t.focus[0]==='양쪽이 비슷함'))return 2
  const v=t.items.map(x=>x.a),top=Math.max(...v)
  return v.filter(x=>x===top).length===1?v.indexOf(top):-1}
 const say=i=>{const k=selectSide(i);return easy[i][k]||'상황에 따라 두 모습이 모두 나타날 수 있어요'}
 const story=i=>{const q=scenes[i],k=selectSide(i);return h('section','example',small(q[0]),sub(say(i)),p(q[k+1]&&k>=0?q[k+1]:q[3]))}
 const text=field('find','궁금한 단어로 찾아보세요','',{type:'search',placeholder:'예시 · 친구, 말투, 결정, 여행'})
 const stack=div()
 function fill(term){
  const cards=list.flatMap((t,i)=>{
   const rows=t.items.map((x,j)=>({...x,simple:easy[i][j]}))
   if(![t.name,scenes[i]?.join(' ')||'',...rows.map(x=>x.simple+x.label)].join(' ').includes(term))return []
   const title=({0:'배우는 습관',1:'공부할 때',2:'내가 중요하게 여기는 것',3:'마음이 움직일 때',4:'생각과 행동',28:'조언을 건넬 때'})[i]||t.name
   return [h('details','',h('summary','',title,h('span','',say(i))),...rows.map(x=>div(h('div','line',b(x.simple),small(x.a==null?'보류':Number(x.a.toFixed(1))+'%')),small('성향 이름 · '+x.label))))]
  })
  stack.replaceChildren(...(cards.length?cards:[p('다른 단어로 찾아보세요.')]))
 }
 fill('');input(text).oninput=e=>fill(e.target.value.trim())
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
 const headline=h('section','portrait',small(person),hd(mainLine[0]),p(mainLine[1]),h('div','speech',small('내 마음을 전하는 한마디'),b('“'+mainLine[2]+'”')))
 const explain=first===undefined?null:h('details','why',h('summary','','이 해석이 나온 이유'),p('아래 여섯 가지 상황 중 두 모습의 차이가 가장 크게 나온 주제예요.'),list[first].items.map((x,j)=>h('div','line',b(easy[first][j]),small(Number(x.a.toFixed(1))+'%'))),small('비율은 이 주제 안에서 두 모습의 비중을 뜻해요. 실제 행동을 측정한 수치는 아니에요.'))
 const visible=order.filter(i=>i!==first).slice(0,3)
 const focus=h('details','more',h('summary','','다른 상황 3개 더 보기'),order.filter(i=>!visible.includes(i)).map(story))
 const detailed=h('details','more',h('summary','','91가지 성향 자세히 보기'),p('비슷한 주제를 다른 각도에서 살펴본 항목도 있어요. 숫자는 같은 주제 안에서 각 모습이 차지하는 비중이에요. 예를 들어 60%와 40%라면 앞의 모습에 조금 더 가깝다고 읽어요.'),text,stack)
 const energy=h('details','more',h('summary','','내 다섯 기운 보기'),p('나무, 불, 흙, 쇠, 물을 내 기준선과 비교한 값이에요. 어느 쪽이든 좋고 나쁨을 뜻하지 않아요.'),bar(['나무','불','흙','쇠','물'].map((x,i)=>pill(x+' · '+(r.signs[i]>0?'강함':r.signs[i]<0?'약함':'기준')))))
 show(h('div','compact personal',reportTools(r,[a],prev,save),headline,explain,
 r.unknown&&note('출생 시각이 없어 12가지 대표 시각의 평균으로 봤어요.'),solarNote(r,[a]),
 fourTypes(r),typeProfile(list),hd('일상에서 어떤 모습일까요?'),visible.map(story),focus,detailed,energy,small('생일에 따른 전통 해석을 일상에 빗댄 참고 자료예요. 심리 검사를 대신할 수 없어요.'),bar(primary('두 사람 궁합 보기',()=>go('duo')),btn(save==='saved'?'저장함으로':save?'다시 입력':'돌아가기',prev))))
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
 const [verbs,left,right,alike,different]=sharedScenes[i]
 const side=k=>t.focus?.[k]==='양쪽이 비슷함'?2:t.items[0][k?'b':'a']>50?0:1
 const l=side(0),r=side(1)
 const line=!t.focus?.length?'한 가지 방식으로 정하기 어려운 주제예요.':l===r?(l===2?'두 분 다 상황에 따라 다르게 행동하는 편이에요.':l===0?left:right):
 (a.startsWith('나 (')||a==='나'?'나는':a.split(' (')[0]+' 님은')+' '+verbs[l]+' 싶고, '+(bn.startsWith('상대')?'상대는':bn.split(' (')[0]+' 님은')+' '+verbs[r]+' 싶어 할 수 있어요.'
 return h('section','example',small(scenes[i][0]),sub(line),p(l===r?alike:different))
}
function result(r,names,prev,save=false){
 const [a,bn]=names,two=!!bn
 if(!two)return everyday(r,a,prev,save)
 const parts=r.traits
 const lines=h('div','list')
 function fill(q){
  const filtered=parts.filter(t=>(t.name+' '+t.items.map(i=>i.label).join(' ')).includes(q))
  lines.replaceChildren(...filtered.map(t=>h('details','',h('summary','',t.name,h('span','',t.focus?.join(' / ')||'한쪽으로 치우치지 않음')),p(t.advice),
   t.items.map(x=>div(h('div','line',b(x.label),b(two?'일치 '+fmt(x.score):fmt(x.a))),two&&small(a+' '+fmt(x.a)+' · '+bn+' '+fmt(x.b)),p(x.advice))))))
  if(!filtered.length)lines.append(p('다른 단어를 입력해 보세요.'))
 }
 fill('')
 const search=field('filter','91가지 성향 검색','',{type:'search',placeholder:'예시 · 대화, 의견, 계획'})
 input(search).oninput=e=>fill(e.target.value.trim())
 const chart=two?div(h('div','stats',stat('궁합 · 채움지수',whole(r.mutual),'세부 점수 '+fmt(r.mutual)),stat('성향 매칭',whole(r.similar),'91개 항목의 분포 비교')),
 panel(hd('서로에게 주는 것'),p(bn+' → '+a+'  '+fmt(r.receive)+(r.toward?.length?'  ·  '+r.toward.join(' · '):'')),p(a+' → '+bn+'  '+fmt(r.give)+(r.away?.length?'  ·  '+r.away.join(' · '):'')),small('한 사람에게 넉넉한 기운이 다른 사람에게 부족한 부분을 채우는 정도를 양쪽에서 봅니다.')),
 panel(hd(r.title),p(r.story),note(r.question),h('details','',h('summary','','인력과 척력 자세히 보기'),p('이끌림 · '+(r.draw.join(' · ')||'해당 없음')),p('마찰 · '+(r.friction.join(' · ')||'해당 없음')),r.pull&&small(a+' / '+bn+' 순서로 인력 '+r.pull.join(' / ')+', 척력 '+r.push.join(' / ')+'. 강도 단위이며 백분율이 아닙니다.')))):
 panel(hd('다섯 기운의 균형'),p('나무 · 불 · 흙 · 쇠 · 물을 내 기준선과 비교했어요.'),bar(['목','화','토','금','수'].map((x,i)=>pill(x+' · '+(r.signs[i]>0?'강함':r.signs[i]<0?'약함':'기준')))))
 show(h('div','block',reportTools(r,names,prev,save),solarNote(r,names),h('div','intro',title(two?a+' × '+bn:a+'의 성향')),
 r.unknown&&note('시각 미상 · 가능한 대표 시각을 같은 비중으로 계산한 참고 결과입니다.'+(r.range?' 채움 범위 '+r.range.map(fmt).join(' ~ '):'')),
 chart,hd('우리 둘은 이럴 때 어때요?'),
 [5,8,14].map(i=>togetherStory(parts[i],i,a,bn)),h('details','more',h('summary','','다른 상황 3개 더 보기'),[28,30,32].map(i=>togetherStory(parts[i],i,a,bn))),
 hd('36개 주제 · 91가지 성향'),p(two?'각 성향의 주제 내 비중이 가까울수록 일치 점수가 높습니다. 성향 매칭은 주제별로 겹치는 부분을 평균한 별도 참고값입니다.':'각 점수는 한 주제 안에서 차지하는 상대적인 비중입니다. 잘하고 못하는 정도를 뜻하지 않습니다.'),search,lines,note('전통 해석을 응용한 대화 자료입니다. 실제 호감, 관계의 성공 확률이나 심리 진단으로 해석하지 마세요.'),bar(primary('돌아가기',prev),btn('처음으로',()=>go('self')))))
}

const directions=['서로 채움','내가 받는 채움','상대가 받는 채움']
let query={direction:0,score:100,from:1940,to:2007,band:false,skip:0}
function finder(){
 show(h('div','compact',intro('나와 100점인 생일 찾기','내 출생 시각을 기준으로 원하는 방향과 점수를 고르세요.'),
 selfTools(),form([birth(mine,'',false),small('이 검색은 내 출생 시각이 필요합니다.'),h('div','cols',select('direction','방향',directions.map((v,i)=>[i,v]),query.direction),select('score','목표 점수',[100,90,80],query.score)),tick('band','90점과 80점은 해당 점수대까지 포함',false,query.band),
 h('div','cols',field('from','상대 출생 연도부터',query.from,{type:'number',min:1940,max:2007,required:true}),field('to','출생 연도까지',query.to,{type:'number',min:1940,max:2007,required:true}))],'생년월일시 찾기',d=>{query={direction:+d.direction,score:+d.score,from:+d.from,to:+d.to,band:d.band,skip:0};return findNow()}),p('1940년 1월 1일부터 2007년 12월 30일까지 계산 가능한 양력 날짜와 하루 12개 대표 시각을 검색합니다. 특정인의 출생 기록이 아닙니다.')))
}
async function findNow(entry=null){
 const person=entry?.person||mine,opts=entry?.opts||query
 if(!person.time)throw Error('내가 태어난 시각을 입력해 주세요.')
 const r=entry?.found||await api('find',{people:[data(person)],query:opts})
 const value=x=>[x.mutual,x.receive,x.give][opts.direction]
 const cardRow=x=>btn([div(b(x.date+'  '+x.time),small('서로 '+fmt(x.mutual)+' · 나 '+fmt(x.receive)+' · 상대 '+fmt(x.give))),h('strong','',fmt(value(x))+' ›')],()=>compare([person,{...x,calendar:'양력',name:'가상 상대'}],()=>findNow(entry)))
 const s=opts.skip
 show(h('div','block',bar(entry?btn('← 저장함',saved):btn('← 조건 변경',finder),!entry&&saveBtn(directions[opts.direction]+' '+opts.score+'점 찾기',{kind:'find',found:r,opts,person:data(person)})),intro(directions[opts.direction]+' '+opts.score+(opts.band&&opts.score<100?'점대':'점'),r.checked.toLocaleString()+'가지 중 '+r.count.toLocaleString()+'가지 일치 · 양력 대표 시각'),
 note('출생 조건을 누르면 두 사람의 상세 해설을 봅니다. 실제 회원 여부는 동의한 모임 참여자를 대상으로만 확인합니다.'),
 h('div','list',r.count?r.result.map(cardRow):div(p('일치하는 조건이 없어요. 아래는 범위 내 최고점입니다.'),r.best&&cardRow(r.best))),
 bar(!entry&&s>0&&btn('이전',()=>{opts.skip-=12;return findNow()}),!entry&&s+12<r.count&&primary('다음 12개',()=>{opts.skip+=12;return findNow()}),entry?btn('이 조건으로 다시 검색',()=>{mine={...empty(),...person};query={...opts};return findNow()}):btn('회원 일치 확인',()=>existCheck(opts)))))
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
 show(h('div','block',intro('여럿의 궁합 순위','모두 비교하거나 그룹을 나눌 수 있어요. 결과에서 참가자별 순위도 볼 수 있어요.'),
 form([h('div','cols',count,mode),bar([4,10,20,40].map(n=>btn(n+'명',()=>{input(count).value=n;input(count).dispatchEvent(new Event('input'))}))),combinationHelp(count,mode)],'직접 입력하기',d=>{size=+d.size;genderMatch=d.mode==='sex';split=d.mode==='ab';roster=Array.from({length:size},(_,i)=>roster[i]||{...empty(),team:i<size/2?'A':'B'});entries()}),
 bar(btn('가상 10명 체험',()=>{size=10;split=input(mode).value==='ab';genderMatch=input(mode).value==='sex';roster=Array.from({length:10},(_,i)=>({...sample(i),sex:genderMatch?(i<5?'남성':'여성'):'',team:i<5?'A':'B'}));entries()}),btn('QR로 정보 받기',()=>go('member')))))
}
function entries(){
 const sheet=Object.assign(h('textarea'),{rows:4,placeholder:'별칭,1994-05-12,08:20,A,양력'})
 show(div(bar(btn('← 인원 설정',group)),hd(size+'명 · '+(genderMatch?'남녀 간 비교':split?'그룹 간 비교':'전체 비교')),p('시각을 모르면 비워 두세요. 이름은 결과와 직접 저장한 순위에 표시돼요.'),rangeHelp(),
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
  let place=1
  results.replaceChildren(...rows.slice(0,limit).map(({i,j,mutual,similar,range},n)=>{
   if(j==null)return note(label(i)+' · 비교 가능한 상대가 없어요.')
   if(n&&mutual!==rows[n-1].mutual)place=n+1
   const pos=mutual==null?'미산출':(best?1:place)+'위'
   return btn([div(b(best?label(i)+' → '+label(j):all?pos+'  '+label(i)+' × '+label(j):pos+'  '+label(j)),small((best?'1위 · ':'')+'성향 '+fmt(similar)+(range?' · 시각 미상 참고 범위 '+range.map(fmt).join('~'):''))),h('strong','',fmt(mutual)+' ›')],()=>open(list[i],list[j],again))
  }))
  if(!rows.length)results.append(note('비교할 상대가 아직 없어요.'))
  if(limit<rows.length)results.append(btn('30개 더 보기',()=>{limit+=30;paint()}))
 }
 input(choose).onchange=e=>{pick=e.target.value;limit=30;paint()}
 paint();show(h('div','block',tools,intro('궁합 순위',list.length+'명 · '+scores.length+'쌍을 비교했어요. 이름을 선택하면 그 사람과 잘 맞는 상대를 1위부터 볼 수 있어요.'),open!==paired&&prizeBar(scores,list),choose,status,small('점수를 누르면 두 사람의 해설을 볼 수 있어요. 같은 상대가 여러 사람의 1위가 될 수 있어요. 시각이 없으면 대표 시각의 평균을 사용해요.'),results))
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
 ['루오넬 페어 매칭 파티','나를 소개하고 서로를 알아보는 시간','진행자용 가이드와 10가지 대화 프로그램','화상 모임에서는 이 발표 화면만 공유하세요. 개인 화면 공유는 끄세요.','큰 화면에는 이 발표 자료만 띄우고 참가자 명단은 진행자 기기로 확인하세요.','프로그램은 모두 선택입니다. 불편한 질문은 언제든 건너뛸 수 있다고 먼저 말하세요.'],
 ['오늘은 무엇을 해 볼까요?','추천 순서 · 40분','입장과 동의 5분, 오늘의 한 문장 4분, 쉬는 날의 선택 5분, 비 오는 토요일 7분, 두 번의 첫 대화 8분, 감사 카드 4분, 마무리 7분','상호 동의 모임을 열고 소회의실 이동을 준비하세요.','마주 보는 두 줄과 자유롭게 쉴 자리를 마련하세요.','시상 중심 행사라면 관리자 모임을 이용하고 감사 카드 대신 행운 추첨을 진행하세요.'],
 ['모임을 만들고 초대해요','페어 · QR에서 제목과 정원, 비교 방식을 정해요.','2~40명이 가입 없이 참여해요. 사진과 연락처는 선택입니다. 만 19세 이상만 참여해요.','모임 링크 복사를 눌러 초대한 사람에게만 전하세요.','모임 QR을 참가자에게만 보여 주세요. 휴대폰 카메라로 스캔하면 열려요.','초대 주소는 공개 게시하지 마세요. 접수 중단을 누르면 기존 링크가 만료됩니다.'],
 ['누가 어떤 결과를 볼까요?','모임을 만들기 전에 공개 범위를 고르세요.','관리자 전용은 전체 순위와 추첨, 시상에 적합해요. 상위 1명 또는 3명 방식은 각자 자기 결과만 봐요.','상호 동의 방식에서는 요청과 수락 후에 두 사람의 해설을 봐요.','선물을 주고받으려면 상호 동의 방식으로 만드세요.','관리자 모임에서 참가자에게 전체 명단을 보여 주지 마세요. 서로 다른 모임 방식은 동시에 쓸 수 없습니다.'],
 ['내 성향부터 살펴봐요','나의 성향에서 생년월일 8자리와 태어난 시각을 입력해요.','양력·음력·윤달을 구분해요. 시각을 모르면 12개 대표 시각의 평균을 참고해요. QR 참가자는 내 성향 보기를 누르세요.','개인 결과에서 나와 닮은 문장 한 줄만 골라요.','내 결과는 내 휴대폰에서만 열고 원하는 만큼만 소개해요.','한국 출생 기준, 01:00~22:59를 지원합니다. 양력 2월 29일은 제외됩니다.'],
 ['내 해석을 읽는 방법','첫 문장을 읽고 내 경험과 비교해 보세요.','이 해석이 나온 이유를 누르면 두 모습의 비중을 볼 수 있어요. MBTI 네 기준과 에니어그램 아홉 유형도 펼쳐 보세요.','내가 느끼는 모습과 다른 부분이 있으면 한 가지 적어 보세요.','같은 유형도 다르게 행동한 순간을 옆 사람과 나눠요.','출생 정보를 이용한 해석입니다. 정식 성격 검사나 관계의 성공 확률로 소개하지 마세요.'],
 ['두 사람의 점수는 어떻게 볼까요?','채움은 서로 보완하는 정도, 성향은 닮은 정도예요.','예를 들어 가상 인물 도윤과 서연의 채움은 71.85점, 성향은 63.19점입니다. 방향별로 내가 받는 부분과 주는 부분도 봅니다.','서로 동의한 두 사람이 각자 화면에서 해설을 읽으세요.','약속과 대화에서 서로 조율하고 싶은 부분 한 가지만 골라요.','점수를 발표하거나 상대의 출생 정보를 대신 공개하지 마세요. 성별로 점수를 가감하지 않습니다.'],
 ['나와 맞는 생일을 찾아요','100점 찾기에서 내 출생 시각과 원하는 연도 범위를 입력해요.','서로, 내가 받는 채움, 상대가 받는 채움 중 하나를 골라 100점, 90점, 80점을 찾아요. 일치하는 생일이 없으면 최고점을 따로 보여 줍니다.','검색 결과는 가상의 생일과 대표 시각이에요. 실제 회원 명단과 구분하세요.','모임 참여자 일치 확인은 같은 모임에서 동의한 분이 있는지만 알려 줘요.','회원 일치 확인에는 모임에 제출한 내 출생 정보가 사용됩니다. 검색 결과로 다른 사람을 특정하지 마세요.'],
 ['여럿이 만나면 누구와 비교할까요?','10명이 전부 비교하면 45쌍, 다섯 명씩 두 그룹이면 25쌍이에요.','모든 조합은 한 쌍을 한 번만 세요. A와 B는 다른 그룹하고만 비교해요. 남녀 간 조합도 고를 수 있어요.','여럿 비교에서 가상 10명으로 순위 보기를 먼저 연습하세요.','참가자별 1위를 모아 보거나 이름을 골라 개인별 순위를 봐요.','같은 상대가 여러 명의 1위일 수 있어요. 대화 상대 배정은 서로의 의사를 확인하세요.'],
 ['감사 카드와 포인트','상호 동의 모임에서 연결된 두 사람이 모두 선물을 허용하면 열려요.','시작할 때 각자 30P를 받아요. 카드만 보내거나 5·10·20P를 담아 상대 한 명에게 한 번 선물할 수 있어요.','받은 분은 페어 · QR에서 새로고침을 눌러요.','내 정보 공개 설정에서 언제든 선물을 끌 수 있어요.','모임 전용 무료 포인트입니다. 실제 상품이나 현금으로 바꿀 수 없고 모임 종료 시 사라집니다.']
]
const closingSlide=['마음에 남은 한마디','오늘 대화에서 기억에 남은 말이 있나요?','직접 입력한 결과는 결과 저장을 누르면 같은 브라우저의 저장함에서 다시 열거나 삭제할 수 있어요. QR 모임은 최대 24시간 유지됩니다.','개인 채팅으로 감사 인사를 전하고 원할 때만 연결을 이어 가세요.','상대에게 먼저 물어본 뒤에만 연락처를 나누세요.','동의 철회 · 나가기를 안내하고 행사를 마칠 때 진행자가 모임 종료를 눌러 주세요.']
let venue='offline',unmount=()=>{}
function party(){
 page='party';tabs()
 const online=venue==='online'
 const view=h('div','party',intro('매칭 파티','두 사람이 처음 만난 순간부터 마무리까지, 오늘 모임에 어울리는 활동을 골라 보세요.'),
 bar(primary('PT 가이드 보기',()=>present(0)),btn('QR 모임 열기',()=>go('member')),btn('여럿 비교 시작',()=>go('group'))),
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
function present(at){
 const deck=[...introSlides,...programs,closingSlide]
 const stage=h('section','stage')
 show(stage)
 let interval,until=0,left=0,started=false
 const cleanup=()=>{clearInterval(interval);window.removeEventListener('keydown',onKey);if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{})}
 unmount=cleanup
 function full(){if(document.fullscreenElement)return document.exitFullscreen();if(stage.requestFullscreen)return stage.requestFullscreen();tell('이 기기에서는 가로 화면으로 돌려 보세요.')}
 function key(i){at=Math.min(deck.length-1,Math.max(0,i));draw()}
 function onKey(e){
  if(dialog.open||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.target.matches('button,select')&&[' ','Enter','ArrowDown','ArrowUp'].includes(e.key))return
  if(e.target.matches('select'))return
  const f={ArrowRight:()=>key(at+1),' ':()=>key(at+1),ArrowLeft:()=>key(at-1),Escape:party,f:full,s:()=>modal('진행자 메모',p(deck[at][6]),btn('확인',close))}[e.key]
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
  function render(){clock.textContent=(started?'일시정지 ':left===0?'다시 시작 ':left===min*60?'시작 ':'계속 ')+String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0')}
  function tickClock(){left=Math.max(0,Math.ceil((until-Date.now())/1000));if(left===0){clearInterval(interval);started=false}render()}
  function toggle(){if(started){tickClock();clearInterval(interval);started=false;render();return}if(!left)left=min*60;until=Date.now()+left*1000;started=true;render();interval=setInterval(tickClock,300)}
  reset()
  const detail=p(online?on:off),mode=btn(online?'온라인':'오프라인',()=>{venue=venue==='online'?'offline':'online';mode.textContent=venue==='online'?'온라인':'오프라인';detail.textContent=venue==='online'?on:off})
  const controls=h('div','deckhead',choose,mode,btn('전체 화면',full),btn('나가기',party))
  const art=pic('./'+['rose','orange','eucalyptus','geranium','lavender','frankincense'][at%6]+'.webp','art')
  const content=h('article','slide'+(at===0?' cover':at===deck.length-1?' closing':min&&at%2?' reverse':at===8||at===6?' metric':''),div(title(name),sub(q),p(desc),detail),at===8||at===6?h('div','figures',at===8?[sub('10명'),b('45쌍'),small('모든 조합'),b('25쌍'),small('A 5명 × B 5명')]:[sub('도윤 × 서연'),b('71.85'),small('서로 채움'),b('63.19'),small('성향 매칭')]):art)
  stage.replaceChildren(controls,content,h('div','deckfoot',btn('이전',()=>key(at-1)),btn('진행 메모',()=>modal('진행자 메모',p(memo),btn('확인',close))),min>0&&clock,min>0&&flat('초기화',reset),primary(at===deck.length-1?'마치기':'다음',()=>at===deck.length-1?party():key(at+1))))
  stage.scrollTop=0
 }
 draw()
}

function help(){modal('이용 안내',bar(primary('PT 가이드 보기',()=>present(0)),btn('파티 프로그램 10가지',party)),p('나의 성향은 한 명, 두 사람은 나와 상대의 생년월일시를 직접 입력합니다. 여럿 비교에서 인원과 그룹을 정할 수 있어요.'),rangeHelp(),p('채움지수는 서로 부족한 방향을 얼마나 채우는지 봅니다. 성향 점수는 닮은 정도입니다. 연애 성공 확률이나 건강 진단이 아닙니다.'),p('홈 화면에 추가하려면 iPhone Safari의 공유 메뉴 또는 Android Chrome의 설치 메뉴를 사용하세요.'),btn('확인',close))}
$('#guide').onclick=help;$('#logo').onclick=()=>go('self')
$('#clear').onclick=()=>{mine=empty();other=empty();roster=[];go('self');tell('입력란을 비웠어요. 저장한 내 정보와 결과는 별도로 삭제하세요.')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
const modes={admin:'관리자만 전체 순위 보기',one:'각자 내 상위 1명 보기',three:'각자 내 상위 3명 보기',member:'서로 동의한 두 사람만 보기'}
const until=v=>new Date(v).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const base=(...c)=>show(h('div','block',...c))
const limited=k=>k==='one'||k==='three'
function newEvent(){
 const capacity=field('limit','정원 · 2~40명','10',{type:'number',min:2,max:40,required:true}),scope=select('groups','매칭 범위',[['all','모든 조합'],['split','A와 B 그룹끼리'],['sex','남녀 간 조합만']], 'all')
 const mode=select('kind','결과 공개 방식',Object.entries(modes),'admin')
 const info=note('관리자가 전체 순위와 관계 해설을 확인해요. 참가자에게 다른 사람의 정보는 보이지 않아요.')
 input(mode).onchange=e=>info.textContent=e.target.value==='admin'?'관리자만 전체 순위와 제출 정보를 확인해요.':e.target.value==='member'?'공개에 동의한 참여자끼리 요청하고 수락하면 서로의 궁합과 해설을 볼 수 있어요.':'개설자를 포함해 누구도 전체 순위를 볼 수 없어요. 참가자마다 본인의 상위 결과만 보여요.'
 base(intro('QR로 모임 시작하기','추첨과 시상은 관리자 방식, 포인트 선물은 서로 동의한 두 사람 방식에서 이용해요. 회원 가입 없이 만들 수 있어요. 참가자는 휴대폰으로 QR을 스캔합니다.'),
 form([field('title','모임 제목','',{required:true,maxLength:32,placeholder:'예시 · 토요일 독서 모임'}),h('div','cols',capacity,scope),combinationHelp(capacity,scope),small('실제 비교 수는 참여 인원과 그룹 구성에 따라 달라져요.'),mode,info,
 tick('ok','만 19세 이상입니다. 참여자의 동의 범위 안에서만 이용하고, 24시간 안에 모임이 종료되는 것을 확인했습니다.',true)],'모임 QR 만들기',d=>change('organize',{...d,limit:+d.limit,bySex:d.groups==='sex',groups:d.groups==='split'||d.groups==='sex'})),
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
const endBtn=()=>btn('모임 종료',()=>ask('모든 기록을 지울까요?','참여자의 모든 기록도 사라집니다.',()=>change('close')))
const leaveBtn=()=>btn('동의 철회 · 나가기',()=>ask('내 기록을 지울까요?','소개와 연결이 삭제됩니다.',()=>change('leave')))
async function change(op,d={}){
 const out=await api(op,d);close();return display(out)
}
async function members(){
 const out=await api('poll')
 return display(out)
}
async function display(s){
 session=s
 if(s.expired)return newEvent()
 const introBox=div(row(pill(modes[s.kind]),btn('새로고침',members)),title(s.title),small((s.pending?'승인 대기 · ':'참여 '+s.count+' / '+s.limit+'명 · ')+until(s.until)+'까지'))
 if(s.pending)return base(introBox,note('관리자에게 이 번호를 직접 알려 주세요.',h('div','score',s.pin),'승인 후 새로고침하세요.'),bar(primary('승인 확인',members),leaveBtn()))
 if(s.owner){
  const admin=s.kind==='admin'
  base(introBox,s.paused?note('접수가 중단됐어요.'):codeBlock(s),
   !admin&&!s.paused&&s.count<s.limit&&primary('나도 참여하기',()=>join(s.url.split('#join=')[1])),
   admin&&prizeBar(),admin&&small('참가자가 동의하고 제출하면 자동으로 명단에 추가됩니다. 새로고침해 확인하세요.'),
   admin&&s.list.some(x=>x.won)&&note('추첨 당첨 · '+s.list.filter(x=>x.won&&x.awards).map(x=>x.name).join(' · ')),admin&&bar(primary('전체 순위와 해설 보기',async()=>{const v=await api('rank');ranks(v.scores,v.list,members,paired)})),
   admin?s.list.map(x=>panel(row(mini(x),btn('제외',()=>ask(x.name+' 님을 제외할까요?','관련 기록을 삭제합니다.',()=>change('remove',{target:x.id})))),x.raw&&p([x.raw.calendar,x.raw.date,x.raw.time||'시간 미상'].join(' · ')),contact(x))):note('이 방식에서는 개설자도 참가 명단과 전체 순위를 볼 수 없습니다. 각자 자기 기기로 결과를 확인하세요.'),
   bar(btn(s.paused?'다시 받기':'접수 중단',()=>ask('접수 방식을 바꿀까요?','기존 QR과 대기 신청은 만료됩니다.',()=>change('pause'))),endBtn()))
  return
 }
 const me=s.me
 const actions=bar(primary('내 성향 보기',async()=>{const v=await api('self');result(v.report,[sexLabel(me,'나')],members)}),btn('내 정보 공개 설정',()=>settings(s)),s.kind==='member'&&btn(me.push?'알림 끄기':'요청 알림 받기',()=>pushSetup(me.push)),leaveBtn())
 const panelTitle=div(introBox,hd(me.name+' 님'),s.kind==='member'&&me.gifts&&note('내 모임 포인트 · '+me.balance+'P',small('모임 종료 시 사라져요. 새로고침으로 선물을 확인하세요.')),actions)
 const foot=s.url&&div(h('details','',h('summary','','모임 QR 다시 보기'),codeBlock(s)),endBtn())
 if(s.kind==='admin')return base(panelTitle,note('제출했습니다. 다른 사람과의 순위는 관리자만 볼 수 있어요.'))
 if(!me.show)return base(panelTitle,note('소개가 비공개입니다. 공개 설정에서 매칭에 참여할 수 있어요.'),foot)
 if(limited(s.kind)){
  const {list}=await api('top')
  return base(panelTitle,hd('나와 잘 맞는 사람'),small('같은 모임에서 공개한 사람만 비교해요. 참여자가 바뀌면 순위도 달라집니다.'),
   list.length?list.map((x,i)=>panel(row(pill((i+1)+'위'),mini(x)),h('div','score',fmt(x.score.mutual)),small('성향 '+fmt(x.score.similar)+(x.score.range?' · 시각 미상 참고값':'')),contact(x),bar(btn('관계 해설 보기',()=>paired(null,x))))):note('다른 참여자를 기다리고 있어요. 잠시 뒤 새로고침해 주세요.'),foot)
 }
 base(panelTitle,hd('루오넬 페어'),small('요청을 보낸 뒤 상대가 수락하면 서로의 해설과 공개한 정보를 확인할 수 있습니다.'),
  s.list.length?s.list.map(x=>panel(mini(x),x.ok&&contact(x),giftPanel(x,me),x.incoming&&!x.ok&&p('매칭 요청이 왔습니다.'),bar(x.ok?primary('우리 궁합 보기',()=>paired(null,x)):x.out?pill('응답 대기'):primary(x.incoming?'동의하고 보기':'매칭 요청',()=>ask('두 사람의 정보를 공유할까요?','상대방도 동의하면 궁합과 성향 해설을 공유합니다. 알림을 허용한 상대에게 알림이 갑니다.',()=>change('accept',{target:x.id,confirm:true}))),x.out&&btn(x.ok?'연결 끊기':'요청 취소',()=>change('cancel',{target:x.id})),!x.ok&&btn('거절 · 숨기기',()=>change('decline',{target:x.id}))))):note('아직 공개한 참여자가 없어요.'),foot)
}


function settings(s){
 const me=s.me
 modal('공개와 동의 관리',form([s.kind!=='admin'&&tick('show','같은 모임에서 별칭과 사진을 공개하고 매칭에 참여합니다.',false,me.show),
 s.kind!=='admin'&&tick('contact','매칭된 상대도 연락처 공개를 선택하면 내 연락처를 보여 줍니다.',false,me.contact),
 s.kind!=='admin'&&tick('listed','다른 참여자의 검색 조건과 일치할 때 내 이름 없이 일치 여부만 알립니다.',false,me.listed),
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
 if(s.expired)throw Error('모임이 만료됐어요.')
 const a=empty(),admin=s.kind==='admin'
 const photo=field('image','내 사진 · 선택','',{type:'file',accept:'image/jpeg,image/png,image/webp'})
 const optional=h('details','',h('summary','','사진 · 연락처 · 루오넬 주소 선택 입력'),photo,
 field('phone','연락처','',{type:'tel',maxLength:22}),field('email','이메일','',{type:'email',maxLength:100}),field('insta','인스타그램','',{maxLength:36,placeholder:'@아이디'}),field('address','루오넬 주소','',{maxLength:150,placeholder:'luonel.com/아이디 또는 루오넬.com/아이디'}))
 const description=admin?'모임 관리자만 별칭, 선택한 성별·사진·연락처, 순위와 관계 해설을 봅니다. 생년월일시 원문은 별도 선택한 경우에만 관리자에게 보여요.':limited(s.kind)?'본인의 상위 결과만 봅니다. 내가 다른 사람의 상위 결과에 들면 상대에게 내 별칭, 선택한 성별·사진과 둘의 성향 및 관계 해설이 보입니다.':'공개에 동의한 사람끼리 별칭과 선택한 성별·사진을 보고 서로 수락하면 궁합과 성향 해설을 확인합니다.'
 base(pill(modes[s.kind]),title(s.title),p(description),
 form([field('alias','내 이름 또는 별칭','',{required:true,maxLength:18}),s.groups&&!s.bySex&&select('team','내 그룹',['A','B'],'A'),birth(a,'',false,false,!!s.bySex),rangeHelp(),optional,
 note('루오넬은 모임의 진단과 매칭을 위해 출생 정보로 만든 계산값과 제공한 정보를 '+until(s.until)+'까지 저장합니다. 동의를 거절하면 모임에 참여하지 않습니다. 페어 메뉴에서 언제든 내 기록을 삭제할 수 있어요.'),
 tick('adult','본인 정보이며 만 19세 이상입니다.',true),tick('ok','위 목적과 보관 기간 및 결과 제공 범위를 읽고 참여에 동의합니다.',true),
 admin&&tick('awards',prizeOpt),s.kind==='member'&&tick('gifts',giftOpt),
 admin?tick('raw','관리자에게 생년월일시 원문도 제공합니다. 선택 사항입니다.'):tick('show','이 모임의 매칭을 위해 별칭과 사진, 위 범위의 결과를 공개합니다.',limited(s.kind)),
 !admin&&tick('contact','상대도 공개하면 매칭 결과에 내 연락처와 주소를 함께 보여 줍니다.'),
 !admin&&tick('listed','내 이름을 표시하지 않고 다른 참여자의 점수 조건과 일치하는지 알려 줍니다.')],
 '동의하고 참여하기',async d=>{
  const {alias,phone,email,insta,address,team,adult,ok,show,contact,raw,listed}=d
  await change('submit',{room,ticket,gifts:d.gifts,awards:d.awards,name:alias,sex:a.sex||'',team,phone,email,insta,address,adult,ok,show,contact,raw,listed,kind:s.kind,permission:'pair-1',birth:data(a),photo:await resize(d.image)})
 }),flat('돌아가기',members))
}
async function existCheck(d){
 const s=await api('poll')
 if(!s.me||s.kind==='admin')return modal('참여자 일치 확인',p('상호 공개에 동의한 이 모임 참여자만 대상으로 해요. 다른 회원 명부와는 연결되지 않아요.'),btn('페어 · QR',()=>{close();go('member')}))
 const out=await api('exists',{direction:d.direction,score:d.score,band:d.band})
 modal('모임 참여자 일치 확인',hd(out.exists?'일치하는 참여자가 있어요.':'공개에 동의한 참여자 중 일치하는 분이 없어요.'),p('지금 직접 입력한 날짜와 별개로 QR로 등록한 내 출생 정보를 기준으로 '+directions[d.direction]+' '+d.score+(d.band&&d.score!==100?'점대':'점')+'를 찾았습니다. 이름과 생일은 표시하지 않아요.'))
}
async function pushSetup(off){
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('지원하는 브라우저에서 여세요. iPhone은 홈 화면에 추가한 앱에서 사용할 수 있습니다.')
 if(!off&&await Notification.requestPermission()!=='granted')throw Error('알림을 허용하지 않았습니다. 화면을 새로고침해 확인하세요.')
 const reg=await navigator.serviceWorker.ready
 const current=await reg.pushManager.getSubscription()
 if(off){if(current)await current.unsubscribe();return change('subscribe',{endpoint:''})}
 const {key}=await api('key')
 if(!key)throw Error('알림 설정을 확인하고 있어요.')
 const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const subscription=current||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
 await change('subscribe',{endpoint:subscription.endpoint})
}
async function route(){
 const hash=location.hash.slice(1);history.replaceState(null,'',location.pathname)
 if(/^join=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(hash)){
  try{return await join(hash.slice(5))}catch(e){return base(hd('참여를 확인해 주세요.'),p(e.message),btn('내 모임 보기',members))}
 }
 if(hash==='pt')return present(0)
 if(hash==='party')return party()
 await go(Object.hasOwn(pages,hash)?hash:'self')
}
navigator.serviceWorker?.addEventListener('message',run(()=>go('member')))
window.addEventListener('hashchange',run(route))
run(route)()
}
