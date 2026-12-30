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
function show(...c){close();main.replaceChildren(...c.flat().filter(Boolean));window.scrollTo(0,0);main.focus({preventScroll:true})}
const pages={self:'나의 성향',duo:'두 사람',find:'100점 찾기',group:'여럿 비교',member:'페어 · QR'}
const tabs=()=>{$('nav').replaceChildren(...Object.entries(pages).map(([key,t])=>{const v=btn(t,()=>go(key),key===page?'on':'');if(key===page)v.setAttribute('aria-current','page');return v}))}
const empty=()=>({date:'',time:'',calendar:'양력',name:''})
let mine=empty(),other=empty(),roster=[],size=10,split=false
const sample=i=>({date:(1984+i%17)+'-'+String(i%12+1).padStart(2,'0')+'-'+(12+i%9),time:String(10+i%12).padStart(2,'0')+':20',calendar:'양력',name:i===13?'도윤':i===26?'서연':'참가자 '+(i+1)})
function birth(person,prefix='',names=true,team=false){
 const name=field(prefix+'name','이름 또는 별칭',person.name,{placeholder:'선택',maxLength:18})
 const cal=select(prefix+'calendar','달력',['양력','음력','윤달'],person.calendar)
 const date=field(prefix+'date','생년월일',person.date,{placeholder:'1995-04-23',inputMode:'numeric',required:true,maxLength:10})
 const time=field(prefix+'time','태어난 시각',person.time,{placeholder:'14:30',inputMode:'numeric',maxLength:5})
 const side=select(prefix+'team','그룹',['A','B'],person.team||'A')
 for(const [key,el] of Object.entries({name,calendar:cal,date,time,team:side})){
  const i=input(el)
  i.oninput=()=>{
   if(key==='date')i.value=i.value.replace(/\D/g,'').slice(0,8).replace(/^(\d{4})(\d)/,'$1-$2').replace(/^(.{7})(\d)/,'$1-$2')
   if(key==='time')i.value=i.value.replace(/\D/g,'').slice(0,4).replace(/^(\d{2})(\d)/,'$1:$2')
   person[key]=i.value
  }
  i.onchange=i.oninput
 }
 return div(names&&(team?h('div','grid',name,side):name),h('div','birth',cal,date,time))
}
function data(a){
 if(!/^\d{4}-\d\d-\d\d$/.test(a.date)||a.time&&!/^\d\d:\d\d$/.test(a.time))throw Error('생년월일 8자리, 시각 4자리로 입력하세요.')
 return {date:a.date,time:a.time,calendar:a.calendar}
}
const rangeHelp=()=>small('한국 출생 · 만 19세 이상 · 01:00–22:59. 시각을 비우면 12가지 대표 시각의 평균을 참고값으로 봅니다. 양력 2월 29일과 일부 절기 경계는 계산을 보류합니다.')
const garden=()=>h('div','garden',[['rose','orange'],['eucalyptus','lavender'],['geranium','frankincense']].map(items=>div(items.map(t=>pic('/'+t+'.webp')))))
const fmt=x=>x==null?'보류':(x===100?100:x>99.99?99.99:x>0&&x<.01?.01:+x.toFixed(2))+'점'
const whole=x=>x==null?'보류':x<100&&x>99||x>0&&x<1?fmt(x):Math.round(x)+'점'
const stat=(label,value,detail)=>h('div','stat',small(label),h('div','score',value),small(detail))
const intro=(t,desc)=>div(title(t),p(desc))
function go(key){
 page=key;tabs()
 if(key==='self'||key==='duo')return direct(key==='duo')
 if(key==='find')return finder()
 if(key==='group')return group()
 return members()
}
function direct(two){
 const people=two?[mine,other]:[mine]
 const head=two?intro('우리 둘의 궁합','서로 채워 주는 부분과 닮은 점, 다른 점을 살펴보세요.'):div(title('나를 이해하는',h('br'),h('em','','91가지 성향')),p('생년월일시로 대화하는 방식과 결정을 내리는 습관을 살펴보세요.'))
 const formEl=form([two?h('div','two',people.map((a,i)=>card(sub(i?'상대방':'나'),birth(a,'p'+i)))):birth(mine,'',false),rangeHelp()],two?'두 사람 궁합 보기':'나의 성향 보기',()=>compare(people,()=>direct(two)))
 const content=div(head,formEl,bar(btn('가상 예시로 보기',()=>compare(two?[sample(13),sample(26)]:[sample(13)],()=>direct(two))),flat(two?'회원 동의로 보기 →':'두 사람 궁합 →',()=>go(two?'member':'duo'))),small('직접 입력한 생년월일시는 계산 후 저장하지 않습니다. 다른 분의 정보는 허락받은 범위에서만 사용하세요.'))
 show(two?content:h('div','landing',content,garden()))
}
async function compare(people,prev){
 const {report}=await api('direct',{people:people.map(data)})
 result(report,people.map((x,i)=>x.name||(i?'상대':'나')),prev)
}
function result(r,names,prev){
 const [a,bn]=names,two=!!bn
 const parts=r.traits,interesting=[5,8,14,28,30,32].map(i=>parts[i])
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
 show(h('div','block',row(btn('← 돌아가기',prev),flat('인쇄 · PDF',()=>window.print())),h('div','intro',title(two?a+' × '+bn:a+'의 성향')),
 r.unknown&&note('시각 미상 · 가능한 대표 시각을 같은 비중으로 계산한 참고 결과입니다.'+(r.range?' 채움 범위 '+r.range.map(fmt).join(' ~ '):'')),
 chart,hd(two?'함께 이야기할 여섯 주제':'내 생활에서 확인해 보세요'),
 interesting.map(t=>panel(sub(t.name),p(t.focus?.join('  /  ')||'상황에 따라 달라질 수 있어요.'),small(t.advice))),
 hd('36개 주제 · 91가지 성향'),p(two?'각 성향의 주제 내 비중이 가까울수록 일치 점수가 높습니다. 성향 매칭은 주제별로 겹치는 부분을 평균한 별도 참고값입니다.':'각 점수는 한 주제 안에서 차지하는 상대적인 비중입니다. 잘하고 못하는 정도를 뜻하지 않습니다.'),search,lines,note('전통 해석을 응용한 대화 자료입니다. 실제 호감, 관계의 성공 확률이나 심리 진단으로 해석하지 마세요.'),bar(primary('돌아가기',prev),btn('처음으로',()=>go('self')))))
}

