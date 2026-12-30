'use strict'
const get = selector => document.querySelector(selector)
const slides = Array.from(document.querySelectorAll('section'))
const menu = get('dialog')
const zoom = get('#zoom')
const player = () => slides[index].querySelector('.player:not([hidden]) video')
function resetMovie(section) {
  const video = section.querySelector('video')
  if (!video) return
  video.pause()
  section.querySelector('.play').textContent='▶ 영화 보기'
  if (video.readyState) video.currentTime = 0
  section.querySelector('.player').hidden = true
  section.querySelector('.fault').hidden = true
  section.querySelector('article').hidden = false
}
function startMovie(section) {
  const video=section.querySelector('video')
  section.querySelector('.player').hidden=false
  section.querySelector('.fault').hidden=true
  section.querySelector('article').hidden=true
  if(video.error) video.load()
  video.focus({preventScroll:true})
  video.play().catch(err=>{
    if(section.hidden||section.querySelector('.player').hidden) return
    resetMovie(section)
    section.querySelector('.fault').textContent=err.name==='NotAllowedError'?'자동 재생이 제한됐어요. 영화 보기를 눌러 주세요.':'재생이 중단됐어요. 다시 재생하거나 설명으로 넘어가세요.'
    section.querySelector('.fault').hidden=false
  })
}
for(const section of slides){
  const video=section.querySelector('video')
  if(video){
    section.querySelector('.play').onclick=()=>startMovie(section)
    video.onended=()=>{
      if(slides[index]!==section || !video.ended) return
      if(document.fullscreenElement===video)document.exitFullscreen().catch(()=>{})
      show(index+1,true)
    }
    video.onerror=()=>{
      if(section.hidden) return
      resetMovie(section)
      section.querySelector('.fault').hidden=false
    }
  }
  for(const button of section.querySelectorAll('.forward')){
    button.onclick=()=>{
      show(index+1,true)

    }
  }
}
for(const el of document.querySelectorAll('.expand')){
  el.onclick=()=>{
    const image=el.querySelector('img')
    const target=zoom.querySelector('img')
    target.src=image.src
    target.alt=image.alt
    zoom.showModal()
    zoom.scrollTo(0,0)
  }
}
zoom.querySelector('button').onclick=()=>zoom.close()
zoom.onclick=e=>{if(e.target===zoom)zoom.close()}
const entries = Array.from(menu.querySelectorAll('[data-index]'))
const full = get('#full')
let index = 0
document.querySelectorAll('[data-jump]').forEach(button=>{
  button.onclick=()=>show(button.dataset.jump==='시작'?1:slides.findIndex(s=>s.dataset.chapter===button.dataset.jump))
})
function show(n, play=false) {
  if (!slides[n]) return
  resetMovie(slides[index])
  slides[index].hidden = true
  entries[index].removeAttribute('aria-current')
  index = n
  slides[n].hidden = false
  slides[n].scrollTop = 0
  entries[n].setAttribute('aria-current','step')
  get('output').textContent = String(n+1).padStart(2,'0')+' / '+slides.length
  get('#chapter').textContent = slides[n].dataset.chapter
  document.querySelectorAll('.chapters button').forEach(b=>b.setAttribute('aria-current',b.dataset.jump===slides[n].dataset.chapter?'step':'false'))
  get('progress').value = n+1
  get('#prev').disabled = n===0
  describeStep(n)
  if(play && slides[n].querySelector('video')) startMovie(slides[n])
}
function contents() {
  player()?.pause()
  menu.showModal()
  entries[index].focus()
  entries[index].scrollIntoView({block:'center'})
}
get('#list').onclick = get('#chapter').onclick = contents
get('#close').onclick = () => menu.close()
entries.forEach((entry,n) => entry.onclick = () => {menu.close();show(n)})
get('#prev').onclick = () => show(index-1)
get('#next').onclick = () => show((index+1)%slides.length,true)
full.hidden = !document.fullscreenEnabled
full.onclick = async () => {
  try {
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch { full.title = '브라우저 전체 화면을 사용하세요' }
}
document.onfullscreenchange = () => {
  full.title = document.fullscreenElement ? '전체 화면 종료' : '전체 화면'
  full.setAttribute('aria-label',full.title)
}
document.querySelectorAll('.toggle').forEach(group => {
  const buttons = Array.from(group.children)
  const panels = group.parentElement.querySelectorAll('.option')
  buttons.forEach((b,i)=> b.onclick=()=>buttons.forEach((other,j)=>{
    other.setAttribute('aria-pressed',String(i===j))
    panels[j].hidden = i!==j
  }))
})
document.addEventListener('keydown',ev=>{
  if(menu.open || zoom.open || ev.metaKey || ev.ctrlKey || ev.altKey) return
  if(player() && ev.key==='Escape'){resetMovie(slides[index]);return}
  if(player() && ev.key===' ' && !ev.target.closest('button,a')){
    ev.preventDefault()
    if(!ev.repeat)player().paused?player().play().catch(()=>resetMovie(slides[index])):player().pause()
    return
  }
  if(ev.target.closest('video') && ['Home','End'].includes(ev.key))return
  if(ev.key===' ' && ev.target.closest('button,a')) return
  const dest = {ArrowRight:index+1,PageDown:index+1,' ':index+1,ArrowLeft:index-1,PageUp:index-1,Home:0,End:slides.length-1}
  if(Object.hasOwn(dest,ev.key)){ev.preventDefault();if(!ev.repeat)show(dest[ev.key],dest[ev.key]===index+1)}
  if(ev.key.toLowerCase()==='f' && !full.hidden && !ev.repeat) full.click()
  if(ev.key.toLowerCase()==='m') contents()
})
const stage = get('main')
let start
stage.addEventListener('touchstart',e=>{
  start = e.touches.length===1 && !e.target.closest('button,a,video') ? e.touches[0] : null
},{passive:true})
stage.addEventListener('touchend',e=>{
  if(!start) return
  const dx=e.changedTouches[0].clientX-start.clientX
  const dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5) show(index+(dx<0?1:-1),dx<0)
  start=null
})
function describeStep(n) {
  const section=slides[n]
  const button=get('#next')
  const label=section.dataset.step
  button.querySelector('span').textContent=label
  button.title=n===slides.length-1?'처음부터 다시 보기':'다음 장 · '+label
  button.setAttribute('aria-label',button.title)
  get('output').setAttribute('aria-label',(n+1)+'장 / '+slides.length+'장 · '+entries[n].textContent.slice(2))
  if(location.protocol!=='file:' && location.hash!==(n?'#'+(n+1):'')){
    try {history.replaceState(null,'',location.pathname+location.search+(n?'#'+(n+1):''))} catch {}
  }
}
function fromLink(){
  const n=Number(location.hash.slice(1))-1
  show(Number.isInteger(n)&&slides[n]?n:0)
}
window.addEventListener('hashchange',fromLink)
document.addEventListener('keydown',e=>{
  if(menu.open || zoom.open || e.altKey || e.ctrlKey || e.metaKey || e.repeat || e.code!=='KeyP') return
  const video=slides[index].querySelector('video')
  if(!video) return
  e.preventDefault()
  if(!player())startMovie(slides[index])
  else if(video.paused)video.play().catch(()=>resetMovie(slides[index]))
  else video.pause()
})
for(const button of document.querySelectorAll('.synopsis')){
  button.onclick=()=>{
    const section=button.closest('section')
    const movie=section.querySelector('video')
    movie.pause()
    section.querySelector('.player').hidden=true
    section.querySelector('article').hidden=false
    const play=section.querySelector('.play')
    if(movie.currentTime>0)play.textContent='▶ 이어 보기'
    play.focus({preventScroll:true})
  }
}
fromLink()
