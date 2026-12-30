'use strict'
const pages=[...document.querySelectorAll('section')]
const tabs=[...document.querySelectorAll('[data-page]')]
const prev=document.querySelector('#prev'),next=document.querySelector('#next')
const total=pages.length
let i=0
function show(n){
 i=Number.isInteger(n)&&n>=1&&n<=pages.length?n:1
 pages.forEach((page,j)=>{
  page.hidden=j+1!==i
  tabs[j].setAttribute('aria-current',page.hidden?'false':'page')
 })
 prev.disabled=i===1
 next.setAttribute('aria-label',i===total?'주요 기능으로 돌아가기':'다음 장')
 next.textContent=i===pages.length?'↺':'→'
 document.querySelector('output').textContent=i+' / '+total
 document.querySelector('output').setAttribute('aria-label',i+'장 · '+pages[i-1].querySelector('h1').textContent)
 if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+(i===1?'':'#'+i))
 window.scrollTo(0,0)
}
tabs.forEach(b=>b.onclick=()=>show(Number(b.dataset.page)))
prev.onclick=()=>show(i-1)
next.onclick=()=>show(i+1)
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return
 if(e.key==='ArrowRight'||e.key==='PageDown')next.click()
 else if(e.key==='ArrowLeft'||e.key==='PageUp')prev.click()
 else if(e.key==='Home')show(1)
 else if(e.key==='End')show(pages.length)
 else return
 e.preventDefault()
})
window.addEventListener('hashchange',()=>show(Number(location.hash.slice(1))))
show(Number(location.hash.slice(1)))