const directions=['서로 채움','내가 받는 채움','상대가 받는 채움']
let query={direction:0,score:100,from:1940,to:2007,band:false,skip:0}
function finder(){
 show(h('div','compact',intro('나와 100점인 생일 찾기','내 출생 시각을 기준으로 원하는 방향과 점수를 고르세요.'),
 form([birth(mine,'',false),small('이 검색은 내 출생 시각이 필요합니다.'),h('div','cols',select('direction','방향',directions.map((v,i)=>[i,v]),query.direction),select('score','목표 점수',[100,90,80],query.score)),tick('band','90점과 80점은 해당 점수대까지 포함',false,query.band),
 h('div','cols',field('from','상대 출생 연도부터',query.from,{type:'number',min:1940,max:2007,required:true}),field('to','출생 연도까지',query.to,{type:'number',min:1940,max:2007,required:true}))],'생년월일시 찾기',d=>{query={direction:+d.direction,score:+d.score,from:+d.from,to:+d.to,band:d.band,skip:0};return findNow()}),p('1940년 1월 1일부터 2007년 12월 30일까지 계산 가능한 양력 날짜와 하루 12개 대표 시각을 검색합니다. 특정인의 출생 기록이 아닙니다.')))
}
async function findNow(){
 if(!mine.time)throw Error('내가 태어난 시각을 입력해 주세요.')
 const r=await api('find',{people:[data(mine)],query})
 const value=x=>[x.mutual,x.receive,x.give][query.direction]
 const cardRow=x=>btn([div(b(x.date+'  '+x.time),small('서로 '+fmt(x.mutual)+' · 나 '+fmt(x.receive)+' · 상대 '+fmt(x.give))),h('strong','',fmt(value(x))+' ›')],()=>compare([mine,{...x,calendar:'양력',name:'가상 상대'}],findNow))
 const s=query.skip
 show(h('div','block',bar(btn('← 조건 변경',finder)),intro(directions[query.direction]+' '+query.score+(query.band&&query.score<100?'점대':'점'),r.checked.toLocaleString()+'가지 중 '+r.count.toLocaleString()+'가지 일치 · 양력 대표 시각'),
 note('출생 조건을 누르면 두 사람의 상세 해설을 봅니다. 실제 회원 여부는 동의한 모임 참여자를 대상으로만 확인합니다.'),
 h('div','list',r.count?r.result.map(cardRow):div(p('일치하는 조건이 없어요. 아래는 범위 내 최고점입니다.'),r.best&&cardRow(r.best))),
 bar(s>0&&btn('이전',()=>{query.skip-=12;return findNow()}),s+12<r.count&&primary('다음 12개',()=>{query.skip+=12;return findNow()}),btn('회원 일치 확인',()=>existCheck(query)))))
}
function group(){
 const count=field('size','검사 인원 · 2~40명',size,{type:'number',min:2,max:40,required:true})
 const mode=select('mode','비교 방식',[['all','모든 조합'],['ab','A와 B 그룹끼리']],split?'ab':'all')
 show(h('div','block',intro('여럿의 궁합 순위','비교할 인원과 방식을 선택하세요. 10명은 45쌍, 20명은 190쌍을 비교할 수 있어요.'),
 form([h('div','cols',count,mode),bar([4,10,20,40].map(n=>btn(n+'명',()=>input(count).value=n)))],'직접 입력하기',d=>{size=+d.size;split=d.mode==='ab';roster=Array.from({length:size},(_,i)=>roster[i]||{...empty(),team:i<size/2?'A':'B'});entries()}),
 bar(btn('가상 10명 체험',()=>{size=10;split=false;roster=Array.from({length:10},(_,i)=>({...sample(i),team:i<5?'A':'B'}));entries()}),btn('QR로 정보 받기',()=>go('member')))))
}
function entries(){
 const sheet=Object.assign(h('textarea'),{rows:4,placeholder:'별칭,1994-05-12,08:20,A,양력'})
 show(div(bar(btn('← 인원 설정',group)),hd(size+'명 · '+(split?'그룹 간 비교':'전체 비교')),p('시각을 모르면 비워 두세요. 이름은 이 화면에서만 사용합니다.'),rangeHelp(),
 h('details','',h('summary','','표에서 여러 줄 붙여넣기'),p('이름, 생년월일, 시각, 그룹, 달력 순으로 쉼표 또는 탭으로 구분해 한 줄에 한 명씩 넣으세요.'),sheet,btn('입력란에 적용',()=>{
 const rows=sheet.value.trim().split(/\r?\n/);if(rows.length!==size)throw Error(size+'명에 맞춰 주세요.')
 roster=rows.map((l,i)=>{const [name,date='',time='',team,calendar]=l.split(/[,\t]/).map(x=>x.trim());return {name:name.slice(0,18),date:date.replace(/\D/g,'').replace(/^(\d{4})(\d\d)(\d\d)$/,'$1-$2-$3'),time:time.replace(/^(\d\d)(\d\d)$/,'$1:$2'),calendar:['음력','윤달'].includes(calendar)?calendar:'양력',team:['A','B'].includes(team)?team:roster[i].team}});entries()})),
 form([h('div','grid roster',roster.map((x,i)=>card(pill((i+1)+'번'),birth(x,'p'+i, true,split))))],'궁합 순위 보기',async()=>{
 const teams=split?roster.map(x=>x.team):null
 if(split&&new Set(teams).size!==2)throw Error('A와 B 그룹을 모두 지정해 주세요.')
 const {scores}=await api('group',{people:roster.map(data),teams})
 ranks(scores,roster,entries,(a,b,prev)=>compare([a,b],prev))
 })))
}
function ranks(scores,list,prev,open){
 const results=h('div','list'),name=i=>list[i].name||'참가자 '+(i+1)
 let limit=30
 function paint(){
 const again=()=>ranks(scores,list,prev,open)
 results.replaceChildren(...scores.slice(0,limit).map(({i,j,mutual,similar,range},n)=>btn([div(b((n+1)+'  '+name(i)+' × '+name(j)),small('성향 '+fmt(similar)+(range?' · 시각 미상 참고 범위 '+range.map(fmt).join('~'):''))),h('strong','',fmt(mutual)+' ›')],()=>open(list[i],list[j],again))))
 if(limit<scores.length)results.append(btn('30쌍 더 보기',()=>{limit+=30;paint()}))
 }
 paint();show(h('div','block',bar(btn('← 돌아가기',prev)),intro('궁합 순위',list.length+'명 · '+scores.length+'쌍을 채움지수가 높은 순서대로 보여 드립니다. 이름을 눌러 해설을 확인하세요.'),small('같은 사람이 여러 쌍에 포함될 수 있습니다. 출생 시각이 없으면 대표 시각의 평균을 사용합니다.'),results))
}
function help(){modal('이용 안내',p('나의 성향은 한 명, 두 사람은 나와 상대의 생년월일시를 직접 입력합니다. 여럿 비교에서 인원과 그룹을 정할 수 있어요.'),rangeHelp(),p('채움지수는 서로 부족한 방향을 얼마나 채우는지 봅니다. 성향 점수는 닮은 정도입니다. 연애 성공 확률이나 건강 진단이 아닙니다.'),p('홈 화면에 추가하려면 iPhone Safari의 공유 메뉴 또는 Android Chrome의 설치 메뉴를 사용하세요.'),btn('확인',close))}
$('#guide').onclick=help;$('#logo').onclick=()=>go('self')
$('#clear').onclick=()=>{mine=empty();other=empty();roster=[];go('self');tell('직접 입력한 내용을 지웠어요. 모임 기록은 페어에서 따로 지워 주세요.')}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{})
const modes={admin:'관리자만 전체 순위 보기',one:'각자 내 상위 1명 보기',three:'각자 내 상위 3명 보기',member:'서로 동의한 두 사람만 보기'}
const until=v=>new Date(v).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
const base=(...c)=>show(h('div','block',...c))
const limited=k=>k==='one'||k==='three'
function newEvent(){
 const mode=select('kind','결과 공개 방식',Object.entries(modes),'admin')
 const info=note('관리자가 전체 순위와 관계 해설을 확인해요. 참가자에게 다른 사람의 정보는 보이지 않아요.')
 input(mode).onchange=e=>info.textContent=e.target.value==='admin'?'관리자만 전체 순위와 제출 정보를 확인해요.':e.target.value==='member'?'공개에 동의한 참여자끼리 요청하고 수락하면 서로의 궁합과 해설을 볼 수 있어요.':'개설자를 포함해 누구도 전체 순위를 볼 수 없어요. 참가자마다 본인의 상위 결과만 보여요.'
 base(intro('QR로 모임 시작하기','회원 가입 없이 만들 수 있어요. 참가자는 휴대폰으로 QR을 스캔합니다.'),
 form([field('title','모임 제목','',{required:true,maxLength:32,placeholder:'예시 · 토요일 독서 모임'}),h('div','cols',field('limit','정원 · 2~40명','10',{type:'number',min:2,max:40,required:true}),select('groups','매칭 범위',[['all','모든 조합'],['split','A · B 그룹 간']], 'all')),mode,info,
 tick('ok','만 19세 이상입니다. 참여자의 동의 범위 안에서만 이용하고, 24시간 안에 모임이 종료되는 것을 확인했습니다.',true)],'모임 QR 만들기',d=>change('organize',{...d,limit:+d.limit,groups:d.groups==='split'})),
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
const mini=x=>h('div','inline',x.photo?pic(x.photo,'avatar'):h('span','initial',x.name.slice(0,1)),div(b(x.name),x.team&&small(x.team+' 그룹')))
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
   admin&&small('참가자가 동의하고 제출하면 자동으로 명단에 추가됩니다. 새로고침해 확인하세요.'),
   admin&&bar(primary('전체 순위와 해설 보기',async()=>{const v=await api('rank');ranks(v.scores,v.list,members,paired)})),
   admin?s.list.map(x=>panel(row(mini(x),btn('제외',()=>ask(x.name+' 님을 제외할까요?','관련 기록을 삭제합니다.',()=>change('remove',{target:x.id})))),x.raw&&p([x.raw.calendar,x.raw.date,x.raw.time||'시간 미상'].join(' · ')),contact(x))):note('이 방식에서는 개설자도 참가 명단과 전체 순위를 볼 수 없습니다. 각자 자기 기기로 결과를 확인하세요.'),
   bar(btn(s.paused?'다시 받기':'접수 중단',()=>ask('접수 방식을 바꿀까요?','기존 QR과 대기 신청은 만료됩니다.',()=>change('pause'))),endBtn()))
  return
 }
 const me=s.me
 const actions=bar(primary('내 성향 보기',async()=>{const v=await api('self');result(v.report,[me.name],members)}),btn('내 정보 공개 설정',()=>settings(s)),s.kind==='member'&&btn(me.push?'알림 끄기':'요청 알림 받기',()=>pushSetup(me.push)),leaveBtn())
 const panelTitle=div(introBox,hd(me.name+' 님'),actions)
 const foot=s.url&&div(h('details','',h('summary','','모임 QR 다시 보기'),codeBlock(s)),endBtn())
 if(s.kind==='admin')return base(panelTitle,note('제출했습니다. 다른 사람과의 순위는 관리자만 볼 수 있어요.'))
 if(!me.show)return base(panelTitle,note('소개가 비공개입니다. 공개 설정에서 매칭에 참여할 수 있어요.'),foot)
 if(limited(s.kind)){
  const {list}=await api('top')
  return base(panelTitle,hd('나와 잘 맞는 사람'),small('같은 모임에서 공개한 사람만 비교해요. 참여자가 바뀌면 순위도 달라집니다.'),
   list.length?list.map((x,i)=>panel(row(pill((i+1)+'위'),mini(x)),h('div','score',fmt(x.score.mutual)),small('성향 '+fmt(x.score.similar)+(x.score.range?' · 시각 미상 참고값':'')),contact(x),bar(btn('관계 해설 보기',()=>paired(null,x))))):note('다른 참여자를 기다리고 있어요. 잠시 뒤 새로고침해 주세요.'),foot)
 }
 base(panelTitle,hd('루오넬 페어'),small('요청을 보낸 뒤 상대가 수락하면 서로의 해설과 공개한 정보를 확인할 수 있습니다.'),
  s.list.length?s.list.map(x=>panel(mini(x),x.ok&&contact(x),x.incoming&&!x.ok&&p('매칭 요청이 왔습니다.'),bar(x.ok?primary('우리 궁합 보기',()=>paired(null,x)):x.out?pill('응답 대기'):primary(x.incoming?'동의하고 보기':'매칭 요청',()=>ask('두 사람의 정보를 공유할까요?','상대방도 동의하면 궁합과 성향 해설을 공유합니다. 알림을 허용한 상대에게 알림이 갑니다.',()=>change('accept',{target:x.id,confirm:true}))),x.out&&btn(x.ok?'연결 끊기':'요청 취소',()=>change('cancel',{target:x.id})),!x.ok&&btn('거절 · 숨기기',()=>change('decline',{target:x.id}))))):note('아직 공개한 참여자가 없어요.'),foot)
}


