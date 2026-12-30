'use strict';
const API='https://lecture-check-c972b2a6.ryujean77.workers.dev/v1';
const $=s=>document.querySelector(s);
function el(tag,text='',css=''){
  const e=document.createElement(tag);
  e.textContent=text;e.className=css;return e;
}
function btn(text,css,onclick){
  const button=el('button',text,css);button.type='button';button.onclick=onclick;return button
}
const states={pending:'승인 대기',approved:'승인 완료',returned:'수정 요청',cancelled:'요청 취소'};
const actions={send:'강사 요청',resend:'수정 후 재요청',approve:'기관 승인',return:'기관 수정 요청',cancel:'요청 취소',renew:'링크 재발급'};
const ticket=location.hash.slice(1);
const role={t:'teacher',g:'office',m:'admin'}[ticket[0]];
const form=$('#editor');
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
const duration=m=>(m>=60?Math.floor(m/60)+'시간 ':'')+(m%60?m%60+'분':'');
const stamp=s=>s.slice(0,10)+' '+s.slice(11,16);
const expiry=t=>stamp(new Date(t+32400000).toISOString());
let today='',requestKey='',editing=null,items=[],offset=0,revision=0,busy=false,loading=false,done=false;
const expired=r=>r.expires<=Date.now()+offset;
function announce(message='',error=false){
  $('#notice').textContent=message;$('#notice').className=error?'error':'success';
  $('#notice').hidden=!message;
}
function finish(title,detail){
  done=true;$('main').hidden=true;$('#sync').hidden=true;$('#indicator').textContent='';
  announce();$('#gate').replaceChildren(el('h1',title),el('p',detail));$('#gate').hidden=false;
  window.scrollTo(0,0)
}
async function call(payload){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch(API,{method:'POST',headers:{Authorization:'Bearer '+ticket,'Content-Type':'application/json'},
      body:JSON.stringify(payload),credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
    const data=await response.json();
    if(!response.ok)throw Object.assign(new Error(data.error),{status:response.status});
    offset=data.now-Date.now();today=data.today;return data
  }catch(e){
    if(e.status)throw e;
    throw new Error('서버 연결을 확인하고 새로고침하세요. 처리 여부가 불확실하면 강사에게 확인해 주세요.')
  }finally{clearTimeout(timer)}
}
function failure(e){
  if([403,410].includes(e.status))finish('링크를 사용할 수 없습니다',e.message);
  else{announce(e.message,true);$('#notice').scrollIntoView({block:'nearest'});$('#indicator').textContent='요청을 확인하세요.'}
}
async function submit(payload,message,after){
  if(done||busy)return;
  busy=true;revision++;document.body.classList.add('busy');
  try{
    const result=await call(payload);
    if(role==='office'){
      finish(result.status==='approved'?'강의를 승인했습니다':'수정을 요청했습니다',
        '요청 '+result.id+'번의 처리 결과가 강사 화면에 반영됩니다. 이 링크는 닫혔습니다.');
      return
    }
    if(after)after();
    announce(message);window.scrollTo(0,0)
  }catch(e){failure(e)}
  finally{
    busy=false;document.body.classList.remove('busy');
    if(!done)await refresh(true)
  }
}
async function refresh(force=false){
  if(done||busy||loading&&!force)return;
  const seq=++revision;loading=true;
  try{
    const data=await call({action:'list'});
    if(done||seq!==revision)return;
    const first=$('main').hidden;
    const old=items;
    const changed=JSON.stringify(old)!==JSON.stringify(data.items);
    items=data.items;
    $('#gate').hidden=true;$('main').hidden=false;$('#'+role).hidden=false;
    if(role==='teacher'){
      if(first&&!items.length)openEditor();
      if(editing&&!items.some(r=>r.id===editing.id&&r.status==='returned'&&r.version===editing.version)){
        closeEditor();announce('다른 화면에서 수정된 요청입니다. 최신 내용을 확인하세요.')
      }
      const recent=items.find(r=>['approved','returned'].includes(r.status)&&old.some(x=>x.id===r.id&&x.status==='pending'));
      if(recent){
        announce('요청 '+recent.id+'번 · '+(recent.status==='approved'?'기관이 승인했습니다.':'담당자가 수정을 요청했습니다.'));
        $('#filter').value=''
      }
    }
    if(first||changed||force||document.querySelector('.yellow')&&items.some(r=>r.status==='pending'&&expired(r)))render();
    $('#indicator').textContent=role==='office'?'열람만으로는 승인되지 않습니다.':'연결됨 · 10초마다 자동 확인'
  }catch(e){if(seq===revision&&!done)failure(e)}
  finally{if(seq===revision)loading=false}
}
function sharing(r){
  const box=el('section','','share');
  const link=location.origin+location.pathname+'#'+r.ticket;
  const message='[강사사인] 강의 내역 확인을 부탁드립니다. 가입 없이 승인하거나 수정을 요청하실 수 있습니다.\n'+expiry(r.expires)+'까지 (한국 시간)\n'+link;
  const info=el('p',expired(r)?'기한이 지났습니다. 링크를 재발급하세요.':expiry(r.expires)+'까지 · 이 요청 한 건만 열립니다. 담당자와의 1:1 채팅에 보내세요.');
  box.append(info);
  const copy=async()=>{
    try{await navigator.clipboard.writeText(message);info.textContent='요청 문구와 링크를 복사했습니다. 카카오톡에 붙여넣으세요.'}
    catch{
      let field=box.querySelector('textarea');
      if(!field){field=el('textarea');field.readOnly=true;field.rows=5;field.setAttribute('aria-label','복사할 카카오톡 문구');box.append(field)}
      field.value=message;field.focus();field.select();field.setSelectionRange(0,message.length);
      info.textContent='아래 문구를 길게 눌러 복사한 뒤 카카오톡에 붙여넣으세요.'
    }
  };
  if(!expired(r)){
    box.append(btn('카카오톡으로 공유','yellow',async()=>{
      if(!navigator.share){await copy();return}
      try{
        await navigator.share({title:'강의 확인 요청',text:message});
        info.textContent='카카오톡 대화방에서 전송 여부를 확인하세요.'
      }catch(e){if(e.name!=='AbortError')await copy()}
    }),btn('요청 문구와 링크 복사','outline',copy));
    box.append(el('small','공유 목록에서 카카오톡을 선택하세요. 목록이 없으면 복사해서 보내세요.'))
  }
  const tools=el('div','','tools');
  for(const [action,title] of [['renew','링크 재발급'],['cancel','요청 취소']]){
    tools.append(btn(title,'plain',()=>{
      if(confirm(title+' 시 기존 링크는 즉시 닫힙니다. 진행할까요?'))
        submit({action,id:r.id,version:r.version,ticket:r.ticket},action==='cancel'?'요청을 취소했습니다.':'새 링크를 보내세요. 이전 링크는 닫혔습니다.')
    }))
  }
  box.append(tools);return box
}

let stage=0;
const screens=['basics','schedule','review'];
function displayStep(index){
  stage=index;
  screens.forEach((s,i)=>$('#'+s).hidden=i!==stage);
  $('#prev').hidden=stage===0;
  $('#step').textContent=(stage+1)+' / 3';
  $('progress').value=stage+1;
  $('#send').textContent=stage===2?(editing?'수정한 링크 만들기':'확인 요청 링크 만들기'):'다음';
  if(stage===2){
    const f=form.elements;
    const summary=$('#summary');
    summary.replaceChildren(el('h3',f.course.value),el('p',f.org.value+' · '+$('#total').textContent));
    for(const row of readRows())summary.append(el('div',row.date+'　'+row.start+' – '+row.end+' · 휴게 '+row.pause+'분'))
  }
  window.scrollTo(0,0)
}
function openEditor(record=null){
  editing=record;requestKey=random();form.reset();
  const data=record?.data||{org:'연습 교육원',course:'기록 실습 예시',teacher:items[0]?.data.teacher||'강사 A',place:'',
    rows:[{date:new Date(Date.parse(today)-86400000).toISOString().slice(0,10),start:'13:00',end:'14:30',pause:0}]};
  for(const input of form.querySelectorAll('.fields input')){input.setCustomValidity('');input.value=data[input.name]}
  $('#reason').hidden=!record;
  $('#reason').textContent=record?'수정 요청　'+record.events.at(-1).note:'';
  $('#rows').replaceChildren();data.rows.forEach(r=>appendRow(r));
  $('#compose').hidden=true;form.hidden=false;$('#closeForm').hidden=!items.length;
  document.body.classList.add('editing');
  refreshTotal();displayStep(0)
}
function closeEditor(){
  editing=null;form.hidden=true;$('#compose').hidden=false;document.body.classList.remove('editing')
}
$('#prev').onclick=()=>displayStep(stage-1);
$('#compose').onclick=()=>{announce();openEditor()};
$('#closeForm').onclick=closeEditor;
function appendRow(data){
  const root=$('#rows');
  if(root.children.length>=4)return;
  const block=$('#session').content.firstElementChild.cloneNode(true);
  block.open=!data||!root.children.length;
  const fields=block.querySelectorAll('input');
  fields[0].max=today;
  [data?.date||'',data?.start||'13:00',data?.end||'14:30',data?.pause??0].forEach((v,i)=>fields[i].value=v);
  block.querySelector('button').onclick=()=>{if(root.children.length>1){block.remove();refreshTotal()}};
  root.append(block)
}
$('#add').onclick=()=>{appendRow();refreshTotal();$('#rows').lastElementChild.querySelector('input').focus()};
const minute=t=>t?Number(t.slice(0,2))*60+Number(t.slice(3,5)):NaN;
function readRows(){
  return [...$('#rows').children].map(block=>{
    const [date,start,end,pause]=[...block.querySelectorAll('input')].map(e=>e.value);
    return {date,start,end,pause:Number(pause)}
  })
}
function refreshTotal(){

  const rows=readRows();let total=0,valid=true;
  rows.forEach((r,i)=>{
    const block=$('#rows').children[i],fields=[...block.querySelectorAll('input')];
    fields.forEach(f=>f.setCustomValidity(''));
    const a=minute(r.start),b=minute(r.end),length=b-a-r.pause;
    if(b<=a)fields[2].setCustomValidity('종료 시각을 시작보다 늦게 입력하세요.');
    else if(length<=0)fields[3].setCustomValidity('휴게 시간이 너무 깁니다.');
    if(r.date&&rows.slice(0,i).some(t=>t.date===r.date&&minute(t.start)<b&&minute(t.end)>a))
      fields[0].setCustomValidity('같은 날의 수업이 겹칩니다.');
    const ok=fields.every(f=>f.validity.valid);
    valid=valid&&ok; total+=length;
    block.querySelector('summary').textContent=(i+1)+'회　'+(r.date||'날짜 선택')+'　'+r.start+' – '+r.end+'　'+(ok?length+'분':'확인 필요');
    block.querySelector('button').disabled=rows.length===1
  });
  $('#add').disabled=rows.length===4;
  $('#total').textContent=rows.length+'회 · '+(valid?duration(total):'일정 확인 필요')
}
form.addEventListener('input',e=>{{e.target.setCustomValidity('');refreshTotal()}});
form.addEventListener('invalid',e=>{const block=e.target.closest('details');if(block)block.open=true},true);

form.onsubmit=e=>{
  e.preventDefault();
  const panel=$('#'+screens[stage]);
  for(const field of panel.querySelectorAll('input')){
    if(field.required&&!field.value.trim())field.setCustomValidity('내용을 입력해 주세요.');
    if(!field.reportValidity())return
  }
  if(stage===1){
    const i=readRows().findIndex(s=>Date.parse(s.date+'T'+s.end+':00+09:00')>Date.now()+offset);
    if(i>=0){
      const input=$('#rows').children[i].querySelectorAll('input')[2];
      input.setCustomValidity('이미 끝난 수업 시간을 입력해 주세요.');input.reportValidity();return
    }
  }
  if(stage<2){displayStep(stage+1);return}
  const data={rows:readRows()};
  for(const f of form.querySelectorAll('.fields input'))data[f.name]=f.value.trim()||'미기재';
  submit({action:editing?'resend':'send',key:requestKey,confirmed:true,id:editing?.id,version:editing?.version,data},
    '링크가 준비됐어요. 카톡으로 담당자에게 보내세요.',()=>{closeEditor();$('#filter').value=''})
};

function decision(r){
  const node=$('#decision').content.firstElementChild.cloneNode(true);
  const check=node.querySelector('input'),approve=node.querySelector('.approve'),reason=node.querySelector('textarea');
  const base={id:r.id,version:r.version};
  check.onchange=()=>approve.disabled=!check.checked;
  approve.onclick=()=>{
    if(check.checked)
      submit({...base,action:'approve',confirmed:true},'승인 완료 · 강사와 관리자 화면에 반영됩니다.')
  };
  reason.oninput=()=>reason.setCustomValidity('');
  node.querySelector('.return').onclick=()=>{
    if(!reason.value.trim()){reason.setCustomValidity('강사에게 알릴 수정 내용을 적어 주세요.');reason.reportValidity();return}
    submit({...base,action:'return',note:reason.value.trim()},'강사에게 수정을 요청했습니다.')
  };
  return node
}
function card(r){
  const d=r.data;
  const item=el('article','','record');
  item.dataset.id=r.id;item.dataset.version=[r.version,r.status].join('-');
  const top=el('div','','line');
  top.append(el('small','요청 '+r.id+' · '+r.version+'판'),el('strong',states[r.status],'badge '+r.status));
  item.append(top,el('h3',d.course),el('p',d.org+' · '+d.teacher+' · '+d.place));
  const list=el('div','','schedule');
  for(const row of d.rows){
    const line=el('div');
    for(const value of [row.date,row.start+' – '+row.end,'휴게 '+row.pause+'분',row.minutes+'분'])line.append(el('span',value));
    list.append(line)
  }
  item.append(list,el('strong','총 '+d.rows.length+'회　'+duration(d.total),'sum'));
  const event=r.events.at(-1);
  if(r.status==='returned')item.append(el('p','수정 사유　'+event.note,'reason'));
  if(r.status==='approved')item.append(el('p',stamp(event.stamp)+' 담당자 승인 · 테스트용','signed'));
  const history=el('details','','timeline');
  history.append(el('summary','처리 이력 · '+r.events.length+'건'));
  r.events.forEach(e=>history.append(el('p',stamp(e.stamp)+'　'+e.version+'판 · '+actions[e.action]+(e.note?' / '+e.note:''))));
  if(role!=='office')item.append(history);
  if(role==='teacher' && r.status==='pending')item.insertBefore(sharing(r),list);
  if(role==='teacher'&&r.status==='returned')item.append(btn('수정 후 다시 요청하기','primary',()=>{announce();openEditor(r)}));
  if(role==='office'&&r.status==='pending')item.append(decision(r));
  if(r.status==='approved'){

    if(role==='teacher')item.append(el('p','이력에 추가됐어요. 30일 안에 본인 PC의 강사 화면을 열면 이력서와 계획서를 보낼 수 있어요.'));
    item.append(btn('승인 내역 인쇄 / PDF','outline',()=>{
      item.classList.add('printing');window.print()
    }))
  }
  return item
}
window.onafterprint=()=>document.querySelectorAll('.printing').forEach(e=>e.classList.remove('printing'));


function render(){
  const admin=role==='admin';
  $('#listTitle').textContent=admin?'전체 요청':role==='office'?'검토할 강의':'내 요청 내역';
  if(role==='office'){
    $('#filter').hidden=true;$('#officeHint').textContent='회원가입이 필요 없습니다. '+expiry(items[0].expires)+'까지 (한국 시간)'
  }
  if(admin){
    const stats=$('#stats');stats.replaceChildren();
    for(const k of ['pending','returned','approved']){
      const stat=el('div',states[k]);stat.append(el('b',items.filter(i=>i.status===k).length+'건'));stats.append(stat)
    }
  }
  $('#compose').hidden=!form.hidden;
  const filter=$('#filter').value;
  const selected=items.filter(r=>!filter||r.status===filter).sort((a,b)=>b.events.at(-1).stamp.localeCompare(a.events.at(-1).stamp)||b.id-a.id);
  const records=$('#records');
  records.replaceChildren(...selected.map(card));
  if(!selected.length)records.append(el('p','아직 표시할 요청이 없습니다.','empty'))
}
$('#filter').onchange=render;
$('#sync').onclick=()=>{announce();refresh(true)};
window.addEventListener('hashchange',()=>location.reload());
window.addEventListener('pageshow',e=>{if(e.persisted)refresh(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
if(window.top!==window.self||!role||!(/^[tgm][01][a-f0-9]{48}$/).test(ticket)){
  finish('전용 링크로 열어 주세요','기관 담당자는 카카오톡으로 받은 링크 전체를 열어 주세요. 강사는 전용 QR로 접속하세요.')
}else{
  document.body.className=role;
  $('#role').textContent={teacher:'강사',office:'기관 담당자',admin:'관리자'}[role]+' · 테스트';
  refresh();
  if(role!=='office')setInterval(()=>{if(!document.hidden)refresh()},10000)
}
