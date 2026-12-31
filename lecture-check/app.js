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
function mobileKey(){
  try{
    const k='lecture-check:phone:1';
    let t=localStorage.getItem(k);
    if(!/^t2[a-f0-9]{48}$/.test(t)){
      t='t2'+Array.from(crypto.getRandomValues(new Uint8Array(24)),n=>n.toString(16).padStart(2,'0')).join('');
      localStorage.setItem(k,t)
    }
    return t
  }catch{return ''}
}
const authKey='lecture-check:oauth';
let pendingLogin=null,verified=null,drive=null,pinReady=false;
const receipt=location.hash.match(/^#google-([a-f0-9]{64}|expired)$/)?.[1];
if(receipt){
  try{pendingLogin=JSON.parse(sessionStorage.getItem(authKey));sessionStorage.removeItem(authKey)}catch{}
  const original=pendingLogin?.guest;
  history.replaceState(null,'',location.pathname+'?mobile=1'+(/^g2[a-f0-9]{48}$/.test(original)?'#'+original:''))
}
const fragment=location.hash.slice(1);
const phone=!fragment&&new URLSearchParams(location.search).has('mobile');
const ticket=phone?mobileKey():fragment;
const role={t:'teacher',g:'office',m:'admin',v:'reader'}[ticket[0]];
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
async function call(payload,auth=ticket){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),payload.action==='sendPin'?26000:12000);
  try{
    const response=await fetch(API,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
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
      if(result.issued){
        $('#gate').replaceChildren(el('h1','확인서를 발급했어요'),el('p','강사에게도 같은 기록이 보입니다. 창을 닫기 전에 PDF를 보관하세요.'));
        $('#gate').append(issuedPanel(result.issued,false,result.document))
      }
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
    const changed=JSON.stringify(old)!==JSON.stringify(data.items)||JSON.stringify(drive)!==JSON.stringify(data.drive||null);
    drive=data.drive||null;
    pinReady=data.pinReady===true;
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
  const link=publicURL()+'#'+r.ticket;
  const message='[강사사인] 강의 내역 확인을 부탁드립니다. '+(r.mailRequired?'업무 메일로 인증번호를 받아 확인 후 발급해 주세요. 가입은 필요 없어요.':'가입 없이 승인하거나 수정을 요청하실 수 있습니다.')+'\n'+expiry(r.expires)+'까지 (한국 시간)\n'+link;
  const info=el('p',expired(r)?'기한이 지났습니다. 링크를 재발급하세요.':expiry(r.expires)+'까지 · 이 요청 한 건만 열립니다. 담당자와의 1:1 채팅에 보내세요.');
  if(r.mailRequired)box.append(el('strong','담당자 이메일 확인 필요'));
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
  $('#mailChoice').hidden=$('#mailHelp').hidden=!phone;
  $('#needMail').checked=phone&&(!record||record.mailRequired===true);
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
  submit({action:editing?'resend':'send',key:requestKey,confirmed:true,id:editing?.id,version:editing?.version,data,mailRequired:phone&&$('#needMail').checked},
    '링크가 준비됐어요. 카톡으로 담당자에게 보내세요.',()=>{closeEditor();$('#filter').value=''})
};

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
  if(role==='teacher'&&r.status==='approved')item.append(issuedPanel(r,true));
  if(phone)item.append(btn('기록 삭제','plain erase',()=>{if(confirm('서비스의 기록과 대조 링크가 사라집니다. 이미 저장한 Drive 파일은 남습니다. 삭제할까요?'))submit({action:'erase',id:r.id,version:r.version,confirmed:true},'기록을 삭제했어요.')}));
  return item
}

