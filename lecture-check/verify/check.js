'use strict';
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

'use strict';
if(location.hostname==='ryujean77.github.io')location.replace('https://verify.gangsasign.com/'+location.hash);
const by=id=>document.getElementById(id);
const panel=by('result'),input=by('code'),pdf=by('pdf');
let seq=0;
function show(kind,title,...lines){
  panel.dataset.kind=kind;
  panel.replaceChildren(...[title,...lines].filter(Boolean).map((text,i)=>{
    const node=document.createElement(i?'p':'h2');node.textContent=text;return node
  }));
  panel.hidden=false;
  if(kind!=='work')panel.focus()
}
function tab(isLocal){
  seq++;
  by('local').hidden=!isLocal;by('remote').hidden=isLocal;
  by('fileTab').setAttribute('aria-pressed',String(isLocal));
  by('codeTab').setAttribute('aria-pressed',String(!isLocal));
  panel.hidden=true;panel.replaceChildren();pdf.value='';by('search').disabled=false
}
by('fileTab').onclick=()=>tab(true);
by('codeTab').onclick=()=>tab(false);
function lessonInfo(x){
  return [x.course,x.org+(x.teacher?' · '+x.teacher:''),...x.rows.map(v=>v.date+'　'+v.start+' – '+v.end+' · 휴게 '+v.pause+'분'),'총 '+x.total+'분']
}
async function compare(file){
  if(!file)return;
  const n=++seq;
  show('work','서명을 확인하고 있어요');
  try{
    const item=await readSeal(file);
    if(n!==seq)return;
    const full=item.wholeFile===1;
    show(full?'match':'warn',full?'파일 전체와 발급 기록의 서명이 일치합니다':'구형 양식 · 발급 기록 서명만 일치합니다',
      ...lessonInfo(item.data),item.mail||'이메일 미인증',item.stamp.slice(0,16).replace('T',' ')+' 확인 · 한국 시간',
      '시연용 · 현재 취소 여부와 기관 권한은 확인되지 않습니다.')
  }catch(err){if(n===seq)show('warn','PDF를 확인할 수 없습니다',err.message)}
}
pdf.onchange=()=>{const f=pdf.files[0];pdf.value='';compare(f)};
const zone=by('zone');
zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')};
zone.ondragleave=()=>zone.classList.remove('over');
zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');compare(e.dataTransfer.files[0])};
const valid=/^v[012][a-f0-9]{24}$/;
by('lookup').onsubmit=async e=>{
  e.preventDefault();
  const key=input.value.trim().replace(/^https:\/\/verify\.gangsasign\.com\/#/,'');
  if(!valid.test(key))return show('warn','확인번호를 다시 확인하세요','v로 시작하는 확인번호 26자리를 입력하세요.');
  const n=++seq;by('search').disabled=true;
  show('work','발급 기록을 조회하고 있어요');
  try{
    const response=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({action:'verify'}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
    if(n!==seq)return;
    if([400,403,404,410].includes(response.status))return show('warn','조회할 수 없는 확인번호입니다','번호가 다르거나 링크가 폐기 또는 만료됐을 수 있습니다. 보관한 PDF가 있다면 파일을 대조하세요.');
    if(!response.ok)throw Error();
    const {record:r}=await response.json();
    if(n===seq)show('match','발급 기록을 찾았습니다',...lessonInfo(r),r.unit+' · '+r.duty,r.mail||'이메일 미인증',r.stamp.slice(0,16).replace('T',' ')+' 확인 · 한국 시간','시연용 · 제출된 PDF와 기관의 발급 권한은 따로 확인하세요.')
  }catch{if(n===seq)show('warn','지금은 조회할 수 없습니다','잠시 후 다시 시도해 주세요.')}
  finally{if(n===seq)by('search').disabled=false}
};
input.oninput=()=>{seq++;by('search').disabled=false;panel.hidden=true;panel.replaceChildren()};
function readLink(){
  const key=location.hash.slice(1);
  if(!key)return;
  history.replaceState(null,'',location.pathname);
  if(key==='archive')return tab(true);
  tab(false);input.value=valid.test(key)?key:'';
  if(key!=='verify'&&!input.value)show('warn','대조 링크를 확인하세요','발급자가 공유한 확인번호나 원본 PDF를 사용하세요.')
}
window.addEventListener('hashchange',readLink);readLink();
