'use strict';
const service='https://gangsa-page-846e1.ryujean77.workers.dev';
if(location.hostname==='ryujean77.github.io'){location.replace(service+'/')}
const $=s=>document.querySelector(s);
const root=$('#root'),modal=$('#dialog');
const paths={
 share:'M12 15V3m-5 5 5-5 5 5M5 11H3v10h18V11h-2',
 link:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 1 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 play:'M8 6l10 6-10 6z M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0',
 book:'M12 6Q7 2 2 5v14q5-3 10 0 5-3 10 0V5q-5-3-10 1v13',
 plus:'M5 12h14M12 5v14',close:'M6 6l12 12M18 6 6 18',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',
 mail:'M2 5h20v14H2zM2 6l10 7L22 6', arrow:'M5 12h14m-6-6 6 6-6 6',
 insta:'M8 3h8q5 0 5 5v8q0 5-5 5H8q-5 0-5-5V8q0-5 5-5 M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M17 7h.1',
 copy:'M9 8h11v13H9zM15 5V3H4v13h2',edit:'M4 16l13-13 4 4L8 20l-5 1z M15 5l4 4'
};
const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[n]+'"/></svg>';
const logo='<a class="logo" href="/"><svg aria-hidden="true" viewBox="0 0 36 36"><rect width="36" height="36" rx="11" fill="#2156eb"/><path d="M8 22Q23 -2 20 14T13 24Q15 16 21 20T29 14" fill="none" stroke="white" stroke-width="3.4" stroke-linecap="round"/></svg>강사사인</a>';
const portrait='<svg class="avatar" aria-hidden="true" viewBox="0 0 120 120"><rect width="120" height="120" fill="#ffe4b5"/><path fill="#162742" d="M23 97Q22 5 60 10Q100 8 98 95Z"/><path fill="#3659bd" d="M7 120Q15 79 60 80Q106 82 114 120"/><path fill="#fff" d="M39 84L60 120L80 84Z"/><path fill="#f0a783" d="M49 65H71V87Q60 106 49 87"/><path fill="#ffca9f" d="M32 45Q33 20 55 19Q81 15 87 42L83 61Q78 83 59 82Q37 80 32 45"/><path fill="#162742" d="M28 48Q57 42 65 23Q69 36 93 49Q90 12 60 12Q30 14 28 48"/><g stroke="#1c2941" stroke-width="2.4" stroke-linecap="round" fill="none"><path d="M48 50v3M71 50v3M53 65q7 6 13 0"/><circle cx="47" cy="51" r="10"/><circle cx="72" cy="51" r="10"/><path d="M57 50h5"/></g></svg>';
const themes={blue:'클래식 블루',studio:'그린 스튜디오',peach:'피치 매거진'};
const sample={name:'강사 예시',headline:'일하는 방식을 바꾸는 AI 실습',bio:'기획부터 발표까지, 직장인의 업무에 맞춰 함께 실습합니다.',theme:'blue',links:[{title:'강의 영상 보기',url:'https://youtube.com'},{title:'인스타그램',url:'https://instagram.com'}],courses:[{title:'생성형 AI로 시작하는 업무 자동화',detail:'기업 실무자 · 2시간 워크숍'}]};
let me=null,draft,dirty=false,timer,busy=false;
function el(tag,cls,text){
 const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e
}
function notify(text){
 const e=$('#toast');e.textContent=text;e.hidden=false;clearTimeout(timer);timer=setTimeout(()=>e.hidden=true,3200)
}
function dialog(title,content){
 modal.replaceChildren();
 const close=el('button','plain');close.innerHTML=icon('close');close.setAttribute('aria-label','닫기');close.onclick=()=>modal.close();
 modal.append(close,el('h2','',title),content);modal.showModal()
}
async function api(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
 const out=await r.json().catch(()=>({error:'잠시 후 다시 시도하세요.'}));
 if(!r.ok||out.error)throw Error(out.error||'비공개이거나 없는 홈페이지입니다.');
 return out
}
async function proof(handle,password){
 const enc=new TextEncoder(),sub=crypto.subtle;
 const key=await sub.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);
 const bits=await sub.deriveBits({name:'PBKDF2',salt:enc.encode('gs-profile-v1:'+handle),iterations:600000,hash:'SHA-256'},key,256);
 return Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('')
}
function header(items){return '<header>'+logo+'<nav>'+items+'</nav></header>'}
function choices(selected,change){
 const group=el('div','choices');
 for(const [key,text] of Object.entries(themes)){
   const btn=el('button',key,text);btn.type='button';btn.setAttribute('aria-pressed',key===selected);
   btn.onclick=()=>{for(const e of group.children)e.setAttribute('aria-pressed',e===btn);change(key)};
   group.append(btn)
 }
 return group
}
function display(target,p,mode){
 const demo=mode==='demo',active=mode==='public';
 const wrap=el('div','profile '+p.theme);
 const head=el('div','cover');head.innerHTML='<span></span><span></span>';
 wrap.append(head);
 const body=el('div','inside');
 if(demo)body.innerHTML=portrait;
 else if(p.photo){const photo=el('img','avatar');photo.src=p.photo;photo.alt='프로필 사진';body.append(photo)}
 else body.append(el('span','avatar initial',Array.from(p.name||'강')[0]));
 body.append(el('h2','',p.name||'강사 이름'),el('strong','',p.headline||'한 줄 소개를 입력하세요.'));
 if(p.bio)body.append(el('p','bio',p.bio));
 function item(label,url,key,cls){
  const a=el(active?'a':'div',cls);
  if(active){a.href=url;a.target='_blank';a.rel='noopener noreferrer nofollow ugc'}
  a.innerHTML=icon(key);
  const text=el('span','',label);a.append(text);
  if(!demo&&url){try{text.append(el('small','',new URL(url).hostname))}catch{}}
  body.append(a)
 }
 if(p.contact)item('강의 문의하기',p.contact,'mail','contact primary');
 if(p.courses.length){
   body.append(el('h3','','대표 강의'));
   for(const c of p.courses){
    const row=el('div','course');row.innerHTML=icon('book');
    const details=el('div','',c.title||'강의명');if(c.detail)details.append(el('small','',c.detail));
    row.append(details);body.append(row)
   }
 }
 if(p.links.length)body.append(el('h3','','링크'));
 for(const link of p.links){
   const key=/youtu[.b]/i.test(link.url)?'play':/instagram\.com/i.test(link.url)?'insta':'link';
   item(link.title||'링크 제목',link.url,key,'linkrow')
 }
 wrap.append(body);target.replaceChildren(wrap)
}
function home(){
 const action=me?.handle?'/edit':'/signup';
 root.innerHTML=header(me?.handle?'<a class="primary" href="/edit">내 홈페이지</a>':'<a href="/login">로그인</a><a class="primary" href="/signup">무료 가입</a>')+
 '<section class="hero"><article><h1>강사님의 모든 강의,<br>링크 하나에.</h1><p>대표 강의와 수업 영상, SNS를 담은<br>나만의 강사 홈페이지를 무료로 만드세요.</p><a class="primary start" href="'+action+'">'+(me?.handle?'내 홈페이지 편집':'무료로 홈페이지 만들기')+icon('arrow')+'</a><small>테스트 기간은 가입일부터 30일입니다.</small><div id="pick"><b>테마를 눌러 예시를 바꿔 보세요</b></div></article><div class="stage"><div class="paper"></div></div></section><section class="faq"><h2>시작하기 전에</h2></section>';
 const show=theme=>{display($('.paper'),{...sample,theme},'demo');$('.start').href=action+'?theme='+theme};
 $('#pick').append(choices('blue',show));show('blue');
 for(const [q,a] of [
  ['무엇을 준비해야 하나요?','홈페이지 주소로 쓸 아이디와 비밀번호로 가입하세요. 이름과 한 줄 소개만 작성해도 공개할 수 있어요. 사진과 강의, 유튜브·인스타그램 링크는 선택 사항입니다.'],
  ['누가 내 홈페이지를 볼 수 있나요?','처음에는 나만 볼 수 있어요. 공개하면 링크를 가진 누구나 로그인 없이 열 수 있습니다. 초안은 따로 저장되고, 공개를 중단하면 기존 링크에서도 내용이 사라집니다.'],
  ['테스트가 끝나면 어떻게 되나요?','결제 수단과 이용료는 없습니다. 계정과 홈페이지는 가입일부터 30일간만 유지되며 이후 자동 삭제됩니다. 삭제된 주소는 다시 사용될 수 있어요. 시험용 자료를 사용하세요.']]){
    const line=el('details');line.append(el('summary','',q),el('p','',a));$('.faq').append(line)
 }
}
function auth(signup){
 root.innerHTML=header('<a href="/">홈으로</a>')+
 '<form class="auth"><h1>'+(signup?'무료로 시작하기':'다시 만나 반가워요')+'</h1><p>'+(signup?'로그인 아이디가 내 홈페이지 주소가 됩니다.':'내 홈페이지를 이어서 편집하세요.')+'</p>'+
 '<label>아이디<input id="handle" required minlength="3" maxlength="24" autocapitalize="none" autocomplete="username" spellcheck="false" placeholder="영문 소문자, 숫자, -, _"></label><small id="addr"></small>'+
 '<label>비밀번호<input id="pw" type="password" minlength="10" maxlength="100" required autocomplete="'+(signup?'new':'current')+'-password" placeholder="10자 이상"></label>'+
 (signup?'<label>비밀번호 확인<input id="again" type="password" required autocomplete="new-password"></label><div class="notice">무료 테스트용입니다. 가입 후 30일간 아이디, 비밀번호 검증값과 입력한 내용을 Cloudflare에 보관한 뒤 삭제합니다. 만료된 주소는 재사용될 수 있습니다. 비밀번호 찾기는 지원하지 않습니다. 예시 자료와 별도 비밀번호를 사용하세요.</div><label class="check"><input type="checkbox" required>테스트 조건과 위 정보 저장에 동의합니다.</label>':'')+
 '<p role="alert"></p><button class="primary wide">'+(signup?'무료 가입하고 만들기':'로그인')+'</button><a class="switch" href="'+(signup?'/login':'/signup')+'">'+(signup?'이미 가입했어요 · 로그인':'처음 오셨나요? 무료 가입')+'</a></form>';
 const id=$('#handle'),form=$('form');
 id.oninput=()=>$('#addr').textContent=signup?location.host+'/@'+(id.value.trim().toLowerCase()||'아이디'):'';
 id.oninput();
 form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   const handle=id.value.trim().toLowerCase(),pw=$('#pw').value;
   const msg=$('[role=alert]');msg.textContent='';
   try{
     if(!/^[a-z0-9][a-z0-9_-]{2,23}$/.test(handle))throw Error('영문 소문자나 숫자로 시작하는 3~24자 아이디를 입력하세요.');
     if(pw.trim().length<10)throw Error('비밀번호를 10자 이상 입력하세요.');
     if(signup&&pw!==$('#again').value)throw Error('비밀번호가 서로 다릅니다.');
     busy=true;form.querySelector('button').disabled=true;
     await api(signup?'signup':'login',{handle,proof:await proof(handle,pw)});
     location.replace('/edit'+(signup?location.search:''))
   }catch(err){msg.textContent=err.message}
   finally{busy=false;form.querySelector('button').disabled=false}
 }
}
function share(handle){
 const url=location.origin+'/@'+handle;
 const box=el('div','sharebox'),addr=el('input');
 addr.readOnly=true;addr.value=url;addr.setAttribute('aria-label','공개 주소');
 const cp=el('button','primary wide','주소 복사');
 const status=el('p');status.setAttribute('role','status');
 cp.onclick=async()=>{
   try{await navigator.clipboard.writeText(url);status.textContent='주소를 복사했어요.'}
   catch{addr.select();status.textContent='위 주소를 길게 눌러 복사하세요.'}
 };
 box.append(addr,cp);
 if(navigator.share){
   const send=el('button','secondary wide','휴대폰으로 공유');
   send.onclick=async()=>{try{await navigator.share({title:'강사 홈페이지',url})}catch(e){if(e.name!=='AbortError')status.textContent='주소 복사를 이용하세요.'}};
   box.append(send)
 }
 const open=el('a','switch','공개 페이지 열기');open.href=url;open.target='_blank';open.rel='noopener';
 box.append(open,status);dialog('홈페이지 공유',box)
}
function question(title,body,action,callback,pw=false){
 const form=el('form','prompt'),btn=el('button','primary wide',action),err=el('p');
 const input=el('input');input.type='password';input.required=true;input.autocomplete='current-password';input.placeholder='현재 비밀번호';
 form.append(el('p','',body));if(pw)form.append(input);form.append(btn,err);err.setAttribute('role','alert');
 form.onsubmit=async e=>{
   e.preventDefault();btn.disabled=true;
   try{await callback(input.value);if(modal.contains(form))modal.close()}
   catch(error){err.textContent=error.message}finally{btn.disabled=false}
 };dialog(title,form)
}
function accountMenu(){
 const box=el('div','settings');
 const signout=el('button','secondary wide','로그아웃');
 const del=el('button','switch danger','계정 삭제');
 signout.onclick=async()=>{
   if(dirty&&!confirm('저장하지 않은 변경 내용을 버리고 로그아웃할까요?'))return;
   try{await api('logout',{});dirty=false;location.replace('/')}catch{signout.textContent='로그아웃 다시 시도'}
 };
 del.onclick=()=>question('계정을 삭제할까요?','초안과 공개 홈페이지가 모두 삭제됩니다. 주소는 다른 사람이 다시 사용할 수 있습니다.','비밀번호 확인 후 삭제',async pw=>{
  await api('delete',{handle:me.handle,proof:await proof(me.handle,pw)});dirty=false;location.replace('/')
 },true);
 box.append(el('p','','@'+me.handle+' · '+new Date(me.expires).toLocaleString('ko-KR')+'까지 이용할 수 있습니다. 만료되면 전체 데이터가 삭제됩니다.'),signout,del);
 dialog('내 계정',box)
}
function textField(label,obj,key,max,hint,area=false){
 const l=el('label','',label),i=el(area?'textarea':'input');i.value=obj[key];i.maxLength=max;i.placeholder=hint;
 if(key==='contact'||key==='url'){i.inputMode='url';i.autocapitalize='none';i.spellcheck=false}
 i.oninput=()=>{obj[key]=i.value;change()};l.append(i);return l
}
function change(){
 dirty=true;
 display($('#panel'),draft,'edit');state()
}
function state(){
 $('#state').textContent=(me.live?'공개 중':'비공개')+(dirty?' · 저장 전':me.changed&&me.live?' · 새 초안 있음':'');
 $('#publish').textContent=me.live?'공개본 갱신':'공개하기';
 $('#share').hidden=$('#hide').hidden=!me.live;
 $('#save').disabled=busy||!dirty;$('#publish').disabled=busy||(!dirty&&me.live&&!me.changed);
 $('#share').disabled=$('#hide').disabled=busy;
}
function list(group){
 const links=group==='links',arr=draft[group],holder=$('#'+group);
 holder.replaceChildren();
 arr.forEach((obj,idx)=>{
  const row=el('fieldset'),controls=el('div','controls');
  controls.append(el('b','',(links?'링크 ':'강의 ')+(idx+1)));
  for(const [label,key,step] of [['위로','up',-1],['아래로','down',1],['삭제','close',0]]){
    const btn=el('button','plain');btn.innerHTML=icon(key);btn.setAttribute('aria-label',(idx+1)+'번 '+label);
    btn.disabled=idx+step<0||idx+step>=arr.length;
    btn.onclick=()=>{
      if(!step && Object.values(obj).some(Boolean)&&!confirm('이 항목을 삭제할까요?'))return;
      arr.splice(idx,1);if(step)arr.splice(idx+step,0,obj);
      list(group);change()
    };controls.append(btn)
  }
  row.append(controls,textField(links?'링크 제목':'강의명',obj,'title',55,links?'예) 유튜브 강의 영상':'예) 팀을 위한 소통 워크숍'),
    links?textField('주소',obj,'url',500,'https://…'):textField('강의 소개',obj,'detail',150,'대상, 시간, 수업 내용을 적어 주세요.',true));
  holder.append(row)
 });
 const add=el('button','add secondary wide');add.innerHTML=icon('plus')+(links?'링크 추가':'강의 추가');
 add.disabled=arr.length>=(links?12:6);
 add.onclick=()=>{arr.push(links?{title:'',url:''}:{title:'',detail:''});list(group);change();const field=holder.querySelector('fieldset:last-of-type input');field.focus();field.scrollIntoView({block:'center'})};
 holder.append(add)
}
async function crop(file){
 if(!file||file.size>12000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error('12MB 이하 JPG, PNG, WebP 사진을 선택하세요.');
 const img=new Image(),src=URL.createObjectURL(file);
 try{
  img.src=src;await img.decode();
  const c=el('canvas'),side=Math.min(img.width,img.height);
  c.width=c.height=420;
  const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,420,420);
  ctx.drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,420,420);
  const data=c.toDataURL('image/jpeg',.82);return data.length<180000?data:c.toDataURL('image/jpeg',.6)
 }finally{URL.revokeObjectURL(src)}
}
async function persist(action){
 if(busy)return;
 busy=true;state();$('#editor').inert=true;
 try{
   me=await api(action,{handle:me.handle,rev:me.rev,draft:action==='hide'?undefined:draft});
   if(action!=='hide')dirty=false;
   if(action==='publish')share(me.handle);
   else if(action==='save')notify('초안을 저장했어요. 공개본은 그대로입니다.');
   else notify('공개를 중단했어요.')
 }finally{busy=false;$('#editor').inert=false;state()}
}
function editor(){
 const theme=new URLSearchParams(location.search).get('theme');
 draft={name:'',headline:'',photo:'',bio:'',theme:Object.hasOwn(themes,theme)?theme:'blue',contact:'',links:[],courses:[],...me.draft};
 root.innerHTML=header('<button class="plain" id="account">내 계정</button><button class="secondary" id="share">공유</button>')+
 '<div class="workspace"><section id="editor"><h1>내 홈페이지</h1><div class="line"><span id="state"></span><button class="plain danger" id="hide">공개 중단</button></div><p id="url"></p><div class="photos"><span id="face"></span><button class="secondary" id="upload">사진 선택</button><button class="plain" id="remove">삭제</button><input hidden id="file" type="file" accept="image/jpeg,image/png,image/webp"></div><div id="fields"></div><h2>페이지 디자인</h2><div id="theme"></div><h2>대표 강의</h2><p>가장 소개하고 싶은 수업부터 최대 6개까지 담으세요.</p><div id="courses"></div><h2>영상과 SNS</h2><p>유튜브, 인스타그램, 블로그 등 최대 12개까지 연결하세요.</p><div id="links"></div><h2>강의 문의</h2><div id="contact"></div><p>주소를 넣으면 방문자에게 강의 문의하기 버튼이 보여요.</p></section><aside><b>방문자 화면 미리보기</b><div id="panel"></div></aside></div>'+
 '<div class="dock"><button class="plain" id="preview">미리보기</button><button class="secondary" id="save">초안 저장</button><button class="primary" id="publish">공개하기</button></div>';
 $('#url').textContent=location.host+'/@'+me.handle;
 $('#fields').append(textField('이름 또는 활동명 *',draft,'name',32,'홈페이지에 표시할 이름'),textField('한 줄 소개 *',draft,'headline',60,'예) 기업 실무자를 위한 AI 교육'),textField('자기소개',draft,'bio',360,'수업에서 어떤 경험을 제공하시나요?',true));
 $('#contact').append(textField('섭외 신청 폼 또는 오픈채팅 주소',draft,'contact',500,'https://…'));
 $('#theme').append(choices(draft.theme,k=>{draft.theme=k;change()}));
 list('courses');list('links');
 function face(){
   const pic=el('img','avatar');pic.alt='프로필 사진';if(draft.photo)pic.src=draft.photo;
   $('#face').replaceChildren(draft.photo?pic:el('span','avatar initial','강'));$('#remove').hidden=!draft.photo
 }
 face();$('#upload').onclick=()=>$('#file').click();
 $('#file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  busy=true;state();$('#upload').disabled=true;
  try{draft.photo=await crop(file);face();change()}
  catch(err){notify(err.message)}finally{e.target.value='';busy=false;$('#upload').disabled=false;state()}
 };
 $('#remove').onclick=()=>{draft.photo='';face();change()};
 $('#save').onclick=()=>persist('save').catch(e=>notify(e.message));
 $('#publish').onclick=()=>{
   if(!draft.name.trim()||!draft.headline.trim()){notify('이름과 한 줄 소개를 입력하세요.');$('#fields input').focus();return}
   question('이 내용으로 공개할까요?','링크를 가진 누구나 사진, 소개, 강의, 외부 링크를 볼 수 있습니다. 공개 권한이 있는 자료만 올려 주세요.','저장하고 공개하기',()=>persist('publish'))
 };
 $('#hide').onclick=()=>question('공개를 중단할까요?','기존 링크에서는 홈페이지가 보이지 않습니다. 저장한 초안은 유지됩니다.','공개 중단하기',()=>persist('hide'));
 $('#share').onclick=()=>share(me.handle);$('#account').onclick=accountMenu;
 $('#preview').onclick=()=>{const content=el('div');display(content,draft,'edit');dialog('미리보기',content)};
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 display($('#panel'),draft,'edit');state()
}
async function init(){
 const path=location.pathname;
 if(path.startsWith('/@')){
   const handle=path.slice(2),info=await api('public/'+handle);
   root.innerHTML='<div class="visitor"><div class="visitbar">'+logo+'<button class="plain" id="send">'+icon('share')+'공유</button></div><div id="live"></div><footer>강사가 직접 작성한 테스트 홈페이지입니다.<br>외부 링크를 열기 전 주소를 확인하세요.<a href="/">나도 무료로 만들기</a></footer></div>';
   $('#send').onclick=()=>share(handle);display($('#live'),info.profile,'public');return
 }
 me=await api('me');
 if(path==='/')return home();
 if(me.handle){if(path!=='/edit')return location.replace('/edit');return editor()}
 if(path==='/edit')return location.replace('/login');
 auth(path==='/signup')
}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
if(location.hostname!=='ryujean77.github.io')init().catch(err=>{
 root.innerHTML='<section class="auth">'+logo+'<h2>페이지를 열 수 없어요</h2><p></p><a href="/" class="secondary">홈으로</a></section>';
 $('.auth p').textContent=err.message
});