// The key is supplied with the verifier, never read from the selected file.
const trustedKeys={1:'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE1AD+a3yFXrRnSJw8KCCdYeO+dFmc2uMKcusAJTRZnEXlW3B/UVBQ0YmW5EMJDwIK5517cmKdNKuEuPcGV1hKhQ=='};
const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function readSeal(file){
  if(!file||file.size>16000000)throw Error('강사사인에서 저장한 16MB 이하의 PDF를 선택해 주세요.');
  const head=new TextDecoder().decode(await file.slice(0,32768).arrayBuffer());
  const encoded=head.match(/^%PDF-1\.4\n%EduSeal-v1\n((?:%[A-Za-z0-9+/=.]{1,100}\n)+)%EndSeal\n/);
  if(!encoded)throw Error('이 파일에서 발급 기록을 찾지 못했어요. 이전 버전이나 다시 인쇄한 PDF는 대조할 수 없어요.');
  const chunks=encoded[1].replace(/[%\n]/g,'').split('.');
  if(chunks.length!==2)throw Error('발급 기록을 읽을 수 없어요.');
  if(!globalThis.crypto?.subtle)throw Error('이 브라우저에서는 확인할 수 없어요. 기본 브라우저에서 다시 열어 주세요.');
  try{
    const [bytes,sig]=chunks.map(unpack);
    const key=await crypto.subtle.importKey('spki',unpack(trustedKeys[1]),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,bytes))throw Error();
    const value=JSON.parse(new TextDecoder().decode(bytes));
    if(value.type!=='EduSeal.trial.v1'||value.method!=='link')throw Error();
    if(value.wholeFile===1){
      const blob=new Uint8Array(await file.arrayBuffer());
      const suffix=new TextDecoder().decode(blob.slice(-144));
      const marker=suffix.match(/%EduSeal-File-v1 ([A-Za-z0-9+/]{86}==)\n%%EOF\n$/);
      if(!marker||!suffix.endsWith(marker[0]))throw Error();
      const body=blob.slice(0,blob.length-marker[0].length+6);
      body.set(new TextEncoder().encode('%%EOF\n'),body.length-6);
      if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,unpack(marker[1]),body))throw Error()
    }
    return value
  }catch{throw Error('기록 서명이 일치하지 않아요. 발급 당시 저장한 파일을 다시 선택하세요.')}
}
function archiveView(gate){
  const element=(tag,txt)=>{const node=document.createElement(tag);node.textContent=txt;return node};
  const input=document.createElement('input');
  input.type='file';input.accept='.pdf,application/pdf';input.id='pdf';
  const label=element('label','보관한 확인서 PDF 선택');label.htmlFor=input.id;
  const report=element('article','');report.setAttribute('aria-live','polite');
  gate.replaceChildren(element('h1','보관한 확인서 대조'),element('p','30일이 지나도 발급 당시의 기록을 읽을 수 있어요. 파일은 이 기기에서만 열어요.'),label,input,report,
    element('p','새 양식은 PDF 전체를, 이전 양식은 발급 기록을 대조합니다. 신원·기관 권한과 현재 취소 여부는 별도 확인하세요.'));
  input.onchange=async()=>{
    const file=input.files[0];if(!file)return;
    report.replaceChildren(element('p','기록을 확인하고 있어요.'));input.disabled=true;
    try{
      const r=await readSeal(file),d=r.data;
      report.replaceChildren(element('h2',r.wholeFile===1?'PDF 원본과 발급 기록의 서명이 일치해요':'이전 양식 · 발급 기록의 서명만 일치해요'),
        element('strong','시연용 · '+(r.mail||'링크 확인 · 이메일 미인증')+' · 기관 권한 미인증'),
        element('p','아래 항목을 PDF에 보이는 내용과 직접 비교해 주세요.'),
        element('h3',d.course),element('p',d.org+' · '+d.teacher+' · '+d.place));
      for(const x of d.rows)report.append(element('p',x.date+'　'+x.start+' – '+x.end+'　휴게 '+x.pause+'분'));
      report.append(element('p','총 '+d.total+'분 · '+r.version+'판'),
        element('p',r.unit+' · '+r.duty+' · '+r.alias),
        element('p',r.stamp.slice(0,19).replace('T',' ')+' 확인 (한국 시간)'),
        element('small','기록 ID '+r.serial))
    }catch(e){report.replaceChildren(element('strong',e.message))}
    finally{input.disabled=false}
  }
}

