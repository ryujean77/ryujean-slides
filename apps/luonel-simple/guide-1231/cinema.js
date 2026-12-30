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
  video.play().catch(err=>{
    if(err.name==='AbortError'||section.hidden) return
    resetMovie(section)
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
      show(index+1)
    }
    video.onerror=()=>{
      if(section.hidden) return
      resetMovie(section)
      section.querySelector('.fault').hidden=false
    }
  }
  for(const button of section.querySelectorAll('.forward')){
    button.onclick=()=>{
      show(index+1)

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
function show(n) {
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
  get('#next').disabled = n===slides.length-1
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
get('#next').onclick = () => show(index+1)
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
  if(ev.target.closest('video') && ['ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return
  if(ev.key===' ' && ev.target.closest('button,a')) return
  const dest = {ArrowRight:index+1,PageDown:index+1,' ':index+1,ArrowLeft:index-1,PageUp:index-1,Home:0,End:slides.length-1}
  if(Object.hasOwn(dest,ev.key)){ev.preventDefault();show(dest[ev.key])}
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
  if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5) show(index+(dx<0?1:-1))
  start=null
})
show(0)
