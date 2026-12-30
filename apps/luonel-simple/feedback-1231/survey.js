'use strict'
const get=id=>document.getElementById(id)
const form=document.querySelector('form'),statusLine=get('status'),key='pair-feedback-v1'
let token,submitted=false,writing=false
function page(sent,message=''){
 get('entry').hidden=sent
 form.hidden=sent
 get('done').hidden=!sent
 get('cancel').hidden=!submitted
 get('submit').textContent=submitted?'이전 응답 바꾸기':'의견 보내기'
 statusLine.textContent=message
 window.scrollTo(0,0)
 if(sent)get('done').querySelector('h1').focus()
}
async function call(op,values={}){
 const r=await fetch('/survey-api',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json','X-Luonel':'1'},body:JSON.stringify({op,token,...values})})
 if(r.status===422){get('memo').focus();throw Error('한 줄 의견에서 연락처, 특수 기호나 긴 숫자를 지워 주세요.')}
 if(r.status===429)throw Error('요청이 많아요. 잠시 후 다시 시도해 주세요.')
 if(!r.ok)throw Error('처리하지 못했어요. 연결을 확인하고 다시 시도해 주세요.')
 return r.json()
}
function handle(fn){
 return async e=>{
  e?.preventDefault()
  if(writing)return
  writing=true
  document.querySelectorAll('button').forEach(b=>b.disabled=true)
  statusLine.textContent='처리하고 있어요.'
  try{await fn()}catch(e){
   statusLine.textContent=e instanceof TypeError?'인터넷 연결을 확인한 뒤 다시 시도해 주세요.':e.message
   if(form.hidden&&get('done').hidden)get('retry').hidden=false
   statusLine.scrollIntoView({block:'nearest'})
  }finally{
   writing=false
   document.querySelectorAll('button').forEach(b=>b.disabled=false)
  }
 }
}
const start=handle(async()=>{
 try{
  token=localStorage.getItem(key)
  if(!/^[a-f0-9]{64}$/.test(token||'')){
   token=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')
   localStorage.setItem(key,token)
  }
 }catch{throw Error('응답 수정과 삭제를 위해 브라우저의 사이트 데이터 저장을 허용해 주세요.')}
 submitted=(await call('check')).submitted
 get('retry').hidden=true
 page(submitted)
})
form.addEventListener('submit',handle(async()=>{
 const data=Object.fromEntries(new FormData(form))
 data.consent=form.elements.consent.checked
 const result=await call('submit',data)
 if(!result.submitted)throw Error('저장 여부를 확인할 수 없어요. 다시 시도해 주세요.')
 submitted=true
 form.reset()
 page(true)
}))
get('edit').onclick=()=>page(false)
get('cancel').onclick=()=>{form.reset();page(true)}
get('remove').onclick=handle(async()=>{
 if(!confirm('이 브라우저에서 보낸 응답을 삭제할까요?'))return page(true)
 if(!(await call('withdraw')).removed)throw Error('삭제하지 못했어요.')
 submitted=false
 form.reset()
 page(false)
 const message=document.createElement('p')
 message.textContent='이전에 제출한 응답을 삭제했어요.'
 get('entry').prepend(message)
})
get('retry').onclick=start
start()