// Device-local PDF. Mobile system fonts handle Korean without a remote font request.
function mobilePDF(kind,r,history,plan,intro){
  const d=r.data,canvas=document.createElement('canvas');
  canvas.width=1240;canvas.height=1754;
  const ctx=canvas.getContext('2d'),images=[];
  const ink='#192535',blue='#1264d6',gray='#536579';
  const font=(size,bold)=>ctx.font=(bold?'700 ':'400 ')+size+'px -apple-system,BlinkMacSystemFont,"Malgun Gothic",sans-serif';
  function line(s,x,y,size,color=ink,bold=false){
    font(size,bold);ctx.fillStyle=color;ctx.fillText(s,x,y)
  }
  let y=0;
  function start(){
    ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);
    line('강사사인    /    시연용',90,110,27,blue,true);
    line(today,952,110,26,gray);
    line(kind,90,220,58,ink,true);
    ctx.fillStyle='#dae4f1';ctx.fillRect(90,262,1060,2);ctx.fillRect(90,1618,1060,2);
    line('시연용   ·   신원과 기관 권한을 인증하지 않은 예시입니다. 공식 제출 불가',90,1680,23,gray);
    line(String(images.length+1),1090,1680,24,gray);y=340
  }
  function save(){
    const b=atob(canvas.toDataURL('image/jpeg',.91).split(',')[1]);
    images.push(Uint8Array.from(b,c=>c.charCodeAt(0)))
  }
  function space(n){if(y+n>1580){save();start()}}
  function text(value,size=29,bold=false,color=ink,gap=22){
    for(const para of String(value).split('\n')){
      let row='';font(size,bold);
      for(const ch of para){
        if(ctx.measureText(row+ch).width>1040){
          space(size+10);line(row,90,y,size,color,bold);y+=size+16;row=''
        }
        row+=ch
      }
      space(size+10);line(row,90,y,size,color,bold);y+=size+16
    }
    y+=gap
  }
  const title=t=>{space(140);text(t,25,true,blue,6)};
  start();title('강사');text(d.teacher,37,true);
  const schedule=a=>a.rows.map(x=>x.date+'   '+x.start+' – '+x.end+'   휴게 '+x.pause+'분').join('\n');
  let url='',linkTop=0,linkPage=0;
  if(kind==='강사이력서'){
    if(intro){title('소개');text(intro)}
    title('확인한 강의   ·   '+history.length+'건   /   최근 강의순');
    for(const a of history){
      space(245);
      text(a.data.course,33,true,ink,4);
      text(a.data.org+'   ·   '+a.data.rows.length+'회   ·   총 '+a.data.total+'분',27,false,gray,2);
      text(schedule(a.data),25,false,gray,27)
    }
  }else if(kind==='강의계획서'){
    for(const [key,name] of planLabels){title(name);text(plan[key])}
  }else{
    title('강의명');text(d.course,32,true);
    title('기관과 장소');text(d.org+'   ·   '+d.place);
    title('일정    /    총 '+d.total+'분');text(schedule(d));
    title('확인 기록   ·   '+r.version+'판');
    text(stamp(r.events.at(-1).stamp)+' (한국 시간)   ·   '+(r.witness?[r.witness.unit,r.witness.duty,r.witness.alias].join(' / '):'확인자 정보 없음'));
    text(r.witness?.mail||'링크 확인 · 이메일 미인증',25,true,blue);
    if(r.lookup){
      space(220);
      title('온라인 확인번호   ·   기한 내 번호를 눌러 조회하세요');
      linkTop=y;linkPage=images.length;text(r.lookup,32,true,blue);
      text(expiry(r.purge)+'까지 대조 가능   ·   링크 소지자에게만 공유하세요.',24,false,gray);
      url=verifyURL(r.lookup)
    }
    if(r.seal){
      space(170);title('장기 보관   ·   강사사인 발급 기록 포함');
      text('기한 후에도 강사사인에서 ‘보관한 확인서 대조’를 열어 이 PDF를 선택하세요. 원본 파일을 보관하세요. 다시 인쇄하면 기록이 사라질 수 있습니다.',24,false,gray)
    }
  }
  save();canvas.width=canvas.height=1;
  // Build PDF objects using byte offsets. Images remain on the user's phone.
  const chunks=[],offsets=[0],bytes=new TextEncoder();
  let length=0;
  function put(s){const b=typeof s==='string'?bytes.encode(s):s;chunks.push(b);length+=b.length}
  function object(n,s){offsets[n]=length;put(n+' 0 obj\n'+s+'\nendobj\n')}
  put('%PDF-1.4\n');
  if(kind==='강의확인서'&&r.seal){
    put('%EduSeal-v1\n');
    for(const row of r.seal.match(/.{1,96}/g))put('%'+row+'\n');
    put('%EndSeal\n')
  }
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  images.forEach((im,i)=>{
    const n=3+i*3;
    const box=Math.round(842-(linkTop+12)*842/1754);
    const link=url&&i===linkPage?' /Annots [<< /Type /Annot /Subtype /Link /Rect [40 '+box+' 545 '+(box+30)+'] /Border [0 0 0] /A << /S /URI /URI ('+url+') >> >>]':'';
    object(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R'+link+' >>');
    offsets[n+1]=length;
    put((n+1)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.length+' >>\nstream\n');
    put(im);put('\nendstream\nendobj\n');
    const content='q 595 0 0 842 0 0 cm /Im Do Q\n';
    object(n+2,'<< /Length '+content.length+' >>\nstream\n'+content+'endstream')
  });
  const at=length;
  put('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(const n of offsets.slice(1))put(String(n).padStart(10,'0')+' 00000 n \n');
  put('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+at+'\n%%EOF\n');
  const suffix=kind==='강의확인서'?'_'+d.rows[0].date+'_'+r.id+'-'+r.version:'';
  return new File(chunks,kind+suffix+'_시연용.pdf',{type:'application/pdf'})
}

const publicURL=()=>location.origin+location.pathname+'?mobile=1';
const verifyURL=code=>publicURL()+'#'+code;
const proofName='강의확인서';
const planLabels=[['title','강의명'],['audience','교육 대상'],['duration','예정 시간'],['goal','학습 목표'],['outline','진행 순서']];
function anchor(t,href,cls=''){
  const a=el('a',t,cls);a.href=href;return a
}
async function startScreen(){
  if(receipt){
    try{
      if(!pendingLogin||receipt==='expired')throw Error('인증 시간이 지났어요. 요청을 시작한 브라우저에서 다시 연결하세요.');
      const result=await call({action:'googleFinish',receipt,verifier:pendingLogin.verifier});
      if(phone)announce('Google 연결 완료 · 확인서 자동 저장이 켜졌어요.');
      else{
        verified=result;
        announce('이메일을 확인했어요. 강의 내용이 맞으면 발급해 주세요.');
        setTimeout(()=>{if(!done){verified=null;render();announce('15분이 지나 다시 인증이 필요해요.',true)}},900000)
      }
    }catch(e){announce(e.message,true)}
  }
  await refresh();
  if(role!=='office')setInterval(()=>{if(!document.hidden)refresh()},10000)
}
async function googleLogin(event){
  const button=event.currentTarget;
  button.disabled=true;
  try{
    const verifier=random()+random();
    const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
    const challenge=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    sessionStorage.setItem(authKey,JSON.stringify({verifier,guest:phone?'':ticket}));
    const result=await call({action:'googleStart',challenge});
    const url=new URL(result.url);
    if(url.origin!=='https://accounts.google.com')throw Error('Google 주소를 확인할 수 없어요.');
    location.assign(url.href)
  }catch(e){announce(e.message,true);button.disabled=false;window.scrollTo(0,0)}
}
function drivePanel(){
  const box=$('#drive');box.hidden=false;box.replaceChildren();
  const count=drive?.files.filter(x=>x.file).length||0;
  const waiting=(drive?.files.length||0)-count;
  if(!drive||drive.error){
    box.append(el('strong',drive?'자동 저장을 다시 연결해 주세요':'확인서를 내 Drive에 보관하세요'),
      el('p','지금 보관 중인 서명 포함 확인서와 새 발급본을 비공개 폴더에 자동 저장해요.'),
      btn(drive?'Google 다시 연결':'Google 로그인하고 자동 저장','primary',googleLogin));
    box.append(el('small','선택 사항 · 이 앱에서 만든 파일의 접근 권한을 허용하세요. 카톡에서는 기본 브라우저로 열어 주세요.'))
  }else{
    box.append(el('strong','Drive 자동 저장 중 · '+drive.label),
      el('p',count+'건 저장 완료'+(waiting?' · '+waiting+'건 저장 대기':'')));
    if(drive.expires<Date.now()+8*86400000)box.append(el('p','현재 연결은 '+expiry(drive.expires).slice(0,10)+'까지예요. 기존 테스트 계정은 한 번 다시 연결하세요.'),btn('Google 다시 연결','outline',googleLogin))
  }
  const details=el('details');details.append(el('summary','자동 저장 안내'+(drive?' · 연결 해제':'')),
    el('p','이 브라우저의 확인서를 저장할 때 권한을 자동으로 갱신해요. 마지막 연결·저장 후 180일간 사용하지 않거나 Google 권한이 만료되면 다시 연결해 주세요. 연결이 끝나도 저장된 PDF는 내 Drive에 남아요.'));
  if(drive)details.append(btn('연결 해제','outline',()=>{
    if(confirm('앞으로 자동 저장하지 않습니다. 이미 저장된 PDF는 내 Drive에 남아요.'))submit({action:'disconnect'},'연결을 해제했어요.')
  }));
  box.append(details)
}
function emailStep(section){
  let cooldown=0;
  const address=el('input'),code=el('input'),result=el('small');
  result.setAttribute('role','status');
  address.type='email';address.required=true;address.autocomplete='email';address.inputMode='email';
  address.maxLength=254;address.placeholder='name@company.co.kr';address.autocapitalize='none';address.spellcheck=false;
  address.setAttribute('aria-label','기관 이메일 주소');
  code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.maxLength=6;
  code.placeholder='인증번호 6자리';code.setAttribute('aria-label','인증번호 6자리');
  const hint=el('small','본인이 사용하는 업무 메일을 입력하세요. Google 계정이 없어도 돼요.');
  const send=btn('인증번호 받기','primary',async()=>{
    address.value=address.value.trim();
    if(!address.reportValidity())return;
    if(Date.now()<cooldown)return;
    send.disabled=address.disabled=true;result.textContent='인증번호를 보내고 있어요.';
    try{
      const res=await call({action:'sendPin',email:address.value});
      pinReady=true;code.value='';showCode();code.focus();
      result.textContent='인증번호를 보냈어요. 메일이 없으면 스팸함도 확인해 주세요.';
      cooldown=res.retryAt-offset;
      function tick(){
        if(!section.isConnected)return;
        const n=Math.ceil((cooldown-Date.now())/1000);
        send.textContent=n>0?'다시 받기 · '+n+'초':'인증번호 다시 받기';
        send.disabled=n>0;
        if(n>0)setTimeout(tick,1000)
      }
      tick()
    }catch(e){result.textContent=e.message;send.disabled=false}
    finally{address.disabled=false}
  });
  const confirmPin=btn('인증번호 확인','primary',async()=>{
    if(!/^\d{6}$/.test(code.value)){result.textContent='숫자 6자리를 입력하세요.';code.focus();return}
    confirmPin.disabled=true;send.disabled=true;result.textContent='번호를 확인하고 있어요.';
    try{
      verified=await call({action:'verifyPin',pin:code.value});pinReady=false;render();
      setTimeout(()=>{if(!done){verified=null;refresh(true);announce('15분이 지나 다시 인증이 필요해요.',true)}},900000)
    }catch(e){result.textContent=e.message;code.select();confirmPin.disabled=false;send.disabled=Date.now()<cooldown}
  });
  const edit=btn('주소 바꾸기','plain',()=>{showAddress();result.textContent='';address.focus()});
  function showCode(){
    hint.textContent=(address.value?address.value+' · ':'받은 메일 확인 · ')+'10분 이내에 입력하세요. 5회 오류 시 만료돼요.';
    address.hidden=true;code.hidden=confirmPin.hidden=edit.hidden=false;
    send.className='plain';send.hidden=!address.value
  }
  function showAddress(){
    hint.textContent='본인이 사용하는 업무 메일을 입력하세요. Google 계정이 없어도 돼요.';
    address.hidden=send.hidden=false;send.className='primary';
    code.hidden=confirmPin.hidden=edit.hidden=true;
    if(Date.now()>=cooldown)send.textContent='인증번호 받기'
  }
  for(const f of [address,code])f.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();(f===address?send:confirmPin).click()}};
  section.append(hint,address,code,confirmPin,result,send,edit);
  if(pinReady)showCode();else showAddress()
}
function decision(r){
  const node=$('#decision').content.firstElementChild.cloneNode(true);
  const check=node.querySelector('input'),approve=node.querySelector('.approve'),reason=node.querySelector('textarea');
  const base={id:r.id,version:r.version};
  const section=el('div','','reviewer');
  if(ticket.startsWith('g2')){
    section.append(el('h3',verified?'이메일 확인 완료':'담당자 이메일 확인'+(r.mailRequired?'':' · 선택')));
    if(verified)section.append(el('strong',verified.mail));
    else{
      emailStep(section);
      section.append(btn('Google 계정으로 확인하기','outline',googleLogin))
    }
  }
  section.append(el('small','발송에는 Google 메일 서비스를 사용해요. 확인서에는 이메일 전체 대신 확인 방식·도메인·시각이 남아요. 서버 기록은 요청 후 30일, PDF는 각자 삭제할 때까지 보관돼요. 기관 권한은 별도 확인이 필요해요.'));
  node.prepend(section);
  check.parentElement.replaceChildren(check,el('span','강의 내용과 시간이 맞으며 위 기록의 보관과 대조에 동의합니다.'));
  check.disabled=r.mailRequired&&!verified;
  node.onchange=()=>approve.disabled=!check.checked||check.disabled;
  approve.textContent='확인서 무료 발급';
  approve.onclick=()=>{
    if(approve.disabled)return;
    submit({...base,action:'approve',confirmed:check.checked,proof:verified?.proof,witness:{unit:'미기재',duty:'담당자',alias:'이름 미기재',consent:check.checked,archive:true,wholeFile:1}},'발급 완료')
  };
  reason.oninput=()=>reason.setCustomValidity('');
  node.querySelector('.return').onclick=()=>{
    if(!reason.value.trim()){reason.setCustomValidity('수정할 내용을 적어 주세요.');reason.reportValidity();return}
    submit({...base,action:'return',note:reason.value.trim()},'수정 요청 완료')
  };
  return node
}
function teacherHome(){
  if(phone)drivePanel();
  const count=items.filter(x=>x.status==='approved').length;
  $('#teachHint').textContent='받은 확인서 '+count+'건 · 요청 링크만 공유하세요.';
  $('#compose').textContent='확인서 받기';
  if(!$('#shelf')){
    const shelf=el('div','','tools');shelf.id='shelf';
    shelf.append(btn('받은 확인서','outline',()=>{$('#filter').value='approved';render()}),
      btn('전체 보기','plain',()=>{$('#filter').value='';render()}),anchor('확인번호 대조',verifyURL('verify'),'plain'));
    $('#teacher .hero').after(shelf);
    $('#teacher').append(anchor('보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
    if(phone)$('#teacher').append(el('p','이 브라우저에서만 내역이 열려요. 이 주소를 즐겨찾기하세요. 비공개 모드나 사이트 데이터 삭제 시 접근할 수 없어요.','remember'))
  }
}
async function copyValue(value,button){
  try{await navigator.clipboard.writeText(value);button.textContent='복사했어요'}
  catch{const f=el('textarea');f.readOnly=true;f.value=value;button.after(f);f.focus();f.select()}
}
function verifyScreen(code){
  done=true;$('#sync').hidden=true;$('#role').textContent='기록 대조';
  const gate=$('#gate');gate.replaceChildren(el('h1','강의확인서 대조'),el('p','확인서의 번호로 발급 당시 기록을 확인해요. 신원·기관 권한은 미인증이에요.'));
  const label=el('label','확인번호'),field=el('input'),out=el('section','','lookup');
  field.maxLength=26;field.autocomplete='off';field.spellcheck=false;label.append(field);
  const run=btn('기록 대조하기','primary',async()=>{
    const value=field.value.trim().toLowerCase();
    if(!/^v[012][0-9a-f]{24}$/.test(value)){out.textContent='확인번호 26자리를 확인하세요.';return}
    out.textContent='확인하고 있어요.';run.disabled=true;
    try{
      const {record:x}=await call({action:'verify'},value);
      out.replaceChildren(el('h2','발급 기록이 있어요'),el('h3',x.course),el('p',x.org+' · '+x.version+'판 · '+x.total+'분'));
      for(const row of x.rows)out.append(el('p',row.date+'　'+row.start+' – '+row.end+'　휴게 '+row.pause+'분'));
      out.append(el('p',x.unit+' · '+x.duty+' · '+stamp(x.stamp)+' 확인'),el('strong',(x.mail||'링크 확인')+' · 신원 및 기관 권한 미인증'),el('p','위 정보와 받은 문서를 직접 비교하세요. 파일 원본 여부는 보증하지 않아요.'),el('small',expiry(x.purge)+'까지 조회 가능'))
    }catch(e){out.textContent=[403,410].includes(e.status)?'번호가 다르거나 조회가 종료됐어요. 발급자에게 확인하세요.':e.message}
    finally{run.disabled=false}
  });
  gate.append(label,run,out);
  gate.append(anchor('기한이 지났나요? 보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
  if(code!=='verify'){field.value=code;run.click()}
}
function fileTools(files,archive=false){
  const box=el('div','','fileTools'),report=el('p');report.setAttribute('role','status');
  const subject='[강사사인 시연용] '+files.map(f=>f.name.split('_')[0]).join(' · ');
  const message='안녕하세요. 요청하신 시연용 서류를 첨부합니다. 공식 제출용으로 사용할 수 없습니다.';
  if(archive){
    const drive=btn('Google Drive에 보관하기','primary',async()=>{
      try{
        if(!navigator.share||!navigator.canShare?.({files}))throw Error();
        await navigator.share({files});
        report.textContent='Drive에서 계정과 폴더를 선택하고 파일이 저장됐는지 확인하세요.'
      }catch(e){
        report.textContent=e.name==='AbortError'?'공유를 취소했어요.':'아래 PDF 저장 버튼으로 파일을 받은 다음 Drive 앱의 + 메뉴에서 업로드하세요.'
      }
    });
    box.append(drive,el('p','공유 목록에서 Drive를 선택하세요. 보이지 않으면 PDF를 저장하고 Drive 앱에서 올려 주세요. 내 계정에 비공개로 보관하세요.'))
  }
  const share=btn('PDF 공유 · 메일로 보내기','primary',async()=>{
    try{
      if(!navigator.share||!navigator.canShare?.({files}))throw Error();
      await navigator.share({files,title:subject,text:message});
      report.textContent='메일 앱에서 받는 사람과 첨부를 확인하고 전송하세요. 수신 여부는 메일함에서 확인해 주세요.'
    }catch(e){report.textContent=e.name==='AbortError'?'공유를 취소했어요.':'이 브라우저에서는 파일 공유가 어려워요. 아래 PDF를 저장하고 메일 앱에서 첨부하세요.'}
  });
  box.append(share,el('small','공유 목록에서 메일 앱을 골라 주소를 입력하고 보내세요. 카톡에서도 PDF를 전달할 수 있어요.'),report);
  for(const file of files){
    const dl=btn(file.name+' 저장','outline',()=>{
      const url=URL.createObjectURL(file),a=anchor('저장',url);a.download=file.name;a.target='_blank';a.rel='noopener';document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),90000)
    });
    box.append(dl)
  }
  const manual=el('details');manual.append(el('summary','파일 공유가 안 될 때'),el('p','위 파일을 저장한 뒤 메일에 직접 첨부해 주세요. 아래 버튼은 주소와 본문만 채워요.'));
  const addr=el('input'),label=el('label','받는 사람');addr.type='email';addr.required=true;addr.placeholder='name@example.org';label.append(addr);
  manual.append(label,btn('메일 앱 열기 · 직접 첨부','outline',()=>{
    if(addr.reportValidity())location.href='mailto:'+encodeURIComponent(addr.value)+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(message)
  }));
  box.append(manual);return box
}
function issuedPanel(r,teacher,receiptPDF){
  const box=el('section','','issued');
  if(r.witness){
    const w=r.witness;
    box.append(el('strong',w.mail||'링크 확인 · 이메일 미인증'),el('p',stamp(w.stamp)+' 확인 · '+r.version+'판'),el('small',(w.unit==='미기재'?'':w.alias+' · '+w.unit+' · '+w.duty+' · ')+'본인 및 기관 권한 미인증'))
    const saved=teacher&&drive?.files.find(f=>f.id===r.id);
    if(saved?.file){
      const a=anchor('내 Drive에서 확인서 열기','https://drive.google.com/file/d/'+encodeURIComponent(saved.file)+'/view','archiveLink');
      a.target='_blank';a.rel='noopener noreferrer';box.append(a)
    }else if(saved)box.append(el('p',drive.error?'Drive 재연결이 필요해요.':saved.tries?'자동 저장 재시도 중':'Drive에 저장 중…'))
  }else box.append(el('p','이전 확인 내역 · 확인자 정보 없음'));
  const actionsArea=el('div');
  const make=btn('강의확인서 PDF 받기','primary',async()=>{
    make.disabled=true;
    try{
      const pdf=r.wholeFile===1?(receiptPDF||(await call({action:'document',id:r.id,version:r.version})).document):null;
      if(r.wholeFile===1&&!pdf)throw Error();
      const file=pdf?new File([unpack(pdf)],'강의확인서_'+r.data.rows[0].date+'_'+r.id+'-'+r.version+'_시연용.pdf',{type:'application/pdf'}):mobilePDF(proofName,r,[],{},'');
      actionsArea.replaceChildren(fileTools([file],true));make.hidden=true
    }catch{actionsArea.textContent='PDF를 가져오지 못했어요. 연결을 확인하고 다시 시도하세요.'}
    finally{make.disabled=false}
  });
  box.append(make,actionsArea);
  box.append(el('p',r.wholeFile?'원본 PDF 전체와 발급 기록을 대조할 수 있어요. 기관 발급 권한과 제3자 승인 여부는 확인되지 않았어요.':r.seal?'이전 양식 · PDF 속 발급 기록만 대조할 수 있어요.':'기존 양식 · 장기 대조용 기록은 포함되지 않아요.','remember'));
  if(r.seal)box.append(anchor('보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
  if(r.lookup){
    const details=el('details');details.append(el('summary','확인번호로 기록 대조'),el('p',r.lookup),el('small',expiry(r.purge)+'까지 · 대조 링크는 제출처에만 보내세요.'));
    const open=anchor('기록 보기',verifyURL(r.lookup),'outline');open.target='_blank';open.rel='noreferrer';
    const copy=btn('대조 링크 복사','outline',()=>copyValue(verifyURL(r.lookup),copy));
    details.append(open,copy);
    if(teacher)details.append(btn('대조 링크 폐기','plain',()=>{if(confirm('이 확인번호로는 더 이상 대조할 수 없어요. 폐기할까요?'))submit({action:'withdraw',id:r.id,version:r.version,confirmed:true},'대조 링크를 폐기했어요.')}));
    box.append(details)
  }else if(r.witness)box.append(el('p','대조 링크가 폐기됐어요.'));
  if(teacher)box.append(extraDocuments(r));
  return box
}
function extraDocuments(r){
  const details=el('details');details.append(el('summary','이력서·계획서가 필요할 때'));
  details.ontoggle=()=>{
    if(!details.open||details.childElementCount>1)return;
    const savedKey='lecture-plan:'+ticket.slice(-16)+':'+r.id;
    let previous={};try{previous=JSON.parse(localStorage.getItem(savedKey)||'{}')}catch{}
    const check=(name,parent,checked=false)=>{
      const node=el('label','','check'),input=el('input');input.type='checkbox';input.checked=checked;
      node.append(input,el('span',name));parent.append(node);return input
    };
    const resume=check('최신 강사이력서',details),history=el('div');details.append(history);
    history.append(el('small','같은 강사 표시명의 이력을 최근순으로 정리했어요. 내 강의만 선택해 주세요.'));
    const intro=el('input');intro.placeholder='한 줄 소개 (선택)';intro.maxLength=160;intro.value=previous.intro||'';
    intro.setAttribute('aria-label','한 줄 소개');history.append(intro);
    const seen=new Set(),list=[];
    for(const x of items.filter(x=>x.status==='approved'&&x.data.teacher===r.data.teacher).sort((a,b)=>(b.data.rows.at(-1).date+b.data.rows.at(-1).end).localeCompare(a.data.rows.at(-1).date+a.data.rows.at(-1).end))){
      const key=JSON.stringify(x.data);
      if(seen.has(key))continue;
      seen.add(key);list.push([x,check(x.data.rows.at(-1).date+' · '+x.data.course+' · '+x.data.org,history,true)])
    }
    const plan=check('강의계획서',details),fields=el('div'),controls={};
    details.append(fields);
    const defaults={title:r.data.course,duration:r.data.total+'분',audience:'입문자',goal:'강의 내용을 실습으로 익힙니다.',outline:'도입과 사례 소개\n개별 실습과 피드백\n마무리와 질의응답'};
    for(const [key,label] of planLabels){
      const control=el(key==='outline'||key==='goal'?'textarea':'input'),l=el('label',label);
      control.value=previous[key]||defaults[key];control.required=true;control.maxLength=key==='outline'?500:100;
      l.append(control);fields.append(l);controls[key]=control
    }
    const out=el('div');
    const sync=()=>{history.hidden=!resume.checked;fields.hidden=!plan.checked;out.replaceChildren()};
    sync();details.oninput=sync;
    details.append(btn('선택한 서류 준비','outline',()=>{
      const selected=list.filter(([,input])=>input.checked).map(([x])=>x);
      if(resume.checked&&!selected.length){out.textContent='이력을 한 건 이상 선택하세요.';return}
      const data={intro:intro.value.trim()};
      for(const [key,input] of Object.entries(controls)){
        data[key]=input.value.trim();
        if(plan.checked&&!data[key]){out.textContent='계획서 내용을 확인해 주세요.';input.focus();return}
      }
      const files=[];
      if(resume.checked)files.push(mobilePDF('강사이력서',r,selected,data,data.intro));
      if(plan.checked)files.push(mobilePDF('강의계획서',r,[],data,''));
      if(!files.length){out.textContent='서류를 선택해 주세요.';return}
      try{localStorage.setItem(savedKey,JSON.stringify(data))}catch{}
      out.replaceChildren(fileTools(files))
    }),out)
  };
  return details
}


function render(){
  const admin=role==='admin';
  $('#listTitle').textContent=admin?'전체 요청':role==='office'?'검토할 강의':'내 확인서';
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
  if(role==='teacher')teacherHome();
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
if(window.top===window.self&&fragment==='archive'){
  done=true;$('#sync').hidden=true;$('#role').textContent='장기 보관';document.body.className='reader';
  archiveView($('#gate'));
  $('#gate').append(anchor('확인서 받기',publicURL(),'archiveLink'))
}else if(window.top===window.self && (fragment==='verify'||/^v[012][a-f0-9]{24}$/.test(fragment))){
  verifyScreen(fragment)
}else if(window.top!==window.self||!role||!(/^(?:[tgm][01]|g2)[a-f0-9]{48}$/).test(ticket)&&!phone){
  finish('강의확인서 무료 발급','담당자는 카톡으로 받은 링크 전체를 열어 주세요. 강사는 기본 브라우저에서 시작하세요.');
  $('#gate').append(anchor('휴대폰으로 확인서 받기',publicURL(),'primary'),anchor('확인번호 대조',verifyURL('verify'),'plain'));
  $('#gate').append(anchor('보관한 확인서 대조',verifyURL('archive'),'archiveLink'));
  if(phone)$('#gate').append(el('p','브라우저 저장소를 허용한 다음 다시 열어 주세요.'))
}else{
  document.body.className=role;
  $('#role').textContent={teacher:'강사',office:'기관 담당자',admin:'관리자'}[role]+' · 무료 시연';
  startScreen()
}
