const $=id=>document.getElementById(id)
const join=$('join'),state=$('state'),caption=join.querySelector('span')
let attempt=0,checked=0
async function connect(){
  const ticket=++attempt
  checked=Date.now()
  join.removeAttribute('href')
  join.setAttribute('aria-disabled','true')
  caption.textContent='正在连接'
  state.parentElement.dataset.state='checking'
  state.textContent='检查授课电脑…'
  const c=new AbortController(),t=setTimeout(()=>c.abort(),15000)
  try{
    const r=await fetch('./live.json?at='+Date.now(),{cache:'no-store',signal:c.signal})
    if(!r.ok)throw Error()
    const data=await r.json()
    if(!/^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*\.trycloudflare\.com$/.test(data.classroom))throw Error()
    if(attempt!==ticket)return
    const check=await fetch(data.classroom+'/healthz',{credentials:'omit',cache:'no-store',signal:c.signal,redirect:'error'})
    if(!check.ok||(await check.json()).service!=='toko')throw Error()
    if(attempt!==ticket)return
    join.href=data.classroom+'/'
    caption.textContent='进入课堂'
    state.parentElement.dataset.state='online'
    state.textContent='授课电脑在线'
  }catch{
    if(attempt!==ticket)return
    state.parentElement.dataset.state='offline'
    state.textContent='暂时连不上授课电脑，仍可观看体验课。'
    caption.textContent='重新连接'
    join.href='#how'
  }finally{
    clearTimeout(t)
    if(attempt===ticket)join.removeAttribute('aria-disabled')
  }
}
connect()
document.querySelector('.help').addEventListener('click',()=>{$('how').open=true})
join.addEventListener('click',e=>{if(join.getAttribute('href')==='#how'){e.preventDefault();connect()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-checked>60000)connect()})
window.addEventListener('pageshow',e=>{if(e.persisted)connect()})
window.addEventListener('online',connect)
$('refresh').onclick=()=>{connect();window.scrollTo({top:0})}

const lesson=$('lesson'),watch=$('watch')
watch.hidden=false
lesson.controls=false
function ready(){watch.hidden=false;lesson.controls=false}
watch.onclick=async()=>{
  watch.hidden=true
  lesson.controls=true
  try{await lesson.play()}catch{lesson.controls=true}
}
lesson.onended=()=>{lesson.currentTime=0;ready();watch.querySelector('span').textContent='再看一遍'}
const form=document.querySelector('form'),answer=document.querySelector('output')
form.oninput=()=>{answer.textContent=''}
form.onsubmit=e=>{
  e.preventDefault()
  const n=form.elements[0].valueAsNumber,profit=12*n-3600
  answer.dataset.right=String(n===300)
  answer.textContent=n===300?'答对了！300 杯刚好保本。再卖一杯，利润就增加 12 元。':n===180?'180 杯的销售额刚好是 3,600 元，不过还要扣掉每杯 8 元的变动成本。':profit<0?'还差 '+(-profit).toLocaleString()+' 元才能保本。每多卖一杯，能补上 12 元。':'已经盈利 '+profit.toLocaleString()+' 元了。试着减少杯数，让利润刚好等于零。'
}
function calculate(){
  const n=$('sales').valueAsNumber,margin=n*12-3600
  $('quantity').textContent=n+' 杯'
  $('kind').textContent=margin<0?'当天亏损':margin>0?'当天利润':'刚好保本'
  $('net').classList.toggle('loss',margin<0)
  $('net').firstChild.nodeValue=Math.abs(margin).toLocaleString()+' '
  $('sales').setAttribute('aria-valuetext',n+' 杯，'+$('kind').textContent+' '+Math.abs(margin)+' 元')
}
$('sales').oninput=calculate
calculate()
