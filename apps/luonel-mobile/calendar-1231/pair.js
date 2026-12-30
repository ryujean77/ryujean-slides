'use strict';
const $=s=>document.querySelector(s);
const icons={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',play:'M7 4v16l12-8Z',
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
const icon=i=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>';
const btn=(act,label,css='',value='',aria='')=>'<button class="'+css+'" data-act="'+act+'" data-val="'+value+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+label+'</button>';
const img=(n,cls='')=>'<img alt="" class="'+cls+'" src="pair-'+n+'.jpg">';
icons.self='M12 2l2.6 7.3L22 12l-7.4 2.7L12 22l-2.6-7.3L2 12l7.4-2.7Z';
const names={home:'홈',self:'내 성향',pair:'두 사람',club:'모임',talk:'게시판',me:'내 정보'};
const cards=[
 ['person0','서연',43267,'독서','마포','각자 읽다가,\n한 문장만 나눠요.','어떤 문장에 오래 머물렀어요?','조용히','토요일 오후'],
 ['person1','지안',34408,'사진','성동','해 질 무렵에\n사진 찍으러 갈래요?','오늘은 어떤 빛을 담고 싶어요?','천천히','일요일 저녁'],
 ['person2','이솔',100345,'커피','마포','첫 잔은 제가\n내려 드릴게요.','오늘은 어떤 향이 좋아요?','활기차게','토요일 오전'],
 ['person3','해온',40656,'산책','성동','이어폰을 빼고\n같이 걸어 봐요.','걷다가 자주 멈추는 곳이 있나요?','조용히','평일 저녁'],
 ['person4','여름',1214,'여행','마포','바다가 보고 싶어\n기차표를 샀어요.','계획 없이 떠나 본 적 있어요?','천천히','일요일 오후']
].map(([id,name,pic,topic,area,title,ask,pace,time])=>({id,name,pic,topic,area,title,ask,pace,time}));
const groups=[
 ['한 문장 독서회','마포','토 14시',43267,5,8,'각자 책을 가져와 20분 읽고 한 문장만 나눠요.'],
 ['노을 사진 산책','성동','일 17시',40741,3,6,'휴대폰으로 골목의 마지막 빛을 기록해요.'],
 ['나의 첫 찻잔','마포','수 19시',40025,4,6,'손으로 빚은 잔에 담고 싶은 차를 이야기해요.'],
 ['초록길 한 바퀴','성동','목 19시',40656,6,8,'공원 입구에서 만나 30분 걷고 헤어져요.'],['은하극장 영화 모임','마포','토 14시',41862,3,8,'로비에서 마음에 남은 한 장면을 나눠요.']
];
const talent=[['기범','영사기 정비','극장 소리를 함께 남겨요.',40741],['지안','인물 촬영','독립 잡지의 표지 사진을 찍어요.',34408],['이솔','홈 카페','소모임에서 핸드드립을 알려 드려요.',100345],['해온','산책 코스 기획','누구나 걷기 편한 길을 찾아요.',40656]];
const posts=[['서연','책에서 마음에 든 문장을 어떻게 기억하세요?',43267,['접어 두고 집에 와서 다시 읽어요.','친구에게 읽어 줘요.']],['지안','해가 짧아졌어요. 이번 주는 몇 시에 만날까요?',40741,['해지기 30분 전에 만나요.','점심 산책은 어때요?']],['이솔','모임의 첫 잔, 커피와 차 중에 고민이에요.',100345,['저는 차 한 잔이 좋아요.','커피 한 잔 부탁해요.']]];
const object=()=>purpose[goal]+(goal?'을':'를');
const purpose=['친구','연인','취미 짝'],paces=['조용히','천천히','활기차게'],times=['주말','평일','언제든'];
let page='home',current=0,tab=0,area=0,goal=0,pace=0,time=0,filter='전체',talentOpen=false;
const liked=new Set(),hidden=new Set(),joined=new Set(),requests=new Set(),stars=new Set(),replies={},chat={};
const d=$('dialog'),main=$('main'),get=()=>cards[current],cover=n=>img(n,'thumb');
const choices=(items,act,index)=>'<div class="chips">'+items.map((v,i)=>btn(act,v,index===i?'on':'',i)).join('')+'</div>';
if(window.self!==window.top)$('#surveyTop').href='/preview';
const lead=(title,side='')=>'<div class="line"><h1>'+title+'</h1>'+side+'</div>';
const link=(href,text)=>'<a href="'+href+'">'+text+icon('right')+'</a>';
function list(){return cards.map((c,i)=>!hidden.has(c.name)&&(filter==='전체'||filter===c.topic)?i:-1).filter(i=>i>=0)}
function sheet(title,body){
 $('#sheet').innerHTML='<div class="line"><h2 id="dtitle">'+title+'</h2>'+btn('close',icon('close'),'round','','닫기')+'</div>'+body;
 if(window.self!==window.top)d.querySelectorAll('a[href="/vote"]').forEach(a=>a.href='/preview');if(!d.open)d.showModal();d.scrollTop=0;$('#dtitle').tabIndex=-1;$('#dtitle').focus({preventScroll:true});
}
let tid;
function notice(s){const t=$('#toast');t.textContent=s;t.classList.add('show');clearTimeout(tid);tid=setTimeout(()=>t.classList.remove('show'),2300)}
function rail(){
 $('aside').innerHTML='<div class="line"><h2>나의 취향</h2>'+btn('me','수정','sub')+'</div><div class="my">'+(reading?'':img(4837))+'<div><b>'+(reading?'나':'도윤 · 가상 인물')+'</b><p>'+purpose[goal]+' 찾기 · '+times[time]+'</p></div></div><p>어떤 분위기가 편하세요?</p>'+choices(paces,'pace',pace)+'<p class="hint">'+intro()+'</p><hr><div class="line"><h2>다가오는 모임</h2>'+btn('club','전체 보기','sub')+'</div>'+groups.slice(0,3).map((g,i)=>btn('group',cover(g[3])+'<div><b>'+g[0]+'</b><small>'+g[1]+' · '+g[2]+(joined.has(i)?' · 참여 중':'')+'</small></div>','row',i)).join('')+'<hr>'+btn('library','루오넬 알아보기 '+icon('right'),'row small')+'<small>성인 가상 인물 · 사진은 연출용<br>새로고침하면 모든 선택이 사라집니다.</small>';
}
function intro(){return ['각자 시간을 보내다가 한마디씩 나눠요.','서두르지 않고 조금씩 친해져요.','새로운 걸 같이 해 볼 때 즐거워요.'][pace]}
function empty(){return '<div class="empty"><h2>조건에 맞는 가상 인물이 없어요.</h2>'+btn('restore','필터와 숨김 초기화','primary')+'</div>'}

// A tour opens the ordinary screen and marks the next real control.
function serviceGuide({open,home,show,live}){
 const root=document.querySelector('main'),dialog=document.querySelector('dialog'),panel=document.querySelector('#sheet')
 const lessons={
  self:['내 성향 알아보기','생년월일 8자리를 입력한 뒤 내 성향 확인하기를 누르세요. 시각은 비워도 돼요. 내 성향을 읽고 나와 맞는 사람 찾기를 누르면 궁합 순으로 가상 인물이 나와요.','홈 → 내 성향 알아보기','생년월일을 입력해 보세요.','성향 확인 후 나와 맞는 사람 찾기를 누르세요.'],
  score:['궁합 점수 보기','나와 상대가 서로 부족한 부분을 얼마나 채우는지 100점 만점으로 봐요.','홈 → 우리 궁합은 몇 점일까?','궁합을 볼 사람의 이름을 누르세요.','맨 위의 궁합 점수가 채움지수예요. 아래에서 점수의 뜻과 두 사람이 나눌 질문을 확인하세요.'],
  find:['나와 맞는 사람 찾기','홈에서 내 성향 알아보기를 마치면 궁합 순으로 보여요. 생년월일 없이 취향으로 둘러볼 수도 있어요.','홈 → 나와 맞는 사람 찾기','추천 이유를 읽고 궁금한 사람의 이름을 누르세요.','궁합이나 공통점을 살펴보고 두 사람이 나눌 첫 질문을 확인하세요.'],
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
  open(v[0],v[1],[[v[2],'화면에서 따라 하기',()=>{if(k==='self'){handle('self',0);return}key=k;step=1;home(k);draw()}],['다른 사용법 보기','',list]])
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


const scoreMeaning='루오넬은 두 사람의 궁합 점수를 채움지수라고 불러요. 태어날 때의 다섯 기운 중 내게 부족한 것을 상대가, 상대에게 부족한 것을 내가 얼마나 채워 주는지 양쪽에서 살펴봐요.'
const scoreLink=()=>btn('score',icon('pair')+'<span>우리 궁합은 몇 점일까?</span><small>채움지수 보기</small>'+icon('right'),'scorelink')
let reading=null;
const profileLink=()=>btn('self','<span class="selfIcon">'+icon('me')+'</span><span><b>'+(reading?'내 성향 다시 보기':'내 성향 알아보기')+'</b><small>'+(reading?'나의 대화 방식과 약속 습관':'생년월일로 대화 방식과 약속 습관 알아보기')+'</small></span>'+icon('right'),'selfLink');
const scoreFor=i=>reading.matches.find(m=>m.id===i);
const asScore=n=>n==null?'판단 보류':n+'점';
function reason(i){
 if(!reading)return hints[i][1];
 const m=scoreFor(i),name=cards[i].name;
 if(m.score==null)return '서로 채우는 정도를 판단할 정보가 충분하지 않아요. 점수 대신 아래 질문으로 시작해 보세요.';
 const text=m.score===0?'한쪽이라도 채움이 없으면 점수가 낮아져요. 서로에게 매력이 없다는 뜻은 아니에요.':Math.abs(m.receive-m.give)<5?'둘이 서로를 채워 주는 정도가 비슷해요.':m.receive>m.give?name+' 님이 내게 필요한 부분을 더 많이 채워 주는 편이에요.':'내가 '+name+' 님에게 필요한 부분을 더 많이 채워 주는 편이에요.';
 return name+' 님이 나를 채워 주는 정도는 '+m.receive+'%, 내가 상대를 채워 주는 정도는 '+m.give+'%예요. '+text;
}
const journey=step=>'<p class="journey">'+['생년월일','내 성향','사람 찾기'].map((label,i)=>{const tag=step===i?'b':'span';return '<'+tag+'>'+(i+1)+' '+label+'</'+tag+'>'}).join('<span aria-hidden="true">›</span>')+'</p>';
function selfPage(){
 if(reading)return selfResult();
 return '<section class="selfPage">'+lead('내 성향 알아보기')+
 journey(0)+
 '<form id="birthForm" autocomplete="off" novalidate><h2>언제 태어나셨나요?</h2>'+
 '<p>친구의 고민을 듣는 방식부터 주말 약속을 잡는 습관까지, 일상 속 내 모습을 살펴봐요.</p>'+
 '<label for="birthday">생년월일</label><div class="birthLine"><select id="calendar" aria-label="달력 종류"><option>양력</option><option>음력</option><option value="윤달">음력 윤달</option></select>'+
 '<input id="birthday" inputmode="numeric" required placeholder="예) 19950423" maxlength="10" aria-describedby="dateHelp birthError"></div>'+
 '<small id="dateHelp">한국 출생 · 1940년부터 만 19세 이상 · 윤년 2월 29일 포함</small>'+
 '<label for="clock">태어난 시각 <small>선택</small></label><input id="clock" inputmode="numeric" maxlength="5" placeholder="예) 오후 2시 30분은 1430" aria-describedby="clockHelp birthError">'+
 '<small id="clockHelp">00:00~23:59로 입력하세요. 23:30부터는 다음 날의 일주로 계산해요. 비워 두면 하루 중 12개 시각의 평균으로 봐요.</small>'+
 '<div id="birthError" role="alert"></div><button class="primary" type="submit">내 성향 확인하기 '+icon('right')+'</button>'+
 '<small>입력한 정보는 분석을 위해 서버로 보내며 저장하지 않아요. 새로고침하면 결과가 사라져요.</small></form>'+
 '<p class="fine">성향은 생년월일을 바탕으로 한 전통 해석이에요. 실제 성격은 경험과 환경에 따라 달라질 수 있어요.</p></section>';
}
function selfResult(){
 const lines=reading.stories.map((s,i)=>'<div class="trait'+(i===0?' first':'')+'"><small>'+s.title+'</small><h2>'+s.text+'</h2></div>');
 const call=btn('find','나와 맞는 사람 찾기 '+icon('right'),'primary');
 return '<section class="selfPage">'+lead('내 성향',btn('changeBirth','다시 입력','filter'))+
 journey(1)+
 (lines[0]||'<p>뚜렷한 쪽을 정하기 어려워요.</p>')+
 '<p class="fine">'+(reading.unknown?'출생 시각을 비워 '+(reading.edge?'절기가 바뀌기 전과 후를 포함해 ':'')+'12개 시각의 평균으로 봤어요. ':'')+'생년월일로 풀이한 참고용 해석이에요. 평소 내 모습과 비교해 보세요.</p>'+
 call+'<p class="fine">가상 인물 5명과 내 궁합을 비교해요.</p>'+
 lines.slice(1,3).join('')+(lines.length>3?'<details><summary>다른 상황 '+(lines.length-3)+'가지 더 보기</summary>'+lines.slice(3).join('')+'</details>':'')+
 btn('forget','내 성향 결과 지우기','outline')+'</section>';
}
main.addEventListener('input',e=>{
 const el=e.target;
 if(!['birthday','clock'].includes(el.id))return;
 const digits=el.value.replace(/\D/g,'');
 el.value=el.id==='birthday'?digits.slice(0,8).replace(/^(\d{4})(\d)/,'$1-$2').replace(/^(.{7})(\d)/,'$1-$2'):digits.slice(0,4).replace(/^(\d{2})(\d)/,'$1:$2');
 el.removeAttribute('aria-invalid');$('#birthError').textContent='';
});
main.addEventListener('submit',async e=>{
 if(e.target.id!=='birthForm')return;
 e.preventDefault();
 const form=e.target,date=$('#birthday'),clock=$('#clock'),error=$('#birthError'),submit=form.querySelector('button');
 if(submit.disabled)return;
 const fail=(msg,el)=>{error.textContent=msg;if(el){el.setAttribute('aria-invalid','true');el.focus()}};
 if(!/^\d{4}-\d\d-\d\d$/.test(date.value))return fail('생년월일을 숫자 8자리로 입력해 주세요.',date);
 if($('#calendar').value==='양력'){
  const parsed=new Date(date.value);
  if(!Number.isFinite(parsed.getTime())||parsed.toISOString().slice(0,10)!==date.value)return fail('달력에 없는 날짜예요. 월과 일을 확인해 주세요.',date);

 }
 if(clock.value&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(clock.value))return fail('시각은 00:00~23:59로 입력하거나 비워 주세요.',clock);
 const inputs=[date,clock,$('#calendar'),submit],label=submit.textContent;
 const body=JSON.stringify({date:date.value,calendar:$('#calendar').value,time:clock.value});
 inputs.forEach(el=>el.disabled=true);submit.textContent='내 성향을 살펴보고 있어요…';error.textContent='';
 try{
  const r=await fetch('/api/profile',{method:'POST',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(18000)});
  const data=await r.json();
  if(!form.isConnected)return;
  if(!r.ok)return fail(data.error||'잠시 후 다시 시도해 주세요.',r.status===400?date:null);
  if(!Array.isArray(data.stories)||data.matches?.length!==cards.length)throw Error();
  if(data.matches.some(m=>!Number.isInteger(m.id)||!cards[m.id]||[m.score,m.receive,m.give,...(m.range||[])].some(n=>n!==null&&!Number.isFinite(n))))throw Error();
  const encoded=s=>{const p=document.createElement('span');p.textContent=s;return p.innerHTML};
  data.stories=data.stories.map(s=>({title:encoded(s.title),text:encoded(s.text)}));
  reading=data;current=reading.matches.find(m=>!hidden.has(cards[m.id].name))?.id??0;filter='전체';
  render(true);
 }catch{if(form.isConnected)fail('분석 서버에 연결하지 못했어요. 다시 시도해 주세요.')}
 finally{inputs.forEach(el=>el.disabled=false);submit.textContent=label;if(error.textContent&&date.hasAttribute('aria-invalid'))date.focus()}
});
function matchedPeople(){
 const rows=reading.matches.filter(m=>!hidden.has(cards[m.id].name)&&(interest==='전체'||cards[m.id].topic===interest));
 sheet('나와 맞는 사람 찾기',journey(2)+
 '<p>나와 서로 부족한 부분을 채워 주는 정도를 궁합 점수로 봐요. 가상 인물 5명과의 궁합을 채움지수가 높은 순서로 보여 드려요.</p>'+
 (reading.unknown?'<small>출생 시각에 따라 점수와 순서가 달라질 수 있어요.</small>':'')+
 choices(['전체',...cards.map(c=>c.topic)],'rankInterest',['전체',...cards.map(c=>c.topic)].indexOf(interest))+
 (rows.map(({id,score})=>{const c=cards[id];return btn('readScore',cover(c.pic)+'<span><b>'+c.name+'</b><small>'+c.topic+' · '+c.time+'</small></span><strong>'+asScore(score)+'</strong>'+icon('right'),'row matchRow',id)}).join('')||'<p>다른 관심사를 선택하거나 내 정보에서 숨김을 해제해 주세요.</p>')+
 btn('self','내 성향 다시 보기','outline'));
}
function welcome(){
 return '<h1>무엇을 해볼까요?</h1>'+profileLink()+'<div class="entry">'+
 btn('find','<b>'+icon('search')+'나와 맞는 사람 찾기</b><small>가상 인물 5명과 비교</small>','findStart')+
 btn('together','<b>'+icon('club')+'둘이서 체험하기</b><small>친구와 함께 시작</small>','duoStart')+'</div>'+scoreLink()+
 '<div class="quick">'+btn('guide',icon('play')+'사용법 따라 하기')+btn('walkmenu','영화 8편')+btn('studio','목소리·달력')+'</div>'
}
const personRow=(c,i,act,copy)=>btn(act,img(c.pic,'thumb')+'<div><b>'+c.name+'</b><small>'+copy+'</small></div>'+icon('right'),'row',i)
function scorePicker(){
 const rows=cards.map((c,i)=>hidden.has(c.name)?'':personRow(c,i,'readScore',c.topic+' · '+c.area+' · '+c.time)).join('')
 sheet('우리 궁합은 몇 점일까?','<p>'+(reading?'나와 궁합을 볼 가상 인물을 선택하세요.':'지금은 가상 인물 도윤을 기준으로 보여 드려요. 내 궁합을 보려면 생년월일을 입력하세요.')+'</p>'+(reading?'':profileLink())+(rows||empty())+btn('aboutScore','채움지수란?','outline'))
}
function scoreBox(i){
 if(reading){
  const m=scoreFor(i);
  return '<div class="scorebox"><b>나와 '+cards[i].name+' 님의 채움지수</b><strong>'+asScore(m.score)+(m.score!=null?' / 100점':'')+'</strong>'+(m.range?'<small>출생 시각에 따라 '+m.range.join('~')+'점 · 평균 표시</small>':'')+'<p>'+scoreMeaning+'</p><p class="limit">가상 인물과의 궁합이에요. 호감이나 만남의 성공 확률을 뜻하지 않아요.</p></div>';
 }
 return '<div class="scorebox"><b>두 사람의 궁합 · 채움지수</b><strong>궁합 '+hints[i][0]+'점 / 100점</strong><p>'+scoreMeaning+'</p><p class="limit">가상 예시입니다. 호감의 크기나 만남의 성공 확률은 알 수 없어요.</p></div>'
}
function scoreOf(i){
 current=i;filter='전체';render()
 const c=cards[i];sheet('두 사람의 궁합','<small>'+(reading?'나':'도윤')+' × '+c.name+' · 가상 인물</small>'+scoreBox(i)+'<h3>이 점수가 나온 이유</h3><p>'+reason(i)+'</p><div class="note"><b>서로에게 물어보세요</b><p>'+c.ask+'</p></div><div class="quick">'+btn(reading?'find':'score','다른 사람과 비교')+btn('start','첫 대화 연습')+'</div>')
}
let interest='전체'
function findPeople(taste=false){
 if(reading&&!taste)return matchedPeople();
 const people=cards.map((c,i)=>({c,i,reasons:[c.pace===paces[pace]&&'대화 속도',(!time&&i!==3||time===1&&i===3||time===2)&&'시간대'].filter(Boolean)}))
 .filter(o=>!hidden.has(o.c.name)&&(interest==='전체'||interest===o.c.topic)).sort((a,b)=>b.reasons.length-a.reasons.length)
 sheet('나와 맞는 사람 찾기',(reading?'':profileLink())+'<h3>취향으로 먼저 둘러보기</h3><p>관심사를 고르세요. 내 정보에서 정한 대화 속도와 시간대가 비슷한 가상 인물부터 보여 드려요.</p>'+choices(['전체',...cards.map(c=>c.topic)],'interest',['전체',...cards.map(c=>c.topic)].indexOf(interest))+
 (people.map(({c,i,reasons})=>personRow(c,i,'person',c.topic+' · '+c.time+(reasons.length?' · '+reasons.join('와 ')+' 일치':''))).join('')||'<p>조건에 맞는 인물이 없어요. 다른 관심사를 골라 보세요.</p>')+btn('me','내 취향 바꾸기','outline'))
}
function both(){
 sheet('둘이서 체험하기','<p>옆에 있는 사람과 한 화면을 보거나, 각자 휴대폰으로 같은 방에 들어가세요.</p>'+
 item('card','talk','함께 질문 고르기','한 화면에서 서로에게 질문해요.')+
 item('date','club','약속 시간 맞추기','두 역할로 시간을 정하고 동의해요.')+
 '<a class="answer menurow" href="https://v2e.luonel.com/#together" target="_blank" rel="noopener noreferrer">'+icon('pair')+'<span><b>두 기기로 체험하기 ↗</b><small>새 창에서 연습 방을 만들고 친구를 초대해요.</small></span>'+icon('right')+'</a><small>만 19세 이상 · 가상 사례만 사용하세요. 이 화면의 선택은 새 창으로 넘어가지 않아요.</small>')
}
const item=(act,symbol,name,desc)=>btn(act,icon(symbol)+'<span><b>'+name+'</b><small>'+desc+'</small></span>'+icon('right'),'answer menurow')
function studioMenu(){
 sheet('목소리와 인연 달력','<p>가상 사례로 원하는 체험을 골라 보세요.</p>'+link('/studio#voice','목소리 6종 들어보기')+link('/studio#find','궁합 100점인 가상 상대 찾기')+link('/studio#when','인연 달력 살펴보기'))
}
function fullMenu(){
 sheet('전체 메뉴',profileLink()+item('guide','play','사용법 따라 하기','실제 화면에서 한 단계씩')+
 '<h3>사람을 만나고 싶어요</h3>'+item('find','search','나와 맞는 사람 찾기','궁합 점수와 관심사로 찾기')+item('score','pair','우리 궁합은 몇 점일까?','상대를 골라 궁합 점수 보기')+item('together','club','둘이서 체험하기','질문 고르기와 친구 초대')+
 '<h3>함께하고 싶어요</h3>'+item('club','club','동네 모임','모임 찾기와 참여')+item('talk','talk','게시판','글을 읽고 답글 달기')+item('skill','plus','재능 교환','함께 일할 사람 찾기')+
 '<h3>내 정보와 체험</h3>'+item('me','me','내 정보','내 소개, 저장한 사람, 참여 모임')+item('walkmenu','play','영화로 배우기','영화 8편과 상황별 체험')+item('studio','heart','목소리와 인연 달력','가상 대화와 궁합 100점 찾기')+
 btn('mutual','서로의 만남 의사 확인','answer')+btn('author','소개 공개 범위','answer')+btn('pricing','서비스와 요금','answer')+link('/vote','출시 전 가격 설문 · 결제 없음'))
}
const guide=serviceGuide({live:false,open:(name,description,items)=>{
 sheet(name,'<p class="guideIntro">'+description+'</p>'+items.map(([label,desc],i)=>btn('teach',items.length===2&&i===0?'<b>'+label+'</b><small>'+desc+'</small>':'<span><b>'+label+'</b><small>'+desc+'</small></span>'+icon('right'),items.length===2&&i===0?'guideStart':'answer menurow',i)).join(''))
 document.querySelectorAll('[data-act=teach]').forEach((b,i)=>b.onclick=()=>items[i][2]())
},home:k=>{if(k==='work'||k==='club')tab=k==='work'?2:0;d.close();page=({me:'me',club:'club',talk:'talk',work:'club'})[k]||'home';render(true)},
show:(k,s,el)=>{
 if(s===3)return []
 if(s===2)return [...el.querySelectorAll(k==='together'?'[data-act=card]':'button.row')]
 const sel={score:'.scorelink',find:'.findStart',together:'.duoStart',club:'.event',work:'[data-act=request]',me:'[data-act=pace]',talk:'[data-act=reply]'}[k]
 return [...el.querySelectorAll(sel)]
}})


function discover(){
 const arr=list(),c=get(),j=arr.indexOf(current);
 const head=welcome()+'<div class="line"><h2 class="browse">사람 둘러보기</h2>'+btn('filters',icon('tune')+' '+(filter==='전체'?'조건 고르기':filter),'filter')+'</div>';
 if(!arr.length)return head+empty();
 return head+'<div class="rings">'+btn('me','<span>'+img(4837)+icon('plus')+'</span>내 취향','story')+arr.map(i=>btn('pick','<span>'+img(cards[i].pic)+'</span>'+cards[i].name,'story '+(current===i?'active':''),i)).join('')+'</div>'+
 '<section class="hero"><img class="portrait" alt="" src="pair-'+c.pic+'.jpg"><div class="shade"></div><div class="steps">'+arr.map((i,k)=>'<i class="'+(k<=j?'done':'')+'"></i>').join('')+'</div>'+
 '<div class="line top"><span>'+c.area+'　·　'+c.topic+'</span><div>'+btn('more',icon('more'),'round','','숨김 및 신고')+'</div></div>'+
 '<div class="caption"><b>'+c.name+'　·　'+c.time+'</b><h2>'+c.title+'</h2><div class="actions">'+btn('start',chat[c.id]?'대화 이어보기':'첫 대화 고르기','primary')+btn('save',icon('heart'),'round '+(liked.has(current)?'saved':''),'',liked.has(current)?'저장 취소':'저장')+
 (arr.length>1?'<div class="arrows">'+btn('prev',icon('left'),'round','','이전 이야기')+btn('next',icon('right'),'round','','다음 이야기')+'</div>':'')+'</div></div></section>'+
 btn('readScore','<span>'+c.name+' 님과 궁합 보기</span>'+icon('right'),'why',current)+btn('why','왜 '+c.name+' 님을 소개했나요?','outline')+'<div class="quick">'+link('/vote','출시 전 가격 설문')+btn('walkmenu','영화로 배우기')+'</div>';
}
const hints=[
 ['72','도윤에게 부족한 나무의 기운을 서연이, 서연에게 부족한 불의 기운을 도윤이 채워 주는 모습이에요.'],
 ['58','서로 채워 주는 부분도 있고, 두 사람 모두에게 부족한 부분도 있어요.'],
 ['46','한쪽에서 받는 도움이 더 큰 예예요. 각자 받고 싶은 도움을 물어보세요.'],
 ['33','서로에게 필요한 기운이 많이 겹쳐요. 둘 다 편안하게 쉬는 방법부터 찾아볼까요?'],
 ['0','한 방향으로는 채워지는 부분이 없어요. 서로 좋아하는 마음과는 별개예요.']
];
function pair(){
 if(!list().length)return lead('두 사람',btn('filters','관심사 · '+filter,'filter'))+empty();
 const c=get();
 return lead('두 사람',btn('pricing','요금 안내','filter'))+scoreLink()+'<p>함께 이야기할 사람을 골라 보세요.</p>'+btn('filters','관심사 · '+filter,'filter')+choices(list().map(i=>cards[i].name),'partner',list().indexOf(current))+
 '<div class="report"><div class="portraits">'+(reading?'':img(4837))+img(c.pic)+'</div><h2>'+(reading?'나':'도윤')+' · '+c.name+'</h2>'+scoreBox(current)+'<p>'+reason(current)+'</p><p>함께 보내고 싶은 시간</p><h3>'+c.topic+' · '+c.time+'</h3></div>'+
 btn('meaning','채움지수 읽는 법','outline')+'<div class="note"><b>서로를 알아가는 힌트</b><p>나는 '+paces[pace]+', '+c.name+' 님은 '+c.pace+' 시작하는 걸 좋아해요. 언제가 편한지 함께 정해 볼까요?</p></div><h2>둘이 나눌 질문</h2><p>'+c.ask+'</p>'+btn('start','대화 연습하기','primary');
}
function club(){
 const areas=['전체','마포','성동'];
 return lead('모임')+choices(['동아리','동네','재능 교환'],'tab',tab)+
 (tab===2?'<p>협업을 원하는 가상 회원의 공개 기술만 보여요.</p>'+btn('talent',talentOpen?'내 기술 공개 철회':'내 기술 공개 설정','outline')+(talentOpen?'<p>도윤 · 글 편집 · 주말 2시간</p>':'')+talent.map(([n,s,t,p],i)=>hidden.has(n)?'':'<article>'+cover(p)+'<div><h3>'+s+' · '+n+'</h3><p>'+t+'</p>'+btn('request',requests.has(i)?'제안 취소':'협업 제안 연습','sub',i)+'</div></article>').join(''):
 (tab?'<p>동네 단위로만 찾아요. 현재 위치는 사용하지 않아요.</p>'+choices(areas,'area',area):'<p>한 번에 여덟 명 이내로 만나는 작은 모임이에요.</p>')+
 '<div class="grid">'+groups.map((g,i)=>tab&&area&&g[1]!==areas[area]?'':btn('group',img(g[3])+'<h3>'+g[0]+'</h3><small>'+g[1]+' · '+g[2]+' · '+(g[4]+joined.has(i))+'/'+g[5]+'명'+(joined.has(i)?' · 참여 중':'')+'</small>','event',i)).join('')+'</div>');
}
function talk(){
 return lead('게시판')+'<p>관심사가 이어지는 짧은 글 · 가상 답글 체험</p>'+posts.map(([n,t,p,o],i)=>hidden.has(n)?'':'<article>'+img(p,'avatar')+'<div><b>'+n+'</b><p>'+t+'</p>'+btn('star',icon('heart')+' '+(12+i+stars.has(i)),stars.has(i)?'liked':'sub',i,'공감')+btn('reply',replies[i]?'답글 수정':'답글 달기','sub',i)+(replies[i]?'<blockquote>도윤　'+replies[i]+'</blockquote>'+btn('remove','답글 삭제','sub danger',i):'')+'</div></article>').join('')+(!posts.some(([n])=>!hidden.has(n))?empty(false):'');
}
function me(){
 return lead('내 정보',btn('pricing','요금 안내','filter'))+profileLink()+'<h3>누구와 만나고 싶나요?</h3>'+choices(purpose,'goal',goal)+'<h3>편한 분위기는?</h3>'+choices(paces,'pace',pace)+'<h3>언제 시간을 낼 수 있나요?</h3>'+choices(times,'time',time)+
 '<div class="note"><b>나의 소개 한 줄</b><p>'+times[time]+' · '+object()+' 찾고 있어요. '+intro()+'</p></div>'+btn(reading?'byTaste':'find','취향으로 가상 인물 찾기','primary')+'<hr><h2>저장한 이야기</h2>'+([...liked].map(i=>btn('pick',cover(cards[i].pic)+cards[i].name,'row',i)).join('')||'<p>홈에서 하트를 누르면 여기에 모여요.</p>')+'<h2>참여하는 모임</h2>'+([...joined].map(i=>btn('group',groups[i][0],'row',i)).join('')||'<p>참여 중인 모임이 없어요.</p>')+'<hr>'+btn('restore','숨김 및 필터 초기화','outline')+btn('reset','체험 처음부터','sub');
}
function render(scroll=false){
 const isPresentation=window.self!==window.top;
 const ids=list();if(!ids.includes(current))current=ids[0]??0;
 $('nav').innerHTML=Object.keys(names).map(k=>btn(k,icon(k)+names[k],page===k?'selected':'')).join('');$('nav .selected').setAttribute('aria-current','page');
 main.innerHTML=({home:discover,self:selfPage,me,pair,club,talk})[page]();rail();if(isPresentation)main.querySelectorAll('a[href="/vote"]').forEach(a=>a.href='/preview');
 if(scroll){window.scrollTo(0,0);main.focus({preventScroll:true})}
}
function flip(step){const arr=list();if(arr.length){current=arr[(arr.indexOf(current)+step+arr.length)%arr.length];render()}}
function toggle(s,i){s.has(i)?s.delete(i):s.add(i)}
function answers(c){
 const examples=['“같이 읽으면 다른 책이 된다”는 말이요.','해 지기 직전의 주황빛이요.','갓 구운 빵 같은 고소한 향이요.','오래된 나무가 있는 벤치 앞이요.','지난달에 기차를 타고 바다에 갔어요.'];
 return [examples[cards.indexOf(c)],'그 질문, 같이 이야기하고 싶어요. '+intro(),'아직 잘 모르겠어요. 먼저 들려주실래요?'];
}
function practice(){
 const c=get();
 sheet(c.name+' 님과 대화 연습','<p>가상 상황입니다. 상대에게 전달되지 않아요.</p><blockquote>'+c.ask+'</blockquote>'+
 (chat[c.id]?'<div class="note">'+chat[c.id]+'</div><p>'+c.name+'　'+(chat[c.id]===answers(c)[2]?['저는 같은 페이지를 다시 읽어도 좋다는 말이 기억나요.','저는 구름 사이로 보이는 빛이 좋아요.','저는 부드러운 견과류 향이요.','저는 강이 보이는 다리에서 멈춰요.','저는 지난여름에 버스로 떠났어요.'][current]:'좋아요. 다음에는 어떤 시간을 함께 보내고 싶어요?')+'</p>'+btn('again','다른 답 고르기','outline'):
 answers(c).map((v,i)=>btn('say',v,'answer',i)).join('')))
}
function group(i){
 const g=groups[i];sheet(g[0],img(g[3],'banner')+'<p>'+g[1]+' · '+g[2]+' · '+(g[4]+joined.has(i))+'/'+g[5]+'명</p><p>'+g[6]+'</p>'+btn('join',joined.has(i)?'참여 취소':'가상 참여하기','primary',i))
}
function handle(a,i,b){
 const c=get();
 if(Object.hasOwn(names,a)){if(a==='club')tab=0;d.close();page=a;return render(true)}
 switch(a){
 case 'movies':return filmMenu();
 case 'guide':return guide.list();
 case 'score':return scorePicker();
 case 'aboutScore':return sheet('채움지수란?','<p>'+scoreMeaning+'</p><p>한 사람이 계획을 짜고 다른 사람이 빠진 준비물을 챙기는 것처럼, 서로 다른 점이 도움이 되는지를 살펴보는 거예요.</p>'+btn('score','상대 고르기','primary'));
 case 'readScore':return scoreOf(i);
 case 'find':interest='전체';return findPeople();
 case 'rankInterest':case 'interest':interest=['전체',...cards.map(x=>x.topic)][i];return findPeople(a==='interest');
 case 'byTaste':interest='전체';return findPeople(true);
 case 'changeBirth':case 'forget':reading=null;$('#sheet').replaceChildren();page='self';render(true);if(a==='forget')notice('내 성향 결과를 지웠어요.');return;
 case 'person':current=i;filter='전체';render();return sheet(get().name+' 님과 나','<p>'+get().topic+' · '+get().time+' · '+get().pace+'</p><p>나의 시간은 '+times[time]+', 편한 분위기는 '+paces[pace]+'예요.</p><div class="note"><b>첫 질문</b><p>'+get().ask+'</p></div><div class="quick">'+btn('readScore','궁합 점수 보기','',i)+btn('start','대화 연습하기')+'</div>'+btn('find','다른 사람 찾기','outline'));
 case 'together':return both();
 case 'studio':return studioMenu();
 case 'lesson':return guide.intro(b.dataset.val);
 case 'teach':return;

 case 'zero':return cinemaResult();
 case 'scenePick':return scenePick(i);
 case 'leftPick':return scenePick(i,0);
 case 'rightPick':return scenePick(i,1);
 case 'sceneMenu':return sceneMenu(i);
 case 'skill':tab=2;page='club';break;
 case 'meaning':return sheet('서로 무엇을 채워 줄까요?','<p>태어난 날과 시각으로 보는 다섯 기운을 오행이라고 해요. 나무, 불, 흙, 쇠, 물이 두 사람에게 어떻게 분포하는지 살펴봐요.</p><p>한 사람에게 풍부한 기운이 다른 사람의 부족한 부분을 채워 줄 수 있습니다. 반대쪽도 함께 살펴요. 두 사람이 서로 필요한 부분을 고르게 채울수록 높은 점수예요.</p><p>한쪽에서만 채워지면 낮은 점수가 나올 수 있습니다. 0점이어도 마음이 없다는 뜻은 아니에요.</p>'+btn('close','우리의 질문 보기','primary'));
 case 'timechoice':plan[Math.floor(i/3)]=i%3;agreed=[false,false];return schedule();
 case 'consent':if(agreed[i])agreed=[false,false];else agreed[i]=true;return schedule();
 case 'date':return schedule();
 case 'card':cardNumber=i;return dialogueCard();
 case 'public':published=!published;return author();
 case 'author':return author();
 case 'reveal':invited[i]=!invited[i];return mutual();
 case 'mutual':return mutual();
 case 'ticket':return sheet('은하극장 영화 모임','<p>각자 영화를 보고, 로비에서 가장 오래 남은 한 장면을 나눠요.</p>'+btn('date','시간 맞춰 보기','primary'));

 case 'questions':return sheet('오늘의 대화','<p>쉴 때는 혼자가 좋은가요, 함께가 좋은가요?</p><hr><p>오늘은 조언이 필요해요, 가만히 들어주면 될까요?</p><hr><p>다음에 같이 하고 싶은 일 하나가 있다면요?</p>');
 case 'close':return d.close();
 case 'restore':hidden.clear();filter='전체';break;

 case 'pick':if(filter!=='전체'&&filter!==cards[i].topic)filter='전체';current=i;page='home';break;
 case 'partner':current=list()[i];break;
 case 'prev':return flip(-1);
 case 'next':return flip(1);
 case 'filters':return sheet('관심사 선택','<p>관심사를 고르면 관련된 이야기가 보여요.</p>'+choices(['전체',...cards.map(x=>x.topic)],'topic',['전체',...cards.map(x=>x.topic)].indexOf(filter)));
 case 'topic':filter=i?cards[i-1].topic:'전체';break;
 case 'more':return sheet(c.name+' 님의 이야기',btn('hide','이 사람 숨기기','answer')+btn('flag','신고 연습 및 숨기기','answer')+'<p>실제 접수되지 않습니다. 내 정보에서 숨김을 초기화할 수 있어요.</p>');
 case 'hide':case 'flag':hidden.add(c.name);liked.delete(current);delete chat[c.id];talent.forEach(([n],j)=>{if(n===c.name)requests.delete(j)});notice('가상 인물을 숨겼어요.');break;
 case 'save':toggle(liked,current);b.classList.toggle('saved',liked.has(current));b.setAttribute('aria-label',liked.has(current)?'저장 취소':'저장');return notice(liked.has(current)?'내 정보에 저장했어요.':'저장을 취소했어요.');
 case 'why':if(reading)return scoreOf(current);return sheet('이렇게 소개했어요','<h3>'+c.topic+' 이야기를 해 볼까요?</h3><p>'+c.name+' 님이 좋아하는 시간은 '+c.time+'이에요. 나는 '+times[time]+'에 만나는 걸 좋아해요.</p><h3>두 사람의 속도</h3><p>나는 '+paces[pace]+', '+c.name+' 님은 '+c.pace+' 시작하는 걸 좋아해요.</p>'+btn('pair','둘이 나눌 질문 보기','primary'));
 case 'start':return practice();
 case 'again':delete chat[c.id];return practice();
 case 'say':chat[c.id]=answers(c)[i];render();return practice();
 case 'tab':tab=i;break;
 case 'area':area=i;break;
 case 'group':return group(i);
 case 'join':toggle(joined,i);notice(joined.has(i)?'가상 모임에 참여했어요.':'참여를 취소했어요.');break;
 case 'talent':if(!talentOpen)return sheet('협업용 프로필 공개','<p>도윤 · 글 편집 · 주말 2시간</p><p>이 세 항목만 현재 화면의 재능 교환에 표시합니다. 생년월일과 만남 정보는 공개하지 않아요.</p>'+btn('allow','가상 공개에 동의','primary'));talentOpen=false;break;
 case 'allow':talentOpen=true;break;
 case 'request':toggle(requests,i);notice(requests.has(i)?'제안 연습 완료 · 전송 없음':'제안을 취소했어요.');break;
 case 'star':toggle(stars,i);break;
 case 'reply':return sheet('답글 고르기',posts[i][3].map((v,j)=>btn('respond',v,'answer',i*2+j)).join(''));
 case 'respond':replies[Math.floor(i/2)]=posts[Math.floor(i/2)][3][i%2];break;
 case 'remove':delete replies[i];break;
 case 'goal':goal=i;break;
 case 'pace':pace=i;break;
 case 'time':time=i;break;
 case 'reset':return location.reload();
 case 'pricing':return sheet('서비스와 이용 요금','<a class="primary" href="/vote">가격 의견 남기기 ↗</a><p>지금은 가상 인물과 무료로 체험할 수 있어요. 다음 요금은 출시 전 예상 가격입니다.</p><h3>혼자 · 한 사람</h3><p>취향 소개와 탐색 무료<br>개인 해설 1회 4,900원<br>4주 동행 14,900원<br>진행자와 30분 대화 39,000원</p><h3>둘이 · 두 사람 합계</h3><p>채움지수와 첫 질문 무료<br>관계 해설 1회 9,900원<br>함께하는 4주 24,000원<br>진행자와 60분 대화 79,000원</p><p>실제 신청이나 결제는 이뤄지지 않아요.</p>'+btn('me','나의 취향 정하기','primary'));
 case 'library':return fullMenu();
 default:return;
 }
 d.close();render();
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)handle(b.dataset.act,Number(b.dataset.val),b)});
document.addEventListener('keydown',e=>{if(page==='home'&&!d.open&&['ArrowRight','ArrowLeft'].includes(e.key))flip(e.key==='ArrowRight'?1:-1)});
let x;
main.addEventListener('touchstart',e=>x=e.target.closest('.hero')?e.touches[0].clientX:null,{passive:true});
main.addEventListener('touchend',e=>{if(x===null)return;const dx=x-e.changedTouches[0].clientX;if(Math.abs(dx)>65)flip(Math.sign(dx));x=null});
render();

let plan=[0,1],agreed=[false,false],invited=[false,false],cardNumber=0,published=false;
function mutual(){
 sheet('우리, 한 번 더 볼까요?','<small>준비 중인 서비스 · 두 역할을 번갈아 체험하세요.</small><p>두 사람이 모두 원할 때에만 다음 만남으로 이어집니다.</p>'+['도윤','서연'].map((n,i)=>btn('reveal',n+(invited[i]?' · 선택 취소':' · 다시 만나고 싶어요'),'answer',i)).join('')+'<div class="note">'+(invited.every(Boolean)?'두 사람 모두 다음 대화를 원해요.':'각자 마음을 정할 시간을 가질게요.')+'</div>'+(invited.every(Boolean)?btn('date','함께 시간 고르기','primary'):''))
}
function schedule(){
 const hours=['오전 11시','오후 2시','오후 5시'],ok=plan[0]===plan[1];
 sheet('동네 영화 모임','<small>준비 중인 서비스 · 두 역할을 번갈아 체험하세요.</small>'+['은솔','규호'].map((n,j)=>'<h3>'+n+' 님이 편한 토요일</h3><div class="chips">'+hours.map((h,k)=>btn('timechoice',h,plan[j]===k?'on':'',3*j+k)).join('')+'</div>').join('')+'<div class="note">'+(!ok?'서로 다른 시간이에요. 한 번 더 맞춰 볼까요?':agreed.every(Boolean)?'토요일 '+hours[plan[0]]+' · 은하극장 로비에서 만나요.':'같은 시간이 있어요. 두 사람 모두 괜찮나요?')+'</div>'+(ok?['은솔','규호'].map((n,i)=>btn('consent',n+' · '+(agreed[i]?'동의 취소':'이 시간에 동의'),'answer',i)).join(''):'')+'<p>시간을 바꾸면 다시 동의해요. 실제 예약은 되지 않아요.</p>')
}
function author(){sheet('내가 소개할 나','<small>준비 중인 서비스 · 가상 공개 체험</small><h3>태경 · 동네 사진가</h3><blockquote>오늘은 저도 한 장 남기고 싶어요.</blockquote><p>'+(published?'동네 모임에 문장만 보이는 예시입니다. 사진은 공개하지 않았어요.':'나만 볼 수 있어요. 다른 사람이 나온 사진은 함께 고른 뒤 공유하세요.')+'</p>'+btn('public',published?'문장 공개 철회':'문장만 공개해 보기','primary'))}
function dialogueCard(){
 let lines=[['연락','답이 늦어질 때 어떤 말이 있으면 안심돼요?','늦게 끝나는 날은 짧은 안부를 먼저 보내요.'],['약속','일정이 바뀌어도 꼭 지키고 싶은 건 뭐예요?','시간을 바꿀 때는 먼저 물어보기로 해요.'],['도움','힘든 날엔 같이 해결할까요, 먼저 들어 줄까요?','조언하기 전에 필요한 걸 물어봐요.'],['다음 만남','다음에 같이 하고 싶은 일 하나가 있다면요?','이번 주에는 서로 좋아하는 영화를 한 편씩 골라요.']];
 const z=lines[cardNumber];sheet('두 사람이 나눌 질문',choices(lines.map(a=>a[0]),'card',cardNumber)+'<blockquote>'+z[1]+'</blockquote><p>함께 정할 약속의 예</p><div class="note">'+z[2]+'</div>'+btn('card','다음 질문 보기','primary',(cardNumber+1)%4))
}
function filmMenu(){
 sheet('이야기 속 주인공처럼','<p>영화 속 한 장면을 골라 직접 체험해 보세요.</p>'+storyNames.map((n,i)=>btn('sceneMenu',n+' · 장면 10개','answer',i)).join('')+btn('zero','두 자리 · 0점의 의미','answer')+btn('ticket','커피는 한 잔 · 영화 모임','answer')+btn('skill','마지막 한 바퀴 · 재능 교환','answer')+btn('author','사진 밖의 사람 · 내 소개','answer')+btn('date','앞줄의 웃음 · 함께 고른 시간','answer')+'<small>가상 인물로 체험합니다. 실제 정보 입력이나 전송은 없어요.</small>')
}
const storyRows=[["","검사를 받기 전","검사하면 그 애한테도 알려져요?","아뇨. 결과는 본인만 봐요.","결과 공개 범위","라온의 검사 결과를 어디까지 보여줄까요?","나만 보기","라온만 열람합니다. 상대에게 알림이 가지 않아요.","대화 주제만 공유","검사 수치는 가리고 주말에 하고 싶은 일만 보여줍니다."],["","다른 이름","검사 결과 나왔어.","내 짝은 다른 사람이래.","추천 이유","추천 명단에는 온실을 함께 가꾼 정우가 빠졌어요. 라온은 무엇부터 확인할까요?","공통 취향 보기","추천을 받은 두 사람은 주말 산책을 골랐어요. 호감은 아직 묻지 않았습니다.","관계 목적 보기","라온은 연인을, 소개받은 사람은 산책 친구를 찾고 있어요."],["","좋은 조건","매일 저녁엔 꼭 만났으면 해요.","저는 혼자 쉴 시간도 필요해요.","생활 리듬","소개받은 사람이 매일 만나길 원합니다. 라온은 어느 쪽이 편할까요?","주말만 제안","토요일 산책을 제안합니다. 상대의 답은 아직 없어요.","이번 소개 마치기","두 번째 만남을 잡지 않습니다. 거절 이유도 공유하지 않아요."],["","열두 번의 봄","이 사진, 우리 첫 수확 날이야.","그날부터 매년 여기 왔잖아.","함께한 기억","정우가 오래된 사진을 발견했어요. 추억을 꺼낼 방법을 골라 보세요.","추억을 질문으로","대화 카드에 ‘첫 수확 날을 어떻게 기억해?’가 적힙니다.","사진 먼저 물어보기","사진은 보관함에 남겨 두고 함께 봐도 될지 먼저 묻습니다."],["","친구의 고백","그럼, 12년 동안","네 옆에 있던 나는?","관계 목적","정우는 연인으로 만나고 싶어요. 라온은 어떤 관계를 선택할까요?","친구로 지내기","두 사람이 원하는 관계가 달라 연인 소개를 멈춥니다.","데이트 해 보기","둘 다 데이트를 원해요. 약속은 따로 정할 수 있습니다."],["","닫히는 문","내가 대답 안 하면 우린 끝이야?","아니. 오늘은 그냥 집에 가자.","답변 보류","엘리베이터 문이 닫힙니다. 라온에게 생각할 시간이 필요해요.","다음 주에 다시 보기","다음 주에 라온에게만 알려 줍니다. 정우에게 수락 신호가 가지 않아요.","먼저 연락할게","기한 없이 보류합니다. 재촉 알림도 끕니다."],["","답은 두 사람에게","나는 너랑 만나고 싶어.","너는?","서로의 선택","라온이 먼저 만남을 선택했습니다. 정우의 답을 골라 보세요.","나도 만날래","두 사람이 모두 원해 첫 대화가 열립니다.","아직 모르겠어","라온의 선택만으로는 연락처가 열리지 않아요."],["","다른 길을 택했다면","몇 년 뒤, 나한테 가족이 생겼어.","우리 약속은 여기까지 하자.","관계 상태 변경","다른 미래의 라온은 결혼 후 예전 소개를 정리하려 합니다.","새 소개 중지","새 추천 목록에서 라온이 빠집니다. 이전 대화는 남습니다.","이전 연결도 닫기","새 소개와 이전 연결을 함께 닫습니다. 가족 정보는 공개하지 않아요."],["","받지 않은 전화","다시 전화를 걸까?","이제는 보내 줘야지.","연락 경계","정우의 휴대폰에 오래전 연락처가 떠요. 어디까지 거리를 둘까요?","알림만 끄기","대화는 남고 알림만 조용해집니다.","다시 연락받지 않기","같은 계정이 메시지나 만남 요청을 보낼 수 없어요."],["","마지막 열쇠","온실 열쇠는 우편함에 뒀어.","나도 이제 새 모임에 가 보려고.","새 모임 찾기","온실을 닫은 정우가 다시 사람들을 만납니다. 어떤 자리부터 시작할까요?","조용한 산책","소수 인원이 함께 걷는 토요일 모임을 고릅니다.","원예 재능 나눔","정우가 채소 키우는 법을 알려 주고 동네 친구를 만납니다."],["","엄마의 시계","네 동생도 벌써 날짜가 떴어.","엄마, 내 시계는 내가 켤게.","본인의 동의","엄마가 대신 만남 알림을 켜고 싶어 합니다. 미루는 어떻게 할까요?","직접 시작하기","미루가 원하는 시간만 표시합니다. 가족에게는 보이지 않아요.","지금은 끄기","가족의 요청은 보류하고 미루의 시계를 그대로 둡니다."],["","넉 달 뒤","내 시계엔 넉 달이 남았어요.","그때까지 아무도 못 만나요?","만남의 속도","이안은 넉 달 뒤에 누군가를 만난다는 시계를 차고 있어요. 오늘의 만남은 어떻게 할까요?","친구부터","이안의 소개에는 ‘가볍게 대화할 친구’가 표시됩니다.","잠시 쉬기","이안이 다시 켤 때까지 소개에서 빠집니다."],["","멈춘 숫자","아직 시간이 더 필요한가 봐요.","그래도 기다릴게요.","미산출 안내","미루의 시계가 비어 있어요. 루오넬에서 비교에 필요한 답이 없으면 어떻게 보일까요?","빈칸 확인","시간 선호가 미입력 상태예요. 비교 결과는 미산출로 남습니다.","나중에 답하기","빈칸을 그대로 두고 취미 모임을 둘러볼 수 있어요."],["","친구의 알림","친구는 오늘 딱 맞춰 만났대.","난 축하한다는 말밖에 못 했어.","비교 부담 줄이기","친구의 성사 소식을 볼 때마다 미루는 조급해져요.","소식 숨기기","다른 사람의 만남 소식을 피드에서 감춥니다.","내 일정만 보기","내가 직접 고른 약속과 모임만 달력에 표시합니다."],["","왜 나만","다들 만날 시간이 뜨는데","왜 나만 비어 있지?","추천이 없을 때","미루는 화요일 새벽, 항구 근처만 골랐어요. 겹치는 일정이 없습니다.","시간 넓히기","토요일 오후를 더하면 이안과 겹치는 시간이 생깁니다.","조건 유지","원하는 조건을 지키고 새 일정이 생길 때까지 기다립니다."],["","비 오는 날의 국수","배도 끊겼는데 국수나 먹을까요?","좋아요. 일단 오늘 한 끼만.","첫 만남의 범위","낯선 이안이 저녁을 제안했어요. 미루가 편한 첫 만남을 고릅니다.","포장마차에서 30분","공개된 장소에서 식사만 하기로 제안합니다. 다음 약속은 따로 물어요.","여럿이 함께","주말 항구 산책 모임을 고릅니다. 둘만의 약속은 잡지 않아요."],["","토요일 두 시","우리, 기다리지 말고 직접 정할까요?","토요일 두 시 어때요?","겹치는 시간","이안은 토요일 두 시와 네 시가 됩니다. 미루가 가능한 시간을 고르세요.","토요일 두 시","두 시가 겹칩니다. 서로 확인하면 약속을 잡을 수 있어요.","토요일 세 시","함께 가능한 시간이 없어요. 다른 시간을 제안해 보세요."],["","마지막 배","안개 때문에 배가 못 뜬대요.","커피 두 잔 들고 어디로 갈까요?","약속 변경","결항으로 섬에 못 가게 됐어요. 두 사람이 정했던 약속은 어떻게 바꿀까요?","터미널 카페 제안","시간은 유지하고 장소 변경에 대한 답을 기다립니다.","다음 주로 미루기","기존 약속을 취소하고 두 사람에게 새 시간을 묻습니다."],["","수리점 앞에서","시계, 지금 풀어 드릴까요?","아뇨. 제 손으로 풀게요.","동의 철회","시계를 풀면 미루는 어떤 설정을 고를 수 있을까요?","알림만 중단","표시와 소리는 멈추고 미루가 입력한 선호는 남습니다.","연동 해제","시계에서 새 정보를 받지 않습니다. 기존 기록은 별도로 관리해요."],["","오늘을 고르다","이번엔 시계를 풀었어요.","오늘은 이 손을 잡을래요.","약속 최종 확인","카페로 바꾸자고 한 경우입니다. 마지막으로 이안의 선택이 남았습니다.","나도 카페로","두 사람이 확인한 토요일 두 시, 터미널 카페로 약속을 정합니다.","다시 상의하기","두 사람의 확인이 끝날 때까지 약속을 확정하지 않습니다."],["","열람 권한","내 목소리를 분석해도 좋아요.","그런데 누가 듣는 거죠?","제공 범위 선택","연구소가 해진의 음성 자료를 요청했어요. 어디까지 허용할까요?","결과만 공유","요약한 대화 취향만 보여 줍니다. 목소리 원본은 제외합니다.","공유하지 않기","녹음 자료를 보내지 않고 직접 쓴 소개만 남깁니다."],["","안정적인 두 사람","헤어질 가능성은 낮다는데요.","그게 사랑한다는 뜻인가요?","수치의 한계","실험에 참여한 두 사람이 서로의 감정을 묻습니다. 어떤 설명부터 듣고 싶나요?","겹치는 부분","두 사람은 생활 시간이 비슷해요. 그것만으로 애정의 크기는 알 수 없어요.","다른 부분","한 명은 대화를, 한 명은 혼자만의 시간을 원해요. 서로 물어볼 주제입니다."],["","검사실의 영","우리 둘이 0퍼센트라고?","뭔가 잘못됐어.","0과 미산출","극중 음성 검사와 루오넬의 지표는 다릅니다. 가상의 두 사례를 비교해 보세요.","계산된 0점","비교한 항목에서 한쪽에 필요한 부분이 전혀 채워지지 않았습니다. 감정을 판정하지 않아요.","미산출","비교에 필요한 자료가 없어 값을 낼 수 없습니다. 0점으로 표시하지 않아요."],["","낯익은 사진","저 사진 속 아이 목소리가 나요.","분명 처음 보는 가족인데.","기록 출처","해진에게 낯선 가족의 기억이 떠올랐어요. 소개에 붙은 사진을 어떻게 할까요?","출처 확인","연구용 예시 자료로 표시됩니다. 본인의 추억으로 소개하지 않아요.","프로필에서 제외","해진이 고른 사진만 남기고 출처가 불분명한 사진을 가립니다."],["","목소리의 주인","난 사람이 아니에요.","당신이 듣던 그 인공 목소리예요.","AI 사용 표시","해진의 소개 음성은 합성됐어요. 선율이 재생하기 전 어떤 정보를 볼까요?","합성 표시 확인","AI 음성이라는 표시와 본인이 확인한 문장이 함께 보입니다.","글로만 읽기","자동 재생을 끄고 확인된 문장만 읽습니다."],["","노래 대신","그럼 그날, 노래 대신","왜 내 이름을 불렀어요?","본인의 말 확인","선율은 누가 처음 자기 이름을 불렀는지 묻습니다. 해진은 어떻게 답할까요?","직접 쓰기","‘그날은 당신이 돌아봤으면 했어요.’ 해진이 직접 쓴 답으로 표시합니다.","초안 고치기","AI가 제안한 표현을 고친 뒤 해진이 확인합니다. 작성 도움을 표시합니다."],["","복제된 기억","내 기억도 복사된 거예요?","같은 얼굴이 또 있었어요.","중복 소개 신고","해진과 같은 얼굴과 소개를 쓰는 계정이 나타났어요.","검토 요청","문제가 된 소개를 검토 대기 상태로 두고 새 연결을 멈춥니다.","내 화면에서 숨기기","이 계정이 내 추천에서 빠집니다. 다른 이용자의 화면은 바뀌지 않아요."],["","만들어진 설렘","이걸 쓰면 누구든 설렌대요.","그럼 내 마음은 언제 물어봐요?","결정 유예","연구소가 인위적으로 만든 설렘이 가실 때까지 선율이 결정을 보류합니다.","내일 다시 묻기","오늘의 반응은 수락으로 쓰지 않습니다. 내일 다시 답할 수 있어요.","제안 거절하기","실험 제안과 자동 연결을 모두 닫습니다."],["","유리 너머","목소리가 달라도 믿을 수 있어요?","나한텐 직접 물어봐 줘요.","신뢰를 여는 질문","두 사람 사이엔 유리 한 장이 남았습니다. 무엇부터 물어볼까요?","기억에 대해","‘함께 들었던 소리 중에 네가 고른 건 뭐였어?’라는 질문을 꺼냅니다.","앞으로의 약속","‘다시 만날 때 어떤 이름으로 불러 줄까?’라는 질문을 꺼냅니다."],["","반납한 출입증","연구소에는 내 기록을 안 남겨요.","이제 내 이름은 내가 고를게요.","기록 관리","해진은 출입증을 반납하고 떠납니다. 어떤 정보를 남길까요?","소개 비공개","다른 사람은 소개를 볼 수 없어요. 본인은 다시 열어 볼 수 있습니다.","삭제 절차 확인","삭제 대상과 보관 기간을 확인하는 단계입니다. 실제 자료는 지우지 않습니다."]],storyNames=["온실의 두 번째 봄","두 시의 선착장","내 이름을 부른 목소리"];
function scenePick(n,choice=-1){
 const item=storyRows[n],m=Math.floor(n/10),chapter=n%10;
 if(!item)return;
 const [shot,h,a,b,feature,ask,left,result,right,other]=item;
 const info=storyNames[m]+'　·　'+(chapter+1)+' / 10';
 const route=['mutual','date','card'][m];
 const related=['두 사람이 응답하는 법','시간 맞추기','대화 카드'][m];
 let html='<small>'+info+'　·　가상 체험</small><p>'+ask+'</p>';
 html+=btn('leftPick',(choice===0?'✓　':'')+left,'answer',n)+btn('rightPick',(choice===1?'✓　':'')+right,'answer',n);
 if(choice>=0)html+='<div class="note" role="status">'+(choice===0?result:other)+'</div>';
 html+='<p><small>준비 중인 기능을 포함한 예시입니다. 정보가 저장되거나 전송되지 않습니다.</small></p>';
 html+=btn('scenePick',chapter<9?'다음 장면　›':'첫 장면으로','answer',chapter<9?n+1:n-9)+btn(route,'다른 예시로 '+related+' 체험','answer',0)+btn('sceneMenu','장면 10개 모두 보기','answer',m);
 sheet(feature,html);
}
function sceneMenu(m){sheet(storyNames[m],storyRows.slice(10*m,10*m+10).map((r,j)=>'<button class="answer" data-walk="go'+(10*m+j+1)+'">'+(j+1)+'. '+r[1]+'　·　'+r[4]+'</button>').join('')+btn('movies','다른 이야기 보기','answer'))}
function cinemaResult(){sheet('서와 윤의 두 자리','<small>은하극장　·　가상 인물</small><p>서와 윤의 궁합은 0점입니다. 루오넬에서는 이 궁합 점수를 채움지수라고 불러요. 비교한 항목에서 한쪽이 필요로 하는 부분을 상대가 채우지 못했어요. 12년간 함께한 마음의 크기는 이 숫자로 알 수 없습니다.</p><div class="note">자료가 모자라 값을 낼 수 없으면 미산출로 표시합니다.</div>'+btn('card','내일 또 만날 이유를 물어보기','answer',3)+btn('movies','다른 이야기 보기','answer'))}


const startAt=location.hash.slice(1);
if(startAt==='films')filmMenu();
if(['guide','find','score','together'].includes(startAt))handle(startAt,0);

if(startAt==='movieclub'){page='club';render(true);group(4)}
if(startAt==='talent'){tab=2;page='club';render(true)}
if(startAt==='cinema')cinemaResult();
if(/^scene([1-9]|[12][0-9]|30)$/.test(startAt))scenePick(Number(startAt.slice(5))-1);
if(Object.hasOwn(names,startAt)){page=startAt;render(true)}
if(['mutual','card','pricing','date','author','ticket'].includes(startAt))handle(startAt,0);

;(()=>{
const films={
 T:['두 자리','채움지수가 0점이어도 내일 다시 만나고 싶다면?','서와 윤처럼 점수의 뜻을 읽고 다음 만남을 묻는 질문을 골라요.','두 사람 · 채움지수'],
 A:[storyNames[0],'라온은 만나고 싶다고 했어요. 정우의 마음도 같을까요?','두 사람이 모두 동의했을 때 무엇이 열리는지 확인해요.','두 사람 · 서로의 선택',7],
 B:[storyNames[1],'미루와 이안이 둘 다 올 수 있는 시간은 언제일까요?','두 사람의 달력에서 시간이 겹쳐야 약속을 잡을 수 있어요.','약속 · 시간 맞추기',17],
 Z:[storyNames[2],'검사 결과가 0인 것과 결과를 낼 수 없는 것은 어떻게 다를까요?','해진과 선율의 대화에서 출발해 두 표시의 뜻을 살펴봐요.','두 사람 · 결과 읽기',23],
 C:['커피는 한 잔','혼자 영화를 보러 온 해준은 어디서 감상을 나눌까요?','해준처럼 한 장면을 함께 나눌 작은 모임에 참여해 봐요.','함께하기 · 동아리'],
 L:['앞줄의 웃음','은솔과 규호, 같은 시간에 영화를 볼 수 있을까요?','두 사람의 토요일 시간을 맞추고 서로의 동의까지 확인해요.','함께하기 · 시간 맞추기'],
 M:['마지막 한 바퀴','문희가 영사기 소리를 남기려면 누구에게 부탁할까요?','기범의 공개 기술을 확인하고 협업을 제안해 봐요.','함께하기 · 재능 교환'],
 P:['사진 밖의 사람','태경도 사진에 남고 싶어요. 어떤 이야기까지 공개할까요?','사진 없이 소개 문장만 공개하고 다시 나만 보도록 바꿔요.','나 · 소개 공개 범위']
};
const wrap=$('#sheet'),embedded=window.parent!==window;
let key='',n=-1,title='',active=false,prev=null;
const ctl=(a,label,css='answer')=>'<button class="'+css+'" data-walk="'+a+'">'+label+'</button>';
function top(step,copy){
 return '<div class="walkhead"><div><b>'+title+'</b><span>'+step+' / 3</span></div><div class="track t'+step+'"><i></i><i></i><i></i></div><p>'+copy+'</p></div>'
}
function endBtns(){
 const lesson=({T:'score',A:'find',B:'together',Z:'score',C:'club',L:'together',M:'work',P:'me'})[key]
 return btn('lesson','앱에서 사용하는 법　→','primary walkstart',lesson)+'<div class="walkfoot">'+ctl('again','다시 하기','outline')+ctl('all','다른 영화','outline')+(embedded?ctl('back','발표로 돌아가기','primary'):ctl('done','앱 둘러보기','primary'))+'</div>'
}
function setFocus(){
 d.scrollTop=0;const h=$('#dtitle');h.tabIndex=-1;h.focus({preventScroll:true})
}
function menu(){
 active=false;
 sheet('영화로 배우는 루오넬','<p>영화를 보거나 관심 있는 서비스부터 따라 해 보세요.</p>'+Object.entries(films).map(([k,t])=>'<div class="walkfilm"><strong>'+t[0]+'</strong><small>'+t[3]+'</small><div>'+ctl('film'+k,'▶ 영화 보기','outline')+ctl('go'+k,'가이드 투어　›','primary')+'</div></div>').join('')+ctl('scenes','상황별 장면 30개 보기'));
 setFocus()
}
function play(k){
 active=false;const portrait=matchMedia('(max-aspect-ratio:1/1)').matches;
 sheet(films[k][0],'<video playsinline controls autoplay class="walkvideo" src="/'+k+'_'+(portrait?'9x16':'16x9')+'.mp4"></video>'+ctl('go'+k,'바로 가이드 시작','primary'));
 const v=wrap.querySelector('video');v.onended=()=>{if(v.isConnected&&d.open)introWalk(k)};
 v.play().catch(()=>{});setFocus()
}
function introWalk(id){
 if(!Object.hasOwn(films,id)&&!/^([1-9]|[12][0-9]|30)$/.test(id))return menu();
 active=false;key=films[id]?id:'ABZ'[Math.floor((+id-1)/10)];
 const f=films[key];n=(films[id]?f[4]:+id)-1;
 const r=storyRows[n];title=f[0]+(r?' · '+r[1]:'');
 const copy=r?'<blockquote>“'+r[2]+'”<br>“'+r[3]+'”</blockquote><p>'+r[5]+'</p>':'<blockquote>'+f[1]+'</blockquote><p>'+f[2]+'</p>';
 sheet(r?r[4]:f[3],top(1,'영화 속 주인공이 되어 볼까요?')+copy+'<small>가상 인물로 체험해요. 신청이나 전송은 일어나지 않아요.</small>'+ctl('start',r?r[4]+' 해보기　→':({T:'0점의 의미 살펴보기',C:'은하극장 모임 열기',L:'두 사람의 시간 고르기',M:'기범의 기술 살펴보기',P:'소개 문장 확인하기'})[key]+'　→','primary walkstart')+ctl('skip','안내 없이 체험하기','answer'));
 setFocus()
}
function start(go){
 active=go;prev={plan:[...plan],agreed:[...agreed],published,join:joined.has(4),req:requests.has(0),card:cardNumber};
 if(storyRows[n])scenePick(n);
 if(key==='T')cinemaResult();
 if(key==='L'){if(go){plan=[0,1];agreed=[false,false]}schedule()}
 if(key==='C'){if(go)joined.delete(4);group(4)}
 if(key==='P'){if(go)published=false;author()}
 if(key==='M'){
  if(go){requests.delete(0);const a=talent[0];sheet(a[1]+' · '+a[0],cover(a[3])+'<p>'+a[2]+'</p><div class="note">문희의 제안　“마지막 상영 날 영사기 돌아가는 소리를 함께 녹음해 주실래요?”</div>'+btn('request','협업 제안 연습','primary',0))}
  else{tab=2;page='club';d.close();render(true)}
 }
 if(go)decorate()
}
function restore(){
 if(!active)return;
 active=false;plan=prev.plan;agreed=prev.agreed;published=prev.published;cardNumber=prev.card;
 if(prev.join)joined.add(4);else joined.delete(4);
 if(prev.req)requests.add(0);else requests.delete(0)
}
function decorate(){
 let copy='',selector='',r=storyRows[n];
 if(r){copy='두 답 중 하나를 눌러 선택에 따라 무엇이 달라지는지 확인하세요.';selector='leftPick,rightPick';wrap.querySelectorAll('[data-act="scenePick"],[data-act="sceneMenu"],[data-act="mutual"],[data-act="date"],[data-act="card"]').forEach(e=>e.remove())}
 if(key==='T'){copy='점수의 뜻을 읽고 ‘내일 또 만날 이유를 물어보기’를 누르세요.';selector='card';wrap.querySelector('[data-act="movies"]').remove()}
 if(key==='C'){copy='토요일 시간과 남은 자리를 확인한 뒤 ‘가상 참여하기’를 누르세요.';selector='join'}
 if(key==='P'){copy=published?'문장만 보이는 상태예요. 이제 ‘문장 공개 철회’를 눌러 보세요.':'소개 문장을 확인하고 ‘문장만 공개해 보기’를 누르세요.';selector='public'}
 if(key==='M'){copy='상대가 공개한 기술과 제안할 내용을 읽고 ‘협업 제안 연습’을 누르세요.';selector='request'}
 if(key==='L'){
  const same=plan[0]===plan[1];
  copy=!same?'두 사람 모두 같은 시간을 누르세요. 예를 들어 은솔의 시간을 규호와 같은 오후 2시로 바꿔 보세요.':agreed.some(Boolean)?'아직 동의하지 않은 한 사람의 동의 버튼도 눌러 보세요.':'시간이 겹쳤어요. 아래에서 두 사람의 동의 버튼을 하나씩 누르세요.';
  selector=same?'consent':'timechoice'
 }
 wrap.querySelector('.line').insertAdjacentHTML('afterend',top(2,copy));
 const targets=[...wrap.querySelectorAll(selector.split(',').map(a=>'[data-act="'+a+'"]').join(','))].filter(b=>b.dataset.act!=='consent'||!agreed[+b.dataset.val]);
 targets.forEach(b=>b.classList.add('walktarget'));setFocus();
 if(targets[0]&&targets[0].getBoundingClientRect().bottom>d.getBoundingClientRect().bottom-12)targets[0].scrollIntoView({block:'center'})
}
function finish(label,answer,more=''){
 const id=storyRows[n]?String(n+1):key;
 restore();
 sheet(label,top(3,'내 선택으로 달라진 점을 확인하세요.')+'<div class="note" role="status">'+answer+'</div>'+more+'<p><small>가상 체험을 마쳤어요. 실제 정보는 공개되거나 전송되지 않았어요.</small></p>'+endBtns());
 setFocus()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const w=b.dataset.walk,a=b.dataset.act,j=Number(b.dataset.val);
 if(!w&&a!=='walkmenu'&&!active)return;
 if(!w&&a!=='walkmenu'&&(!wrap.contains(b)||a==='close')){restore();return}
 e.stopImmediatePropagation();
 if(w||a==='walkmenu'){
  restore();
  if(a==='walkmenu'||w==='all')return menu();
  if(w.startsWith('go')){wrap.querySelector('video')?.pause();return introWalk(w.slice(2))}
  if(w.startsWith('film'))return play(w.at(-1));
  if(w==='scenes')return filmMenu();
  if(w==='again')return introWalk(storyRows[n]?String(n+1):key);
  if(w==='start'||w==='skip')return start(w==='start');
  if(w==='back'){parent.postMessage('luonel-tour-close',location.origin);return}
  if(w==='done'){d.close();return}
  if(w==='flip')return outcome(j);
 }
 if(!active)return;
 if(a==='leftPick'||a==='rightPick')return outcome(a==='leftPick'?0:1);
 if(a==='card'){handle(a,j,b);const q=wrap.querySelector('blockquote').textContent;return finish('다음 만남을 여는 질문','“'+q+'”<br>서로 다시 보고 싶은 이유를 직접 물어보세요. 점수로 두 사람의 마음을 알 수는 없어요.',wrap.querySelector('.note').outerHTML)}
 if(a==='public'){handle(a,j,b);if(!published)return finish('다시 나만 볼 수 있어요','소개 문장 공개를 철회했어요. 사진은 처음부터 공개하지 않았어요.');return decorate()}
 if(a==='timechoice'||a==='consent'){handle(a,j,b);if(agreed.every(Boolean))return finish('둘이 정한 약속',wrap.querySelector('.note').textContent+' 시간을 바꾸면 다시 동의해야 해요.');return decorate()}
 if(a==='join'){toggle(joined,j);group(j);return finish('영화 모임 참여 완료',wrap.querySelector('p').textContent+'<br>참여 인원이 한 명 늘었어요. 로비에서 마음에 남은 장면을 나눠 보세요. 모임 상세에서 참여를 취소할 수 있어요.')}
 if(a==='request'){toggle(requests,j);return finish('기범에게 보낼 제안','“마지막 상영 날 영사기 돌아가는 소리를 함께 녹음해 주실래요?”<br>재능 교환에서 먼저 제안하고 상대가 답할 때까지 기다려요. 제안만으로 협업이 확정되지는 않아요.')}
},true);
function outcome(j){
 const r=storyRows[n];scenePick(n,j);
 const value=wrap.querySelector('.note').textContent;
 finish(r[4],'<b>'+r[6+2*j]+'</b><br>'+value,'<button data-walk="flip" data-val="'+(1-j)+'" class="answer">다른 선택도 보기　·　'+r[8-2*j]+'</button>'+((n%10<9)?ctl('go'+(n+2),'다음 장면　›'):'')+(n===24?'<a href="/studio#voice" class="primary">목소리 골라 듣기</a>':''))
}
d.addEventListener('close',()=>{restore();const v=wrap.querySelector('video');if(v){v.pause();v.remove()}});
if(startAt.startsWith('tour'))introWalk(startAt.slice(4));
})();

