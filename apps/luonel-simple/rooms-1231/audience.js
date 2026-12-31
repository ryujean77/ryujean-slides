"use strict"
const h=(tag,cls,...children)=>{const el=document.createElement(tag);if(cls)el.className=cls;el.append(...children.flat(Infinity).filter(x=>x!==undefined&&x!==null&&x!==false));return el}
const div=(...c)=>h('div','',c),bar=(...c)=>h('div','bar',c),row=(...c)=>h('div','row',c),b=t=>h('b','',t),p=t=>h('p','',t),small=t=>h('small','',t),hd=t=>h('h2','',t),sub=t=>h('h3','',t),note=(...x)=>h('div','note',x),card=(...x)=>h('div','card',x),panel=(...x)=>h('section','panel',x),pill=t=>h('span','pill',t),title=(...x)=>h('h1','',x),pic=(src,cls='')=>Object.assign(h('img',cls),{src,alt:''})

function qrImage(matrix){
 const n=matrix.length+8,canvas=h('canvas','qr'),c=canvas.getContext('2d')
 canvas.width=canvas.height=n*8;c.fillStyle='white';c.fillRect(0,0,n*8,n*8);c.fillStyle='#101411'
 matrix.forEach((line,y)=>[...line].forEach((k,x)=>{if(k==='1')c.fillRect(8*(4+x),8*(4+y),8,8)}))
 canvas.setAttribute('aria-label','모임 참가 QR 코드');return canvas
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

const names=["루오넬 페어 매칭 파티","오늘은 무엇을 해 볼까요?","모임을 만들고 초대해요","누가 어떤 결과를 볼까요?","내 성향부터 살펴봐요","내 해석을 읽는 방법","두 사람의 점수는 어떻게 볼까요?","나와 맞는 생일을 찾아요","여럿이 만나면 누구와 비교할까요?","감사 카드와 포인트","오늘의 한 문장","쉬는 날의 선택","아홉 가지 마음","취향 공통점 세 개","비 오는 토요일","서로 채우는 역할","두 번의 첫 대화","고마운 마음 한 장","행운의 한 자리","오늘의 베스트 커플","마음에 남은 한마디"],times=[0,0,0,0,0,0,0,0,0,0,4,5,6,6,7,6,8,4,4,5,0]
const lines=[
 ['나를 소개하고 서로를 알아보는 시간','편한 만큼만 이야기해요. 대답하기 어려운 질문은 건너뛰어도 좋아요.'],
 ['오늘은 40분 동안 함께해요.','짧은 자기소개로 시작해 짝과 이야기하고, 마지막에는 고마운 마음을 전해요.'],
 ['초대 링크나 QR로 들어오세요.','모임에서 쓸 별칭을 정해요. 사진과 연락처는 원할 때만 추가하세요. 만 19세부터 참여할 수 있어요.'],
 ['내가 볼 수 있는 결과는 모임마다 달라요.','개인 추천은 나만 확인해요. 상호 동의 모임에서는 두 사람 모두 원할 때 서로의 해설이 열려요.'],
 ['내 휴대폰에서 ‘내 성향 보기’를 눌러요.','나와 닮은 문장을 하나 골라 보세요. 생년월일이나 결과 화면은 보여 주지 않아도 돼요.'],
 ['이 문장이 떠오르는 순간이 있나요?','나와 비슷했던 경험이나 전혀 달랐던 경험을 한 가지 이야기해 봐요.'],
 ['서로 채움은 보완하는 정도, 성향 매칭은 닮은 정도예요.','가상의 두 사람을 예로 들었어요. 점수는 대화를 시작하는 참고값이에요. 관계의 성공 확률을 뜻하지 않아요.'],
 ['어떤 생일과 잘 맞을지 궁금한가요?','원하는 연도와 목표 점수를 정해 보세요. 검색 결과는 가상의 날짜와 시각이며 실제 사람을 가리키지 않아요.'],
 ['10명이 모두 한 번씩 짝을 이루면 45쌍이에요.','다섯 명씩 두 그룹으로 나누고 다른 그룹과만 짝을 이루면 25쌍이 돼요. 대화는 두 사람 모두 원할 때 시작해요.'],
 ['고마웠던 한 사람을 떠올려 보세요.','서로 연결되고 둘 다 선물을 허용했다면 카드에 마음을 담아 보내세요. 모임 포인트는 모임이 끝나면 사라져요.'],
 ['요즘 나를 가장 잘 설명하는 한 문장은 뭔가요?','“요즘 저는…”으로 시작해 보세요. 한 사람씩 30초 동안 말하고 상대의 이야기도 들어요.'],
 ['금요일 밤, 친구와 통화할까요? 혼자 산책할까요?','통화는 1번, 산책은 2번, 둘 다라면 3번. 선택한 이유를 서로 나눠 봐요.'],
 ['여행을 갈 때 가장 먼저 챙기는 것은 뭔가요?','세 명씩 여행 이야기를 나눠요. 길 찾기, 맛집 예약, 사진 찍기 중 누가 어떤 일을 즐길까요?'],
 ['둘 다 좋아하지만 처음엔 몰랐던 것은 뭘까요?','음식, 음악, 쉬는 장소를 하나씩 골라 비교해요. 겹치지 않으면 상대에게 추천하고 싶은 것을 말해요.'],
 ['공원에서 만나기로 했는데 비가 오면 어떻게 할까요?','각자 대안을 한 가지씩 말하고 둘 다 좋은 시간과 장소를 한 문장으로 정해요.'],
 ['둘이 작은 저녁 모임을 연다면 무엇을 맡고 싶나요?','자신 있는 일과 도움받고 싶은 일을 하나씩 말하고, 역할을 나눠 봐요.'],
 ['다음 주에 한 가지를 새로 배운다면 무엇을 고를까요?','두 사람과 각각 3분씩 이야기해요. 자리를 바꾸는 데 1분, 기억에 남은 질문을 적는 데 1분을 써요.'],
 ['내 이야기를 편하게 들어 준 분이 있나요?','“덕분에 …했어요.” 한 문장으로 고마움을 전해 보세요. 카드를 보내지 않아도 괜찮아요.'],
 ['다음 대화 주제로 무엇을 고를까요?','추첨에 참여하고 싶다면 알려 주세요. 뽑힌 분은 함께 나눌 질문 하나를 제안해 주세요.'],
 ['오늘 서로에게서 새로 발견한 점은 뭔가요?','두 분 모두 괜찮다면 서로의 좋은 점을 한 가지씩 들려주세요. 함께 박수로 축하해요.'],
 ['오늘 대화에서 기억에 남은 말이 있나요?','함께한 분께 인사를 건네세요. 연락처는 두 사람 모두 원할 때만 나눠요.']
]
const main=document.querySelector('main')
const stage=h('section','stage')
main.replaceChildren(stage)
let at=0,until=0,left=0,linked=false,clock
const full=()=>{if(document.fullscreenElement)document.exitFullscreen();else stage.requestFullscreen?.().catch(()=>{})}
const button=(label,fn)=>{const el=h('button','',label);el.onclick=fn;return el}
function tick(){
 const seconds=until?Math.max(0,Math.ceil((until-Date.now())/1000)):left
 clock.textContent=times[at]?String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'):''
}
const selected=location.hash.match(/^#show[.]([0-9a-f]{32})$/)?.[1]
const online=/^https?:$/.test(location.protocol)
let refreshId,expiryId,request,shown='',first,photoTimer
function welcomePhotos(art){
 const box=h('div','welcome-photos',art)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const choices=[0,10,12,17,19]
 let index=0
 photoTimer=setInterval(()=>{
  if(motion.matches||document.hidden||!box.isConnected)return
  index=(index+1)%choices.length
  const next=partyArt(names[choices[index]])
  box.replaceChildren(next)
  next.animate([{opacity:.65},{opacity:1}],{duration:500})
 },9000)
 return box
}
function clearInvite(){
 clearTimeout(refreshId);clearTimeout(expiryId);clearInterval(photoTimer)
 request?.abort();request=null
 if(first){first.people.replaceChildren();first.article.classList.remove('accepting');first.article.replaceChildren(first.text,first.art)}
 shown=''
}
function renderInvite(data){
 if(!first)return
 const {count,limit,...invitation}=data
 const people=first.people
 const valid=['open','paused','full'].includes(data.state)&&data.until>Date.now()&&Number.isInteger(count)&&Number.isInteger(limit)&&count>=0&&count<=limit
 if(valid){
  const value='현재 참여 '+count+'명',capacity='정원 '+limit+'명'
  if(people.textContent!==value+capacity)people.replaceChildren(h('strong','',value),h('span','',capacity))
 }else people.replaceChildren()
 const key=JSON.stringify(invitation)
 if(shown===key)return
 shown=key
 clearInterval(photoTimer)
 const {article,text,art}=first
 clearTimeout(expiryId)
 if(valid)expiryId=setTimeout(()=>{clearInvite();refreshInvite()},Math.min(2147483647,data.until-Date.now()))
 if(data.state==='open'&&data.until>Date.now()&&Array.isArray(data.matrix)){
  const left=h('div','welcome',title('루오넬 페어 매칭 파티'),sub(data.title),welcomePhotos(art))
  const code=h('div','enter-party',qrImage(data.matrix),b('휴대폰 카메라로 스캔하세요'),small('모임을 확인하고 별칭으로 참여해요.'))
  article.classList.add('accepting')
  article.replaceChildren(left,code)
 }else{
  article.classList.remove('accepting')
  const state={paused:'지금은 참여 접수를 쉬고 있어요.',full:'모임 정원이 찼어요.',offline:'연결을 확인하고 있어요.'}[data.state]
  article.replaceChildren(state?div(title(names[0]),sub(state),p(lines[0][1])):text,art)
 }
}
async function refreshInvite(){
 clearTimeout(refreshId)
 if(!online||!first||document.hidden)return
 request?.abort()
 const controller=new AbortController()
 request=controller
 const timeout=setTimeout(()=>controller.abort(),5000)
 try{
  const r=await fetch('/api',{method:'POST',headers:{'x-luonel':'1','content-type':'application/json'},body:JSON.stringify({op:'partyInvite',selected}),cache:'no-store',signal:controller.signal})
  if(!r.ok)throw Error()
  const data=await r.json()
  if(request===controller)renderInvite(data)
 }catch{
  if(request===controller)renderInvite({state:'offline'})
 }finally{
  clearTimeout(timeout)
  if(request===controller){request=null;refreshId=setTimeout(refreshInvite,2000)}
 }
}
function resetInvite(){clearInvite();refreshInvite()}
if(online){
 if(typeof BroadcastChannel==='function'){
  const signals=new BroadcastChannel('luonel-room-change')
  signals.onmessage=resetInvite
 }
 window.addEventListener('online',resetInvite)
 window.addEventListener('offline',()=>{clearInvite();renderInvite({state:'offline'})})
 document.addEventListener('visibilitychange',resetInvite)
 window.addEventListener('pagehide',clearInvite)
 window.addEventListener('pageshow',e=>{if(e.persisted)resetInvite()})
}
function draw(){
 clearInvite()
 first=null
 const [q,body]=lines[at]
 const name=names[at]
 const art=at===8||at===6?h('div','figures',at===8?[sub('10명'),b('45쌍'),small('모든 조합'),b('25쌍'),small('A 5명 × B 5명')]:[sub('도윤 × 서연'),b('71.85'),small('서로 채움'),b('63.19'),small('성향 매칭')]):partyArt(name)
 const article=h('article','slide'+(at===0?' cover':times[at]&&at%2?' reverse':at===8||at===6?' metric':''),div(title(at===2?"모임에 입장해요":at===3?"내 결과는 누가 볼 수 있나요?":name),sub(q),p(body)),art)
 clock=h('strong')
 const people=h('div','attendance')
 people.setAttribute('role','status')
 people.setAttribute('aria-atomic','true')
 const banner=h('div','aud-top',b('루오넬 페어'),at===0?people:clock)
 const nav=h('div','aud-nav',!linked&&at>0&&button('이전',()=>step(-1)),h('span','',(at+1)+' / '+lines.length),button('전체 화면',full),!linked&&at<lines.length-1&&button('다음',()=>step(1)))
 stage.replaceChildren(banner,article,nav);stage.scrollTop=0;tick()
 if(at===0&&online){
  first={article,text:article.firstElementChild,art,people}
  refreshInvite()
 }
}
function step(dir){
 if(linked)return
 at=Math.min(20,Math.max(0,at+dir));left=times[at]*60;draw()
}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='f')full()
 if(!linked&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
})
draw()
if(window.opener&&(location.hash==='#show'||selected)){
 const target=location.origin==='null'?'*':location.origin
 window.addEventListener('message',e=>{
  if(e.source!==window.opener||!e.source||(target!=='*'&&e.origin!==target))return
  const d=e.data
  if(d?.type!=='luonel-slide'||!Number.isInteger(d.at)||!lines[d.at]||!Number.isFinite(d.left)||!Number.isFinite(d.until))return
  const redraw=!linked||at!==d.at
  linked=true;at=d.at;left=d.left;until=d.until
  if(redraw)draw();else tick()
 })
 window.opener.postMessage('luonel-ready',target)
 setInterval(()=>{if(until)tick()},250)
}
