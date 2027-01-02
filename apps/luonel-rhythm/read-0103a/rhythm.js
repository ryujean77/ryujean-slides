'use strict'
;(()=>{
 const R=globalThis.Rhythm,stories=globalThis.PairStories
 const themes=[
 ['시작','작은 시도가 길을 열어요','먼저 안부를 전할 한 사람을 골라보세요.','오렌지','미뤄 둔 아이디어 하나를 2주간 시험하고 계속할 기준을 적어 보세요.'],
 ['동행','잘 듣는 데서 답이 보여요','오늘 대화에서 한 번 더 묻고, 대답이 끝날 때까지 기다려 보세요.','세이지','함께할 사람과 역할, 시간, 기대하는 결과를 한 장에 정리하세요.'],
 ['표현','말로 꺼내면 선명해져요','오늘 좋았던 순간을 사진 한 장과 한 문장으로 나눠 보세요.','레몬','한 달에 한 번 작은 발표나 기록을 남기고 연말에 다시 읽어 보세요.'],
 ['기반','반복할수록 가벼워져요','책상 위 물건 하나에 돌아갈 자리를 만들어 주세요.','모래색','매주 반복할 행동을 정하고 지킬 수 있는 횟수부터 기록하세요.'],
 ['탐색','익숙한 길에서 한 걸음 옆으로','늘 가던 길 옆의 낯선 가게를 한 번 들여다보세요.','청록','작은 실험 세 가지를 해 보고, 얼마나 배웠는지 분기마다 비교하세요.'],
 ['돌봄','사소한 배려가 오래 남아요','가까운 사람에게 “오늘은 뭐가 제일 필요해?”라고 물어보세요.','로즈','나를 위한 시간과 돌봄에 쓸 시간을 따로 정하고 지키기 힘든 약속을 줄여 보세요.'],
 ['몰입','혼자 생각할 틈을 만들어요','알림을 끄고 15분 동안 궁금한 것 한 가지를 파고들어 보세요.','남색','한 분야를 골라 공부하고 계절마다 배운 내용을 작은 결과물로 남겨 보세요.'],
 ['결실','이미 쌓아 온 것에 눈을 돌려요','지난달에 마친 일 하나를 적고 도와준 사람에게 감사를 전해 보세요.','황금색','올해 이루고 싶은 성과를 하나 고르고 중간에 무엇을 확인할지 정하세요.'],
 ['마무리','하나를 덜어낼 여유가 있어요','할 일 목록에서 더는 필요 없는 항목 하나를 지워 보세요.','라벤더','계속할 일과 끝낼 일을 나누고 비운 시간을 어디에 쓸지 정하세요.']]
 const cards='바보 마법사 여사제 여황제 황제 교황 연인 전차 힘 은둔자 운명의수레바퀴 정의 매달린사람 죽음 절제 악마 탑 별 달 태양 심판 세계'.split(' ')
 const prompts=['처음이라서 오히려 해볼 수 있는 일은?','이미 가진 도구로 무엇을 만들까요?','말없이 느낀 점을 어떻게 확인할까요?','무엇에 시간을 더 주고 싶나요?','어떤 경계가 나를 편하게 하나요?','누구에게 배워 보고 싶나요?','두 선택에 공통으로 담긴 가치는?','한 방향만 고른다면 어디인가요?','다정하게 거절할 수 있는 것은?','혼자 있을 때 또렷해지는 생각은?','변해도 지키고 싶은 기준은?','양쪽 이야기를 다 들어봤나요?','반대편에 서면 무엇이 달라지나요?','끝내고 새로 시작하고 싶은 습관은?','속도를 조금 줄일 곳은 어디인가요?','습관적으로 선택하는 것은 무엇인가요?','다시 세울 수 있는 작은 규칙은?','기대하는 미래를 한 문장으로 쓴다면?','사실과 추측을 어떻게 나눌까요?','오늘의 기쁨을 누구와 나눌까요?','지난 선택에서 무엇을 배웠나요?','어떤 마침표를 기념하고 싶나요?']
 const h=(tag,c,...kids)=>{const e=document.createElement(tag);e.className=c;e.append(...kids.flat().filter(x=>x!=null));return e}
 const row=(...x)=>h('div','vrRow',x),p=t=>h('p','',t),small=t=>h('small','',t),title=t=>h('h2','',t),box=(...x)=>h('section','vrBox',x)
 const btn=(t,act,c='')=>{const b=h('button',c,t);b.type='button';b.onclick=act;return b}
 function graph(age,date){
  const svg=(tag,attrs)=>{const x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v]of Object.entries(attrs))x.setAttribute(k,v);return x}
  const g=svg('svg',{viewBox:'0 0 324 132',role:'img','aria-label':'선택한 날 앞뒤 15일의 이론상 세 주기 곡선'})
  g.append(svg('path',{d:'M2 66H322 M162 0V132 M2 10H322 M2 122H322',stroke:'#ffffff35','stroke-dasharray':'3 4'}))
  R.periods.forEach((n,i)=>{
   const color=['#efb583','#a7ddc5','#c5b6ff'][i],y=x=>66-56*R.wave(age+x,n)
   const pts=Array.from({length:121},(_,j)=>(2+j*320/120)+','+y(j/4-15)).join(' ')
   g.append(svg('polyline',{points:pts,fill:'none',stroke:color,'stroke-width':2}),svg('circle',{cx:162,cy:y(0),r:4,fill:color}))
  })
  return h('div','vrPlot',g,row(...[-15,0,15].map(n=>small(R.move(date,n).slice(5).replace('-','.')))))
 }
 const startYear=()=>+R.today().slice(0,4)
 function adult(s){
  if(!R.valid(s)||s<'1900-01-01')return false
  const t=R.today()
  return startYear()-Number(s.slice(0,4))-(s.slice(5)>t.slice(5)?1:0)>=19
 }
 window.dayView=(el,env)=>{
  let focusYear=startYear(),fromMode=2
  const key='rhythm-alpha-1.'+(env.member||'guest')
  let last=R.today(),date=last,born='',events=[],start=startYear(),selected=start,mode=0,demo=false,saved=false
  try{
   const d=JSON.parse(localStorage.getItem(key))
   if(adult(d?.born)&&Array.isArray(d.events)){born=d.born;saved=true;events=d.events.filter(e=>R.valid(e.date)&&typeof e.text==='string').slice(0,40)}
  }catch{}
  const warn=h('p','vrWarn');warn.setAttribute('role','status')
  const intro=h('div','vrIntro',small('LUONEL   /   DAILY'),h('h1','','오늘의 리듬'),p('오늘부터 열두 달, 그리고 앞으로의 10년.'))
  const birth=Object.assign(h('input',''),{type:'date',min:'1900-01-01',max:last,value:born})
  const panel=h('div','vrBody')
  const persist=()=>{
   if(!saved||demo)return
   try{localStorage.setItem(key,JSON.stringify({born,events}))}catch{saved=false;env.tell('이 브라우저에서 저장하지 못했어요.')}
  }
  function reset(){
   if((saved||events.length)&&!confirm('이 기기의 리듬용 생일과 결정 일정을 지울까요? 페어에 저장한 검사 기록은 유지돼요.'))return
   try{localStorage.removeItem(key)}catch{env.tell('브라우저 저장 설정을 확인하세요.');return}
   focusYear=start=selected=startYear();saved=demo=false;events=[];birth.value=born='';mode=0;date=R.today();draw()
  }
  function apply(s,example=false){
   if(!adult(s)){sheet.open=true;warn.textContent='1900년 이후 출생한 만 19세 이상의 양력 생일을 입력해 주세요.';return}
   warn.textContent=''
   if((saved||events.length)&&born&&(s!==born||demo!==example)){sheet.open=true;warn.textContent='다른 생일로 바꾸려면 먼저 아래에서 리듬 기록을 지워 주세요.';birth.value=born;return}
   birth.value=born=s;demo=example;date=R.today();focusYear=start=selected=startYear();draw();el.scrollIntoView({block:'start'})
  }
  const sheet=h('details','vrSetup',h('summary','','내 생일로 보기'),h('label','','양력 생년월일 · 만 19세 이상',birth),
   row(btn('내 리듬 보기',()=>apply(birth.value),'vrOn'),btn('내 생일 가져오기',async()=>{
    try{const v=await env.load()
     if(!v?.date)throw Error('불러올 생일이 없어요. 위에 직접 입력해 주세요.')
     if(v.calendar&&v.calendar!=='양력')throw Error('음력은 양력으로 바꾼 날짜를 직접 입력해 주세요.')
     apply(v.date)
    }catch(e){warn.textContent=e.message}
   }),btn('가상 예시',()=>apply('1993-04-23',true))),warn,
   small('기존 페어 생일은 가져오기를 누를 때만 조회해요. 새로 입력한 날짜와 일정은 서버로 보내지 않아요.'))
  const nav=h('div','vrNav',...['오늘의 운세','1년 리듬','10년 계획'].map((s,i)=>btn(s,()=>{if(i===1&&mode===0)focusYear=+date.slice(0,4);change(i)})))
  const foot=h('div','vrBottom')
  const explanation=h('details','vrSetup',h('summary','','계산 방법과 읽을 때 주의할 점'),
   p('한국 시간 자정에 날짜가 바뀌어요. 리듬은 태어난 날부터 지난 날 수를 23·28·33일 주기의 사인 곡선에 놓고 100을 곱한 값이에요. 수면이나 심박을 측정하지 않으며, 건강이나 판단력을 예측할 수 없어요.'),
   p('수비학으로 정한 해와 달, 하루의 주제에 계절과 요일별 이야기를 더했어요. 아홉 주제가 반복되므로 같은 문구가 다시 나올 수 있어요.'),
   p('타로는 생일과 선택일로 22개 상징 중 하나를 정하는 오늘의 질문이에요. 태양은 해당일 한국 정오의 근사 황경을 30도씩 나눈 열대황도 표기예요. 출생 차트가 아니며 같은 날 모두에게 같아요.'),
   p('10년은 선택한 해부터 10개 연도를 묶은 계획표예요. 사주의 대운이나 사건의 발생 확률을 뜻하지 않아요. 1년 리듬은 양력 1월부터 12월까지 생일과 선택한 해를 바탕으로 살펴봐요.'))
  el.append(intro,sheet,nav,panel,btn('나의 결정 일정 관리',()=>{if(mode!==3)openAgenda();else change(fromMode)},'vrManage'),foot,explanation,btn('페어 홈으로',env.home))
  function draw(){
   sheet.open=!born
   sheet.firstChild.textContent=!born?'내 생일로 보기':demo?'가상 예시 · 내 생일로 바꾸기':'생일 확인 · 변경'
   for(const [i,b] of [...nav.children].entries())b.setAttribute('aria-pressed',String(i===(mode===3?fromMode:mode)))
   foot.replaceChildren(small(demo?'가상 생일을 사용한 예시예요. 저장되지 않아요.':saved?'이 브라우저에만 저장 중 · 공용 기기에서는 삭제해 주세요.':'이 화면을 떠나면 입력이 사라져요. 저장하면 직접 지울 때까지 이 브라우저에 남아요. 공용 기기에서는 저장하지 마세요.'))
   if(born&&!demo&&!saved)foot.append(btn('이 브라우저에 생일과 일정 저장',()=>{saved=true;persist();draw()}))
   if(born)foot.append(btn('리듬 기록 지우기',reset))
   panel.replaceChildren()
   el.querySelector('.vrManage').hidden=!born||mode===3
   if(mode===3){agenda();return}
   if(!born){
    const s=R.solar(last)
    if(mode){panel.append(box(title(mode===1?'나의 열두 달':'앞으로의 열 해'),p(mode===1?'달마다 이어지는 주제와 해볼 일을 읽으려면 생일을 입력해 주세요.':'한 해씩 목표를 세우고 월별 계획까지 펼쳐 볼 수 있어요. 생일을 입력해 주세요.'),btn('가상 생일로 미리 보기',()=>apply('1993-04-23',true))));return}
    panel.append(h('article','vrHero',small(last+'   /   한국 정오'),title('태양은 '+s.sign+'에 있어요'),p('오늘 끝내고 싶은 작은 일 하나는 무엇인가요?'),btn('가상 생일로 미리 보기',()=>apply('1993-04-23',true))))
    return
   }
   if(mode===1){annual();return}
   if(mode===2){decade();return}
   const data=R.read(born,date),t=themes[data.day-1]
   const step=n=>{date=n?R.move(date,n):R.today();draw()}
   const back=btn('전날',()=>step(-1)),forward=btn('다음 날',()=>step(1))
   back.disabled=date<=born;forward.disabled=date>='2099-12-31'
   const hero=h('article','vrHero',small((demo?'예시 · ':'')+date+'  /  '+(date===R.today()?'오늘의 운세':'이날의 운세')),title(t[1]),p(t[2]),h('div','vrTags','행운의 색  '+t[3]+'    ·    행운의 숫자  '+data.day))
   panel.append(row(back,btn('오늘',()=>step(0)),forward),hero,small('생일과 날짜로 풀어 본 수비학 이야기예요. 중요한 결정은 실제 상황을 기준으로 하세요.'))
   const next=timeline().find(e=>e.date>=date)
   if(next)panel.append(btn(next.date+' · '+next.text+' / '+next.label,()=>openAgenda(),'vrNext'))
   panel.append(reading())
   panel.append(box(title('나의 바이오리듬'),small('이론상 주기 · 실제 컨디션과 무관해요.'),graph(data.age,date),
    h('div','vrValues',...['신체','감정','지성'].map((s,i)=>h('div','',small(s+' · '+R.periods[i]+'일'),h('strong','',(data.waves[i]>0?'+':'')+data.waves[i])))),
    small('−100에서 +100 사이의 곡선 위치예요. 높고 낮음이 좋고 나쁨을 뜻하지 않아요.')))
   const c=data.card
   panel.append(h('div','vrGrid',box(small('수비학 · 개인일 '+data.day),title(t[0]),p('개인년 '+data.y+' → 개인월 '+data.month+' → 개인일 '+data.day)),
    box(small('태양 황경 · 한국 정오'),title(data.sun.sign),p(data.sun.longitude.toFixed(1)+'° · 오늘 하늘의 공통 위치'))),
    h('article','vrTarot',h('div','vrCard',small(String(c).padStart(2,'0')),h('span','','✧')),h('div','',small('타로 한 장 · 상징 질문'),title(cards[c]),p(prompts[c]))),
    btn('열두 달의 흐름 보기 →',()=>{focusYear=+date.slice(0,4);change(1)},'vrOn'))
  }
  function change(i){
   mode=i
   draw()
   el.scrollIntoView({block:'start',behavior:'instant'})
  }
  function reading(){
   const {d,m,lead}=stories.story(born,date,R)
   return h('article','vrLetter',small('하루의 장면'),title(d[0]),p(lead+' '+d[1]),
    h('div','vrLine',small('마음과 인연'),p(d[2])),
    h('div','vrLine',small('일과 배움'),p(d[3])),
    h('div','vrLine',small('이달의 흐름을 오늘에 담는다면'),p(m[2])),
    h('div','vrNight',small('잠들기 전, 나에게'),p(d[4])))
  }
  function openAgenda(ym){
   fromMode=mode
   change(3)
   if(ym){
    const end=new Date(Date.UTC(+ym.slice(0,4),Number(ym.slice(5)),0)).toISOString().slice(0,10)
    el.querySelector('[name=deadline]').value=end
   }
  }
  function period(label,highlight,tag,name,summary,...body){
   const item=h('details','vrPeriod',h('summary','',h('span','vrKicker',label),h('b','',name),small(summary)),h('div','vrInside',small(tag),body))
   item.open=highlight
   return item
  }
  function periodList(items){
   const toggle=btn('해설 모두 펼치기',()=>{
    const open=!items.every(x=>x.open)
    for(const x of items)x.open=open
    reflect()
   })
   function reflect(){toggle.textContent=items.every(x=>x.open)?'해설 모두 접기':'해설 모두 펼치기'}
   for(const x of items)x.ontoggle=reflect
   panel.append(toggle,h('div','vrPeriods',items))
  }
  function annual(){
   const min=+born.slice(0,4)+1
   const switchYear=y=>{focusYear=y;change(1)}
   const prev=btn('이전 해',()=>switchYear(focusYear-1)),next=btn('다음 해',()=>switchYear(focusYear+1))
   prev.disabled=focusYear<=min;next.disabled=focusYear>=2099
   const months=stories.year(born,focusYear,R),key=R.year(born,focusYear)
   const active=focusYear===+date.slice(0,4)?+date.slice(5,7):1
   panel.append(row(prev,btn('올해',()=>switchYear(startYear())),next),
    h('article','vrHero',small((demo?'가상 예시 · ':'')+'수비학으로 읽는 한 해'),title(focusYear+'년, '+themes[key-1][0]),p(themes[key-1][4]),
     h('div','vrTags','1월 '+themes[months[0].n-1][0]+'   →   6월 '+themes[months[5].n-1][0]+'   →   12월 '+themes[months[11].n-1][0])),
    small('1월부터 12월까지, 각 달을 누르면 주제와 실천 방법을 읽을 수 있어요.'))
   periodList(months.map(({i,n,season,text,next,ym})=>period(i+'월',i===active,'이달의 흐름 · 개인월 '+n,text[0],season,
    p(text[1]),h('div','vrNight',small('한 번 해볼 일'),p(text[2])),
    small(i===12?'한 해를 돌아보며':(i+1)+'월을 앞두고'),p(i===12?'이번 해에 가장 마음에 남은 한 달을 골라 그때 한 일을 내년 달력에 다시 적어 보세요.':text[3]+' 다음 달의 주제는 ‘'+next[0]+'’예요.'),
    ...events.filter(e=>e.date.startsWith(ym)).map(e=>p(e.date+' · '+e.text)),
    btn(i+'월에 일정 넣기',()=>openAgenda(ym)))))
   panel.append(btn('10년 계획으로 이어 보기',()=>{start=Math.min(2090,focusYear);selected=focusYear;change(2)},'vrOn'))
  }
  function decade(){
   const shift=n=>{start=n?start+n:startYear();selected=start;change(2)}
   const prev=btn('이전 10년',()=>shift(-10)),next=btn('다음 10년',()=>shift(10))
   prev.disabled=start-10<=+born.slice(0,4);next.disabled=start+19>2099
   const years=stories.decade(born,start,R)
   panel.append(row(prev,btn('올해부터',()=>shift(0)),next),
    h('article','vrHero',small((demo?'가상 예시 · ':'')+'수비학으로 읽는 나의 10년'),title(start+' – '+(start+9)),
     p('첫해에는 ‘'+years[0].text[0]+'’부터 시작해요. 다섯 번째 해에는 ‘'+years[4].text[0]+'’를 주제로 방향을 점검하세요. 마지막 해에는 처음과 같은 주제를 다시 만나게 돼요. 그동안 내 선택이 어떻게 달라졌는지 비교해 보세요.')),
    small('개인년 주제는 9년마다 돌아와요. 연도를 눌러 목표와 다음 해를 준비하는 이유를 읽어 보세요.'))
   periodList(years.map(({y,n,intro,text,next},i)=>period(y+'년',y===selected,'계획 '+(i+1)+'년 차 · 개인년 '+n,text[0],intro,
    p(text[1]),h('div','vrNight',small('이 해에 남길 것'),p(themes[n-1][4])),
    small((y+1)+'년으로 이어지는 이유'),p(text[3]+' 이어질 주제는 ‘'+next[0]+'’예요.'),
    ...events.filter(e=>+e.date.slice(0,4)===y).map(e=>p(e.date+' · '+e.text)),
    row(btn('월별 해설',()=>{focusYear=selected=y;change(1)},'vrOn'),btn('목표일 넣기',()=>{selected=y;openAgenda(y+'-12')})))))
   panel.append(btn('내 결정 일정 보기',()=>openAgenda()))
  }
  function timeline(){
   return events.flatMap(e=>R.checkpoints(e.date).map(o=>({...o,text:e.text}))).sort((a,b)=>a.date.localeCompare(b.date))
  }
  function agenda(){
   const name=Object.assign(h('input',''),{placeholder:'예) 새 프로젝트 시작 여부',maxLength:48})
   const due=Object.assign(h('input',''),{type:'date',name:'deadline',min:'1900-01-01',max:'2099-12-31',value:R.move(R.today(),30)})
   panel.append(btn('‹ 해설로 돌아가기',()=>change(fromMode)),title('결정할 날을 정해 보세요'),p('직접 입력한 기한을 기준으로 한 달 전, 일주일 전과 후에 할 일을 정리해요. 사건을 예측하거나 알림을 발송하지 않아요.'),
    box(h('label','','계획 이름',name),h('label','','목표일',due),btn('일정 추가',()=>{
     if(!born){sheet.open=true;sheet.scrollIntoView({block:'center'});env.tell('먼저 생일을 입력하거나 예시를 선택하세요.');return}
     const text=name.value.trim()
     if(!text||!due.value||!due.checkValidity()||due.value<born||events.length>=40){env.tell('이름과 날짜를 확인하세요. 최대 40개까지 등록해요.');return}
     events.push({text,date:due.value});persist();draw()
    },'vrOn')))
   for(const e of [...events].sort((a,b)=>a.date.localeCompare(b.date))){
    panel.append(box(title(e.text),...R.checkpoints(e.date).map(o=>row(small(o.date),h('span','',o.label),small(o.date===last?'오늘':o.date<last?'지남':R.days(last,o.date)+'일 후'))),
     btn('일정 삭제',()=>{events=events.filter(x=>x!==e);persist();draw()})))
   }
  }
  const tick=()=>{const now=R.today();if(now!==last){const auto=date===last;last=now;birth.max=now;if(auto)date=now;if(mode===0&&born&&!sheet.open)draw()}}
  const timer=setInterval(tick,30000);document.addEventListener('visibilitychange',tick)
  draw()
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',tick)}
 }
})()