function settings(s){
 const me=s.me
 modal('공개와 동의 관리',form([s.kind!=='admin'&&tick('show','같은 모임에서 별칭과 사진을 공개하고 매칭에 참여합니다.',false,me.show),
 s.kind!=='admin'&&tick('contact','매칭된 상대도 연락처 공개를 선택하면 내 연락처를 보여 줍니다.',false,me.contact),
 s.kind!=='admin'&&tick('listed','다른 참여자의 검색 조건과 일치할 때 내 이름 없이 일치 여부만 알립니다.',false,me.listed),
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
 const description=admin?'모임 관리자만 별칭, 선택한 사진과 연락처, 순위와 관계 해설을 봅니다. 생년월일시 원문은 별도 선택한 경우에만 관리자에게 보여요.':limited(s.kind)?'본인의 상위 결과만 봅니다. 내가 다른 사람의 상위 결과에 들면 상대에게 내 별칭, 사진과 둘의 성향 및 관계 해설이 보입니다.':'공개에 동의한 사람끼리 별칭과 사진을 보고 서로 수락하면 궁합과 성향 해설을 확인합니다.'
 base(pill(modes[s.kind]),title(s.title),p(description),
 form([field('alias','내 이름 또는 별칭','',{required:true,maxLength:18}),s.groups&&select('team','내 그룹',['A','B'],'A'),birth(a,'',false),rangeHelp(),optional,
 note('루오넬은 모임의 진단과 매칭을 위해 출생 정보로 만든 계산값과 제공한 정보를 '+until(s.until)+'까지 저장합니다. 동의를 거절하면 모임에 참여하지 않습니다. 페어 메뉴에서 언제든 내 기록을 삭제할 수 있어요.'),
 tick('adult','본인 정보이며 만 19세 이상입니다.',true),tick('ok','위 목적과 보관 기간 및 결과 제공 범위를 읽고 참여에 동의합니다.',true),
 admin?tick('raw','관리자에게 생년월일시 원문도 제공합니다. 선택 사항입니다.'):tick('show','이 모임의 매칭을 위해 별칭과 사진, 위 범위의 결과를 공개합니다.',limited(s.kind)),
 !admin&&tick('contact','상대도 공개하면 매칭 결과에 내 연락처와 주소를 함께 보여 줍니다.'),
 !admin&&tick('listed','내 이름을 표시하지 않고 다른 참여자의 점수 조건과 일치하는지 알려 줍니다.')],
 '동의하고 참여하기',async d=>{
  const {alias,phone,email,insta,address,team,adult,ok,show,contact,raw,listed}=d
  await change('submit',{room,ticket,name:alias,team,phone,email,insta,address,adult,ok,show,contact,raw,listed,kind:s.kind,permission:'pair-1',birth:data(a),photo:await resize(d.image)})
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
 await go(Object.hasOwn(pages,hash)?hash:'self')
}
navigator.serviceWorker?.addEventListener('message',run(()=>go('member')))
window.addEventListener('hashchange',run(route))
run(route)()
}
