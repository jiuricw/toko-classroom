const join=document.getElementById('join'),state=document.getElementById('state')
let attempt=0,checked=0
async function connect(){
  const ticket=++attempt
  checked=Date.now()
  join.removeAttribute('href')
  join.firstChild.nodeValue='正在连接… '
  join.setAttribute('aria-disabled','true')
  state.textContent='正在获取课堂入口…'
  const c=new AbortController(),t=setTimeout(()=>c.abort(),15000)
  try{
    const r=await fetch('./live.json?at='+Date.now(),{cache:'no-store',signal:c.signal})
    if(!r.ok)throw Error()
    const data=await r.json()
    if(!/^https:\/\/[a-z0-9]+(?:-[a-z0-9]+)*\.trycloudflare\.com$/.test(data.classroom))throw Error()
    if(attempt!==ticket)return
    state.textContent='正在确认授课电脑是否在线…'
    const check=await fetch(data.classroom+'/healthz',{credentials:'omit',cache:'no-store',signal:c.signal,redirect:'error'})
    if(!check.ok||(await check.json()).service!=='toko')throw Error()
    if(attempt!==ticket)return
    join.href=data.classroom+'/'
    join.firstChild.nodeValue='进入在线课堂 '
    join.removeAttribute('aria-disabled')
    state.textContent='授课电脑在线 · 请准备好访问码'
  }catch{
    if(attempt!==ticket)return
    state.textContent='暂时连不上授课电脑。可直接扫描电脑上的二维码。'
    join.firstChild.nodeValue='重新连接 '
    join.removeAttribute('aria-disabled')
    join.href='#how'
  }finally{clearTimeout(t)}
}
connect()
document.querySelector('.help').addEventListener('click',()=>{document.getElementById('how').open=true})
join.addEventListener('click',e=>{if(join.getAttribute('href')==='#how'){e.preventDefault();connect()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-checked>60000)connect()})
window.addEventListener('pageshow',e=>{if(e.persisted)connect()})
document.getElementById('refresh').onclick=()=>{connect();window.scrollTo({top:0,behavior:'smooth'})}
document.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const n=e.target.elements[0].valueAsNumber,profit=12*n-3600
  document.querySelector('output').textContent=n===300?'答对了！300 杯正好保本。第 301 杯开始，每多卖一杯，利润增加 12 元。':n===180?'你用售价去除固定成本了。先减掉每杯 8 元的变动成本，再试一次。':profit<0?'还差 '+(-profit)+' 元才能保本。每多卖一杯能补上 12 元。':'已经盈利 '+profit+' 元了。试着减少杯数，让利润刚好等于零。'
}
