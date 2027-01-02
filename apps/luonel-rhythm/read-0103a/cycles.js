'use strict'
;((root)=>{
 const DAY=86400000
 const iso=t=>new Date(t).toISOString().slice(0,10)
 const today=(t=Date.now())=>iso(t+9*3600000)
 const valid=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&iso(Date.parse(s))===s
 const move=(s,n)=>iso(Date.parse(s)+n*DAY)
 const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DAY)
 const reduce=n=>1+(n-1)%9
 const year=(born,y)=>reduce(+born.slice(5,7)+ +born.slice(8)+ +y)
 const signs='양 황소 쌍둥이 게 사자 처녀 천칭 전갈 사수 염소 물병 물고기'.split(' ')
 function solar(s){
  const d=(Date.parse(s+'T12:00:00+09:00')-Date.UTC(2000,0,1,12))/DAY
  const g=(357.529+.98560028*d)*Math.PI/180
  const longitude=((280.459+.98564736*d+1.915*Math.sin(g)+.020*Math.sin(2*g))%360+360)%360
  return {longitude,sign:signs[Math.floor(longitude/30)]+'자리'}
 }
 const wave=(age,period)=>Math.sin(2*Math.PI*age/period)
 const periods=[23,28,33]
 function read(born,date){
  if(!valid(born)||!valid(date)||date<born)throw Error('양력 날짜를 확인해 주세요.')
  const age=days(born,date),y=year(born,date.slice(0,4)),month=reduce(y+ +date.slice(5,7)),day=reduce(month+ +date.slice(8))
  const card=(age+days('1900-01-01',born)*5)%22
  return {age,y,month,day,card,sun:solar(date),waves:periods.map(n=>Math.round(100*wave(age,n)))}
 }
 function checkpoints(due){
  return [[-30,'선택지 모으기'],[-7,'대안 비교하기'],[0,'결정 기한'],[7,'결과 돌아보기']].map(([n,label])=>({label,date:move(due,n)}))
 }
 root.Rhythm=Object.freeze({today,valid,move,days,year,solar,wave,periods,read,checkpoints})
})(globalThis)
